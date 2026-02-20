import React from 'react';
import Link from 'next/link';
import { useRecentTokens } from '../hooks/useRecentTokens';

export default function RecentTokensBar() {
  const { items, remove, clear } = useRecentTokens();
  if (!items || items.length === 0) return null;

  return (
    <div className="w-full max-w-7xl mx-auto px-4 mb-3">
      <div className="flex items-center justify-between mb-2">
        <div className="text-xs text-gray-400">Recently viewed</div>
        <button onClick={clear} className="text-[11px] text-gray-400 hover:text-white">Clear</button>
      </div>
      <div className="flex gap-2 overflow-x-auto no-scrollbar py-2 rounded-xl border border-white/10 bg-black/40 backdrop-blur-md px-2">
        {items.map((t) => (
          <Link key={t.address} href={`/trade/${t.address}`} className="shrink-0 group">
            <div className="flex items-center gap-2 rounded-lg border border-white/10 bg-white/5 hover:border-white/20 transition px-2 py-1">
              <img src={t.image || '/token-fallback.svg'} alt={t.symbol || t.name} className="w-6 h-6 rounded object-cover" />
              <div className="min-w-0">
                <div className="text-xs text-white truncate max-w-[120px]">{t.symbol ? `$${t.symbol}` : (t.name || t.address.slice(0,4))}</div>
                <div className="text-[10px] text-gray-400 truncate max-w-[120px]">{t.address.slice(0,6)}...{t.address.slice(-4)}</div>
              </div>
              <button
                onClick={(e) => { e.preventDefault(); e.stopPropagation(); remove(t.address); }}
                className="text-[10px] text-gray-400 hover:text-white ml-1"
                title="Remove"
              >
                ✕
              </button>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}


