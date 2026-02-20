import React, { useState, useEffect, useRef } from 'react';
import { io } from 'socket.io-client';

function getColor(score) {
  if (score >= 80) return 'bg-green-500 text-black border-green-400'; // Trusted
  if (score >= 50) return 'bg-yellow-400 text-black border-yellow-300'; // Caution
  return 'bg-red-500 text-white border-red-400'; // Rug Risk
}

function getLabel(score) {
  if (score >= 80) return '🛡️';
  if (score >= 50) return '⁉️';
  return '🚨';
}





// Lock with green circle icon for liquidity lock
export function LockWithGreenCircle({ size = 22, className = '' }) {
  return (
    <span className={`inline-flex items-center justify-center relative group ${className}`} title="Liquidity Locked">
      <svg width={size} height={size} viewBox="0 0 22 22" fill="none" xmlns="http://www.w3.org/2000/svg">
        <circle cx="11" cy="11" r="10" fill="#181C1A" stroke="#A3FF7F" strokeWidth="2" />
        {/* Lock body and shackle in white */}
        <rect x="7.5" y="10" width="7" height="5" rx="2" fill="#fff" />
        <rect x="9" y="8" width="4" height="4" rx="2" fill="#fff" />
        {/* Lock accent (keyhole) in green */}
        <rect x="10.25" y="12" width="1.5" height="2" rx="0.75" fill="#A3FF7F" />
        {/* Lock shackle outline in white */}
        <path d="M9 10V9.5C9 8.11929 10.1193 7 11.5 7C12.8807 7 14 8.11929 14 9.5V10" stroke="#fff" strokeWidth="1.2" strokeLinecap="round" />
      </svg>
      <span className="absolute left-1/2 -translate-x-1/2 top-full mt-2 px-2 py-1 rounded bg-black text-xs text-green-200 opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity z-20 whitespace-nowrap shadow-lg border border-green-400">
        Liquidity Locked
      </span>
    </span>
  );
}

export default function ScoreBadge({ score }) {
  const tier =
    score >= 80 ? 'bg-accent text-black shadow-mint'
    : score >= 50 ? 'bg-yellow-400 text-black'
    : 'bg-danger';

  return (
    <span className={`text-[11px] font-bold px-2 py-[2px] rounded-full ${tier}`}>
      {score}
    </span>
  );
}
