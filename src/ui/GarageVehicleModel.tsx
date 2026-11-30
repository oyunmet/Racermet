import { useEffect, useMemo } from "react";
import * as THREE from "three";
import { GARAGE_RIMS, GARAGE_VINYLS, type VehicleProfile } from "../data/vehicles";

function createVehicleProfileGeometry(points: Array<[number, number]>, width: number) {
  const shape = new THREE.Shape();
  points.forEach(([x, y], index) => {
    if (index === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  });
  shape.closePath();
  const geometry = new THREE.ExtrudeGeometry(shape, {
    bevelEnabled: true,
    bevelSegments: 2,
    bevelSize: 0.035,
    bevelThickness: 0.04,
    curveSegments: 5,
    depth: width,
    steps: 1,
  });
  geometry.translate(0, 0, -width / 2);
  geometry.rotateY(Math.PI / 2);
  return geometry;
}

export function GarageVehicleModel({
  vehicle,
}: {
  vehicle: VehicleProfile;
}) {
  const bodyWidth =
    vehicle.bodyStyle === "muscle" ? 2.02 : vehicle.bodyStyle === "hyper" ? 1.7 : 1.84;
  const roofHeight =
    vehicle.bodyStyle === "rally" ? 1.28 : vehicle.bodyStyle === "hyper" ? 1.11 : 1.21;
  const vinyl = GARAGE_VINYLS.find((item) => item.id === vehicle.vinylId) ?? GARAGE_VINYLS[0]!;
  const rim = GARAGE_RIMS.find((item) => item.id === vehicle.rimId) ?? GARAGE_RIMS[0]!;
  const bodyGeometry = useMemo(
    () => createVehicleProfileGeometry([
      [-1.86, 0.3],
      [1.84, 0.3],
      [1.72, 0.55],
      [1.45, 0.68],
      [0.92, 0.74],
      [0.58, roofHeight - 0.13],
      [-0.58, roofHeight - 0.13],
      [-0.96, 0.75],
      [-1.56, 0.68],
      [-1.82, 0.53],
    ], bodyWidth),
    [bodyWidth, roofHeight],
  );
  const roofGeometry = useMemo(
    () => createVehicleProfileGeometry([
      [-0.57, roofHeight - 0.13],
      [0.57, roofHeight - 0.13],
      [0.43, roofHeight],
      [-0.48, roofHeight],
    ], bodyWidth * 0.72),
    [bodyWidth, roofHeight],
  );
  const windowGeometry = useMemo(
    () => createVehicleProfileGeometry([
      [-0.78, 0.78],
      [0.77, 0.78],
      [0.48, roofHeight - 0.16],
      [-0.52, roofHeight - 0.16],
    ], bodyWidth * 1.02),
    [bodyWidth, roofHeight],
  );

  useEffect(() => () => {
    bodyGeometry.dispose();
    roofGeometry.dispose();
    windowGeometry.dispose();
  }, [bodyGeometry, roofGeometry, windowGeometry]);

  return (
    <group>
      <mesh geometry={bodyGeometry} castShadow receiveShadow>
        <meshPhysicalMaterial
          color={vehicle.color}
          clearcoat={0.95}
          clearcoatRoughness={0.16}
          metalness={0.65}
          roughness={0.23}
        />
      </mesh>
      <mesh geometry={roofGeometry} castShadow>
        <meshPhysicalMaterial
          color={vehicle.secondaryColor}
          clearcoat={0.82}
          metalness={0.46}
          roughness={0.22}
        />
      </mesh>
      <mesh geometry={windowGeometry}>
        <meshPhysicalMaterial
          color="#7EAAB5"
          emissive="#2E6875"
          emissiveIntensity={0.22}
          metalness={0.14}
          roughness={0.16}
          side={THREE.DoubleSide}
          transparent
          opacity={0.84}
        />
      </mesh>
      {vinyl.stripeColor && (
        <>
          <mesh position={[-0.23, 0.75, 0]}>
            <boxGeometry args={[0.095, 0.018, 3.32]} />
            <meshStandardMaterial color={vinyl.stripeColor} metalness={0.28} roughness={0.34} />
          </mesh>
          <mesh position={[0.23, 0.75, 0]}>
            <boxGeometry args={[0.095, 0.018, 3.32]} />
            <meshStandardMaterial color={vinyl.stripeColor} metalness={0.28} roughness={0.34} />
          </mesh>
        </>
      )}
      {[-1, 1].map((side) =>
        [-1, 1].map((end) => (
          <group
            key={`${side}-${end}`}
            position={[side * (bodyWidth * 0.43), 0.34, end * 1.1]}
          >
            <mesh rotation={[0, 0, Math.PI / 2]} castShadow>
              <cylinderGeometry args={[0.34, 0.34, 0.24, 20]} />
              <meshStandardMaterial color="#10151C" roughness={0.9} />
            </mesh>
            <mesh rotation={[0, 0, Math.PI / 2]} position={[side * 0.13, 0, 0]}>
              <cylinderGeometry args={[0.19, 0.19, 0.035, 16]} />
              <meshStandardMaterial color={rim.color} metalness={0.76} roughness={0.25} />
            </mesh>
            <mesh position={[0, 0.11, -end * 0.18]}>
              <boxGeometry args={[0.32, 0.09, 0.08]} />
              <meshStandardMaterial
                color={end < 0 ? "#FFF0C9" : "#E74A42"}
                emissive={end < 0 ? "#F3D994" : "#D52329"}
                emissiveIntensity={end < 0 ? 0.55 : 0.32}
              />
            </mesh>
          </group>
        )),
      )}
      <mesh position={[0, 0.23, -1.9]}>
        <boxGeometry args={[bodyWidth * 0.82, 0.12, 0.16]} />
        <meshStandardMaterial color="#1B222C" metalness={0.5} roughness={0.35} />
      </mesh>
    </group>
  );
}
