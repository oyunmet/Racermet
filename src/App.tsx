import { Canvas } from '@react-three/fiber'

function Yer() {
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
      <planeGeometry args={[200, 200]} />
      <meshStandardMaterial color="#444444" />
    </mesh>
  )
}

function Arac() {
  return (
    <mesh position={[0, 0.5, 0]} castShadow>
      <boxGeometry args={[1.6, 0.9, 3.2]} />
      <meshStandardMaterial color="#d32f2f" />
    </mesh>
  )
}

export default function App() {
  return (
    <Canvas shadows camera={{ position: [0, 8, 12], fov: 60 }}>
      <ambientLight intensity={0.4} />
      <directionalLight position={[10, 20, 10]} intensity={1} castShadow />
      <Yer />
      <Arac />
    </Canvas>
  )
}
