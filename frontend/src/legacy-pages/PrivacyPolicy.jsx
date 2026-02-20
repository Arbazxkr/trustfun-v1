import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import Link from 'next/link';

// L3 Theme Background - Pure Black with Gold Stars
function PrivacyPolicyBackground() {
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
    renderer.setClearColor(0x000000, 1); // Pure Black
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

    // Gold/Yellow/Amber Stars for L3 Theme
    const near = makeStarLayer(1200, 1600, 0.9, 0xFDE047, 0.95, -240, -140);
    const mid = makeStarLayer(1800, 2000, 0.7, 0xffffff, 0.8, -300, -200);
    const far = makeStarLayer(2200, 2600, 0.5, 0xFCD34D, 0.6, -360, -260);
    starsGroup.add(near.points);
    starsGroup.add(mid.points);
    starsGroup.add(far.points);

    const sparkles = makeStarLayer(160, 1600, 1.0, 0xEAB308, 0.9, -220, -180);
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
    const animationLoop = renderer.setAnimationLoop(animate);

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

export default function PrivacyPolicy() {
  const tocItems = useMemo(
    () => [
      { id: 'collection', label: '1. Information We Collect' },
      { id: 'usage', label: '2. Use of Information' },
      { id: 'sharing', label: '3. Sharing of Information' },
      { id: 'cookies', label: '4. Cookies & Tracking' },
      { id: 'analytics', label: '5. Analytics' },
      { id: 'legal', label: '6. Legal Basis' },
      { id: 'retention', label: '7. Data Retention' },
      { id: 'security', label: '8. Data Security' },
      { id: 'blockchain', label: '9. Blockchain Transparency' },
      { id: 'age', label: '10. Age Restrictions' },
      { id: 'rights', label: '11. Your Rights' },
      { id: 'international', label: '12. International Users' },
      { id: 'links', label: '13. Third-Party Links' },
      { id: 'changes', label: '14. Changes to This Policy' },
    ],
    []
  );

  const renderSection = (id) => {
    switch (id) {
      case 'collection':
        return (
          <section id="collection" className="rounded-2xl border border-white/10 bg-[#0a0a0a] p-6 mb-6 hover:border-yellow-500/30 transition-colors">
            <h2 className="text-2xl font-semibold text-yellow-500 mb-3">1. Information We Collect</h2>
            <p className="mb-2">We collect the following information:</p>
            <ul className="list-disc pl-6 mb-2 space-y-1">
              <li><b>Wallet Information:</b> Public blockchain wallet addresses.</li>
              <li><b>Usage Data:</b> IP address, device info, browser type, operating system, pages visited, time spent, and referral sources.</li>
              <li><b>Communication Data:</b> Information you provide when you contact us.</li>
            </ul>
            <p className="mb-2">We do not collect sensitive personal information unless voluntarily provided.</p>
          </section>
        );
      case 'usage':
        return (
          <section id="usage" className="rounded-2xl border border-white/10 bg-[#0a0a0a] p-6 mb-6 hover:border-yellow-500/30 transition-colors">
            <h2 className="text-2xl font-semibold text-yellow-500 mb-3">2. Use of Information</h2>
            <p className="mb-2">We use your data to:</p>
            <ul className="list-disc pl-6 mb-2 space-y-1">
              <li>Provide and operate the Platform</li>
              <li>Improve our features and user experience</li>
              <li>Communicate with you</li>
              <li>Comply with legal obligations</li>
              <li>Detect and prevent fraud or malicious activity</li>
            </ul>
          </section>
        );
      case 'sharing':
        return (
          <section id="sharing" className="rounded-2xl border border-white/10 bg-[#0a0a0a] p-6 mb-6 hover:border-yellow-500/30 transition-colors">
            <h2 className="text-2xl font-semibold text-yellow-500 mb-3">3. Sharing of Information</h2>
            <p className="mb-2">We do not sell your personal data. We may share your data:</p>
            <ul className="list-disc pl-6 mb-2 space-y-1">
              <li>With service providers assisting with the Platform</li>
              <li>To comply with legal obligations</li>
              <li>In the event of a corporate transaction (e.g. merger, acquisition)</li>
              <li>With your consent or at your direction</li>
            </ul>
          </section>
        );
      case 'cookies':
        return (
          <section id="cookies" className="rounded-2xl border border-white/10 bg-[#0a0a0a] p-6 mb-6 hover:border-yellow-500/30 transition-colors">
            <h2 className="text-2xl font-semibold text-yellow-500 mb-3">4. Cookies & Tracking</h2>
            <p className="mb-2">We use cookies and similar technologies to:</p>
            <ul className="list-disc pl-6 mb-2 space-y-1">
              <li>Authenticate users</li>
              <li>Track site usage</li>
              <li>Enhance performance</li>
            </ul>
            <p className="mb-2">You can control cookies through your browser settings. Blocking cookies may limit functionality.</p>
          </section>
        );
      case 'analytics':
        return (
          <section id="analytics" className="rounded-2xl border border-white/10 bg-[#0a0a0a] p-6 mb-6 hover:border-yellow-500/30 transition-colors">
            <h2 className="text-2xl font-semibold text-yellow-500 mb-3">5. Analytics</h2>
            <p className="mb-2">
              We may use analytics services (e.g. Google Analytics) to understand how users interact with our Platform. These services use cookies and collect data in aggregate form.
            </p>
          </section>
        );
      case 'legal':
        return (
          <section id="legal" className="rounded-2xl border border-white/10 bg-[#0a0a0a] p-6 mb-6 hover:border-yellow-500/30 transition-colors">
            <h2 className="text-2xl font-semibold text-yellow-500 mb-3">6. Legal Basis</h2>
            <p className="mb-2">We process data based on:</p>
            <ul className="list-disc pl-6 mb-2 space-y-1">
              <li>Your consent</li>
              <li>The need to perform a contract</li>
              <li>Compliance with legal obligations</li>
              <li>Legitimate interests in operating Trustfun</li>
            </ul>
          </section>
        );
      case 'retention':
        return (
          <section id="retention" className="rounded-2xl border border-white/10 bg-[#0a0a0a] p-6 mb-6 hover:border-yellow-500/30 transition-colors">
            <h2 className="text-2xl font-semibold text-yellow-500 mb-3">7. Data Retention</h2>
            <p className="mb-2">We retain your data as long as necessary to:</p>
            <ul className="list-disc pl-6 mb-2 space-y-1">
              <li>Provide the Services</li>
              <li>Fulfill legal requirements</li>
              <li>Improve our services</li>
            </ul>
            <p className="mb-2">Blockchain data is immutable and cannot be erased.</p>
          </section>
        );
      case 'security':
        return (
          <section id="security" className="rounded-2xl border border-white/10 bg-[#0a0a0a] p-6 mb-6 hover:border-yellow-500/30 transition-colors">
            <h2 className="text-2xl font-semibold text-yellow-500 mb-3">8. Data Security</h2>
            <p className="mb-2">
              We implement reasonable safeguards to protect your information. However, no system is completely secure. Users are responsible for securing their wallets and private keys.
            </p>
          </section>
        );
      case 'blockchain':
        return (
          <section id="blockchain" className="rounded-2xl border border-white/10 bg-[#0a0a0a] p-6 mb-6 hover:border-yellow-500/30 transition-colors">
            <h2 className="text-2xl font-semibold text-yellow-500 mb-3">9. Blockchain Transparency</h2>
            <p className="mb-2">
              Transactions on public blockchains like Solana are transparent and permanently recorded. This includes wallet addresses and on-chain activity. Blockchain data is not subject to deletion under this Privacy Policy.
            </p>
          </section>
        );
      case 'age':
        return (
          <section id="age" className="rounded-2xl border border-white/10 bg-[#0a0a0a] p-6 mb-6 hover:border-yellow-500/30 transition-colors">
            <h2 className="text-2xl font-semibold text-yellow-500 mb-3">10. Age Restrictions</h2>
            <p className="mb-2">
              Trustfun is not intended for individuals under the age of 18. If you believe a child has provided us with personal data, please contact us.
            </p>
          </section>
        );
      case 'rights':
        return (
          <section id="rights" className="rounded-2xl border border-white/10 bg-[#0a0a0a] p-6 mb-6 hover:border-yellow-500/30 transition-colors">
            <h2 className="text-2xl font-semibold text-yellow-500 mb-3">11. Your Rights</h2>
            <p className="mb-2">Depending on your location, you may have the right to:</p>
            <ul className="list-disc pl-6 mb-2 space-y-1">
              <li>Access your personal data</li>
              <li>Correct or update it</li>
              <li>Request deletion (where applicable)</li>
              <li>Object to processing</li>
              <li>Withdraw consent</li>
            </ul>
            <p className="mb-2">
              To exercise your rights, please contact{' '}
              <a href="https://t.me/Trustfunxyz" target="_blank" rel="noopener noreferrer" className="text-yellow-400 underline">
                Telegram Support
              </a>
              {' '}with sufficient information to verify your identity.
            </p>
          </section>
        );
      case 'international':
        return (
          <section id="international" className="rounded-2xl border border-white/10 bg-[#0a0a0a] p-6 mb-6 hover:border-yellow-500/30 transition-colors">
            <h2 className="text-2xl font-semibold text-yellow-500 mb-3">12. International Users</h2>
            <p className="mb-2">
              By using the Platform, you acknowledge that your information may be transferred and processed outside of your jurisdiction.
            </p>
          </section>
        );
      case 'links':
        return (
          <section id="links" className="rounded-2xl border border-white/10 bg-[#0a0a0a] p-6 mb-6 hover:border-yellow-500/30 transition-colors">
            <h2 className="text-2xl font-semibold text-yellow-500 mb-3">13. Third-Party Links</h2>
            <p className="mb-2">
              Our Platform may link to third-party sites. We are not responsible for their practices. Review their privacy policies separately.
            </p>
          </section>
        );
      case 'changes':
        return (
          <section id="changes" className="rounded-2xl border border-white/10 bg-[#0a0a0a] p-6 mb-6 hover:border-yellow-500/30 transition-colors">
            <h2 className="text-2xl font-semibold text-yellow-500 mb-3">14. Changes to This Policy</h2>
            <p className="mb-2">
              We may update this Privacy Policy. The latest version will be posted on our site with an updated date.
            </p>
          </section>
        );
      default:
        return null;
    }
  };

  return (
    <div className="min-h-screen text-white relative">
      <PrivacyPolicyBackground />
      <div className="relative z-10">
        <div id="top" className="relative overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-r from-yellow-500/10 via-amber-500/10 to-transparent blur-3xl" />
          <div className="max-w-7xl mx-auto px-4 pt-14 pb-10 relative">
            <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-yellow-300 via-amber-200 to-yellow-500">
              Privacy Policy
            </h1>
            <p className="mt-2 max-w-2xl text-gray-300">
              This Privacy Policy explains how Trustfun ("Trustfun", "we", "our", or "us") collects, uses, discloses, and protects your information when you use our website and services (collectively, the "Platform").
            </p>
            <p className="mt-2 max-w-2xl text-gray-400 text-sm">
              By using Trustfun, you agree to the collection and use of your information in accordance with this Privacy Policy. If you do not agree, please do not use our services.
            </p>
          </div>
        </div>

        <div className="max-w-7xl mx-auto px-4 pb-12 grid grid-cols-1 md:grid-cols-12 gap-8">
          <div className="col-span-full">
            {tocItems.map((item) => (
              <React.Fragment key={item.id}>{renderSection(item.id)}</React.Fragment>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}