import React, { useEffect, useRef } from 'react';
import AnimatedRobotR1 from '../components/AnimatedRobotR1.jsx';
import * as THREE from 'three';
const solLogo = '/solana-sol-logo.svg';
const trustLogo = '/Trustfunxyz.PNG';

// Inline Starfield Background Component
function NotFoundBackground() {
  const containerRef = useRef(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    // Scene setup
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(60, 1, 0.1, 1000);
    camera.position.z = 120;

    const renderer = new THREE.WebGLRenderer({ antialias: false, alpha: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    const setSize = () => {
      renderer.setSize(window.innerWidth, window.innerHeight);
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
    };
    setSize();
    renderer.setClearColor(0x000000, 1);
    container.appendChild(renderer.domElement);

    // Starfield layers
    const starsGroup = new THREE.Group();
    scene.add(starsGroup);

    const makeStarLayer = (count, spreadXY, size, colorHex, opacity, zMin, zMax) => {
      const geometry = new THREE.BufferGeometry();
      const positions = new Float32Array(count * 3);
      for (let i = 0; i < count; i++) {
        const ix = i * 3;
        positions[ix] = (Math.random() - 0.5) * spreadXY;
        positions[ix + 1] = (Math.random() - 0.5) * spreadXY;
        const z = zMin + Math.random() * (zMax - zMin);
        positions[ix + 2] = z;
      }
      geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      const material = new THREE.PointsMaterial({
        color: colorHex,
        size,
        transparent: true,
        opacity,
        depthWrite: false,
        sizeAttenuation: true
      });
      const points = new THREE.Points(geometry, material);
      return { geometry, material, points };
    };

    const near = makeStarLayer(1200, 1600, 0.9, 0x88e5ff, 0.95, -240, -140);
    const mid = makeStarLayer(1800, 2000, 0.7, 0xffffff, 0.8, -300, -200);
    const far = makeStarLayer(2200, 2600, 0.5, 0xbad7ff, 0.6, -360, -260);
    starsGroup.add(near.points);
    starsGroup.add(mid.points);
    starsGroup.add(far.points);

    const sparkles = makeStarLayer(160, 1600, 1.0, 0xa0ffff, 0.9, -220, -180);
    starsGroup.add(sparkles.points);

    // Pointer-driven parallax
    let targetRotX = 0;
    let targetRotY = 0;
    const onMouseMove = (e) => {
      const mouseX = (e.clientX / window.innerWidth) * 2 - 1;
      const mouseY = (e.clientY / window.innerHeight) * 2 - 1;
      targetRotY = mouseX * 0.15;
      targetRotX = mouseY * 0.1;
    };
    const onTouchMove = (e) => {
      const t = e.touches && e.touches[0];
      if (!t) return;
      const mouseX = (t.clientX / window.innerWidth) * 2 - 1;
      const mouseY = (t.clientY / window.innerHeight) * 2 - 1;
      targetRotY = mouseX * 0.15;
      targetRotX = mouseY * 0.1;
    };

    window.addEventListener('mousemove', onMouseMove, { passive: true });
    window.addEventListener('touchmove', onTouchMove, { passive: true });

    let t = 0;
    const animate = () => {
      t += 0.005;
      starsGroup.rotation.y += 0.0008;
      starsGroup.rotation.x += 0.0004;
      starsGroup.rotation.y += (targetRotY - starsGroup.rotation.y) * 0.02;
      starsGroup.rotation.x += (targetRotX - starsGroup.rotation.x) * 0.02;
      sparkles.material.size = 2.2 + Math.sin(t * 3.0) * 0.6;
      renderer.render(scene, camera);
    };
    renderer.setAnimationLoop(animate);

    window.addEventListener('resize', setSize);

    return () => {
      renderer.setAnimationLoop(null);
      window.removeEventListener('resize', setSize);
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('touchmove', onTouchMove);
      [near, mid, far, sparkles].forEach(layer => {
        starsGroup.remove(layer.points);
        layer.geometry.dispose();
        layer.material.dispose();
      });
      scene.remove(starsGroup);
      renderer.dispose();
      try { container.removeChild(renderer.domElement); } catch { }
    };
  }, []);

  return (
    <div ref={containerRef} className="fixed inset-0 z-0 pointer-events-none" aria-hidden="true" />
  );
}

export default function NotFound() {
  return (
    <div className="relative min-h-[calc(100vh-64px)]">
      {/* Background */}
      <NotFoundBackground />
      {/* Foreground content */}
      <div className="relative z-10 flex flex-col items-center justify-center pt-8">
        <div className="w-full max-w-5xl h-[320px] md:h-[380px]">
          <div className="w-full h-full flex items-center justify-center">
            <div className="w-[300px] md:w-[360px]">
              <AnimatedRobotR1 />
            </div>
          </div>
        </div>
        {/* Brand lockup: Solana x Trustfun (ensure both visible) */}
        <div className="mt-1 flex items-center justify-center gap-3 md:gap-4">
          <img src={solLogo} alt="Solana" className="h-6 md:h-8 drop-shadow" />
          <span className="text-white/80 text-base md:text-lg font-bold">x</span>
          <img src={trustLogo} alt="Trustfun" className="h-10 md:h-12 drop-shadow" />

        </div>
        <h1 className="mt-3 text-3xl md:text-4xl font-extrabold text-white">404 — Page not found</h1>
        <p className="mt-1 text-gray-300 text-sm md:text-base">Looks like we drifted off the route.</p>
        <div className="mt-4 flex gap-3">
          <a href="/" className="px-4 py-2 rounded-lg font-semibold bg-cyan-500/20 border border-cyan-400/40 text-cyan-200 hover:bg-cyan-500/30 text-sm">Go Home</a>
          <a href="/explorer" className="px-4 py-2 rounded-lg font-semibold bg-purple-500/20 border border-purple-400/40 text-purple-200 hover:bg-purple-500/30 text-sm">Explore Tokens</a>
        </div>
      </div>
    </div>
  );
}

