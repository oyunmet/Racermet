import * as THREE from 'three';
import React, { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { CAMERA } from '../config';

interface FollowCamProps {
  target: { position: THREE.Vector3; yaw: number; speed: number };
}

export function FollowCam({ target }: FollowCamProps) {
  const offset = new THREE.Vector3(0, CAMERA.FOLLOW_HEIGHT, -CAMERA.FOLLOW_DISTANCE);

  useFrame((state, delta) => {
    const cam = state.camera;
    if (!cam) return;

    const forward = new THREE.Vector3(Math.sin(target.yaw), 0, Math.cos(target.yaw));
    offset.set(0, CAMERA.FOLLOW_HEIGHT, -CAMERA.FOLLOW_DISTANCE);
    offset.applyQuaternion(new THREE.Quaternion().setFromEuler(new THREE.Euler(0, target.yaw, 0)));

    const desired = target.position.clone().add(offset);
    cam.position.lerp(desired, CAMERA.LERP);
    cam.lookAt(target.position);

    const fov = THREE.MathUtils.lerp(CAMERA.FOV_MIN, CAMERA.FOV_MAX, Math.min(target.speed / 60, 1));
    cam.fov = THREE.MathUtils.lerp(cam.fov, fov, 0.1);
    cam.updateProjectionMatrix();

    if (!isFinite(cam.position.x) || !isFinite(cam.position.y) || !isFinite(cam.position.z)) {
      cam.position.set(0, 5, 10);
    }
  });

  return null;
}
