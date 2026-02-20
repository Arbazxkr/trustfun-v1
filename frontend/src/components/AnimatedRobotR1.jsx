"use client";

import React, { useState } from 'react';
const TrustfunLogo = '/logo.gif';

/**
 * AnimatedRobotR1: Layered SVG with CSS-driven animations.
 * - Float + head bob
 * - Torso breathing
 * - Right arm waving (friendly wave)
 * - Eye glow + blink
 * Transparent background; designed to match the provided reference styling.
 */
export default function AnimatedRobotR1({ className = '', hideSign = false }) {
  const [parallax, setParallax] = useState({ x: 0, y: 0 });
  const onMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const mx = (e.clientX - rect.left) / rect.width - 0.5;
    const my = (e.clientY - rect.top) / rect.height - 0.5;
    setParallax({ x: mx, y: my });
  };
  const pox = Math.max(-5, Math.min(5, parallax.x * 10));
  const poy = Math.max(-3, Math.min(3, parallax.y * 8));
  return (
    <div className={`relative ${className}`} onMouseMove={onMove}>
      <style>{`
        @keyframes r1-float { 0%,100%{ transform: translateY(0) } 50%{ transform: translateY(-10px) } }
        @keyframes r1-bob { 0%,100%{ transform: translateY(0) rotate(0.2deg) } 50%{ transform: translateY(-2px) rotate(-0.2deg) } }
        @keyframes r1-breathe { 0%,100%{ transform: scale(1) } 50%{ transform: scale(1.02) } }
        @keyframes r1-wave { 0%,100%{ transform: rotate(10deg) } 50%{ transform: rotate(-12deg) } }
        @keyframes r1-hold { 0%,100%{ transform: rotate(4deg) } 50%{ transform: rotate(-3deg) } }
        @keyframes r1-glow { 0%,100%{ opacity: 0.9 } 50%{ opacity: 0.55 } }
        @keyframes blink { 0%, 92%, 100% { transform: scaleY(1) } 95% { transform: scaleY(0.1) } }
        @keyframes r1-shadow { 0%,100%{ transform: translateX(-50%) scaleX(1); opacity: 0.25 } 50%{ transform: translateX(-50%) scaleX(0.8); opacity: 0.18 } }
      `}</style>

      {/* soft shadow */}
      <div className="absolute left-1/2 -bottom-2 h-3 w-40 bg-black rounded-full blur-md"
        style={{ transform: 'translateX(-50%)', animation: 'r1-shadow 3.8s ease-in-out infinite' }} />

      <svg viewBox="0 0 800 900" width="100%" height="100%"
        className="drop-shadow-[0_0_24px_rgba(147,197,253,0.22)]"
        style={{ animation: 'r1-float 3.8s ease-in-out infinite' }}>
        <defs>
          <linearGradient id="whiteGloss" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="100%" stopColor="#e9eef6" />
          </linearGradient>
          <linearGradient id="accentOrange" x1="0" x2="1">
            <stop offset="0%" stopColor="#ff9d2f" />
            <stop offset="100%" stopColor="#ff7a1a" />
          </linearGradient>
          <radialGradient id="eyeBlue" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#9be5ff" />
            <stop offset="60%" stopColor="#3ed0ff" />
            <stop offset="100%" stopColor="#0ea5ff" />
          </radialGradient>
          {/* Wood sign styling exactly like LostBagsMascot */}
          <linearGradient id="g-sign" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#f0a646" />
            <stop offset="100%" stopColor="#d7862b" />
          </linearGradient>
          <filter id="soft-shadow" x="-20%" y="-20%" width="140%" height="140%">
            <feDropShadow dx="0" dy="2" stdDeviation="3" floodColor="#000" floodOpacity="0.35" />
          </filter>
        </defs>

        {/* Torso */}
        <g id="torso" style={{ animation: 'r1-breathe 4.6s ease-in-out infinite' }}>
          <rect x="280" y="470" width="240" height="220" rx="40" fill="url(#whiteGloss)" stroke="#c9d3e3" strokeWidth="4" />
          <rect x="320" y="540" width="160" height="80" rx="18" fill="#000000" stroke="#42e0ff" strokeOpacity=".4" strokeWidth="3" />
          <image href={TrustfunLogo} x="330" y="550" width="140" height="60" preserveAspectRatio="xMidYMid meet" />
        </g>

        {/* Head (cursor-reactive rotation like LostBagsMascot) */}
        <g id="head" transform={`rotate(${parallax.x * 5}, 400, 340)`}>
          <rect x="245" y="220" width="310" height="220" rx="70" fill="url(#whiteGloss)" stroke="#c9d3e3" strokeWidth="5" />
          <rect x="205" y="300" width="40" height="110" rx="22" fill="url(#accentOrange)" />
          <rect x="555" y="300" width="40" height="110" rx="22" fill="url(#accentOrange)" />
          <rect x="290" y="280" width="220" height="120" rx="28" fill="#0b101a" stroke="#1aa7f0" strokeOpacity=".35" strokeWidth="3" />
          {/* eyes exactly like LostBagsMascot: white circles + moving pupils + blink */}
          <g id="eyes">
            <circle cx="360" cy="340" r="16" fill="#f1f5f9" className="eyeL" style={{ transformOrigin: '360px 340px', animation: 'blink 6s infinite' }} />
            <circle cx="440" cy="340" r="16" fill="#f1f5f9" className="eyeR" style={{ transformOrigin: '440px 340px', animation: 'blink 6.4s infinite 0.15s' }} />
            <circle cx={360 + pox} cy={340 + poy} r="6" fill="#0b101a" />
            <circle cx={440 + pox} cy={340 + poy} r="6" fill="#0b101a" />
          </g>
          <rect x="390" y="210" width="20" height="24" rx="6" fill="url(#accentOrange)" />
        </g>

        {/* Left arm */}
        <g id="armLeft">
          <rect x="225" y="520" width="60" height="160" rx="28" fill="url(#whiteGloss)" stroke="#c9d3e3" strokeWidth="4" />
          <circle cx="255" cy="685" r="26" fill="#0e1523" stroke="#c9d3e3" strokeWidth="4" />
          <rect x="232" y="682" width="26" height="10" rx="5" fill="url(#accentOrange)" />
          <rect x="246" y="666" width="10" height="18" rx="5" fill="url(#accentOrange)" />
          <rect x="258" y="672" width="10" height="16" rx="5" fill="url(#accentOrange)" />
        </g>

        {/* Right arm - holding sign or waving based on hideSign prop */}
        <g id="armRight" style={{
          transformOrigin: '545px 540px',
          animation: hideSign ? 'r1-wave 1.6s ease-in-out infinite' : 'r1-hold 2.2s ease-in-out infinite'
        }}>
          <rect x="515" y="520" width="60" height="160" rx="28" fill="url(#whiteGloss)" stroke="#c9d3e3" strokeWidth="4" />
          <g>
            <circle cx="545" cy="685" r="26" fill="#0e1523" stroke="#c9d3e3" strokeWidth="4" />
            <rect x="532" y="682" width="26" height="10" rx="5" fill="url(#accentOrange)" />
            <rect x="546" y="666" width="10" height="18" rx="5" fill="url(#accentOrange)" />
            <rect x="558" y="672" width="10" height="16" rx="5" fill="url(#accentOrange)" />
          </g>
          {/* Sign pole and wood board - only show if hideSign is false */}
          {!hideSign && (
            <g id="signBoard" transform="translate(600,560) rotate(-6)">
              {/* pole */}
              <rect x="0" y="0" width="10" height="140" rx="5" fill="#2a3342" />
              {/* wood board (160x110, stroke 8) */}
              <rect x="20" y="0" width="160" height="110" rx="14" fill="url(#g-sign)" stroke="#8c5a1d" strokeWidth="8" filter="url(#soft-shadow)" />
              {/* wood grain */}
              <path d="M27 30 H 177 M27 60 H 177 M27 90 H 177" stroke="#bf7a26" strokeWidth="2" opacity="0.35" />
              {/* bolts */}
              <circle cx="28" cy="12" r="4" fill="#6b4b22" />
              <circle cx="176" cy="12" r="4" fill="#6b4b22" />
              <circle cx="28" cy="102" r="4" fill="#6b4b22" />
              <circle cx="176" cy="102" r="4" fill="#6b4b22" />
              {/* text lines */}
              <text x="100" y="35" fill="#2a1a12" fontFamily="Inter, system-ui, -apple-system, Segoe UI, Roboto, Ubuntu, Cantarell, Helvetica, Arial" fontWeight="800" fontSize="24" textAnchor="middle">LOST</text>
              <text x="100" y="65" fill="#2a1a12" fontFamily="Inter, system-ui, -apple-system, Segoe UI, Roboto, Ubuntu, Cantarell, Helvetica, Arial" fontWeight="800" fontSize="24" textAnchor="middle">YOUR</text>
              <text x="100" y="95" fill="#2a1a12" fontFamily="Inter, system-ui, -apple-system, Segoe UI, Roboto, Ubuntu, Cantarell, Helvetica, Arial" fontWeight="800" fontSize="24" textAnchor="middle">BAGS?</text>
            </g>
          )}
        </g>

        {/* Legs */}
        <g id="legs">
          <rect x="315" y="700" width="70" height="120" rx="18" fill="url(#whiteGloss)" stroke="#c9d3e3" strokeWidth="4" />
          <rect x="415" y="700" width="70" height="120" rx="18" fill="url(#whiteGloss)" stroke="#c9d3e3" strokeWidth="4" />
          <rect x="300" y="810" width="100" height="22" rx="10" fill="url(#accentOrange)" />
          <rect x="400" y="810" width="100" height="22" rx="10" fill="url(#accentOrange)" />
        </g>
      </svg>
    </div>
  );
}

