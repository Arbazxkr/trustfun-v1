import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import Link from 'next/link';

// L3 Theme Background - Pure Black with Gold Stars
function TermsConditionsBackground() {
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

export default function TermsConditions() {
  const tocItems = useMemo(
    () => [
      { id: 'about', label: '1. About Trustfun' },
      { id: 'eligibility', label: '2. Eligibility' },
      { id: 'wallet', label: '3. Wallet Connection' },
      { id: 'affiliation', label: '4. No Affiliation with Raydium' },
      { id: 'risks', label: '5. Risks' },
      { id: 'fees', label: '6. Fees' },
      { id: 'prohibited', label: '7. Prohibited Conduct' },
      { id: 'moderation', label: '8. Content Moderation' },
      { id: 'ip', label: '9. Intellectual Property' },
      { id: 'disclaimer', label: '10. Disclaimer' },
      { id: 'liability', label: '11. Limitation of Liability' },
      { id: 'indemnification', label: '12. Indemnification' },
      { id: 'termination', label: '13. Termination' },
      { id: 'governing', label: '14. Governing Law' },
      { id: 'contact', label: '15. Contact' },
      { id: 'changes', label: '16. Changes' },
    ],
    []
  );

  const renderSection = (id) => {
    switch (id) {
      case 'about':
        return (
          <section id="about" className="rounded-2xl border border-white/10 bg-[#0a0a0a] p-6 mb-6 hover:border-yellow-500/30 transition-colors">
            <h2 className="text-2xl font-semibold text-yellow-500 mb-3">1. About Trustfun</h2>
            <p className="mb-2">
              Trustfun.xyz ("Trustfun") is a non-custodial front-end interface that allows users to interact with on-chain smart contracts deployed on the Solana blockchain, including contracts developed and maintained by the Raydium protocol ("Raydium"). We do not control or operate the underlying blockchain or smart contracts. Your use of the Services is at your own risk.
            </p>
            <p className="mb-2">
              We do not provide brokerage, custody, investment, legal, or tax advice. All interactions with Trustfun are self-directed and at your discretion.
            </p>
            <p className="mb-2">
              Trustfun is operated under the laws of the British Virgin Islands. For specific information about the legal entity behind Trustfun, please contact us via the Telegram link listed in Section 15.
            </p>
          </section>
        );
      case 'eligibility':
        return (
          <section id="eligibility" className="rounded-2xl border border-white/10 bg-[#0a0a0a] p-6 mb-6 hover:border-yellow-500/30 transition-colors">
            <h2 className="text-2xl font-semibold text-yellow-500 mb-3">2. Eligibility</h2>
            <p className="mb-2">
              You must be at least 18 years old and have the legal capacity to enter into these Terms. You may not use the Services if you are located in, incorporated in, or a resident of any jurisdiction subject to sanctions or restrictions, or where your use would violate applicable law.
            </p>
          </section>
        );
      case 'wallet':
        return (
          <section id="wallet" className="rounded-2xl border border-white/10 bg-[#0a0a0a] p-6 mb-6 hover:border-yellow-500/30 transition-colors">
            <h2 className="text-2xl font-semibold text-yellow-500 mb-3">3. Wallet Connection</h2>
            <p className="mb-2">
              To use Trustfun, you must connect a third-party, non-custodial digital wallet ("Wallet"). We do not control your Wallet, and we cannot access, recover, or reverse transactions from your Wallet.
            </p>
          </section>
        );
      case 'affiliation':
        return (
          <section id="affiliation" className="rounded-2xl border border-white/10 bg-[#0a0a0a] p-6 mb-6 hover:border-yellow-500/30 transition-colors">
            <h2 className="text-2xl font-semibold text-yellow-500 mb-3">4. No Affiliation with Raydium</h2>
            <p className="mb-2">
              Trustfun operates independently and is not affiliated with, sponsored by, or endorsed by the Raydium protocol or its developers. While we use smart contracts maintained by Raydium, we do not represent them, and your use of Trustfun does not imply any relationship with Raydium.
            </p>
          </section>
        );
      case 'risks':
        return (
          <section id="risks" className="rounded-2xl border border-white/10 bg-[#0a0a0a] p-6 mb-6 hover:border-yellow-500/30 transition-colors">
            <h2 className="text-2xl font-semibold text-yellow-500 mb-3">5. Risks</h2>
            <p className="mb-2">Using Trustfun and interacting with digital assets carries inherent risks, including but not limited to:</p>
            <ul className="list-disc pl-6 mb-2 space-y-1">
              <li>Loss of digital assets due to user error, smart contract bugs, or malicious activity</li>
              <li>High volatility in asset value</li>
              <li>Regulatory uncertainty</li>
              <li>Permanent loss due to failed transactions</li>
            </ul>
            <p className="mb-2">
              You acknowledge and accept these risks. You are solely responsible for conducting your own due diligence and understanding the implications of your actions.
            </p>
          </section>
        );
      case 'fees':
        return (
          <section id="fees" className="rounded-2xl border border-white/10 bg-[#0a0a0a] p-6 mb-6 hover:border-yellow-500/30 transition-colors">
            <h2 className="text-2xl font-semibold text-yellow-500 mb-3">6. Fees</h2>
            <p className="mb-2">
              Trustfun may charge fees for certain transactions, which will be transparently displayed before confirmation. Additional network (blockchain) fees may apply. We reserve the right to modify our fee structure at any time.
            </p>
          </section>
        );
      case 'prohibited':
        return (
          <section id="prohibited" className="rounded-2xl border border-white/10 bg-[#0a0a0a] p-6 mb-6 hover:border-yellow-500/30 transition-colors">
            <h2 className="text-2xl font-semibold text-yellow-500 mb-3">7. Prohibited Conduct</h2>
            <p className="mb-2">You agree not to:</p>
            <ul className="list-disc pl-6 mb-2 space-y-1">
              <li>Use the Services for unlawful purposes</li>
              <li>Violate applicable laws or regulations</li>
              <li>Attempt to exploit, reverse-engineer, or harm the interface or underlying smart contracts</li>
              <li>Engage in market manipulation, fraud, or abusive behavior</li>
              <li>Use Trustfun in a jurisdiction where it is prohibited</li>
            </ul>
          </section>
        );
      case 'moderation':
        return (
          <section id="moderation" className="rounded-2xl border border-white/10 bg-[#0a0a0a] p-6 mb-6 hover:border-yellow-500/30 transition-colors">
            <h2 className="text-2xl font-semibold text-yellow-500 mb-3">8. Content Moderation Standards</h2>
            <p className="mb-2">
              The following moderation standards apply solely to content submitted to or displayed on the Trustfun mobile application (the "App") or platform. For avoidance of doubt, these standards do not apply to third-party infrastructure.
            </p>

            <h3 className="text-lg font-semibold text-yellow-400 mt-4 mb-2">1. Content Quality and Accuracy</h3>
            <p className="mb-2">
              All content submitted must be factually correct, reasonably well-researched, and verifiable. Submissions must be free from spelling, grammatical, or formatting errors. Where applicable, appropriate sources must be cited.
            </p>

            <h3 className="text-lg font-semibold text-yellow-400 mt-4 mb-2">2. Content Standards and Safety</h3>
            <p className="mb-2">
              Content containing hate speech, discriminatory language, slurs, harassment, explicit sexual material, or material that promotes violence, abuse, or unlawful conduct is strictly prohibited. Content designed to mislead, defraud, or cause harm will not be approved.
            </p>

            <h3 className="text-lg font-semibold text-yellow-400 mt-4 mb-2">3. Legal and Compliance Review</h3>
            <p className="mb-2">
              All content must comply with applicable laws, regulations, and industry standards, including copyright and trademark requirements. Users represent that they have secured all rights necessary for the content they submit.
            </p>

            <h3 className="text-lg font-semibold text-yellow-400 mt-4 mb-2">4. Eligibility of Digital Assets</h3>
            <p className="mb-2">
              Any coin, token, or digital asset submitted for inclusion must demonstrate organic activity and meet minimum requirements, including:
            </p>
            <ul className="list-disc pl-6 mb-2 space-y-1">
              <li>Documented organic trading volume;</li>
              <li>A verifiable number of unique holders; and</li>
              <li>A market capitalization threshold determined at Trustfun's sole discretion.</li>
            </ul>
            <p className="mb-2">Trustfun reserves the right to deny or remove any asset that does not satisfy these requirements.</p>

            <h3 className="text-lg font-semibold text-yellow-400 mt-4 mb-2">5. Moderation Workflow</h3>
            <p className="mb-2">
              <b>Review Method:</b> Content is manually reviewed by Trustfun staff prior to publication.
              <br />
              <b>Decision Criteria:</b> If a submission violates any standards, it will be rejected.
            </p>

            <h3 className="text-lg font-semibold text-yellow-400 mt-4 mb-2">6. Timing of Moderation</h3>
            <p className="mb-2">
              <b>Pre-Publication Review:</b> Every submission is reviewed and either approved or rejected before being made public.
              <br />
              <b>Post-Publication Monitoring:</b> Trustfun does not actively monitor all content after publication, although we reserve the right to remove it.
            </p>

            <h3 className="text-lg font-semibold text-yellow-400 mt-4 mb-2">7. User Reporting and Escalation</h3>
            <p className="mb-2">
              <b>Reporting Mechanism:</b> Users may report inappropriate content by contacting our team via <a href="https://t.me/Trustfunxyz" target="_blank" rel="noopener noreferrer" className="text-yellow-400 underline">Telegram Support</a>.
              <br />
              <b>Process:</b> Upon receipt of a report, Trustfun will review the flagged content.
              <br />
              <b>Resolution:</b> Reports will be evaluated by human reviewers at Trustfun's sole discretion.
            </p>

            <h3 className="text-lg font-semibold text-yellow-400 mt-4 mb-2">8. Enforcement</h3>
            <p className="mb-2">
              Trustfun may, in its sole discretion, reject, restrict, or remove content that violates these standards. Violations may result in suspension or termination of access.
            </p>
          </section>
        );
      case 'ip':
        return (
          <section id="ip" className="rounded-2xl border border-white/10 bg-[#0a0a0a] p-6 mb-6 hover:border-yellow-500/30 transition-colors">
            <h2 className="text-2xl font-semibold text-yellow-500 mb-3">9. Intellectual Property</h2>
            <p className="mb-2">
              Trustfun and its original content (excluding open-source components) are owned by or licensed to us. You may not copy, modify, or reuse our branding, interface, or materials without our prior written consent.
            </p>
          </section>
        );
      case 'disclaimer':
        return (
          <section id="disclaimer" className="rounded-2xl border border-white/10 bg-[#0a0a0a] p-6 mb-6 hover:border-yellow-500/30 transition-colors">
            <h2 className="text-2xl font-semibold text-yellow-500 mb-3">10. Disclaimer</h2>
            <p className="mb-2">
              The Services are provided "as is" and "as available" without warranties of any kind. We disclaim all implied warranties including merchantability, fitness for a particular purpose, and non-infringement.
            </p>
          </section>
        );
      case 'liability':
        return (
          <section id="liability" className="rounded-2xl border border-white/10 bg-[#0a0a0a] p-6 mb-6 hover:border-yellow-500/30 transition-colors">
            <h2 className="text-2xl font-semibold text-yellow-500 mb-3">11. Limitation of Liability</h2>
            <p className="mb-2">
              To the maximum extent permitted by law, we shall not be liable for any indirect, incidental, consequential, or punitive damages arising from or related to your use of the Services.
            </p>
          </section>
        );
      case 'indemnification':
        return (
          <section id="indemnification" className="rounded-2xl border border-white/10 bg-[#0a0a0a] p-6 mb-6 hover:border-yellow-500/30 transition-colors">
            <h2 className="text-2xl font-semibold text-yellow-500 mb-3">12. Indemnification</h2>
            <p className="mb-2">
              You agree to indemnify and hold harmless Trustfun, its operators, developers, affiliates, and service providers from any claims, damages, losses, or expenses arising from your use of the Services.
            </p>
          </section>
        );
      case 'termination':
        return (
          <section id="termination" className="rounded-2xl border border-white/10 bg-[#0a0a0a] p-6 mb-6 hover:border-yellow-500/30 transition-colors">
            <h2 className="text-2xl font-semibold text-yellow-500 mb-3">13. Termination</h2>
            <p className="mb-2">
              We may terminate or suspend your access to the Services at any time, with or without notice, for any reason. These Terms survive termination.
            </p>
          </section>
        );
      case 'governing':
        return (
          <section id="governing" className="rounded-2xl border border-white/10 bg-[#0a0a0a] p-6 mb-6 hover:border-yellow-500/30 transition-colors">
            <h2 className="text-2xl font-semibold text-yellow-500 mb-3">14. Governing Law & Dispute Resolution</h2>
            <p className="mb-2">
              These Terms shall be governed by the laws of the British Virgin Islands. You agree to resolve any disputes through binding arbitration.
            </p>
          </section>
        );
      case 'contact':
        return (
          <section id="contact" className="rounded-2xl border border-white/10 bg-[#0a0a0a] p-6 mb-6 hover:border-yellow-500/30 transition-colors">
            <h2 className="text-2xl font-semibold text-yellow-500 mb-3">15. Contact</h2>
            <p className="mb-2">
              For questions or support, please contact: {' '}
              <a href="https://t.me/Trustfunxyz" target="_blank" rel="noopener noreferrer" className="text-yellow-400 underline">
                Telegram Support
              </a>
            </p>
            <p className="mb-2">
              Official updates will be posted on X ({' '}
              <a href="https://x.com/Trustfun_xyz" target="_blank" rel="noopener noreferrer" className="text-yellow-400 underline">
                @Trustfun_xyz
              </a>
              )
            </p>
          </section>
        );
      case 'changes':
        return (
          <section id="changes" className="rounded-2xl border border-white/10 bg-[#0a0a0a] p-6 mb-6 hover:border-yellow-500/30 transition-colors">
            <h2 className="text-2xl font-semibold text-yellow-500 mb-3">16. Changes to Terms</h2>
            <p className="mb-2">
              We may update these Terms at any time. If we do, the "Last Updated" date at the top will be changed. Continued use of the Services after such updates constitutes acceptance.
            </p>
            <p className="mt-4 text-sm text-gray-400">
              Trustfun is a front-end interface only. All interactions are conducted via public blockchain infrastructure. Please use responsibly and at your own risk.
            </p>
          </section>
        );
      default:
        return null;
    }
  };

  return (
    <div className="min-h-screen text-white relative">
      <TermsConditionsBackground />
      <div className="relative z-10">
        <div id="top" className="relative overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-r from-yellow-500/10 via-amber-500/10 to-transparent blur-3xl" />
          <div className="max-w-7xl mx-auto px-4 pt-14 pb-10 relative">
            <div className="flex items-center gap-3 mb-3">
              <span className="text-xs text-gray-400">Last Updated: 2025-09-30</span>
            </div>
            <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-yellow-300 via-amber-200 to-yellow-500">
              Legal Terms and Conditions
            </h1>
            <p className="mt-2 max-w-2xl text-gray-300">
              Legal Terms and Conditions for Using Trustfun.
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