import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { useMemo } from 'react';
import { CAMERA, CAR } from '../config';
import { input } from '../input';

interface FollowCamProps {
  target: { position: THREE.Vector3; yaw: number; speed: number };
}

export function FollowCam({ target }: FollowCamProps) {
  const scratch = useMemo(() => ({
    offset: new THREE.Vector3(),
    desired: new THREE.Vector3(),
    lookAt: new THREE.Vector3(),
    rotation: new THREE.Euler(),
    quaternion: new THREE.Quaternion(),
  }), []);

  useFrame((state, delta) => {
    const dt = Number.isFinite(delta) ? Math.min(Math.max(delta, 0), CAR.MAX_DELTA) : 0;
    const followLerp = 1 - Math.pow(1 - CAMERA.LERP, dt * 60);
    const cam = state.camera;
    if (!cam) return;

    const yaw = Number.isFinite(target.yaw) ? target.yaw : 0;
    const pos = target.position;

    const speed = Number.isFinite(target.speed) ? target.speed : 0;
    const speedRatio = THREE.MathUtils.clamp(Math.abs(speed) / CAR.MAX_SPEED, 0, 1);
    const distance = CAMERA.FOLLOW_DISTANCE + speedRatio * CAMERA.SPEED_DISTANCE;
    scratch.offset.set(0, CAMERA.FOLLOW_HEIGHT, -distance);
    scratch.rotation.set(0, yaw, 0);
    scratch.quaternion.setFromEuler(scratch.rotation);
    scratch.offset.applyQuaternion(scratch.quaternion);

    const lookX = Number.isFinite(pos.x) ? pos.x : 0;
    const lookY = Number.isFinite(pos.y) ? pos.y : 0;
    const lookZ = Number.isFinite(pos.z) ? pos.z : 0;
    scratch.desired.set(lookX, lookY, lookZ).add(scratch.offset);

    if (input.nitro && speed > 0) {
      const time = Number.isFinite(state.clock.elapsedTime) ? state.clock.elapsedTime : 0;
      scratch.desired.x += Math.sin(time * 31) * CAMERA.NITRO_SHAKE;
      scratch.desired.y += Math.sin(time * 43) * CAMERA.NITRO_SHAKE * 0.6;
    }

    cam.position.lerp(scratch.desired, followLerp);
    scratch.lookAt.set(lookX, lookY, lookZ);
    cam.lookAt(scratch.lookAt);

    const baseFov = THREE.MathUtils.lerp(CAMERA.FOV_MIN, CAMERA.FOV_MAX, speedRatio);
    const nitroFov = input.nitro && speed > 0 ? 12 : 0;
    if (cam instanceof THREE.PerspectiveCamera) {
      cam.fov = THREE.MathUtils.lerp(cam.fov, baseFov + nitroFov, followLerp);
      cam.updateProjectionMatrix();
    }

    if (!Number.isFinite(cam.position.x) || !Number.isFinite(cam.position.y) || !Number.isFinite(cam.position.z)) {
      cam.position.set(0, 5, 10);
    }
  });

  return null;
}
