import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { Canvas, useFrame } from '@react-three/fiber';
import { Text } from '@react-three/drei';
import { Bloom, EffectComposer } from '@react-three/postprocessing';
import { useGameStore } from '../game/store';
import './Intro.css';

const INTRO_KEY = 'metracing-intro-seen';
const DURATION = 6;

function IntroScene({ onDone }: { onDone: () => void }) {
  const textRef = useRef<any>(null);
  const spotRef = useRef<THREE.SpotLight | null>(null);
  const bloomRef = useRef<any>(null);
  const clock = useRef(0);
  const done = useRef(false);
  const target = useMemo(() => new THREE.Object3D(), []);

  useFrame((state, delta) => {
    clock.current += delta;
    const t = clock.current;
    if (spotRef.current) {
      const sweep = THREE.MathUtils.clamp((t - 1.5) / 2, 0, 1);
      spotRef.current.position.set(THREE.MathUtils.lerp(-16, 16, sweep), 4, 7);
      spotRef.current.intensity = t < 1.5 ? 0 : 250 + sweep * 250;
    }
    if (textRef.current) {
      const appear = THREE.MathUtils.clamp((t - 1.5) / 2, 0, 1);
      (textRef.current.material as THREE.MeshStandardMaterial).opacity = appear;
      const s = THREE.MathUtils.lerp(0.5, 1, appear);
      textRef.current.scale.set(s, s, s);
    }
    const camT = THREE.MathUtils.clamp((t - 3.5) / 1.5, 0, 1);
    state.camera.position.set(0, 1.2, THREE.MathUtils.lerp(13, 7.5, camT));
    state.camera.lookAt(0, 0.6, 0);
    const flash = t > 3.5 && t < 5 ? Math.sin(((t - 3.5) / 1.5) * Math.PI) : 0;
    const bloom = bloomRef.current;
    if (bloom) {
      const v = 0.5 + flash * 5;
      if (bloom.intensity && typeof bloom.intensity === 'object' && 'value' in bloom.intensity) bloom.intensity.value = v;
      else bloom.intensity = v;
    }
    if (t >= DURATION && !done.current) {
      done.current = true;
      onDone();
    }
  });

  return (
    <>
      <fog attach="fog" args={['#000000', 6, 22]} />
      <ambientLight intensity={0.06} />
      <directionalLight position={[4, 8, 5]} intensity={1.7} color="#ffb36b" />
      <primitive object={target} />
      <spotLight ref={spotRef} target={target} angle={0.55} penumbra={0.7} intensity={0} color="#ffffff" position={[-16, 4, 7]} />
      <Text ref={textRef} position={[0, 1.2, 0]} fontSize={1.35} anchorX="center" anchorY="middle" color="#f0eee7">
        MET
      </Text>
      <Text position={[0, 0.3, 0]} fontSize={0.3} anchorX="center" anchorY="middle" color="#fa6539" letterSpacing={0.12}>
        PRODUCTION / RACING DIVISION
      </Text>
      <group position={[0, -0.75, -1.2]} rotation={[0, -0.25, 0]}>
        <mesh castShadow receiveShadow>
          <boxGeometry args={[3.5, 0.75, 5.2]} />
          <meshPhysicalMaterial color="#d9462e" metalness={0.8} roughness={0.22} clearcoat={1} />
        </mesh>
        <mesh position={[0, 0.48, -0.35]}>
          <boxGeometry args={[2.45, 0.62, 2.15]} />
          <meshStandardMaterial color="#131b20" metalness={0.8} roughness={0.12} />
        </mesh>
        <mesh position={[0, -0.12, 2.28]}>
          <boxGeometry args={[2.9, 0.16, 0.24]} />
          <meshStandardMaterial color="#ff653c" emissive="#d53c20" emissiveIntensity={2.2} />
        </mesh>
      </group>
      <EffectComposer>
        <Bloom ref={bloomRef} intensity={0.5} luminanceThreshold={0.15} luminanceSmoothing={0.9} mipmapBlur />
      </EffectComposer>
    </>
  );
}

export default function Intro() {
  const setScreen = useGameStore((s) => s.setScreen);
  const [phase, setPhase] = useState<'scene' | 'title'>('scene');
  const finished = useRef(false);

  const finish = () => {
    if (finished.current) return;
    finished.current = true;
    try { sessionStorage.setItem(INTRO_KEY, '1'); } catch { /* yoksay */ }
    setScreen('menu');
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Enter' || e.code === 'Space') {
        e.preventDefault();
        finish();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  return (
    <div className="met-intro">
      <Canvas camera={{ position: [0, 1.2, 13], fov: 50 }} gl={{ antialias: true }}>
        <IntroScene onDone={() => setPhase('title')} />
      </Canvas>
      <div className="intro-vignette" />
      <header className="intro-header"><b>MET</b><span>PRODUCTION / RACING DIVISION</span><span className="intro-season">SEZON 01 / 2026</span></header>
      {phase === 'title' ? (
        <section className="intro-title">
          <p className="intro-eyebrow">GECE SENİN PİSTİN</p>
          <h1>MET <em>RACING</em></h1>
          <p className="intro-subtitle">ASFALTIN ÇAĞRISINA CEVAP VER.</p>
          <button className="intro-enter" onClick={finish}>GARAJA GİR <span>↗</span></button>
        </section>
      ) : <button className="intro-skip" onClick={finish}>ATLA <span>↗</span></button>}
      <footer className="intro-footer"><span>İSTANBUL / GECE ETABI</span><span>WASD / OK TUŞLARI</span></footer>
    </div>
  );
}
