"use client";

import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';

// BG1: Starfield background using Three.js PointsMaterial (lightweight, smooth)
export default function Bg1({ inline = false }) {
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
      if (inline) {
        const rect = container.getBoundingClientRect();
        renderer.setSize(rect.width, rect.height);
        camera.aspect = Math.max(1e-6, rect.width / Math.max(1, rect.height));
      } else {
        renderer.setSize(window.innerWidth, window.innerHeight);
        camera.aspect = window.innerWidth / window.innerHeight;
      }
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
        // push depth behind camera so no giant near stars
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

    // tighter sizes to avoid any big blue particle
    const near = makeStarLayer(1200, 1600, 0.9, 0x88e5ff, 0.95, -240, -140);
    const mid  = makeStarLayer(1800, 2000, 0.7, 0xffffff, 0.8,  -300, -200);
    const far  = makeStarLayer(2200, 2600, 0.5, 0xbad7ff, 0.6,  -360, -260);
    starsGroup.add(near.points);
    starsGroup.add(mid.points);
    starsGroup.add(far.points);

    // Sparkles (pulsing brighter stars)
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
    if (!inline) {
      window.addEventListener('mousemove', onMouseMove, { passive: true });
      window.addEventListener('touchmove', onTouchMove, { passive: true });
    } else {
      container.addEventListener('mousemove', onMouseMove, { passive: true });
      container.addEventListener('touchmove', onTouchMove, { passive: true });
    }

    let t = 0;
    const animate = () => {
      t += 0.005;
      // Drift
      starsGroup.rotation.y += 0.0008;
      starsGroup.rotation.x += 0.0004;
      // Ease towards pointer target
      starsGroup.rotation.y += (targetRotY - starsGroup.rotation.y) * 0.02;
      starsGroup.rotation.x += (targetRotX - starsGroup.rotation.x) * 0.02;
      // Sparkle pulse
      sparkles.material.size = 2.2 + Math.sin(t * 3.0) * 0.6;
      renderer.render(scene, camera);
    };
    renderer.setAnimationLoop(animate);

    let ro;
    if (inline) {
      ro = new ResizeObserver(setSize); ro.observe(container);
    } else {
      window.addEventListener('resize', setSize);
    }

    return () => {
      renderer.setAnimationLoop(null);
      if (inline) { try { ro && ro.disconnect(); } catch {} } else { window.removeEventListener('resize', setSize); }
      if (!inline) { window.removeEventListener('mousemove', onMouseMove); window.removeEventListener('touchmove', onTouchMove); }
      else { container.removeEventListener('mousemove', onMouseMove); container.removeEventListener('touchmove', onTouchMove); }
      [near, mid, far, sparkles].forEach(layer => {
        starsGroup.remove(layer.points);
        layer.geometry.dispose();
        layer.material.dispose();
      });
      scene.remove(starsGroup);
      renderer.dispose();
      try { container.removeChild(renderer.domElement); } catch {}
    };
  }, []);

  return (
    <div ref={containerRef} className={inline ? 'absolute inset-0 z-0 pointer-events-none' : 'fixed inset-0 z-0 pointer-events-none'} aria-hidden="true" />
  );
}

