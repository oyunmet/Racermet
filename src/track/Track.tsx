import * as THREE from 'three';
import React, { useEffect } from 'react';
import { useThree } from '@react-three/fiber';
import { Sky } from '@react-three/drei';
import { trackCurve, getCheckpoints } from './spline';
import { TRACK } from '../config';

const WIDTH = TRACK.WIDTH;
const RADIUS = WIDTH / 2;

const canvas = document.createElement('canvas');
canvas.width = 512;
canvas.height = 512;
const ctx = canvas.getContext('2d')!;
ctx.fillStyle = '#1a1a1a';
ctx.fillRect(0, 0, 512, 512);
for (let i = 0; i < 3000; i++) {
  ctx.fillStyle = `rgba(255,255,255,${Math.random() * 0.05})`;
  ctx.fillRect(Math.random() * 512, Math.random() * 512, 2, 2);
}
ctx.strokeStyle = '#ffffff';
ctx.lineWidth = 12;
ctx.setLineDash([40, 40]);
ctx.beginPath();
ctx.moveTo(0, 256);
ctx.lineTo(512, 256);
ctx.stroke();
const roadTex = new THREE.CanvasTexture(canvas);

export function Track() {
  const { scene } = useThree();
  const checkpoints = getCheckpoints();

  useEffect(() => {
    scene.fog = new THREE.FogExp2(0x87ceeb, 0.015);
  }, [scene]);

  const samples = 48;
  const up = new THREE.Vector3(0, 1, 0);
  const curbs: JSX.Element[] = [];
  const barriers: JSX.Element[] = [];

  for (let i = 0; i <= samples; i++) {
    const t = i / samples;
    const pos = trackCurve.getPoint(t);
    const tan = trackCurve.getTangent(t).normalize();
    const normal = new THREE.Vector3().crossVectors(tan, up).normalize();

    const cLeft = pos.clone().add(normal.multiplyScalar(RADIUS + 0.3));
    cLeft.y = 0.02;
    curbs.push(
      <mesh key={`cL${i}`} position={cLeft}>
        <boxGeometry args={[0.6, 0.1, 2]} />
        <meshStandardMaterial color={0xff0000} />
      </mesh>
    );

    const cRight = pos.clone().add(normal.multiplyScalar(-(RADIUS + 0.3)));
    cRight.y = 0.02;
    curbs.push(
      <mesh key={`cR${i}`} position={cRight}>
        <boxGeometry args={[0.6, 0.1, 2]} />
        <meshStandardMaterial color={0xffffff} />
      </mesh>
    );

    const bLeft = pos.clone().add(normal.multiplyScalar(RADIUS + TRACK.BARRIER_OFFSET));
    bLeft.y = 1;
    barriers.push(
      <mesh key={`bL${i}`} position={bLeft}>
        <boxGeometry args={[0.4, 2, 2]} />
        <meshStandardMaterial color={0x444444} />
      </mesh>
    );

    const bRight = pos.clone().add(normal.multiplyScalar(-(RADIUS + TRACK.BARRIER_OFFSET)));
    bRight.y = 1;
    barriers.push(
      <mesh key={`bR${i}`} position={bRight}>
        <boxGeometry args={[0.4, 2, 2]} />
        <meshStandardMaterial color={0x444444} />
      </mesh>
    );
  }

  return (
    <>
      <mesh rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[1000, 1000]} />
        <meshStandardMaterial color={0x1f3b1f} />
      </mesh>
      <mesh>
        <tubeGeometry args={[trackCurve, samples * 2, RADIUS, 8, false]} />
        <meshStandardMaterial map={roadTex} roughness={0.9} />
      </mesh>
      {curbs}
      {barriers}
      {checkpoints.map((cp, i) => (
        <mesh key={`cp${i}`} position={cp.position} rotation={[Math.PI / 2, 0, 0]}>
          <ringGeometry args={[1.5, 2, 32]} />
          <meshStandardMaterial color={0xffff00} emissive={0xffff00} emissiveIntensity={1} />
        </mesh>
      ))}
      <Sky distance={450000} sunPosition={[0, 0.5, 0]} inclination={0} azimuth={0.25} />
    </>
  );
}
