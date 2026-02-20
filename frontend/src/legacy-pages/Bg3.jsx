import React, { Suspense, useEffect, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Sparkles, useTexture } from '@react-three/drei';
const logoGif = '/logo.gif';
import * as THREE from 'three';
import gsap from 'gsap';

function TrustfunSprite() {
  const meshRef = useRef();
  const [hovered, setHovered] = useState(false);
  // Use animated GIF as texture instead of PNG
  const tex = useTexture(logoGif);

  useEffect(() => {
    if (!tex) return;
    tex.anisotropy = 8;
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
  }, [tex]);

  // Idle hover + gentle sway
  useEffect(() => {
    if (!meshRef.current) return;
    const tl = gsap.timeline({ repeat: -1, yoyo: true, defaults: { ease: 'sine.inOut' } });
    tl.to(meshRef.current.position, { y: 0.35, duration: 2.2 }, 0)
      .to(meshRef.current.rotation, { z: 0.08, duration: 2.2 }, 0);
    return () => tl.kill();
  }, []);

  // Pointer parallax
  useFrame(({ pointer }) => {
    if (!meshRef.current) return;
    meshRef.current.rotation.x = THREE.MathUtils.lerp(meshRef.current.rotation.x, -pointer.y * 0.18, 0.06);
    meshRef.current.rotation.y = THREE.MathUtils.lerp(meshRef.current.rotation.y, pointer.x * 0.25, 0.06);
  });

  // Scroll depth drift
  useFrame(() => {
    if (!meshRef.current) return;
    const denom = Math.max(1, document.body.scrollHeight - window.innerHeight);
    const scrollY = (window.scrollY || 0) / denom;
    const targetZ = THREE.MathUtils.mapLinear(scrollY, 0, 1, 0, -0.6);
    meshRef.current.position.z = THREE.MathUtils.lerp(meshRef.current.position.z, targetZ, 0.06);
  });

  // Hover/click interactions
  const handleOver = () => {
    setHovered(true);
    if (!meshRef.current) return;
    gsap.to(meshRef.current.scale, { x: 1.08, y: 1.08, duration: 0.25, ease: 'sine.out' });
  };
  const handleOut = () => {
    setHovered(false);
    if (!meshRef.current) return;
    gsap.to(meshRef.current.scale, { x: 1, y: 1, duration: 0.25, ease: 'sine.out' });
  };
  const handleClick = () => {
    if (!meshRef.current) return;
    const m = meshRef.current;
    // Quick pop + tiny shake
    gsap.timeline()
      .to(m.scale, { x: 1.15, y: 1.15, duration: 0.12, ease: 'power2.out' })
      .to(m.rotation, { z: 0.09, duration: 0.06, yoyo: true, repeat: 3, ease: 'sine.inOut' }, '<')
      .to(m.scale, { x: 1.06, y: 1.06, duration: 0.12, ease: 'power2.inOut' })
      .to(m.scale, { x: hovered ? 1.08 : 1, y: hovered ? 1.08 : 1, duration: 0.12, ease: 'power2.out' });
  };

  // Keep it square; plane size tuned for hero backdrop
  return (
    <mesh
      ref={meshRef}
      position={[0, 0, 0]}
      onPointerOver={handleOver}
      onPointerOut={handleOut}
      onClick={handleClick}
    >
      <planeGeometry args={[3, 3]} />
      <meshStandardMaterial map={tex} transparent alphaTest={0.02} side={THREE.DoubleSide} />
    </mesh>
  );
}

function Scene() {
  return (
    <>
      <color attach="background" args={[0x000000]} />
      <ambientLight intensity={0.6} />
      <directionalLight position={[3, 5, 3]} intensity={0.6} />
      <Sparkles count={90} scale={[12, 8, 12]} size={1.4} speed={0.35} color={'#86fff8'} />
    </>
  );
}

// Use DOM <img> overlay so the GIF animates (WebGL textures freeze GIFs)
function GifMascotOverlay() {
  const ref = useRef(null);
  const [hovered, setHovered] = useState(false);

  // Keep centered; no cursor parallax
  useEffect(() => { }, []);

  const pop = () => {
    const el = ref.current;
    if (!el) return;
    gsap.timeline()
      .to(el, { scale: 1.08, duration: 0.12, ease: 'power2.out' })
      .to(el, { rotation: '+=2', yoyo: true, repeat: 3, duration: 0.06, ease: 'sine.inOut' }, '<')
      .to(el, { scale: hovered ? 1.04 : 1, duration: 0.12, ease: 'power2.inOut' });
  };

  return (
    <img
      ref={ref}
      src={logoGif}
      alt="Trustfun Mascot"
      style={{ position: 'fixed', top: '50%', left: '50%', transform: 'translate(-50%, -50%)', width: 'min(38vmin, 360px)', height: 'auto', zIndex: 1, pointerEvents: 'auto', userSelect: 'none', opacity: 0.4 }}
      onMouseEnter={() => { setHovered(true); gsap.to(ref.current, { scale: 1.04, duration: 0.2 }); }}
      onMouseLeave={() => { setHovered(false); gsap.to(ref.current, { scale: 1, duration: 0.2 }); }}
      onClick={pop}
    />
  );
}

export default function Bg3() {
  return (
    <div className="fixed inset-0 z-0 pointer-events-none" aria-hidden="true" style={{ cursor: 'default' }}>
      <Canvas dpr={[1, 2]} camera={{ position: [0, 0, 6], fov: 55 }}>
        <Suspense fallback={null}>
          <Scene />
        </Suspense>
      </Canvas>
      <GifMascotOverlay />
    </div>
  );
}

