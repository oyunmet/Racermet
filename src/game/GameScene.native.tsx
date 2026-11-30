import { Canvas } from "@react-three/fiber/native";
import { Suspense } from "react";
import { StyleSheet, View } from "react-native";
import * as THREE from "three";

function TestStage() {
  return (
    <>
      <color attach="background" args={["#BBD8E8"]} />
      <fog attach="fog" args={["#D9E8EB", 32, 96]} />
      <ambientLight intensity={1.7} />
      <hemisphereLight args={["#E9F6FF", "#C7B597", 1.2]} />
      <directionalLight color="#FFF0CC" intensity={2.8} position={[-5, 9, 5]} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -1, 0]}>
        <planeGeometry args={[180, 180]} />
        <meshStandardMaterial color="#D7C8AA" roughness={0.95} side={THREE.DoubleSide} />
      </mesh>
      <gridHelper args={[160, 80, "#B89452", "#AAB9BD"]} position={[0, -0.97, 0]} />
      <mesh position={[0, 4, -27]}>
        <sphereGeometry args={[3.3, 32, 24]} />
          <meshBasicMaterial color="#FFE3A1" />
      </mesh>
    </>
  );
}

export function GameScene() {
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <Canvas
        camera={{ position: [0, 5.5, 15], fov: 48, near: 0.1, far: 120 }}
        gl={{ antialias: true, alpha: false }}
      >
        <Suspense fallback={null}>
          <TestStage />
        </Suspense>
      </Canvas>
    </View>
  );
}
