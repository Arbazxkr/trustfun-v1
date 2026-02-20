import React, { useMemo } from 'react';
import { Canvas } from '@react-three/fiber';
import { Points, PointMaterial } from '@react-three/drei';

function Particles() {
  const positions = useMemo(() => {
    const arr = new Float32Array(3000);
    for (let i = 0; i < arr.length; i += 3) {
      arr[i + 0] = (Math.random() - 0.5) * 8; // x
      arr[i + 1] = Math.random() * 4; // y
      arr[i + 2] = (Math.random() - 0.5) * 6; // z
    }
    return arr;
  }, []);
  return (
    <Points positions={positions} frustumCulled>
      <PointMaterial transparent color="#00f0ff" size={0.02} sizeAttenuation depthWrite={false} opacity={0.6} />
    </Points>
  );
}

export default function HologramShare() {
  return (
    <div className="absolute inset-0 pointer-events-none select-none">
      <Canvas camera={{ position: [0, 1.2, 4], fov: 55 }} dpr={[1, 2]}>
        {/* base plane */}
        <mesh rotation={[-Math.PI / 2.4, 0, 0]} position={[0, -0.5, 0]}>
          <planeGeometry args={[8, 6, 32, 32]} />
          <meshBasicMaterial color="#061018" wireframe opacity={0.4} transparent />
        </mesh>
        <Particles />
        <ambientLight intensity={0.6} />
      </Canvas>
      {/* scanline + glow overlay */}
      <div className="absolute inset-0"
           style={{
             background: 'radial-gradient(60% 40% at 50% 10%, rgba(0,255,200,0.12), rgba(0,0,0,0))',
             mixBlendMode: 'screen'
           }}
      />
      <div className="absolute inset-0" style={{
        backgroundImage: 'linear-gradient(rgba(0,255,200,0.08) 1px, transparent 1px)',
        backgroundSize: '100% 3px',
        opacity: 0.4
      }} />
    </div>
  );
}

