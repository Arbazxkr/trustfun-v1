import React, { useState } from 'react';
const solLogo = '/solana-sol-logo.svg';
const trustLogo = '/Trustfunxyz.PNG';

export default function LostBagsMascot({ className = '' }) {
  const [parallax, setParallax] = useState({ x: 0, y: 0 });
  const onMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const mx = (e.clientX - rect.left) / rect.width - 0.5;
    const my = (e.clientY - rect.top) / rect.height - 0.5;
    setParallax({ x: mx, y: my });
  };
  // Eye tracking offsets (clamped)
  const pox = Math.max(-5, Math.min(5, parallax.x * 10));
  const poy = Math.max(-3, Math.min(3, parallax.y * 8));
  return (
    <div className={`relative ${className}`} onMouseMove={onMove}>
      <style>{`
        @keyframes mascot-float { 0%,100% { transform: translateY(0px); } 50% { transform: translateY(-6px); } }
        @keyframes flame { 0%,100% { opacity:.6; transform: scaleY(1); } 50% { opacity:1; transform: scaleY(1.2);} }
        @keyframes wobble { 0%{ transform: rotate(0deg) } 25%{ transform: rotate(1.2deg) } 75%{ transform: rotate(-1.2deg)} 100%{ transform: rotate(0deg)} }
        @keyframes shimmer { 0%,100% { filter: drop-shadow(0 0 0px #00e5ff); } 50% { filter: drop-shadow(0 0 4px #00e5ff);} }
        @keyframes streak { 0% { transform: translateX(-120%);} 100% { transform: translateX(120%);} }
        @keyframes blink { 0%, 92%, 100% { transform: scaleY(1); } 95% { transform: scaleY(0.1); } }
        .sign:hover{ animation: wobble 0.8s ease-in-out 1; }
        .sol-shimmer{ animation: shimmer 3.2s ease-in-out infinite; }
      `}</style>
      <svg width="420" height="520" viewBox="0 0 420 520" fill="none" xmlns="http://www.w3.org/2000/svg" style={{ animation: 'mascot-float 3.2s ease-in-out infinite' }}>
        <defs>
          <linearGradient id="g-helmet" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#e7f5ff" />
            <stop offset="100%" stopColor="#c8e6ff" />
          </linearGradient>
          <linearGradient id="g-suit" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#f8fbff" />
            <stop offset="100%" stopColor="#dfe9f5" />
          </linearGradient>
          <linearGradient id="g-glass" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#1b2330" />
            <stop offset="100%" stopColor="#0f141b" />
          </linearGradient>
          <linearGradient id="g-glove" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#39c7c3" />
            <stop offset="100%" stopColor="#1b9d98" />
          </linearGradient>
          <linearGradient id="g-boot" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#2ed1c6" />
            <stop offset="100%" stopColor="#0c7f78" />
          </linearGradient>
          <linearGradient id="g-sign" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#f0a646" />
            <stop offset="100%" stopColor="#d7862b" />
          </linearGradient>
          <filter id="soft-shadow" x="-20%" y="-20%" width="140%" height="140%">
            <feDropShadow dx="0" dy="2" stdDeviation="3" floodColor="#000" floodOpacity="0.35" />
          </filter>
        </defs>
        {/* Shadow */}
        <ellipse cx="210" cy="500" rx="110" ry="18" fill="#00e5ff" opacity="0.08" />
        {/* Backpack hose */}
        <path d="M75 320 C 40 290, 40 250, 75 220" stroke="#2a3342" strokeWidth="14" fill="none" strokeLinecap="round" />
        {/* Helmet + head group (slight rotate with cursor) */}
        <g transform={`rotate(${parallax.x * 5}, 210, 150)`}>
          <circle cx="210" cy="150" r="110" fill="url(#g-helmet)" stroke="#0b0f15" strokeWidth="12" />
          <circle cx="210" cy="150" r="85" fill="url(#g-glass)" />
          {/* Eyes (blink) */}
          <circle cx="180" cy="150" r="16" fill="#f1f5f9" className="eyeL" style={{ transformOrigin: '180px 150px', animation: 'blink 6s infinite' }} />
          <circle cx="240" cy="150" r="16" fill="#f1f5f9" className="eyeR" style={{ transformOrigin: '240px 150px', animation: 'blink 6.4s infinite 0.15s' }} />
          {/* Pupils tracking cursor */}
          <circle cx={180 + pox} cy={150 + poy} r="6" fill="#0b0f15" />
          <circle cx={240 + pox} cy={150 + poy} r="6" fill="#0b0f15" />
          {/* Smile */}
          <path d="M170 185 Q 210 205 250 185" stroke="#0b0f15" strokeWidth="10" fill="none" strokeLinecap="round" />
        </g>
        {/* Suit torso */}
        <rect x="130" y="235" width="160" height="160" rx="26" fill="url(#g-suit)" stroke="#0e1520" strokeWidth="10" />
        {/* Belt */}
        <rect x="120" y="320" width="180" height="26" rx="10" fill="#0e1520" />
        {/* Chest: only Solana logo centered */}
        <g style={{ transform: `translate(${parallax.x * 3}px, ${parallax.y * -2}px)` }}>
          <image href={solLogo} x="188" y="284" width="44" height="32" />
        </g>
        {/* Arms */}
        <rect x="85" y="260" width="55" height="26" rx="12" fill="url(#g-suit)" stroke="#0e1520" strokeWidth="8" />
        <rect x="280" y="260" width="55" height="26" rx="12" fill="url(#g-suit)" stroke="#0e1520" strokeWidth="8" />
        {/* removed Solana patch on arm */}
        {/* Gloves */}
        <rect x="70" y="274" width="34" height="40" rx="12" fill="url(#g-glove)" stroke="#0c3940" strokeWidth="6" />
        <rect x="316" y="274" width="34" height="40" rx="12" fill="url(#g-glove)" stroke="#0c3940" strokeWidth="6" />
        {/* Legs */}
        <rect x="152" y="395" width="46" height="72" rx="10" fill="url(#g-suit)" stroke="#0e1520" strokeWidth="8" />
        <rect x="222" y="395" width="46" height="72" rx="10" fill="url(#g-suit)" stroke="#0e1520" strokeWidth="8" />
        {/* Boots */}
        <rect x="138" y="455" width="74" height="36" rx="16" fill="url(#g-boot)" stroke="#083a38" strokeWidth="8" />
        <rect x="208" y="455" width="74" height="36" rx="16" fill="url(#g-boot)" stroke="#083a38" strokeWidth="8" />
        {/* Booster flame */}
        <g style={{ transformOrigin: '118px 360px', animation: 'flame 0.9s ease-in-out infinite' }}>
          <path d="M118 360 L100 400 L136 400 Z" fill="#ff8a00" opacity="0.8" />
        </g>
        <g className="sign" style={{ transform: `translate(${parallax.x * 6}px, ${parallax.y * -4}px)` }}>
          {/* Sign pole */}
          <rect x="312" y="280" width="10" height="120" rx="5" fill="#2a3342" />
          {/* Sign board */}
          <rect x="245" y="300" width="160" height="110" rx="14" fill="url(#g-sign)" stroke="#8c5a1d" strokeWidth="8" filter="url(#soft-shadow)" />
          {/* Wood grain */}
          <path d="M252 330 H400 M252 360 H400 M252 390 H400" stroke="#bf7a26" strokeWidth="2" opacity="0.35" />
          {/* Bolts */}
          <circle cx="256" cy="312" r="4" fill="#6b4b22" />
          <circle cx="396" cy="312" r="4" fill="#6b4b22" />
          <circle cx="256" cy="406" r="4" fill="#6b4b22" />
          <circle cx="396" cy="406" r="4" fill="#6b4b22" />
          {/* Text */}
          <text x="325" y="335" fill="#2a1a12" fontFamily="Inter, system-ui, -apple-system, Segoe UI, Roboto, Ubuntu, Cantarell, Helvetica, Arial" fontWeight="800" fontSize="24" textAnchor="middle">LOST</text>
          <text x="325" y="365" fill="#2a1a12" fontFamily="Inter, system-ui, -apple-system, Segoe UI, Roboto, Ubuntu, Cantarell, Helvetica, Arial" fontWeight="800" fontSize="24" textAnchor="middle">YOUR</text>
          <text x="325" y="395" fill="#2a1a12" fontFamily="Inter, system-ui, -apple-system, Segoe UI, Roboto, Ubuntu, Cantarell, Helvetica, Arial" fontWeight="800" fontSize="24" textAnchor="middle">BAGS?</text>
        </g>
      </svg>
    </div>
  );
}

