import * as THREE from 'three';
import React, { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { CAMERA } from '../config';
import { input } from '../../input';

interface FollowCamProps {
  target: { position: THREE.Vector3; yaw: number; speed: number };
}

export function FollowCam({ target }: FollowCamProps) {
  const offset = new THREE.Vector3(0, CAMERA.FOLLOW_HEIGHT, -CAMERA.FOLLOW_DISTANCE);

  useFrame((state, delta) => {
    const cam = state.camera;
    if (!cam) return;

    const yaw = Number.isFinite(target.yaw) ? target.yaw : 0;
    const pos = target.position;

    const lookX = Number.isFinite(pos.x) ? pos.x : 0;
    const lookY = Number.isFinite(pos.y) ? pos.y : 0;
    const lookZ = Number.isFinite(pos.z) ? pos.z : 0;

    offset.set(0, CAMERA.FOLLOW_HEIGHT, -CAMERA.FOLLOW_DISTANCE);
    offset.applyQuaternion(new THREE.Quaternion().setFromEuler(new THREE.Euler(0, yaw, 0)));

    const desired = new THREE.Vector3(lookX, lookY, lookZ).add(offset);

    if (input.nitro) {
      desired.x += (Math.random() - 0.5) * 0.15;
      desired.z += (Math.random() - 0.5) * 0.15;
    }

    cam.position.lerp(desired, CAMERA.LERP);
    cam.lookAt(new THREE.Vector3(lookX, lookY, lookZ));

    const speed = Number.isFinite(target.speed) ? target.speed : 0;
    const baseFov = THREE.MathUtils.lerp(CAMERA.FOV_MIN, CAMERA.FOV_MAX, Math.min(speed / 60, 1));
    const nitroFov = input.nitro ? 12 : 0;
    cam.fov = THREE.MathUtils.lerp(cam.fov, baseFov + nitroFov, 0.1);
    cam.updateProjectionMatrix();

    if (!isFinite(cam.position.x) || !isFinite(cam.position.y) || !isFinite(cam.position.z)) {
      cam.position.set(0, 5, 10);
    }
  });

  return null;
}
