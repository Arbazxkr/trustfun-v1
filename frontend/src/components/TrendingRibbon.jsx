"use client";

import React, { useEffect, useMemo, useRef, useState, useCallback } from 'react';
import Link from 'next/link';
import { ChevronLeft, ChevronRight, Pause, Play } from 'lucide-react';
import { getBestImageSource } from '../utils/imageUtils.js';
import { useRaydiumExplorerAdapter } from '../hooks/raydium/useRaydiumExplorerAdapter';

import { formatLargeNumberINR } from '../utils/formatters.js';
import { useMainContext } from '../contexts/MainContext.jsx';



import axios from 'axios';

// ... (imports remain)

export default function TrendingRibbon() {
  const [items, setItems] = useState([]);
  const [detailedItems, setDetailedItems] = useState([]); // Items with full descriptions
  const scrollRef = useRef(null);
  const { usdToInr } = useMainContext();

  // Use Raydium adapter for trending tokens
  const {
    tokens: raydiumTokens,
  } = useRaydiumExplorerAdapter({
    sortField: 'volume24h',
    search: '',
    platformId: 'all',
    enableAnimations: false,
    refreshInterval: 30000,
    includeNsfw: true
  });

  // Process initial list
  useEffect(() => {
    if (!raydiumTokens || raydiumTokens.length === 0) return;

    // Sort by Market Cap only
    const sortedTokens = [...raydiumTokens].sort((a, b) => {
      const aMcap = a.marketCap || a.market_cap || a.usd_market_cap || 0;
      const bMcap = b.marketCap || b.market_cap || b.usd_market_cap || 0;
      return bMcap - aMcap;
    });

    const uniqueMap = new Map();
    sortedTokens.forEach(t => {
      const addr = t.address || t.mint;
      if (addr && !uniqueMap.has(addr)) uniqueMap.set(addr, t);
    });

    // Take top 10 basic items
    const basicItems = Array.from(uniqueMap.values()).slice(0, 10);
    setItems(basicItems);

    // Initialize detailed items with basic info first (so they show up immediately)
    setDetailedItems(basicItems);
  }, [raydiumTokens]);

  // Fetch full details (Description) for the top 10
  useEffect(() => {
    if (items.length === 0) return;

    const fetchDescriptions = async () => {
      const updatedItems = await Promise.all(items.map(async (item) => {
        // If we already have a long description, skip fetching
        if (item.description && item.description.length > 50) return item;

        try {
          // Determine API endpoint (Mainnet/Devnet)
          const isDevnet = process.env.NEXT_PUBLIC_SOLANA_NETWORK === 'devnet';
          const baseUrl = isDevnet
            ? 'https://launch-mint-v1-devnet.raydium.io'
            : 'https://launch-mint-v1.raydium.io';

          const response = await axios.get(`${baseUrl}/get/mint?mint=${item.address || item.mint}`);

          if (response.data?.success && response.data?.data) {
            // Merge the new details (specifically description)
            return {
              ...item,
              description: response.data.data.description || item.description
            };
          }
        } catch (err) {
          console.warn('Failed to fetch details for', item.symbol);
        }
        return item;
      }));

      setDetailedItems(updatedItems);
    };

    fetchDescriptions();
  }, [items]);



  // Detect App Mode
  const [isApp, setIsApp] = useState(false);
  useEffect(() => {
    if (typeof window !== 'undefined') {
      setIsApp(window.Capacitor?.isNativePlatform() || false);
    }
  }, []);

  const RenderBigCard = ({ token, index }) => {
    const tokenId = token.address || token.mint;
    const marketCap = token.marketCap || token.market_cap || token.usd_market_cap || 0;
    const imgSrc = getBestImageSource(token);

    // Use the fetched description, or empty string if absolutely nothing
    const description = token.description || "";

    return (
      <Link href={`/trade/${tokenId}`} className="shrink-0 group relative" style={{ textDecoration: 'none' }}>
        <div className={`${isApp ? 'w-[85vw] h-[160px]' : 'w-[320px] h-[180px] md:w-[380px] md:h-[220px]'} rounded-2xl overflow-hidden relative border border-white/5 transition-all duration-300 group-hover:scale-[1.02] shadow-xl bg-[#121212] group-hover:shadow-2xl hover:border-white/20`}>

          {/* Background Image - smooth fade */}
          <div
            className="absolute inset-0 bg-cover bg-center transition-transform duration-700 group-hover:scale-105 opacity-70 group-hover:opacity-90"
            style={{ backgroundImage: `url(${imgSrc})` }}
          />

          {/* Clean Gradient Overlay - Google Style (Dark bottom, clear top) */}
          <div className="absolute inset-0 bg-gradient-to-t from-black via-black/40 to-transparent pointer-events-none" />

          {/* Top Left: Market Cap Pill - Google Chip Style */}
          <div className="absolute top-4 left-4 flex items-center gap-2 z-10">
            <div className="bg-black/60 backdrop-blur-md px-3 py-1.5 rounded-full text-xs font-bold text-yellow-400 border border-white/10 shadow-sm flex items-center gap-1.5 font-mono tracking-wide">
              <span className="opacity-70">MCAP</span>
              <span>{usdToInr ? formatLargeNumberINR(marketCap * usdToInr) : '...'}</span>
            </div>
          </div>

          {/* Bottom Content - Clean Google Card Layout */}
          <div className="absolute bottom-0 left-0 right-0 p-5 z-10 flex flex-col gap-1.5">
            <div className="flex items-end justify-between">
              <div>
                <h3 className="text-xl md:text-2xl font-bold text-white leading-tight tracking-tight drop-shadow-sm font-sans">
                  {token.symbol}
                </h3>
                <div className="text-xs font-medium text-gray-300 uppercase tracking-wide mt-0.5 opacity-80">
                  {token.name}
                </div>
              </div>
              {/* Creator Avatar - Material Circle */}
              <div className="w-9 h-9 rounded-full border border-white/20 bg-black overflow-hidden relative shadow-md group-hover:border-yellow-400/50 transition-colors">
                <img src={imgSrc} className="w-full h-full object-cover" alt="creator" />
              </div>
            </div>

            {/* Description - limit to 1 line for cleaner look in carousel */}
            <p className="text-xs text-gray-400 line-clamp-1 mt-1 leading-relaxed font-light">
              {description}
            </p>
          </div>
        </div>
      </Link>
    );
  };

  if (items.length === 0) return null;

  return (
    <section className="relative z-10 mb-8 mt-2">
      <div className="flex items-center justify-between px-2 mb-3">
        <div className="flex items-center gap-2">
          {/* Pulsing Yellow Dot */}
          <div className="relative flex items-center justify-center">
            <div className="w-2 h-2 bg-yellow-400 rounded-full"></div>
            <div className="absolute w-2 h-2 bg-yellow-400 rounded-full animate-ping"></div>
          </div>
          <span className="text-white font-semibold text-xs md:text-sm">TRENDING NOW</span>
        </div>

        {/* Scroll Controls */}
        <div className="flex gap-1">
          <button
            onClick={() => scrollRef.current?.scrollBy({ left: -400, behavior: 'smooth' })}
            className="w-7 h-7 flex items-center justify-center rounded-full bg-white/5 hover:bg-white/10 text-white transition-colors"
          >
            <ChevronLeft size={14} />
          </button>
          <button
            onClick={() => scrollRef.current?.scrollBy({ left: 400, behavior: 'smooth' })}
            className="w-7 h-7 flex items-center justify-center rounded-full bg-white/5 hover:bg-white/10 text-white transition-colors"
          >
            <ChevronRight size={14} />
          </button>
        </div>
      </div>

      {/* Scrollable Container */}
      <div
        ref={scrollRef}
        className="flex overflow-x-auto gap-4 py-4 pl-5 pr-4 scrollbar-hide"
        style={{ scrollBehavior: 'smooth' }}
      >
        {detailedItems.map((token, idx) => (
          <div key={token.address || token.mint} className="snap-start">
            <RenderBigCard token={token} index={idx} />
          </div>
        ))}
      </div>
    </section>
  );
}


