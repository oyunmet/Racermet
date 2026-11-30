import { Canvas } from "@react-three/fiber/native";
import { StyleSheet, View } from "react-native";
import type { VehicleProfile } from "../data/vehicles";
import { GarageVehicleModel } from "./GarageVehicleModel";

export function GarageVehiclePreview({
  vehicle,
  rotation,
}: {
  vehicle: VehicleProfile;
  rotation: number;
}) {
  return (
    <View pointerEvents="none" style={styles.preview}>
      <Canvas
        camera={{ position: [3.4, 2.1, 4.5], fov: 38 }}
        shadows
      >
        <color attach="background" args={["#F1E9D9"]} />
        <ambientLight intensity={1.25} />
        <hemisphereLight args={["#F8FBFF", "#B4A78E", 1.1]} />
        <directionalLight
          castShadow
          intensity={2.65}
          position={[3.4, 5.5, 3.8]}
          shadow-mapSize-width={512}
          shadow-mapSize-height={512}
        />
        <pointLight color="#FFD784" intensity={1.1} position={[-3, 2.1, -2.5]} />
        <group rotation={[0, rotation, 0]} position={[0, -0.03, 0]} scale={1.18}>
          <GarageVehicleModel vehicle={vehicle} />
        </group>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]} receiveShadow>
          <planeGeometry args={[16, 16]} />
          <meshStandardMaterial color="#DED2BC" metalness={0.18} roughness={0.68} />
        </mesh>
      </Canvas>
    </View>
  );
}

const styles = StyleSheet.create({
  preview: {
    ...StyleSheet.absoluteFill,
  },
});
