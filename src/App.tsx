import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { useEffect, useRef } from 'react'
import { CONFIG } from './config'
import { Vehicle } from './vehicle'
import { initControls, getControls } from './controls'

function Yer() {
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
      <planeGeometry args={[200, 200]} />
      <meshStandardMaterial color="#444444" />
    </mesh>
  )
}

function Arac({ meshRef }: { meshRef: React.RefObject<THREE.Mesh> }) {
  return (
    <mesh ref={meshRef} castShadow>
      <boxGeometry args={[1.6, 0.9, 3.2]} />
      <meshStandardMaterial color="#d32f2f" />
    </mesh>
  )
}

export default function App() {
  const meshRef = useRef<THREE.Mesh>(null)
  const vehicleRef = useRef(new Vehicle())
  const vehicle = vehicleRef.current
  const { camera } = useThree()

  useEffect(() => {
    initControls()
  }, [])

  useFrame((_state, dt) => {
    const input = getControls()
    vehicle.update(dt, input)

    if (meshRef.current) {
      meshRef.current.position.set(vehicle.x, vehicle.y, vehicle.z)
      meshRef.current.rotation.y = vehicle.rotation
    }

    const targetX = vehicle.x - Math.sin(vehicle.rotation) * CONFIG.camera.followDistance
    const targetY = vehicle.y + CONFIG.camera.followHeight
    const targetZ = vehicle.z - Math.cos(vehicle.rotation) * CONFIG.camera.followDistance

    camera.position.x += (targetX - camera.position.x) * 0.1
    camera.position.y += (targetY - camera.position.y) * 0.1
    camera.position.z += (targetZ - camera.position.z) * 0.1

    camera.lookAt(vehicle.x, vehicle.y, vehicle.z)
  })

  return (
    <Canvas shadows camera={{ position: [0, 8, 12], fov: CONFIG.camera.fov }}>
      <ambientLight intensity={0.4} />
      <directionalLight position={[10, 20, 10]} intensity={1} castShadow />
      <Yer />
      <Arac meshRef={meshRef} />
    </Canvas>
  )
}
