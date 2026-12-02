import { useFrame } from "@react-three/fiber/native";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import type { DriveSceneProps } from "./driveSceneTypes";
import { getSpeedLineOpacity } from "./vehicleEffects";
import { getVehicleForwardVector, getVehicleModelYaw, getVehicleRightVector } from "./vehicleMotion";

const SPEED_LINE_COUNT = 20;

type SpeedLine = {
  distanceAhead: number;
  side: number;
  height: number;
  width: number;
  length: number;
};

export function SpeedLines({ motionRef }: Pick<DriveSceneProps, "motionRef">) {
  const mesh = useRef<THREE.InstancedMesh>(null);
  const geometry = useMemo(() => new THREE.BoxGeometry(1, 1, 1), []);
  const material = useMemo(
    () => new THREE.MeshBasicMaterial({
      color: "#D8F0FF",
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    }),
    [],
  );
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const lines = useMemo<SpeedLine[]>(
    () => Array.from({ length: SPEED_LINE_COUNT }, (_, index) => ({
      distanceAhead: 18 + (index % 5) * 7,
      side: (index % 2 === 0 ? -1 : 1) * (4.4 + (Math.floor(index / 2) % 4) * 1.65),
      height: 0.3 + ((index * 5) % 7) * 0.38,
      width: 0.018 + (index % 3) * 0.009,
      length: 1.4 + (index % 5) * 0.55,
    })),
    [],
  );

  useEffect(() => () => {
    geometry.dispose();
    material.dispose();
  }, [geometry, material]);

  useFrame((_, delta) => {
    const instancedMesh = mesh.current;
    if (!instancedMesh) return;

    const motion = motionRef.current;
    const opacity = getSpeedLineOpacity(
      motion.speedMps,
      motion.tuning.maxSpeedMps,
      motion.nitroActive,
    );
    instancedMesh.visible = opacity > 0.01;
    material.opacity = opacity;
    if (opacity <= 0.01) return;

    const step = Math.min(delta, 0.06);
    const forward = getVehicleForwardVector(motion.heading);
    const right = getVehicleRightVector(motion.heading);
    const yaw = getVehicleModelYaw(motion.heading);
    lines.forEach((line, index) => {
      line.distanceAhead -= Math.max(motion.speedMps, 10) * step * (0.72 + opacity * 2);
      if (line.distanceAhead < -10) line.distanceAhead = 18 + (index % 5) * 7;
      dummy.position.set(
        motion.x + forward.x * line.distanceAhead + right.x * line.side,
        motion.height + line.height,
        motion.z + forward.z * line.distanceAhead + right.z * line.side,
      );
      dummy.rotation.set(0, yaw, 0);
      dummy.scale.set(line.width, 0.025, line.length * (0.7 + opacity * 2.2));
      dummy.updateMatrix();
      instancedMesh.setMatrixAt(index, dummy.matrix);
    });
    instancedMesh.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh
      ref={mesh}
      args={[geometry, material, SPEED_LINE_COUNT]}
      frustumCulled={false}
      renderOrder={2}
    />
  );
}
