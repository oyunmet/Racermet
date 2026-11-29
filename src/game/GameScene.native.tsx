import { Canvas } from "@react-three/fiber/native";
import { Suspense } from "react";
import { StyleSheet, View } from "react-native";
import * as THREE from "three";

function TestStage() {
  return (
    <>
      <color attach="background" args={["#080D18"]} />
      <fog attach="fog" args={["#080D18", 18, 72]} />
      <ambientLight intensity={1.3} />
      <directionalLight color="#F2D28B" intensity={2.2} position={[-5, 9, 5]} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -1, 0]}>
        <planeGeometry args={[180, 180]} />
        <meshStandardMaterial color="#0D1625" roughness={0.95} side={THREE.DoubleSide} />
      </mesh>
      <gridHelper args={[160, 80, "#8B6B36", "#20314A"]} position={[0, -0.97, 0]} />
      <mesh position={[0, 4, -27]}>
        <sphereGeometry args={[3.3, 32, 24]} />
        <meshBasicMaterial color="#D8AA55" />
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
