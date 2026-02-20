import React, { Suspense, useMemo, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Sparkles } from '@react-three/drei';
import * as THREE from 'three';
const TrustfunTex = '/solplanet.PNG';
const birdTex = '/dynamite_bird.PNG';

function OrbitRibbon({ radius = 2.2, hue = 0.55, speed = 0.8, phase = 0 }) {
  const ref = useRef();
  const mat = useMemo(() => new THREE.LineBasicMaterial({ color: new THREE.Color().setHSL(hue, 1, 0.6), transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending }), [hue]);
  const points = useMemo(() => {
    const pts = [];
    for (let i = 0; i <= 360; i++) {
      const a = (i / 180) * Math.PI + phase;
      const x = Math.cos(a) * radius;
      const y = Math.sin(a * 1.0) * radius * 0.35;
      pts.push(new THREE.Vector3(x, y, -1.4));
    }
    return new THREE.BufferGeometry().setFromPoints(pts);
  }, [radius, phase]);
  useFrame((_, dt) => { if (ref.current) ref.current.rotation.z += dt * speed * 0.1; });
  return <line ref={ref} geometry={points} material={mat} />;
}

function BeltLogos() {
  const map = useMemo(() => new THREE.TextureLoader().load(TrustfunTex), []);
  const radius = 1.15; // shrink to align with inner orbit
  const count = 18;
  return (
    <group rotation={[Math.PI / 2.2, 0, 0]} position={[0, 0, -1.4]}>
      {Array.from({ length: count }).map((_, i) => {
        const a = (i / count) * Math.PI * 2;
        const x = Math.cos(a) * (radius + 0.05);
        const z = Math.sin(a) * (radius + 0.05);
        const r = Math.atan2(z, x);
        return (
          <mesh key={i} position={[x, 0, z]} rotation={[0, -r, 0]}>
            <planeGeometry args={[0.16, 0.16]} />
            <meshBasicMaterial map={map} transparent depthWrite={false} />
          </mesh>
        );
      })}
    </group>
  );
}

function Planet({ texture, position = [0, 0, -1.4], scale = 1.0 }) {
  const map = useMemo(() => new THREE.TextureLoader().load(texture), [texture]);
  const ref = useRef();
  // Spin in place around the view axis (z), not yaw rotation
  useFrame((_, dt) => { if (ref.current) ref.current.rotation.z += dt * 0.25; });
  return (
    <mesh ref={ref} position={position}>
      <sphereGeometry args={[scale, 48, 48]} />
      <meshStandardMaterial map={map} roughness={0.85} metalness={0.15} />
    </mesh>
  );
}

function Scene() {
  return (
    <>
      <color attach="background" args={[0x000000]} />
      <ambientLight intensity={0.6} />
      <directionalLight position={[3, 5, 4]} intensity={0.8} />
      <BeltLogos />
      {/* Reorder so the first (innermost visual orbit) is at ~1.5 radius */}
      <OrbitRibbon radius={1.5} hue={0.65} speed={1.2} phase={1.1} />
      <OrbitRibbon radius={2.1} hue={0.55} speed={0.9} />
      <OrbitRibbon radius={2.6} hue={0.8} speed={-0.7} phase={0.6} />
      <mesh position={[2.4, 0.0, -2.8]}>
        <planeGeometry args={[1.0, 1.0]} />
        <meshBasicMaterial map={new THREE.TextureLoader().load(birdTex)} transparent depthWrite={false} />
      </mesh>
      <Sparkles count={140} scale={[16, 12, 16]} size={2} speed={0.3} color={'#86fff8'} />
    </>
  );
}

export default function Bg9() {
  return (
    <div className="fixed inset-0 z-0" aria-hidden="true">
      <Canvas dpr={[1, 2]} camera={{ position: [0, 0, 5.5], fov: 60 }}>
        <Suspense fallback={null}>
          <Scene />
        </Suspense>
      </Canvas>
    </div>
  );
}

