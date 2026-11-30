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
        camera={{ position: [4.1, 2.35, 5.1], fov: 39 }}
        shadows
        dpr={[1, 1.5]}
      >
        <color attach="background" args={["#111C2B"]} />
        <ambientLight intensity={0.72} />
        <directionalLight
          castShadow
          intensity={2.2}
          position={[3.4, 5.5, 3.8]}
          shadow-mapSize-width={512}
          shadow-mapSize-height={512}
        />
        <pointLight color="#D8AA55" intensity={0.9} position={[-3, 2.1, -2.5]} />
        <group rotation={[0, rotation, 0]} position={[0, -0.03, 0]}>
          <GarageVehicleModel vehicle={vehicle} />
        </group>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]} receiveShadow>
          <planeGeometry args={[16, 16]} />
          <meshStandardMaterial color="#182638" metalness={0.28} roughness={0.52} />
        </mesh>
      </Canvas>
    </View>
  );
}

const styles = StyleSheet.create({
  preview: {
    ...StyleSheet.absoluteFillObject,
  },
});
