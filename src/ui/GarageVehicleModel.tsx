import { GARAGE_RIMS, GARAGE_VINYLS, type VehicleProfile } from "../data/vehicles";

export function GarageVehicleModel({
  vehicle,
}: {
  vehicle: VehicleProfile;
}) {
  const bodyWidth =
    vehicle.bodyStyle === "muscle" ? 2.02 : vehicle.bodyStyle === "hyper" ? 1.7 : 1.84;
  const roofHeight = vehicle.bodyStyle === "rally" ? 0.83 : vehicle.bodyStyle === "hyper" ? 0.66 : 0.74;
  const vinyl = GARAGE_VINYLS.find((item) => item.id === vehicle.vinylId) ?? GARAGE_VINYLS[0]!;
  const rim = GARAGE_RIMS.find((item) => item.id === vehicle.rimId) ?? GARAGE_RIMS[0]!;

  return (
    <group>
      <mesh position={[0, 0.48, 0]} castShadow receiveShadow>
        <boxGeometry args={[bodyWidth, 0.52, 3.7]} />
        <meshPhysicalMaterial
          color={vehicle.color}
          clearcoat={0.95}
          clearcoatRoughness={0.16}
          metalness={0.65}
          roughness={0.23}
        />
      </mesh>
      <mesh position={[0, 0.87, -0.12]} castShadow>
        <boxGeometry args={[bodyWidth * 0.72, roofHeight, 1.72]} />
        <meshPhysicalMaterial
          color={vehicle.secondaryColor}
          clearcoat={0.82}
          metalness={0.46}
          roughness={0.22}
        />
      </mesh>
      <mesh position={[0, 0.88, -0.14]} rotation={[0.14, 0, 0]}>
        <boxGeometry args={[bodyWidth * 0.62, 0.42, 1.54]} />
        <meshPhysicalMaterial
          color="#7EAAB5"
          metalness={0.14}
          roughness={0.16}
          transparent
          opacity={0.74}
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
