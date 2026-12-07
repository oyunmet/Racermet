import * as THREE from 'three';
import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { input } from '../input';
import type { VehicleTarget } from './Vehicle';

const MAX_SMOKE = 24;
const MAX_SKID_SEGMENTS = 220;
interface Particle { position: THREE.Vector3; velocity: THREE.Vector3; life: number; }

export function VehicleEffects({ target }: { target: VehicleTarget }) {
  const { scene } = useThree();
  const smoke = useMemo(() => {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(MAX_SMOKE * 3), 3));
    geometry.setDrawRange(0, 0);
    return new THREE.Points(geometry, new THREE.PointsMaterial({ color: '#b7c0bd', size: 0.58, transparent: true, opacity: 0.38, depthWrite: false }));
  }, []);
  const skid = useMemo(() => {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(MAX_SKID_SEGMENTS * 6), 3));
    geometry.setDrawRange(0, 0);
    return new THREE.LineSegments(geometry, new THREE.LineBasicMaterial({ color: '#17191b', transparent: true, opacity: 0.48 }));
  }, []);
  const flame = useMemo(() => {
    const group = new THREE.Group();
    const core = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.9, 8), new THREE.MeshBasicMaterial({ color: '#63eaff' }));
    const outer = new THREE.Mesh(new THREE.ConeGeometry(0.28, 1.15, 8), new THREE.MeshBasicMaterial({ color: '#ff7b32', transparent: true, opacity: 0.8 }));
    core.rotation.x = outer.rotation.x = Math.PI / 2;
    group.add(outer, core);
    group.visible = false;
    return group;
  }, []);
  const particles = useRef<Particle[]>(Array.from({ length: MAX_SMOKE }, () => ({
    position: new THREE.Vector3(), velocity: new THREE.Vector3(), life: 0,
  })));
  const lastWheels = useRef([new THREE.Vector3(), new THREE.Vector3()]);
  const temporary = useRef({ forward: new THREE.Vector3(), right: new THREE.Vector3(), wheel: new THREE.Vector3() });
  const spawnTimer = useRef(0);
  const markIndex = useRef(0);

  useEffect(() => {
    scene.add(smoke, skid, flame);
    return () => { scene.remove(smoke, skid, flame); };
  }, [flame, scene, skid, smoke]);

  useFrame((_, delta) => {
    const dt = Number.isFinite(delta) ? Math.min(Math.max(delta, 0), 0.05) : 0;
    const drift = input.handbrake && Math.abs(target.speed) > 10 && Math.abs(input.steer) > 0.2;
    const { forward, right, wheel } = temporary.current;
    forward.set(Math.sin(target.yaw), 0, Math.cos(target.yaw));
    right.set(-forward.z, 0, forward.x);

    const markPositions = skid.geometry.getAttribute('position') as THREE.BufferAttribute;
    if (drift) {
      spawnTimer.current += dt;
      if (spawnTimer.current >= 0.075) {
        spawnTimer.current = 0;
        const index = Math.floor(Math.random() * particles.current.length);
        const particle = particles.current[index];
        const side = index % 2 === 0 ? -1 : 1;
        wheel.copy(target.position).addScaledVector(forward, 1.15).addScaledVector(right, side * 0.92);
        particle.position.copy(wheel).setY(0.22);
        particle.velocity.set((Math.random() - 0.5) * 0.8, 0.8 + Math.random() * 0.6, (Math.random() - 0.5) * 0.8);
        particle.life = 0.7 + Math.random() * 0.5;

        const previous = lastWheels.current[side > 0 ? 1 : 0];
        if (previous.lengthSq() > 0) {
          markPositions.setXYZ(markIndex.current * 2, previous.x, 0.075, previous.z);
          markPositions.setXYZ(markIndex.current * 2 + 1, wheel.x, 0.075, wheel.z);
          markIndex.current = (markIndex.current + 1) % MAX_SKID_SEGMENTS;
          skid.geometry.setDrawRange(0, Math.min(markIndex.current, MAX_SKID_SEGMENTS) * 2);
          markPositions.needsUpdate = true;
        }
        previous.copy(wheel);
      }
    } else {
      lastWheels.current.forEach((previous) => previous.set(0, 0, 0));
    }

    const smokePositions = smoke.geometry.getAttribute('position') as THREE.BufferAttribute;
    let activeParticles = 0;
    particles.current.forEach((particle, index) => {
      if (particle.life <= 0) {
        smokePositions.setXYZ(index, 0, -1000, 0);
        return;
      }
      particle.life = Math.max(0, particle.life - dt);
      particle.position.addScaledVector(particle.velocity, dt);
      particle.velocity.multiplyScalar(0.985);
      smokePositions.setXYZ(index, particle.position.x, particle.position.y, particle.position.z);
      activeParticles++;
    });
    smoke.geometry.setDrawRange(0, MAX_SMOKE);
    smokePositions.needsUpdate = activeParticles > 0;
    smoke.visible = activeParticles > 0;

    const nitro = input.nitro && target.speed > 5;
    flame.visible = nitro;
    if (nitro) {
      flame.position.copy(target.position).addScaledVector(forward, 2.25).setY(0.32);
      flame.rotation.y = target.yaw;
      flame.scale.setScalar(0.75 + Math.random() * 0.4);
    }
  });

  return null;
}