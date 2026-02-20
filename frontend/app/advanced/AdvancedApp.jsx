"use client";

// FORCE CACHE BUST - VERSION 1753578452 - 26644781-7291-457E-9DF3-D22DADE4C873
import React, { useState, useEffect, useMemo, useCallback, useRef, Suspense } from 'react';
import { createPortal } from 'react-dom';
import PillNav from '../../src/components/PillNav';

// Custom Tooltip Component for instant appearance
const InstantTooltip = ({ children, content }) => {
  const [isVisible, setIsVisible] = useState(false);
  const [position, setPosition] = useState({ top: 0, left: 0 });
  const triggerRef = useRef(null);

  const updatePosition = () => {
    if (triggerRef.current) {
      const rect = triggerRef.current.getBoundingClientRect();
      setPosition({
        top: rect.top - 8, // 8px above the element
        left: rect.left + rect.width / 2
      });
    }
  };

  useEffect(() => {
    if (isVisible) {
      updatePosition();
      // Update position on scroll/resize
      const handleUpdate = () => updatePosition();
      window.addEventListener('scroll', handleUpdate);
      window.addEventListener('resize', handleUpdate);
      return () => {
        window.removeEventListener('scroll', handleUpdate);
        window.removeEventListener('resize', handleUpdate);
      };
    }
  }, [isVisible]);

  return (
    <>
      <div
        ref={triggerRef}
        className="inline-block cursor-help"
        onMouseEnter={() => setIsVisible(true)}
        onMouseLeave={() => setIsVisible(false)}
      >
        {children}
      </div>
      {isVisible && typeof window !== 'undefined' && createPortal(
        <div
          className="fixed px-3 py-2 bg-black/90 backdrop-blur-md text-yellow-400 text-xs rounded-lg border border-yellow-500/60 whitespace-nowrap z-[2147483647] pointer-events-none shadow-lg font-mono font-bold tracking-wider"
          style={{
            top: `${position.top}px`,
            left: `${position.left}px`,
            transform: 'translateX(-50%) translateY(-100%)'
          }}
        >
          {content}
          <div className="absolute top-full left-1/2 transform -translate-x-1/2 w-0 h-0 border-l-[6px] border-r-[6px] border-t-[6px] border-transparent border-t-black/90"></div>
        </div>,
        document.body
      )}
    </>
  );
};
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import VirtualTokenList from '../../src/components/VirtualTokenList';
import { Canvas } from '@react-three/fiber';
import { Sparkles } from '@react-three/drei';
import * as THREE from 'three';
import gsap from 'gsap';
import toast from 'react-hot-toast';
// Simple Dark Background (matching Launch Token page)
function LaunchTokenBackground() {
  return <div className="fixed inset-0 bg-[#0f0f0f] -z-10" />;
}


// AdvancedBg3Background Removed
import { TrendingUp, TrendingDown, ShoppingCart, Wallet, BarChart2, X, RotateCcw, Filter, Twitter, Send, Search, Users, User, DollarSign, Target } from 'lucide-react';
const telegramIcon = '/icons8-telegram-logo.svg';
const xIcon = '/x-social-media-white-icon.svg';
const globeIcon = '/globe.svg';
const solanaLogo = '/solana-sol-logo.svg';
const playIcon = '/play-icon.svg';
const pauseIcon = '/pause-icon.svg';
import ScoreBadge from '../../src/components/ScoreBadge';
import { Switch } from '../../src/components/ui/switch';
import AdvancedTradeSettingsModal from '../../src/components/AdvancedTradeSettingsModal';
import { useMainContext } from '../../src/contexts/MainContext';
import { useTradingContext } from '../../src/contexts/TradingContext';
import { LOADING_STATES } from '../../src/store/types';

import * as api from '../../src/services/api';



import { formatLargeNumberINR } from '../../src/utils/formatters.js';

// Utility function to format numbers in compact format (e.g., $4.7k, $1.2M)
const formatCompactNumber = (value) => {
  if (!value || value === 0) return '$0';

  const num = Math.abs(value);

  if (num >= 1000000000) {
    return `$${(value / 1000000000).toFixed(1)}B`;
  } else if (num >= 1000000) {
    return `$${(value / 1000000).toFixed(1)}M`;
  } else if (num >= 1000) {
    return `$${(value / 1000).toFixed(1)}k`;
  } else {
    return `$${value.toFixed(0)}`;
  }
};
import { handleImageError, handleImageLoad, getBestImageSource } from '../../src/utils/imageUtils';
import RecentTokensBar from '../../src/components/RecentTokensBar.jsx';
import secureStorage from '../../src/utils/secureStorage';
import { useRaydiumExplorerAdapter } from '../../src/hooks/raydium/useRaydiumExplorerAdapter';
// Removed LoadingSpinner import to avoid blocking render

const FILTERS = [
  { label: 'Liquidity', type: 'range', min: 0, max: 1000000, step: 100, unit: '$' },
  { label: 'Market cap', type: 'range', min: 0, max: 10000000, step: 1000, unit: '$' },
  { label: 'FDV', type: 'range', min: 0, max: 10000000, step: 1000, unit: '$' },
  { label: 'Pair age', type: 'range', min: 0, max: 48, step: 1, unit: 'hours' },
  { label: '24H txns', type: 'range', min: 0, max: 10000, step: 10 },
  { label: '24H buys', type: 'range', min: 0, max: 10000, step: 10 },
  { label: '24H sells', type: 'range', min: 0, max: 10000, step: 10 },
  { label: '24H volume', type: 'range', min: 0, max: 1000000, step: 100, unit: '$' },
  { label: '24H change', type: 'range', min: -100, max: 100, step: 1, unit: '%' },
  { label: '6H txns', type: 'range', min: 0, max: 5000, step: 5 },
  { label: '6H buys', type: 'range', min: 0, max: 5000, step: 5 },
  { label: '6H sells', type: 'range', min: 0, max: 5000, step: 5 },
  { label: '6H volume', type: 'range', min: 0, max: 500000, step: 50, unit: '$' },
  { label: '6H change', type: 'range', min: -100, max: 100, step: 1, unit: '%' },
  { label: '1H txns', type: 'range', min: 0, max: 1000, step: 1 },
  { label: '1H buys', type: 'range', min: 0, max: 1000, step: 1 },
  { label: '1H sells', type: 'range', min: 0, max: 1000, step: 1 },
  { label: '1H volume', type: 'range', min: 0, max: 100000, step: 10, unit: '$' },
  { label: '1H change', type: 'range', min: -100, max: 100, step: 1, unit: '%' },
  { label: '5M txns', type: 'range', min: 0, max: 200, step: 1 },
  { label: '5M buys', type: 'range', min: 0, max: 200, step: 1 },
  { label: '5M sells', type: 'range', min: 0, max: 200, step: 1 },
  { label: '5M volume', type: 'range', min: 0, max: 10000, step: 1, unit: '$' },
  { label: '5M change', type: 'range', min: -100, max: 100, step: 1, unit: '%' },
];

const TABS = [
  { key: 'new', label: 'Newly Created' },
  { key: 'about', label: 'About to Graduate' },
  { key: 'graduated', label: 'Graduated' },
];

const toastStyles = {
  success: {
    style: {
      border: '1px solid rgba(234, 179, 8, 0.2)',
      background: 'rgba(0,0,0,0.9)',
      color: '#EAB308',
    },
    iconTheme: {
      primary: '#EAB308',
      secondary: '#000',
    },
  },
  error: {
    style: {
      border: '1px solid rgba(239, 68, 68, 0.2)',
      background: 'rgba(0,0,0,0.9)',
      color: '#ef4444',
    },
    iconTheme: {
      primary: '#ef4444',
      secondary: '#000',
    },
  },
};


function FilterBox({ filters, setFilters, onClear, visible }) {
  if (!visible) return null;
  return (
    <div className="sticky top-0 z-10 bg-container border-b border-border p-4 flex flex-wrap gap-4 items-center">
      {FILTERS.map((f, i) => (
        <div key={i} className="flex flex-col min-w-[120px]">
          <label className="text-xs text-accent mb-1">{f.label}</label>
          <input
            type="text"
            inputMode="numeric"
            pattern="[0-9]*"
            className="bg-input border border-border rounded px-2 py-1 text-xs text-text-main placeholder:text-accent/60 focus:outline-none focus:border-accent transition"
            placeholder={f.unit ? f.unit : ''}
            value={filters[f.label] || ''}
            onChange={e => setFilters(fl => ({ ...fl, [f.label]: e.target.value }))}
          />
        </div>
      ))}
      <button onClick={onClear} className="ml-4 px-3 py-1 bg-yellow-500/10 text-yellow-500 border border-yellow-500/50 rounded hover:bg-yellow-500 hover:text-black transition-colors text-xs">Clear all filters</button>
    </div>
  );
}

// Sparkline component (simple SVG)
function Sparkline({ data }) {
  if (!data || data.length < 2) return null;
  const max = Math.max(...data);
  const min = Math.min(...data);
  const points = data.map((v, i) => `${(i / (data.length - 1)) * 100},${100 - ((v - min) / (max - min || 1)) * 100}`).join(' ');
  return (
    <svg viewBox="0 0 100 100" width={80} height={32} className="overflow-visible">
      <polyline
        fill="none"
        stroke="#EAB308"
        strokeWidth="3"
        points={points}
      />
    </svg>
  );
}

function AdvancedTokenValues({ token, children }) {
  // Use Raydium data directly from token prop - no additional API calls needed
  const priceUSD = token?.priceUsd ?? token?.price_usd ?? token?.current_price ?? null;
  const marketCapUSD = token?.marketCap ?? token?.market_cap ?? token?.usd_market_cap ?? null;
  const progress = (typeof token?.progress === 'number') ? Math.round(token.progress) :
    (typeof token?.finishingRate === 'number') ? Math.round(token.finishingRate) : null;
  const volume24h = token?.volume24h ?? token?.volume_24h ?? token?.volumeTotal ?? null;
  return children({ priceUSD, marketCapUSD, progress, volume24h, unified: token });
}

// Buy Button Component for Advanced Token Cards

function TokenRow({ token, advanced, displaySettings }) {
  const router = useRouter();
  const isLarge = advanced.fontSize === 'large';
  const fontSize = isLarge ? 'text-base' : 'text-xs';
  const iconSize = isLarge ? 'w-5 h-5' : 'w-3 h-3';
  const valueSize = isLarge ? 'text-sm' : 'text-[10px]';
  const buttonSize = isLarge ? 'px-5 py-2 text-sm' : 'px-3 py-1 text-xs';
  const compact = advanced.compactTables;
  const { usdToInr } = useMainContext();

  // Add sparkle animation styles
  const sparkleStyle = `
    @keyframes sparkle {
      0%, 100% { 
        opacity: 0.3; 
        transform: translateX(-50%) scale(0.8);
        box-shadow: 0 0 4px #8bfff1, 0 0 8px #8bfff1, 0 0 12px #8bfff1;
      }
      50% { 
        opacity: 1; 
        transform: translateX(-50%) scale(1.2);
        boxShadow: 0 0 8px #8bfff1, 0 0 16px #8bfff1, 0 0 24px #8bfff1;
      }
    }
  `;

  // Get token mint address for real-time metrics
  const tokenMintAddress = token.address || token.contract || token.placeholderTokenAddress;

  // Fetch real-time metrics


  // Social links resolution
  const normalizeUrl = (url) => {
    if (!url || typeof url !== 'string') return null;
    const trimmed = url.trim();
    if (/^https?:\/\//i.test(trimmed)) return trimmed;
    return `https://${trimmed}`;
  };
  const contractId = token.address || token.contractAddress || token.contract || token.placeholderTokenAddress;
  // Prefer on-chain address for display over internal ids
  const displayAddress = token.address || token.contractAddress || token.contract || token.placeholderTokenAddress || token.mint;
  const websiteProvided = normalizeUrl(token.website || token.links?.website || token.site || token.web || token.url);
  const twitterProvided = normalizeUrl(token.twitter || token.links?.twitter || token.x || token.socials?.twitter);
  const telegramProvided = normalizeUrl(token.telegram || token.links?.telegram || token.tg || token.socials?.telegram);
  const websiteHref = websiteProvided;
  const xHref = twitterProvided || `https://x.com/search?q=${encodeURIComponent(contractId || '')}&src=typed_query`;
  const handleSearch = () => {
    const tokenId = token.address || token.contractAddress || token.placeholderTokenAddress;
    if (tokenId) {
      navigator.clipboard.writeText(tokenId);
      window.open(`https://twitter.com/search?q=${encodeURIComponent(tokenId)}`, '_blank');
    }
  };




  // Smart age formatting function
  const formatAge = (createdAt) => {
    if (!createdAt) return 'New';

    const now = new Date();
    const created = new Date(createdAt);
    const diffMs = now - created;
    const diffSeconds = Math.floor(diffMs / 1000);
    const diffMinutes = Math.floor(diffSeconds / 60);
    const diffHours = Math.floor(diffMinutes / 60);
    const diffDays = Math.floor(diffHours / 24);

    // Under 60 seconds
    if (diffSeconds < 60) {
      return diffSeconds < 10 ? 'New' : `${diffSeconds}s`;
    }
    // 1-59 minutes
    else if (diffMinutes < 60) {
      return `${diffMinutes}m`;
    }
    // 1+ hours (show only hours, ignore minutes)
    else if (diffHours < 24) {
      return `${diffHours}h`;
    }
    // 1+ days
    else {
      return `${diffDays}d`;
    }
  };
  // Use actual Solana address, not MongoDB ObjectId
  const tokenId = token.address || token.contractAddress || token.contract || token.placeholderTokenAddress;
  const tradePath = tokenId ? `/trade/${tokenId}` : '#';

  return (
    <>
      <style>{sparkleStyle}</style>
      <Link
        href={tradePath}
        prefetch
        onClick={(e) => {
          // Prevent navigation if clicking on the address span
          if (e.target.closest('[data-address-copy]')) {
            e.preventDefault();
            return false;
          }
        }}
      >
        <div
          className={`mx-2 my-1 p-3 border border-yellow-500/20 rounded-[6px] md:hover:border-yellow-400/50 md:hover:shadow-lg md:hover:shadow-yellow-400/20 transition-all duration-100 group ${fontSize} cursor-pointer relative overflow-visible bg-black/40 backdrop-blur-sm`}
          style={{ width: 'calc(100% - 16px)', minHeight: '100px', maxWidth: 'calc(100% - 16px)' }}
        >
          <div className="flex items-start gap-2 flex-1 relative z-10 w-full overflow-visible">
            {/* Image at the start with progress frame */}
            <div className="relative flex-shrink-0 mt-1">
              <AdvancedTokenValues token={token}>
                {({ progress, unified }) => {
                  const pct = typeof progress === 'number' ? Math.max(0, Math.min(100, progress)) : 0;
                  const isGraduated = token.graduated || token.status === 'graduated' || unified?.status === 'graduated' || pct >= 100;
                  const frameBaseClass = advanced.circleImages ? 'rounded-full' : 'rounded';
                  // Use yellow static border once graduated; otherwise we render progress with an SVG overlay
                  const frameColor = isGraduated ? 'border-yellow-400' : 'border-transparent';
                  return (
                    <InstantTooltip content={`${isGraduated ? 100 : pct}%`}>
                      <div className={`relative ${frameBaseClass} ${frameColor} border-2 overflow-hidden p-[2px]`} style={{ width: '72px', height: '72px', minWidth: '72px', minHeight: '72px', maxWidth: '72px', maxHeight: '72px' }}>
                        <img
                          src={getBestImageSource(token)}
                          alt={token.symbol}
                          className={`${frameBaseClass} w-full h-full object-cover relative z-10`}
                          style={{
                            objectFit: 'cover',
                            objectPosition: 'center'
                          }}
                          onError={(e) => {
                            handleImageError(e, token);
                          }}
                          onLoad={(e) => {
                            handleImageLoad(e);
                          }}
                        />
                        {/* Progress border overlay for non-graduated tokens */}
                        {!isGraduated && (
                          <>
                            {advanced.circleImages ? (
                              <svg
                                className="absolute inset-0 w-full h-full z-20 pointer-events-none"
                                viewBox="0 0 100 100"
                                preserveAspectRatio="none"
                                style={{ transform: 'rotate(-30deg)' }}
                              >
                                {/* Base (unfilled) ring */}
                                <circle cx="50" cy="50" r="48" fill="none" stroke="rgba(245, 158, 11, 0.25)" strokeWidth="3" />
                                {/* Filled progress ring */}
                                <circle
                                  cx="50" cy="50" r="48" fill="none" stroke="#F59E0B"
                                  strokeWidth="3" strokeLinecap="round"
                                  pathLength="100" strokeDasharray="100" strokeDashoffset={100 - pct}
                                />
                              </svg>
                            ) : (
                              <svg
                                className="absolute inset-0 w-full h-full z-20 pointer-events-none"
                                viewBox="0 0 100 100"
                                preserveAspectRatio="none"
                              >
                                {/* Base (unfilled) rounded-rect */}
                                <rect x="2" y="2" width="96" height="96" rx="10" ry="10" fill="none" stroke="rgba(245, 158, 11, 0.25)" strokeWidth="3" />
                                {/* Filled progress rounded-rect - using path to start from top-middle (12 o'clock) */}
                                <path
                                  d="M 50 2 L 90 2 A 10 10 0 0 1 98 12 L 98 90 A 10 10 0 0 1 90 98 L 12 98 A 10 10 0 0 1 2 90 L 2 12 A 10 10 0 0 1 12 2 L 50 2"
                                  fill="none"
                                  stroke="#F59E0B"
                                  strokeWidth="3"
                                  strokeLinecap="round"
                                  pathLength="100"
                                  strokeDasharray="100"
                                  strokeDashoffset={100 - pct}
                                />
                              </svg>
                            )}
                          </>
                        )}
                      </div>
                    </InstantTooltip>
                  );
                }}
              </AdvancedTokenValues>
            </div>

            {/* Main content area */}
            <div className="flex flex-col flex-1 min-w-0 justify-between h-full w-full overflow-hidden">
              {/* Top section: Token name and metrics */}
              <div className="flex items-start justify-between mb-0 w-full">
                <div className="flex flex-col min-w-0 flex-1 max-w-[180px]">
                  <div className="flex items-center gap-1 mb-0 min-w-0">
                    <span className={`font-bold ${isLarge ? 'text-sm md:text-lg' : 'text-xs'} truncate text-yellow-500`}>{token.symbol}</span>
                    <span className={`font-semibold ${isLarge ? 'text-sm md:text-lg' : 'text-xs'} text-white truncate flex-1`}>
                      {token.name && token.name.length > 20 ? token.name.slice(0, 20) + '...' : token.name}
                    </span>
                  </div>
                  <span
                    className={`${isLarge ? 'text-xs' : 'text-[10px]'} text-text-muted font-mono hover:text-orange-400 transition-colors duration-200`}
                    data-address-copy="true"
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      e.nativeEvent.stopImmediatePropagation(); // Ensure no other listeners fire
                      if (displayAddress) {
                        try { navigator.clipboard.writeText(displayAddress); } catch { }
                        try {
                          toast.success('Address copied', {
                            style: {
                              border: '1px solid rgba(234, 179, 8, 0.2)',
                              background: 'rgba(0,0,0,0.9)',
                              color: '#EAB308',
                            },
                            iconTheme: {
                              primary: '#EAB308',
                              secondary: '#000',
                            },
                          });
                        } catch { }
                      }
                      return false;
                    }}
                    title={`Click to copy full address: ${displayAddress}`}
                    style={{
                      cursor: 'pointer',
                      userSelect: 'none',
                      pointerEvents: 'auto', // Ensure it receives clicks
                      position: 'relative',
                      zIndex: 50 // Ensure it sits above other elements
                    }}
                  >
                    {`${(displayAddress || '').slice(0, 6)}...${(displayAddress || '').slice(-4)}`}
                  </span>
                </div>

                {/* Metrics positioned in top right (Pump.fun-like) */}
                <div className="flex flex-col items-end gap-0.5 font-mono text-[11px] flex-shrink-0 ml-1">
                  <div className="flex items-center gap-2">
                    <AdvancedTokenValues token={token}>
                      {({ volume24h }) => (
                        <span className="text-[12px] text-white/60">
                          Vol <span className="text-[12px] text-white">
                            {volume24h && usdToInr ? formatLargeNumberINR(volume24h * usdToInr) : '...'}
                          </span>
                        </span>
                      )}
                    </AdvancedTokenValues>
                    <AdvancedTokenValues token={token}>
                      {({ marketCapUSD }) => (
                        <span className="text-[15px] text-white/60">
                          MC <span className="text-[15px] text-[#F4B73C] font-medium">
                            {typeof marketCapUSD === 'number' && marketCapUSD > 0 && usdToInr
                              ? formatLargeNumberINR(marketCapUSD * usdToInr)
                              : '...'}
                          </span>
                        </span>
                      )}
                    </AdvancedTokenValues>
                  </div>
                </div>

              </div>

              {/* Middle section: Age, Hide, Search, then Social Icons */}
              <div className="flex items-center justify-between mb-0 w-full">
                <div className="flex items-center gap-1">
                  <span className={`${isLarge ? 'text-xs' : 'text-[10px]'} font-medium flex-shrink-0 text-yellow-500/80`}>
                    {token.age || (token.createdAt ? formatAge(token.createdAt) : 'New')}
                  </span>
                  {/* Hide token right after age */}

                  {/* Search token on X/Twitter */}
                  <button
                    onClick={(e) => { e.preventDefault(); e.stopPropagation(); handleSearch(); }}
                    className="p-0.5 rounded hover:bg-white/10 text-gray-300"
                  >
                    <Search className="w-3.5 h-3.5" />
                  </button>
                  {/* Social icons now follow search */}
                  {websiteProvided && (
                    <button
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        window.open(websiteHref, '_blank', 'noopener,noreferrer');
                      }}
                      className="social-link bg-transparent border-0 p-0 cursor-pointer"
                    >
                      <img src={globeIcon} alt="Website" className="w-3.5 h-3.5 opacity-70 hover:opacity-100 transition-opacity duration-75" />
                    </button>
                  )}
                  {twitterProvided && (
                    <button
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        window.open(twitterProvided, '_blank', 'noopener,noreferrer');
                      }}
                      className="social-link bg-transparent border-0 p-0 cursor-pointer"
                    >
                      <img src={xIcon} alt="Twitter" className="w-3.5 h-3.5 opacity-70 hover:opacity-100 transition-opacity duration-75" />
                    </button>
                  )}
                  {telegramProvided && (
                    <button
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        window.open(telegramProvided, '_blank', 'noopener,noreferrer');
                      }}
                      className="social-link bg-transparent border-0 p-0 cursor-pointer"
                    >
                      <img src={telegramIcon} alt="Telegram" className="w-3.5 h-3.5 opacity-70 hover:opacity-100 transition-opacity duration-75" />
                    </button>
                  )}
                </div>
                {/* Right placeholder kept for layout balance if needed */}
                <div className="flex items-center gap-1.5 flex-shrink-0"></div>
              </div>

              {/* Metrics section - moved up */}
              <div className="flex items-center gap-0.5 flex-wrap mb-0 w-full min-h-[24px]">


              </div>

              {/* USD1 pill - bottom right */}
              {/* USD1 pill - bottom right */}
              {/* USD1 pill - bottom right - Address Check Only */}
              {((token.mintB === 'USD1ttGY1N17NEEHLmELoaybftRBUSErhqYiQzvEmuB' ||
                token.mintB?.address === 'USD1ttGY1N17NEEHLmELoaybftRBUSErhqYiQzvEmuB' ||
                token.quoteMint === 'USD1ttGY1N17NEEHLmELoaybftRBUSErhqYiQzvEmuB' ||
                token.configInfo?.mintB === 'USD1ttGY1N17NEEHLmELoaybftRBUSErhqYiQzvEmuB')) && (
                  <div className="absolute bottom-2 right-2 z-20">
                    <span className="px-2 py-1 text-[10px] tracking-widest font-extrabold text-black bg-gradient-to-r from-yellow-300 to-yellow-500 rounded-full shadow-[0_0_15px_rgba(234,179,8,0.6)] border border-yellow-200/50 backdrop-blur-md flex items-center gap-1.5">
                      <img src="/USD1ttGY1N17NEEHLmELoaybftRBUSErhqYiQzvEmuB.webp" className="w-3.5 h-3.5 object-contain" alt="USD1" />
                      USD1
                    </span>
                  </div>
                )}
            </div>
          </div>


        </div>
      </Link>
    </>
  );
}

function TokenList({ tokens, advanced, displaySettings, isMobile = false }) {
  // Ensure tokens is always an array
  const safeTokens = Array.isArray(tokens) ? tokens : [];
  // Ensure advanced and displaySettings are objects
  const safeAdvanced = advanced || {};
  const safeDisplaySettings = displaySettings || {};

  // Safety check: Filter out null/undefined tokens to prevent crashes
  const filteredTokens = safeTokens.filter(t => t);

  // PUMPFUN STYLE: Use virtual scrolling for large token lists (Desktop only)
  // On mobile, we use native scrolling with the parent container's onScroll handler
  if (filteredTokens.length > 100 && !isMobile) {
    return (
      <div className="w-full h-full">
        <VirtualTokenList
          tokens={filteredTokens}
          height={600}
          itemHeight={108}
          isUpdating={false}
          showPrice={true}
          advanced={safeAdvanced}
          displaySettings={safeDisplaySettings}
          TokenRowComponent={TokenRow}
        />
      </div>
    );
  }

  // For smaller lists, use regular rendering
  return (
    <div className="flex flex-col w-full">
      {filteredTokens.map((token, i) => (
        <TokenRow key={token.address || token.contractAddress || token.placeholderTokenAddress || i} token={token} advanced={safeAdvanced} displaySettings={safeDisplaySettings} />
      ))}
    </div>
  );
}

function Legend() {
  return (
    <div className="fixed bottom-20 left-4 bg-[#181818] border border-[#2F2F2F] rounded-xl p-4 text-xs text-secondary z-50 max-w-xs">
      <div className="font-bold text-accent mb-2">Legend</div>
      <div><b>MC</b>: Market Cap, <b>LQ</b>: Liquidity, <b>FDV</b>: Fully Diluted Valuation</div>
      <div><b>Tx</b>: Transactions, <b>Vol</b>: Volume, <b>Chg</b>: % Change</div>
      <div className="mt-2">Use filters above each column to refine results.</div>
    </div>
  );
}

function Feedback() {
  return (
    <button className="fixed bottom-20 right-4 px-4 py-2 bg-yellow-500 text-black font-bold rounded-lg shadow-lg hover:bg-yellow-400 transition-colors z-50">Submit Feedback</button>
  );
}

function FilterModal({ open, onClose, filters, setFilters, onApply, showImportModal, setShowImportModal }) {
  const [activeTab, setActiveTab] = useState('audit');
  const [localFilters, setLocalFilters] = useState(filters || {});

  useEffect(() => {
    if (open) {
      setLocalFilters(filters || {});
    }
  }, [filters, open]);

  // Prevent background scroll and ensure modal overlays footer
  useEffect(() => {
    if (open) {
      const prev = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
      return () => { document.body.style.overflow = prev; };
    }
  }, [open]);

  if (!open) return null;

  const handleApply = async () => {
    try {
      setFilters(localFilters);
      // Save filters to localStorage
      localStorage.setItem('Trustfun-advanced-filters', JSON.stringify(localFilters));
      onApply(localFilters);
      onClose();
    } catch (error) {
      console.error('Error applying filters:', error);
      toast.error('Error applying filters', toastStyles.error);
    }
  };

  const handleReset = () => {
    try {
      setLocalFilters({});
      // Clear filters from localStorage
      localStorage.removeItem('Trustfun-advanced-filters');
      // Also reset the main filters state
      setFilters({});
      toast.success('Filters reset', {
        style: {
          border: '1px solid rgba(234, 179, 8, 0.2)',
          background: 'rgba(0,0,0,0.9)',
          color: '#EAB308',
        },
        iconTheme: {
          primary: '#EAB308',
          secondary: '#000',
        },
      });
    } catch (error) {
      console.error('Error resetting filters:', error);
      toast.error('Error resetting filters', toastStyles.error);
    }
  };

  const modal = (
    <div className="fixed inset-0 z-[2147483600] flex items-start justify-center pt-16 md:pt-24 pb-28 bg-black/70 backdrop-blur-sm">
      {/* Main Filter Modal - glassmorphism centered, no page scroll */}
      <div className="filters-modal relative w-full max-w-[560px] mx-4 rounded-2xl border border-white/10 bg-[#0b0b0b]/85 backdrop-blur-xl shadow-2xl p-5 overflow-hidden" style={{ maxHeight: 'calc(100vh - 12rem)' }}>
        <style>{`
          .filters-modal input[type="text"],
          .filters-modal input[type="number"] {
            height: 36px !important;
            background: rgba(255,255,255,0.03) !important;
            border: 1px solid rgba(255,255,255,0.1) !important;
            border-radius: 6px !important;
            padding: 0 12px !important;
            color: #ffffff !important;
            font-size: 0.875rem !important;
          }
          .filters-modal input:focus {
            border-color: #EAB308 !important;
            background: rgba(255, 255, 255, 0.05) !important;
            outline: none !important;
            box-shadow: none !important;
          }
          .filters-modal input::placeholder { color: #6b7280 !important; }
          .filters-modal input[type=number]::-webkit-outer-spin-button,
          .filters-modal input[type=number]::-webkit-inner-spin-button { -webkit-appearance: none !important; margin: 0 !important; }
          .filters-modal input[type=number] { -moz-appearance: textfield !important; appearance: textfield !important; }
        `}</style>
        {/* Header */}
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-lg font-semibold text-white">Filters</h2>
          <div className="flex items-center gap-2">
            <button
              onClick={handleReset}
              className="px-2 py-1 rounded-md text-xs border border-white/10 text-gray-300 hover:text-white hover:border-white/20"
            >
              Reset
            </button>
            <button onClick={onClose} className="text-gray-400 hover:text-white transition-colors">
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>
        {/* Top Inputs */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-3">
          <div>
            <label className="text-xs text-gray-300 mb-1 block">Search Keywords</label>
            <input
              className="w-full h-9 bg-white/5 border border-white/10 rounded-md px-3 text-sm text-white placeholder:text-gray-500 focus:outline-none focus:border-yellow-500 transition-colors"
              placeholder="keyword1, keyword2..."
              value={localFilters.keywords || ''}
              onChange={e => setLocalFilters(f => ({ ...f, keywords: e.target.value }))}
            />
          </div>
          <div>
            <label className="text-xs text-gray-300 mb-1 block">Exclude Keywords</label>
            <input
              className="w-full h-9 bg-white/5 border border-white/10 rounded-md px-3 text-sm text-white placeholder:text-gray-500 focus:outline-none focus:border-yellow-500 transition-colors"
              placeholder="keyword1, keyword2..."
              value={localFilters.exclude || ''}
              onChange={e => setLocalFilters(f => ({ ...f, exclude: e.target.value }))}
            />
          </div>
        </div>

        <div className="mb-3">
          <label className="text-xs text-gray-300 mb-1 block">B. curve %</label>
          <div className="grid grid-cols-2 gap-2">
            <input className="w-full h-9 bg-white/5 border border-white/10 rounded-md px-3 text-sm text-white placeholder:text-gray-500 focus:outline-none focus:border-yellow-500 transition-colors filter-input-no-spinner" type="number" placeholder="Min %" value={localFilters.bcurveMin || ''} onChange={e => setLocalFilters(f => ({ ...f, bcurveMin: e.target.value }))} />
            <input className="w-full h-9 bg-white/5 border border-white/10 rounded-md px-3 text-sm text-white placeholder:text-gray-500 focus:outline-none focus:border-yellow-500 transition-colors filter-input-no-spinner" type="number" placeholder="Max %" value={localFilters.bcurveMax || ''} onChange={e => setLocalFilters(f => ({ ...f, bcurveMax: e.target.value }))} />
          </div>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-white/10 mb-3">
          {[
            { key: 'audit', label: 'Audit' },
            { key: 'metrics', label: 'Metrics' },
            { key: 'socials', label: 'Socials' }
          ].map(tab => (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md border transition-colors ${activeTab === tab.key ? 'text-yellow-500 border-yellow-500/40 bg-yellow-500/10' : 'text-gray-400 border-white/10 hover:text-white hover:border-white/20'}`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Tab Content */}
        <div className="mb-4">
          {activeTab === 'audit' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="text-sm text-gray-300 mb-2 block">Age (mins)</label>
                <input
                  className="w-full h-9 bg-white/5 border border-white/10 rounded-md px-3 text-sm text-white placeholder:text-gray-500 focus:outline-none focus:border-yellow-500 transition-colors filter-input-no-spinner"
                  type="number"
                  placeholder="0"
                  value={localFilters.ageMin || ''}
                  onChange={e => setLocalFilters(f => ({ ...f, ageMin: e.target.value }))}
                />
              </div>
              <div>
                <label className="text-sm text-gray-300 mb-2 block">Age (max)</label>
                <input
                  className="w-full h-9 bg-white/5 border border-white/10 rounded-md px-3 text-sm text-white placeholder:text-gray-500 focus:outline-none focus:border-yellow-500 transition-colors filter-input-no-spinner"
                  type="number"
                  placeholder="1440"
                  value={localFilters.ageMax || ''}
                  onChange={e => setLocalFilters(f => ({ ...f, ageMax: e.target.value }))}
                />
              </div>

              <div>
                <label className="text-sm text-gray-300 mb-2 block">Total Holders Min</label>
                <input
                  className="w-full h-9 bg-white/5 border border-white/10 rounded-md px-3 text-sm text-white placeholder:text-gray-500 focus:outline-none focus:border-yellow-500 transition-colors filter-input-no-spinner"
                  type="number"
                  placeholder="0"
                  value={localFilters.totalHoldersMin || ''}
                  onChange={e => setLocalFilters(f => ({ ...f, totalHoldersMin: e.target.value }))}
                />
              </div>
              <div>
                <label className="text-sm text-gray-300 mb-2 block">Total Holders Max</label>
                <input
                  className="w-full h-9 bg-white/5 border border-white/10 rounded-md px-3 text-sm text-white placeholder:text-gray-500 focus:outline-none focus:border-yellow-500 transition-colors filter-input-no-spinner"
                  type="number"
                  placeholder="10000"
                  value={localFilters.totalHoldersMax || ''}
                  onChange={e => setLocalFilters(f => ({ ...f, totalHoldersMax: e.target.value }))}
                />
              </div>
            </div>
          )}

          {activeTab === 'metrics' && (
            <div className="space-y-3">
              <div>
                <label className="text-xs text-gray-300 mb-1 block">Market Cap</label>
                <div className="grid grid-cols-2 gap-2">
                  <input className="w-full h-9 bg-white/5 border border-white/10 rounded-md px-3 text-sm text-white placeholder:text-gray-500 focus:outline-none focus:border-yellow-500 transition-colors filter-input-no-spinner" type="number" placeholder="Min" value={localFilters.marketCapMin || ''} onChange={e => setLocalFilters(f => ({ ...f, marketCapMin: e.target.value }))} />
                  <input className="w-full h-9 bg-white/5 border border-white/10 rounded-md px-3 text-sm text-white placeholder:text-gray-500 focus:outline-none focus:border-yellow-500 transition-colors filter-input-no-spinner" type="number" placeholder="Max" value={localFilters.marketCapMax || ''} onChange={e => setLocalFilters(f => ({ ...f, marketCapMax: e.target.value }))} />
                </div>
              </div>
            </div>
          )}

          {activeTab === 'socials' && (
            <div className="space-y-6">
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <label htmlFor="hasTwitter" className="text-sm text-gray-300">Has Twitter</label>
                  <Switch
                    id="hasTwitter"
                    checked={localFilters.hasTwitter || false}
                    onCheckedChange={(checked) => setLocalFilters(f => ({ ...f, hasTwitter: checked }))}
                  />
                </div>
                <div className="flex items-center justify-between">
                  <label htmlFor="hasTelegram" className="text-sm text-gray-300">Has Telegram</label>
                  <Switch
                    id="hasTelegram"
                    checked={localFilters.hasTelegram || false}
                    onCheckedChange={(checked) => setLocalFilters(f => ({ ...f, hasTelegram: checked }))}
                  />
                </div>
                <div className="flex items-center justify-between">
                  <label htmlFor="hasWebsite" className="text-sm text-gray-300">Has Website</label>
                  <Switch
                    id="hasWebsite"
                    checked={localFilters.hasWebsite || false}
                    onCheckedChange={(checked) => setLocalFilters(f => ({ ...f, hasWebsite: checked }))}
                  />
                </div>
                <div className="flex items-center justify-between">
                  <label htmlFor="hasAtLeastOneSocial" className="text-sm text-gray-300">At Least One Social</label>
                  <Switch
                    id="hasAtLeastOneSocial"
                    checked={localFilters.hasAtLeastOneSocial || false}
                    onCheckedChange={(checked) => setLocalFilters(f => ({ ...f, hasAtLeastOneSocial: checked }))}
                  />
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Bottom Buttons */}
        <div className="flex justify-end gap-3 pt-4 border-t border-[#2A2A2C]">
          <button
            onClick={onClose}
            className="px-4 py-2 text-sm rounded-md border border-white/10 bg-white/5 text-gray-300 hover:text-white hover:border-white/20 hover:bg-white/10 backdrop-blur-md transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={handleApply}
            className="px-4 py-2 text-sm rounded-md border border-yellow-400/40 bg-yellow-400/15 text-yellow-200 hover:text-black hover:bg-yellow-400 hover:border-yellow-300 shadow-[0_0_12px_rgba(234,179,8,0.35)] transition-colors"
          >
            Apply all
          </button>
        </div>
      </div>
    </div>
  );

  // Import Modal
  const importModal = showImportModal ? (
    <div className="fixed inset-0 z-[2147483601] flex items-start justify-center pt-16 md:pt-24 pb-28 bg-black/70 backdrop-blur-sm">
      <div className="filters-modal relative w-full max-w-[560px] mx-4 rounded-2xl border border-white/10 bg-[#0b0b0b]/85 backdrop-blur-xl shadow-2xl p-5 overflow-hidden" style={{ maxHeight: 'calc(100vh - 12rem)' }}>
        <style>{`
          .filters-modal textarea {
            background: rgba(17,19,24,0.90) !important;
            border: 1px solid #24262c !important;
            border-radius: 6px !important;
            padding: 12px !important;
            color: #ffffff !important;
            font-size: 0.875rem !important;
            font-family: monospace !important;
            resize: vertical !important;
            min-height: 200px !important;
          }
          .filters-modal textarea::placeholder { color: #6b7280 !important; }
          .filters-modal textarea:focus { outline: none !important; border-color: rgba(16, 185, 129, 0.6) !important; }
        `}</style>
        {/* Header */}
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-white">Import Filters</h2>
          <button onClick={() => setShowImportModal(false)} className="text-gray-400 hover:text-white transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Instructions */}
        <div className="mb-4">
          <p className="text-sm text-gray-300 mb-3">
            Paste your exported filters JSON below. You can export filters using the Export button in the main filters modal.
          </p>
        </div>

        {/* Textarea */}
        <div className="mb-4">
          <textarea
            id="import-textarea"
            placeholder='{"keywords": "example", "ageMin": "10", "ageMax": "60", "marketCapMin": "1000", ...}'
            className="w-full"
            autoFocus
          />
        </div>

        {/* Buttons */}
        <div className="flex justify-end gap-3">
          <button
            onClick={() => setShowImportModal(false)}
            className="px-4 py-2 text-sm rounded-md border border-white/10 text-gray-300 hover:text-white hover:border-white/20 transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={() => {
              const textarea = document.getElementById('import-textarea');
              const pasted = textarea?.value?.trim();
              if (!pasted) {
                toast.error('Please paste filters JSON', toastStyles.error);
                return;
              }
              try {
                let parsed = JSON.parse(pasted);

                // Check if this is the nested format from the user's JSON
                if (parsed.filters) {
                  // Transform nested format to flat format expected by UI
                  const transformed = {};

                  // Handle search keywords
                  if (parsed.filters.searchKeywords) {
                    transformed.keywords = parsed.filters.searchKeywords.join(', ');
                  }
                  if (parsed.filters.excludeKeywords) {
                    transformed.exclude = parsed.filters.excludeKeywords.join(', ');
                  }

                  // Handle nested min/max fields (only the ones actually used in the UI)
                  const fieldMappings = {
                    age: 'age',
                    bondingCurve: 'bcurve',
                    marketCap: 'marketCap',
                    holders: 'totalHolders'
                  };

                  Object.entries(fieldMappings).forEach(([nestedKey, flatKey]) => {
                    if (parsed.filters[nestedKey]) {
                      if (parsed.filters[nestedKey].min !== null && parsed.filters[nestedKey].min !== undefined) {
                        transformed[`${flatKey}Min`] = parsed.filters[nestedKey].min;
                      }
                      if (parsed.filters[nestedKey].max !== null && parsed.filters[nestedKey].max !== undefined) {
                        transformed[`${flatKey}Max`] = parsed.filters[nestedKey].max;
                      }
                    }
                  });

                  // Handle boolean fields (only the ones actually used in the UI)
                  const booleanFields = [
                    'website', 'telegram', 'twitterExists', 'atLeastOneSocial'
                  ];

                  booleanFields.forEach(field => {
                    if (parsed.filters[field] !== undefined) {
                      const uiFieldMap = {
                        'website': 'hasWebsite',
                        'telegram': 'hasTelegram',
                        'twitterExists': 'hasTwitter',
                        'atLeastOneSocial': 'hasAtLeastOneSocial'
                      };
                      transformed[uiFieldMap[field] || field] = parsed.filters[field];
                    }
                  });



                  parsed = transformed;
                }

                setLocalFilters(parsed);
                toast.success('Filters imported successfully', toastStyles.success);
                setShowImportModal(false);
              } catch (e) {
                toast.error('Invalid JSON format', toastStyles.error);
              }
            }}
            className="px-4 py-2 text-sm rounded-md border border-emerald-400/40 bg-emerald-400/15 text-emerald-200 hover:text-black hover:bg-emerald-400 hover:border-emerald-300 shadow-[0_0_12px_rgba(16,185,129,0.35)] transition-colors"
          >
            Import Filters
          </button>
        </div>
      </div>
    </div>
  ) : null;

  return (
    <>
      {typeof window !== 'undefined' ? createPortal(modal, document.body) : null}
      {typeof window !== 'undefined' ? createPortal(importModal, document.body) : null}
    </>
  );
}

function DisplaySettingsContent({ settings, setSettings, advanced, setAdvanced, onSave }) {
  function toggleRowOption(key) {
    setAdvanced(prev => ({
      ...prev,
      rowOptions: {
        ...prev.rowOptions,
        [key]: !prev.rowOptions[key]
      }
    }));
  }
  function toggleMetric(key) {
    setAdvanced(prev => ({
      ...prev,
      metrics: {
        ...prev.metrics,
        [key]: !prev.metrics[key]
      }
    }));
  }
  function setFontSize(size) {
    setAdvanced(prev => ({ ...prev, fontSize: size }));
  }
  return (
    <div className="flex flex-col h-full min-h-0 overflow-hidden space-y-6">
      {/* Metrics */}
      <div>
        <div className="text-white font-medium mb-2">Metrics</div>
        <div className="flex gap-2 flex-wrap mb-2">
          <button className={`px-4 py-2 rounded-lg border font-bold ${advanced?.metrics?.mcap ? 'btn-neon-green' : 'border-border text-white bg-black'}`} onClick={() => toggleMetric('mcap')}>MCAP</button>
          <button className={`px-4 py-2 rounded-lg border font-bold ${advanced?.metrics?.volume ? 'btn-neon-green' : 'border-border text-white bg-black'}`} onClick={() => toggleMetric('volume')}>Volume</button>
          <button className={`px-4 py-2 rounded-lg border font-bold ${advanced?.metrics?.fees ? 'btn-neon-green' : 'border-border text-white bg-black'}`} onClick={() => toggleMetric('fees')}>Fees</button>
          <button className={`px-4 py-2 rounded-lg border font-bold ${advanced?.metrics?.tx ? 'btn-neon-green' : 'border-border text-white bg-black'}`} onClick={() => toggleMetric('tx')}>TX</button>
        </div>
        <div className="flex gap-2 flex-wrap">
          {Object.entries(advanced.rowOptions).map(([key, val]) => (
            <button key={key} className={`px-4 py-2 rounded-lg border font-bold ${val ? 'btn-neon-green' : 'border-border text-white bg-black'}`} onClick={() => toggleRowOption(key)}>
              {key.replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase())}
            </button>
          ))}
        </div>
      </div>
      {/* Font Size */}
      <div>
        <div className="text-white font-medium mb-2">Card Size</div>
        <div className="flex gap-2 flex-wrap">
          <button className={`px-4 py-2 rounded-lg border font-bold ${advanced.fontSize === 'small' ? 'btn-neon-green' : 'border-border text-white bg-black'}`} onClick={() => setFontSize('small')}>Small</button>
          <button className={`px-4 py-2 rounded-lg border font-bold ${advanced.fontSize === 'large' ? 'btn-neon-green' : 'border-border text-white bg-black'}`} onClick={() => setFontSize('large')}>Large</button>
        </div>
      </div>
      {/* Grey toggle, advanced toggles (unchanged) */}
      <div className="flex flex-col gap-2">
        <label className="flex items-center gap-3 cursor-pointer">
          <input type="checkbox" className="accent-accent w-5 h-5" checked={advanced.hideSearchBar} onChange={() => setAdvanced(prev => ({ ...prev, hideSearchBar: !prev.hideSearchBar }))} />
          <span className="text-white font-medium">Hide Search Bar</span>
        </label>
        <label className="flex items-center gap-3 cursor-pointer">
          <input type="checkbox" className="accent-accent w-5 h-5" checked={advanced.circleImages} onChange={() => setAdvanced(prev => ({ ...prev, circleImages: !prev.circleImages }))} />
          <span className="text-white font-medium">Circle Images</span>
        </label>
        <label className="flex items-center gap-3 cursor-pointer">
          <input type="checkbox" className="accent-accent w-5 h-5" checked={advanced.progressRing} onChange={() => setAdvanced(prev => ({ ...prev, progressRing: !prev.progressRing }))} />
          <span className="text-white font-medium">Progress Ring</span>
        </label>
        <label className="flex items-center gap-3 cursor-pointer">
          <input type="checkbox" className="accent-accent w-5 h-5" checked={advanced.compactTables} onChange={() => setAdvanced(prev => ({ ...prev, compactTables: !prev.compactTables }))} />
          <span className="text-white font-medium">Compact Tables</span>
        </label>
      </div>
      <div className="flex justify-end mt-6">
        <button className="btn-neon-green px-6 py-2 rounded-lg font-bold" onClick={onSave}>Save Changes</button>
      </div>
    </div>
  );
}

const allowedColors = [
  '#18191c', '#1a1a1a', '#2a2a2a', '#3a3a3a',
  '#111', '#222', '#333', '#444',
  '#66FF99', '#00FFC6', '#FF6B6B', '#4ECDC4',
  '#45B7D1', '#96CEB4', '#FFEAA7', '#DDA0DD'
];
function safeDisplaySettings(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const { paddingX, paddingY, syncPadding, cardBg, gridBg, border } = raw;
  return {
    paddingX: typeof paddingX === 'number' ? paddingX : 16,
    paddingY: typeof paddingY === 'number' ? paddingY : 16,
    syncPadding: typeof syncPadding === 'boolean' ? syncPadding : true,
    cardBg: allowedColors.includes(cardBg) ? cardBg : '#18191c',
    gridBg: allowedColors.includes(gridBg) ? gridBg : '#111',
    border: allowedColors.includes(border) ? border : '#66FF99',
  };
}
function safeAdvancedSettings(raw) {
  if (!raw || typeof raw !== 'object') {
    // Return default structure instead of null
    return {
      metrics: {
        mcap: false,
        volume: false,
        price: false,
        change: false,
        holders: false,
        liquidity: false,
        fees: false,
        tx: false
      },
      rowOptions: {
        top10: false,

        holders: false,
        bundlers: false
      },
      fontSize: 'medium',
      compactTables: false,
      circleImages: false,
      progressRing: false,
      hideSearchBar: false,
      showTradeButtons: true,
      showProgressBars: true
    };
  }

  // Ensure all required objects exist
  if (!raw.metrics || typeof raw.metrics !== 'object') {
    raw.metrics = {
      mcap: false,
      volume: false,
      price: false,
      change: false,
      holders: false,
      liquidity: false,
      fees: false,
      tx: false
    };
  }

  if (!raw.rowOptions || typeof raw.rowOptions !== 'object') {
    raw.rowOptions = {
      top10: false,
      holders: false,
      bundlers: false
    };
  }

  // Ensure all other properties have defaults
  raw.fontSize = raw.fontSize || 'medium';
  raw.compactTables = raw.compactTables || false;
  raw.circleImages = raw.circleImages || false;
  raw.progressRing = raw.progressRing || false;
  raw.hideSearchBar = raw.hideSearchBar || false;
  raw.showTradeButtons = raw.showTradeButtons !== false; // default to true
  raw.showProgressBars = raw.showProgressBars !== false; // default to true

  return raw;
}

// Custom scrollbar styles
const customScrollbarStyles = `
  /* Advanced page specific styles - ensure no page scrolling */
  .advanced-page {
    position: fixed !important;
    top: 68px !important;
    left: 0 !important;
    right: 0 !important;
    bottom: 50px !important;
    height: auto !important;
    width: 100vw !important;
    overflow: hidden !important;
    z-index: 1 !important;
    background: #000;
    padding-top: 20px !important;
    padding-bottom: 20px !important;
  }

  /* Mobile Pill Navigation Styles */
  .pill-nav-container-mobile {
    width: 100%;
    display: flex;
    justify-content: center;
    padding: 0 1rem;
    box-sizing: border-box;
  }

  .advanced-mobile-nav {
    --nav-h: 42px;
    --pill-pad-x: 12px;
    --pill-gap: 2px;
    width: 100%;
    display: flex;
    align-items: center;
    box-sizing: border-box;
  }

  .advanced-mobile-nav .pill-nav-items {
    position: relative;
    display: flex;
    align-items: center;
    height: var(--nav-h);
    background: #000000;
    border-radius: 9999px;
    border: 1px solid #232323;
    width: 100%;
  }

  .advanced-mobile-nav .pill-list {
    list-style: none;
    display: flex;
    align-items: stretch;
    gap: var(--pill-gap);
    margin: 0;
    padding: 3px;
    height: 100%;
    width: 100%;
    justify-content: center;
    overflow-x: auto;
    scrollbar-width: none;
    -ms-overflow-style: none;
    -webkit-overflow-scrolling: touch;
  }

  /* Safari iOS specific centering fix */
  @supports (-webkit-touch-callout: none) {
    .advanced-mobile-nav .pill-list {
      justify-content: center !important;
      -webkit-justify-content: center !important;
    }

    .pill-nav-container-mobile {
      justify-content: center !important;
      -webkit-justify-content: center !important;
    }
  }

  .advanced-mobile-nav .pill-list::-webkit-scrollbar {
    display: none;
  }

  .advanced-mobile-nav .pill-list > li {
    display: flex;
    height: 100%;
  }

  .advanced-mobile-nav .pill {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    height: 100%;
    padding: 0 var(--pill-pad-x);
    background: #EAB308;
    color: #000000;
    text-decoration: none;
    border-radius: 9999px;
    box-sizing: border-box;
    font-weight: 600;
    font-size: 12px;
    line-height: 1;
    text-transform: uppercase;
    letter-spacing: 0.1px;
    white-space: nowrap;
    cursor: pointer;
    position: relative;
    overflow: hidden;
    transition: all 0.3s ease;
    flex-shrink: 0;
  }

  .advanced-mobile-nav .pill:not(.is-active) {
    background: transparent;
    color: rgba(234, 179, 8, 0.6);
  }


  .advanced-mobile-nav .pill .label-stack {
    position: relative;
    display: inline-block;
    line-height: 1;
    z-index: 2;
  }

  .advanced-mobile-nav .pill .pill-label {
    position: relative;
    z-index: 2;
    display: inline-block;
    line-height: 1;
  }

  .advanced-mobile-nav .pill.is-active::after {
    content: '';
    position: absolute;
    bottom: -6px;
    left: 50%;
    transform: translateX(-50%);
    width: 12px;
    height: 12px;
    background: #EAB308;
    border-radius: 50px;
    z-index: 4;
  }
  
  /* Custom scrollbar for advanced columns only */
  .advanced-page .custom-scrollbar {
    overflow-y: auto !important;
    overflow-x: hidden !important;
  }
  .advanced-page .custom-scrollbar::-webkit-scrollbar {
    display: block !important;
    width: 8px !important;
    height: 8px !important;
  }
  .advanced-page .custom-scrollbar::-webkit-scrollbar-track {
    background: rgba(255, 255, 255, 0.1);
    border-radius: 3px;
  }
  .advanced-page .custom-scrollbar::-webkit-scrollbar-thumb {
    background: rgba(255, 255, 255, 0.3);
    border-radius: 3px;
  }
  .advanced-page .custom-scrollbar::-webkit-scrollbar-thumb:hover {
    background: rgba(255, 255, 255, 0.5);
  }
  
  /* Hide scrollbars for advanced mobile columns */
  .advanced-page .no-scrollbar {
    -ms-overflow-style: none;
    scrollbar-width: none;
  }
  .advanced-page .no-scrollbar::-webkit-scrollbar {
    display: none;
  }
  
  /* Mobile advanced column scrolling */
  .advanced-page .advanced-column-scroll {
    overflow-y: auto !important;
    overflow-x: hidden !important;
    -webkit-overflow-scrolling: touch !important;
  }
`;

// Context for buy amount in advanced page
const AdvancedBuyAmountContext = React.createContext();

export function useAdvancedBuyAmount() {
  const context = React.useContext(PulseBuyAmountContext);
  if (!context) {
    // Fallback to localStorage if context not available
    const stored = typeof window !== 'undefined' ? localStorage.getItem('advanced-buy-amount') : null;
    return {
      buyAmount: stored || '0.01',
      setBuyAmount: (value) => {
        if (typeof window !== 'undefined') {
          localStorage.setItem('advanced-buy-amount', value);
        }
      }
    };
  }
  return context;
}

function AdvancedContent({ buyAmount = '0.01' }) {
  const router = useRouter();

  // Buy amount state (persisted in localStorage)
  const [advancedBuyAmount, setAdvancedBuyAmount] = useState(() => {
    if (typeof window !== 'undefined') {
      const stored = localStorage.getItem('advanced-buy-amount');
      return stored || '0.01';
    }
    return '0.01';
  });

  // Update localStorage when buy amount changes
  useEffect(() => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('advanced-buy-amount', advancedBuyAmount);
    }
  }, [advancedBuyAmount]);
  // Trigger re-render when tokens are hidden/unhidden from footer controls
  const [hiddenTokensVersion, setHiddenTokensVersion] = useState(0);
  useEffect(() => {
    const onHide = () => setHiddenTokensVersion(v => v + 1);
    const onUnhide = () => setHiddenTokensVersion(v => v + 1);
    document.addEventListener('advanced-token-hidden', onHide);
    document.addEventListener('advanced-token-unhidden', onUnhide);
    return () => {
      document.removeEventListener('advanced-token-hidden', onHide);
      document.removeEventListener('advanced-token-unhidden', onUnhide);
    };
  }, []);

  // Use new context integration
  const mainContext = useMainContext();
  const tradingContext = useTradingContext();

  // Safety check to ensure context is initialized
  if (!tradingContext) {
    return null;
  }

  const { publicKey } = tradingContext || { publicKey: null };


  // Initialize activeTab state BEFORE using it in hooks
  const [activeTab, setActiveTab] = useState(() => {
    // Default to 'new' (Newly Created) on both mobile and desktop screens
    // Available tabs: 'new', 'about', 'graduated'
    return 'new';
  });


  // Keep some UI-related functions for compatibility
  const setShowConnectModal = mainContext.setShowConnectModal;
  const setLoadingState = mainContext.setLoadingState;
  const clearLoadingState = mainContext.clearLoading;
  const getLoadingState = mainContext.getLoadingState;
  const setError = mainContext.setError;
  const clearError = mainContext.clearError;

  // Removed separate graduated tokens state - now using database field
  const [filters, setFilters] = useState({});
  const [showFilters, setShowFilters] = useState(false);
  const [filterModalOpen, setFilterModalOpen] = useState(false);
  const [displaySettings, setDisplaySettings] = useState(safeDisplaySettings(
    typeof window !== 'undefined' ? secureStorage.getItem('advancedDisplaySettings') : null
  ));
  const [advanced, setAdvanced] = useState(safeAdvancedSettings(
    typeof window !== 'undefined' ? secureStorage.getItem('advancedAdvancedSettings') : null
  ));
  const [pausedColumns, setPausedColumns] = useState(new Set());
  const [lastUpdate, setLastUpdate] = useState(Date.now());
  const [isConnected, setIsConnected] = useState(false);
  const [socketConnected, setSocketConnected] = useState(false);
  const [showAdvancedTradeSettings, setShowAdvancedTradeSettings] = useState(false);
  const [advancedTradeSettings, setAdvancedTradeSettings] = useState({});

  // Local state
  // REMOVED: page state - no pagination needed (PumpFun style)
  const [quickBuyAmount, setQuickBuyAmount] = useState('0.01');
  const [tradePreset, setTradePreset] = useState('P1');
  const [trackedWallets, setTrackedWallets] = useState([]);
  const [filterModals, setFilterModals] = useState({ new: false, about: false, graduated: false });


  const [isMobile, setIsMobile] = useState(false);
  const [displaySettingsModalOpen, setDisplaySettingsModalOpen] = useState(false);
  const [displaySettingsClosing, setDisplaySettingsClosing] = useState(false);
  const [showTradeSettings, setShowTradeSettings] = useState(false);
  const [showImportExport, setShowImportExport] = useState(false);
  const [showImportModal, setShowImportModal] = useState(false);
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false);
  const [advancedFilters, setAdvancedFilters] = useState({});
  const [selectedToken, setSelectedToken] = useState(null);
  // In the Advanced component, add state for trade settings:
  const [tradeSettings, setTradeSettings] = useState({
    mode: 'buy',
    preset: 1,
    slippage: 20,
    priority: 0.001,
    bribe: 0.0002010,
    autoBribe: false,
    autoBribeMax: 0.001,
    mevProtection: false,
  });

  // Note: Removed body scroll locking since we now use proper full-screen layout
  // The new layout structure handles scrolling properly without interfering with footer

  // Pause/play state for each column
  const [columnPauseState, setColumnPauseState] = useState({
    new: false,      // false = playing, true = paused
    about: false,    // false = playing, true = paused
    graduated: false // false = playing, true = paused
  });

  // Track which columns were manually paused (not by hover)
  const [manuallyPausedColumns, setManuallyPausedColumns] = useState({
    new: false,
    about: false,
    graduated: false
  });

  // Determine refresh interval based on column pause states
  // If ANY column is playing (not paused), keep refreshing. Only stop if ALL columns are paused.
  const anyColumnPlaying = !columnPauseState.new || !columnPauseState.about || !columnPauseState.graduated;
  const effectiveRefreshInterval = anyColumnPlaying ? 5000 : 0;

  // Use Raydium adapter for pure Raydium data (like Explorer - no backend data)
  // 1️⃣ NEW TOKENS HOOK
  const {
    tokens: newTokens,
    loadMore: loadMoreNew,
    hasMore: hasMoreNew,
    isLoading: loadingNew
  } = useRaydiumExplorerAdapter({
    sortField: 'new',
    search: '',
    platformId: 'all',
    enableAnimations: !columnPauseState.new,
    refreshInterval: columnPauseState.new ? 0 : 5000,
    includeNsfw: true
  });

  // 2️⃣ ABOUT TO GRADUATE TOKENS HOOK
  const {
    tokens: aboutTokens,
    loadMore: loadMoreAbout,
    hasMore: hasMoreAbout,
    isLoading: loadingAbout
  } = useRaydiumExplorerAdapter({
    sortField: 'finishingRate',
    search: '',
    platformId: 'all',
    enableAnimations: !columnPauseState.about,
    refreshInterval: columnPauseState.about ? 0 : 5000,
    includeNsfw: true
  });

  // 3️⃣ GRADUATED TOKENS HOOK
  const {
    tokens: graduatedTokens,
    loadMore: loadMoreGraduated,
    hasMore: hasMoreGraduated,
    isLoading: loadingGraduated
  } = useRaydiumExplorerAdapter({
    sortField: 'graduated',
    search: '',
    platformId: 'all',
    enableAnimations: !columnPauseState.graduated,
    refreshInterval: columnPauseState.graduated ? 0 : 5000,
    includeNsfw: true
  });

  // Alias for compatibility - Use specific lists instead
  const allTokens = [];

  // Debounce hover effects to prevent rapid state changes
  const hoverTimeouts = useRef({});

  const debouncedColumnHover = (columnKey, isHovering) => {
    if (hoverTimeouts.current[columnKey]) {
      clearTimeout(hoverTimeouts.current[columnKey]);
    }

    hoverTimeouts.current[columnKey] = setTimeout(() => {
      if (!manuallyPausedColumns[columnKey]) {
        setColumnPauseState(prev => ({
          ...prev,
          [columnKey]: isHovering
        }));
      }
    }, 50); // 50ms debounce
  };

  // Cleanup hover timeouts on unmount
  useEffect(() => {
    return () => {
      const timeouts = hoverTimeouts.current || {};
      Object.values(timeouts).forEach(timeout => {
        if (timeout) clearTimeout(timeout);
      });
    };
  }, []);




  // Get loading state for this component
  const loadingKey = 'advanced-tokens';
  const loadingState = getLoadingState('component', loadingKey) || null;
  // Do not block Advanced page with loading state; render instantly
  const loading = false;

  // Track if we've already fetched tokens initially
  const hasInitialFetch = useRef(false);

  // Simple token loading - Raydium data loads automatically via useRaydiumExplorerAdapter
  // No need for complex fetching logic since data comes directly from Raydium
  useEffect(() => {

    if (newTokens.length > 0 || aboutTokens.length > 0 || graduatedTokens.length > 0) {
      clearError('tokens');
    }
  }, [newTokens, aboutTokens, graduatedTokens]);

  useEffect(() => {
    // Load saved filters from localStorage with better error handling
    const loadSavedFilters = async () => {
      // SSR guard - don't access localStorage during server-side rendering
      if (typeof window === 'undefined' || typeof localStorage === 'undefined') {
        return;
      }

      try {
        const savedFilters = localStorage.getItem('Trustfun-advanced-filters');
        if (savedFilters && typeof savedFilters === 'string') {
          const parsedFilters = JSON.parse(savedFilters);
          if (parsedFilters && typeof parsedFilters === 'object') {
            setFilters(prev => ({
              ...prev,
              new: parsedFilters.new || {},
              about: parsedFilters.about || {},
              graduated: parsedFilters.graduated || {}
            }));
          }
        }
      } catch (error) {
        console.error('Failed to parse saved filters:', error);
        // Clear invalid saved filters
        if (typeof localStorage !== 'undefined') {
          localStorage.removeItem('Trustfun-advanced-filters');
        }
        // Reset to empty filters if parsing fails
        setFilters({
          new: {},
          about: {},
          graduated: {}
        });
      }
    };

    loadSavedFilters();
  }, []); // No dependencies needed since we removed fetchTokens logic

  // Debug effect to monitor token loading
  useEffect(() => {
    // Token loading monitoring (silent)
  }, [allTokens.length]);

  // Token loading is now handled by useRaydiumExplorerAdapter hook
  // No manual fetching needed

  useEffect(() => {
    // SSR guard - don't access window during server-side rendering
    if (typeof window === 'undefined') {
      return;
    }

    function handleResize() {
      const wasMobile = isMobile;
      const nowMobile = window.innerWidth < 768;
      setIsMobile(nowMobile);

      // If switching from desktop to mobile, default to 'new' tab
      // If switching from mobile to desktop, default to 'trending' tab
      if (wasMobile !== nowMobile) {
        if (nowMobile && activeTab === 'trending') {
          setActiveTab('new');
        } else if (!nowMobile && activeTab === 'new') {
          setActiveTab('trending');
        }
      }
    }
    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [isMobile, activeTab]);


  // Apply comprehensive filtering
  const safeTokens = Array.isArray(allTokens) ? allTokens : [];

  // Comprehensive filter function that applies all modal filters
  const applyFilters = (token) => {
    if (!token || typeof token !== 'object') return false;

    // Get current section filters
    const currentFilters = filters[activeTab] || {};

    // Keyword filtering
    if (currentFilters.keywords) {
      const keywords = currentFilters.keywords.toLowerCase().split(',').map(k => k.trim());
      const tokenText = `${token.name || ''} ${token.symbol || ''} ${token.contract || ''} ${token.address || ''} ${token.mint || ''}`.toLowerCase();
      if (!keywords.some(keyword => tokenText.includes(keyword))) return false;
    }

    // Exclude keywords
    if (currentFilters.exclude) {
      const excludeKeywords = currentFilters.exclude.toLowerCase().split(',').map(k => k.trim());
      const tokenText = `${token.name || ''} ${token.symbol || ''} ${token.contract || ''} ${token.address || ''} ${token.mint || ''}`.toLowerCase();
      if (excludeKeywords.some(keyword => tokenText.includes(keyword))) return false;
    }

    // Bonding curve percentage filtering
    if (currentFilters.bcurveMin !== undefined && currentFilters.bcurveMin !== '') {
      const min = parseFloat(currentFilters.bcurveMin);
      if (token.bondingCurvePercent < min) return false;
    }
    if (currentFilters.bcurveMax !== undefined && currentFilters.bcurveMax !== '') {
      const max = parseFloat(currentFilters.bcurveMax);
      if (token.bondingCurvePercent > max) return false;
    }

    // Age filtering (in minutes) - ✅ CRITICAL FIX: Add null checks for token.createdAt
    if (currentFilters.ageMin !== undefined && currentFilters.ageMin !== '') {
      const minAge = parseFloat(currentFilters.ageMin);
      // ✅ Safe date handling with null check
      const createdTime = token.created_timestamp || (token.createdAt ? new Date(token.createdAt).getTime() : 0);
      if (createdTime > 0) {
        const tokenAge = (Date.now() - createdTime) / (1000 * 60);
        if (tokenAge < minAge) return false;
      }

    }
    if (currentFilters.ageMax !== undefined && currentFilters.ageMax !== '') {
      const maxAge = parseFloat(currentFilters.ageMax);
      // ✅ Safe date handling with null check
      // Skip tokens without creation date (don't filter them out)
      const createdTime = token.created_timestamp || (token.createdAt ? new Date(token.createdAt).getTime() : 0);
      if (createdTime > 0) {
        const tokenAge = (Date.now() - createdTime) / (1000 * 60);
        if (tokenAge > maxAge) return false;
      }

    }




    // Total holders filtering
    if (currentFilters.totalHoldersMin !== undefined && currentFilters.totalHoldersMin !== '') {
      const min = parseFloat(currentFilters.totalHoldersMin);
      if ((token.holderCount || 0) < min) return false;
    }
    if (currentFilters.totalHoldersMax !== undefined && currentFilters.totalHoldersMax !== '') {
      const max = parseFloat(currentFilters.totalHoldersMax);
      if ((token.holderCount || 0) > max) return false;
    }


    // Market cap filtering
    if (currentFilters.marketCapMin !== undefined && currentFilters.marketCapMin !== '') {
      const min = parseFloat(currentFilters.marketCapMin);
      if ((token.marketCap || 0) < min) return false;
    }
    if (currentFilters.marketCapMax !== undefined && currentFilters.marketCapMax !== '') {
      const max = parseFloat(currentFilters.marketCapMax);
      if ((token.marketCap || 0) > max) return false;
    }



    // Social presence filtering
    if (currentFilters.hasTwitter && !(token.twitter || token.socials?.twitter)) return false;
    if (currentFilters.hasTelegram && !(token.telegram || token.socials?.telegram)) return false;
    if (currentFilters.hasWebsite && !(token.website || token.socials?.website)) return false;
    if (currentFilters.hasAtLeastOneSocial) {
      const hasAnySocial = token.twitter || token.socials?.twitter || token.telegram || token.socials?.telegram || token.website || token.socials?.website;
      if (!hasAnySocial) return false;
    }

    return true;
  };

  // Use tokens directly for filtering and display
  const tokensToFilter = safeTokens;

  // Apply filters per column/section
  const applyFiltersForSection = (token, section) => {
    if (!token || typeof token !== 'object') return false;

    // Get section-specific filters
    const currentFilters = filters[section] || {};

    // Keyword filtering
    if (currentFilters.keywords) {
      const keywords = currentFilters.keywords.toLowerCase().split(',').map(k => k.trim());
      const tokenText = `${token.name || ''} ${token.symbol || ''} ${token.contract || ''} ${token.address || ''} ${token.mint || ''}`.toLowerCase();
      if (!keywords.some(keyword => tokenText.includes(keyword))) return false;
    }

    // Exclude keywords
    if (currentFilters.exclude) {
      const excludeKeywords = currentFilters.exclude.toLowerCase().split(',').map(k => k.trim());
      const tokenText = `${token.name || ''} ${token.symbol || ''} ${token.contract || ''} ${token.address || ''} ${token.mint || ''}`.toLowerCase();
      if (excludeKeywords.some(keyword => tokenText.includes(keyword))) return false;
    }

    // Bonding curve percentage filtering
    if (currentFilters.bcurveMin !== undefined && currentFilters.bcurveMin !== '') {
      const min = parseFloat(currentFilters.bcurveMin);
      if (token.bondingCurvePercent < min) return false;
    }
    if (currentFilters.bcurveMax !== undefined && currentFilters.bcurveMax !== '') {
      const max = parseFloat(currentFilters.bcurveMax);
      if (token.bondingCurvePercent > max) return false;
    }

    // Age filtering (in minutes) - ✅ CRITICAL FIX: Add null checks for token.createdAt
    if (currentFilters.ageMin !== undefined && currentFilters.ageMin !== '') {
      const minAge = parseFloat(currentFilters.ageMin);
      // Skip tokens without creation date (don't filter them out)
      const createdTime = token.created_timestamp || (token.createdAt ? new Date(token.createdAt).getTime() : 0);
      if (createdTime > 0) {
        const tokenAge = (Date.now() - createdTime) / (1000 * 60);
        if (tokenAge < minAge) return false;
      }
    }
    if (currentFilters.ageMax !== undefined && currentFilters.ageMax !== '') {
      const maxAge = parseFloat(currentFilters.ageMax);
      // Skip tokens without creation date (don't filter them out)
      const createdTime = token.created_timestamp || (token.createdAt ? new Date(token.createdAt).getTime() : 0);
      if (createdTime > 0) {
        const tokenAge = (Date.now() - createdTime) / (1000 * 60);
        if (tokenAge > maxAge) return false;
      }
    }



    // Total holders filtering
    if (currentFilters.totalHoldersMin !== undefined && currentFilters.totalHoldersMin !== '') {
      const min = parseFloat(currentFilters.totalHoldersMin);
      if ((token.holderCount || 0) < min) return false;
    }
    if (currentFilters.totalHoldersMax !== undefined && currentFilters.totalHoldersMax !== '') {
      const max = parseFloat(currentFilters.totalHoldersMax);
      if ((token.holderCount || 0) > max) return false;
    }


    // Market cap filtering
    if (currentFilters.marketCapMin !== undefined && currentFilters.marketCapMin !== '') {
      const min = parseFloat(currentFilters.marketCapMin);
      if ((token.marketCap || 0) < min) return false;
    }
    if (currentFilters.marketCapMax !== undefined && currentFilters.marketCapMax !== '') {
      const max = parseFloat(currentFilters.marketCapMax);
      if ((token.marketCap || 0) > max) return false;
    }



    // Social presence filtering
    if (currentFilters.hasTwitter && !(token.twitter || token.socials?.twitter)) return false;
    if (currentFilters.hasTelegram && !(token.telegram || token.socials?.telegram)) return false;
    if (currentFilters.hasWebsite && !(token.website || token.socials?.website)) return false;
    if (currentFilters.hasAtLeastOneSocial) {
      const hasAnySocial = token.twitter || token.socials?.twitter || token.telegram || token.socials?.telegram || token.website || token.socials?.website;
      if (!hasAnySocial) return false;
    }

    return true;
  };

  // Filter tokens for each section (Raw live computation)
  // Filter tokens for each section (Raw live computation)
  // Filter tokens for each section using specific data sources
  const newlyCreatedRaw = useMemo(() => newTokens.filter(t => {
    // Just apply user filters + safety check against graduated appearing here
    // STRICT FILTER: Only show default curve tokens
    return t.defaultCurve === true && !t.graduated && applyFiltersForSection(t, 'new');
  }), [newTokens, filters.new]);

  const aboutToGraduateRaw = useMemo(() => {
    const list = aboutTokens.filter(t => {
      // Filter for heating up tokens
      // Logic: Show anything that is NOT graduated (including 100% filled awaiting migration)
      const isAboutToGraduate = !t.graduated;
      // STRICT FILTER: Only show default curve tokens
      return t.defaultCurve === true && isAboutToGraduate && applyFiltersForSection(t, 'about');
    });
    // Client-side sort: User requested sorting by Market Cap for 'About to Graduate'
    return list.sort((a, b) => (b.marketCap || 0) - (a.marketCap || 0));
  }, [aboutTokens, filters.about]);

  const graduatedRaw = useMemo(() => graduatedTokens.filter(t => {
    // Just apply filters, API guarantees graduated status
    // STRICT FILTER: Only show default curve tokens
    return t.defaultCurve === true && applyFiltersForSection(t, 'graduated');
  }), [graduatedTokens, filters.graduated]);

  // Frozen state for columns (Pause/Play functionality) - These hold the displayed tokens
  const [newlyCreatedFiltered, setNewlyCreatedFiltered] = useState([]);
  const [aboutToGraduateFiltered, setAboutToGraduateFiltered] = useState([]);
  const [graduatedFiltered, setGraduatedFiltered] = useState([]);

  // Sync effects to update displayed tokens
  // Note: We don't need to check columnPauseState here because we set refreshInterval: 0 
  // in the hooks above when paused. This ensures loadMore() updates still pass through.
  useEffect(() => {
    setNewlyCreatedFiltered(newlyCreatedRaw);
  }, [newlyCreatedRaw]);

  useEffect(() => {
    setAboutToGraduateFiltered(aboutToGraduateRaw);
  }, [aboutToGraduateRaw]);

  useEffect(() => {
    setGraduatedFiltered(graduatedRaw);
  }, [graduatedRaw]);

  // PUMPFUN ADVANCED STYLE: Infinite scroll for each category
  const [loadingMore, setLoadingMore] = useState({
    new: false,
    about: false,
    graduated: false
  });
  const [hasMoreTokens, setHasMoreTokens] = useState({
    new: true,
    about: true,
    graduated: true
  });

  const loadMoreTokens = tradingContext.loadMoreTokens || (() => { });

  // Load more tokens for specific category (automatic on scroll)
  // Load more tokens for specific category (automatic on scroll)
  const handleLoadMore = async (category) => {
    // Determine which loader to use
    const loadFn =
      category === 'new' ? loadMoreNew :
        category === 'about' ? loadMoreAbout :
          category === 'graduated' ? loadMoreGraduated : null;

    const hasMore =
      category === 'new' ? hasMoreNew :
        category === 'about' ? hasMoreAbout :
          category === 'graduated' ? hasMoreGraduated : false;

    const isLoading =
      category === 'new' ? loadingNew :
        category === 'about' ? loadingAbout :
          category === 'graduated' ? loadingGraduated : false;

    // Check if we should load more
    if (!loadFn || !hasMore || isLoading || loadingMore[category]) return;

    setLoadingMore(prev => ({ ...prev, [category]: true }));

    try {
      // Call Raydium's loadMore function
      await loadFn();
    } catch (error) {
      console.error(`Error loading more ${category} tokens:`, error);
    } finally {
      // Ensure loading state is always reset
      setLoadingMore(prev => ({ ...prev, [category]: false }));
    }
  };

  // Scroll detection for each column
  const handleColumnScroll = (category, event) => {
    // Safety check: ensure event and event.target exist
    if (!event || !event.target) {
      console.warn('handleColumnScroll: Invalid event object');
      return;
    }

    const { scrollTop, scrollHeight, clientHeight } = event.target;
    const scrollThreshold = 200; // pixels from bottom

    // Safety check: ensure values are valid numbers
    if (
      typeof scrollTop !== 'number' ||
      typeof scrollHeight !== 'number' ||
      typeof clientHeight !== 'number' ||
      isNaN(scrollTop) ||
      isNaN(scrollHeight) ||
      isNaN(clientHeight)
    ) {
      console.warn('handleColumnScroll: Invalid scroll values', { scrollTop, scrollHeight, clientHeight });
      return;
    }

    // Check if user is near the bottom
    if (scrollTop + clientHeight >= scrollHeight - scrollThreshold) {
      handleLoadMore(category);
    }
  };

  const handleTrackWallet = (wallet) => {
    const label = prompt('Enter a name or emoji for this wallet:', '👛');
    if (wallet && label !== null) {
      setTrackedWallets(wlts => [...wlts, { address: wallet, label: label || '👛' }]);
    }
  };

  const handleFilterApply = (section, newFilters) => {
    try {
      setFilters(prev => ({
        ...prev,
        [section]: newFilters || {}
      }));

      // Save filters to localStorage for this specific section
      const allFilters = {
        ...filters,
        [section]: newFilters || {}
      };
      localStorage.setItem('Trustfun-advanced-filters', JSON.stringify(allFilters));

      // Filters are now applied - they will be used in the token filtering logic
      toast.success(`Filters applied to ${section} section`, toastStyles.success);
    } catch (error) {
      console.error('Error applying filters:', error);
      toast.error('Error applying filters', toastStyles.error);
    }
  };

  const openFilterModal = (section) => {
    try {
      setFilterModals(prev => ({
        ...prev,
        [section]: true
      }));
    } catch (error) {
      console.error('Error opening filter modal:', error);
      toast.error('Error opening filter modal', toastStyles.error);
    }
  };

  const closeFilterModal = (section) => {
    setFilterModals(prev => ({
      ...prev,
      [section]: false
    }));
  };

  // Function to clear all filters
  const clearAllFilters = () => {
    try {
      setFilters({
        new: {},
        about: {},
        graduated: {}
      });
      localStorage.removeItem('Trustfun-advanced-filters');
      toast.success('All filters cleared', toastStyles.success);
    } catch (error) {
      console.error('Error clearing all filters:', error);
      toast.error('Error clearing filters', toastStyles.error);
    }
  };

  const handleAdvancedTradeSettings = (settings) => {
    setTradeSettings(settings);
  };

  // Real wallet transactions from blockchain
  const [walletTxs, setWalletTxs] = useState([]);
  const [walletTxsLoading, setWalletTxsLoading] = useState(false);

  // Fetch real wallet transactions from blockchain
  const fetchWalletTransactions = async () => {
    if (trackedWallets.length === 0) {
      setWalletTxs([]);
      return;
    }

    setWalletTxsLoading(true);
    try {
      const transactions = await Promise.all(
        trackedWallets.map(async (wallet) => {
          try {
            // Fetch real transactions from Solana blockchain
            const backendUrl = process.env.NEXT_PUBLIC_BACKEND_URL || 'https://api.Trustfun.xyz';
            const response = await fetch(`${backendUrl}/api/external/blockchain/wallet/${wallet.address}/transactions?limit=5`);
            if (response.ok) {
              const data = await response.json();
              return {
                address: wallet.address,
                label: wallet.label,
                txs: data.transactions || []
              };
            } else {
              // Fallback to basic wallet info if API fails
              return {
                address: wallet.address,
                label: wallet.label,
                txs: []
              };
            }
          } catch (error) {
            console.error(`Failed to fetch transactions for wallet ${wallet.address}:`, error);
            return {
              address: wallet.address,
              label: wallet.label,
              txs: []
            };
          }
        })
      );
      setWalletTxs(transactions);
    } catch (error) {
      console.error('Failed to fetch wallet transactions:', error);
      setWalletTxs([]);
    } finally {
      setWalletTxsLoading(false);
    }
  };

  // Fetch wallet transactions when tracked wallets change
  useEffect(() => {
    fetchWalletTransactions();
  }, [trackedWallets]);

  // Advanced page uses its own internal layout management - no global body changes needed

  // Note: Removed body scroll locking to allow footer accessibility
  // The advanced page now uses its own internal layout management


  // Toggle pause/play for a specific column
  const toggleColumnPause = (columnKey) => {
    const newPauseState = !columnPauseState[columnKey];
    setColumnPauseState(prev => ({
      ...prev,
      [columnKey]: newPauseState
    }));
    // Mark this column as manually paused/played
    setManuallyPausedColumns(prev => ({
      ...prev,
      [columnKey]: newPauseState // If we're pausing, mark as manually paused; if playing, clear manual flag
    }));
  };


  // Removed fetchGraduatedTokens - now using database field instead of separate API

  // Do not block render with a loading screen

  return (
    <AdvancedBuyAmountContext.Provider value={{ buyAmount: advancedBuyAmount, setBuyAmount: setAdvancedBuyAmount }}>
      <style suppressHydrationWarning>{customScrollbarStyles}</style>

      <div className="advanced-page flex w-full h-full flex-col bg-transparent font-inter relative z-0 overflow-hidden">
        {/* LaunchToken Background (Fixed, Dark Grey #0f0f0f) */}
        <LaunchTokenBackground />
        {/* Three.js sparkles background for Advanced (same as rankings) */}
        {/* AdvancedBg3Background Removed */}
        <div className="relative flex-grow overflow-hidden isolate">
          {/* Recent tokens bar */}
          <RecentTokensBar />
          <div className="absolute inset-0 overflow-hidden flex flex-col">
            {/* Header section with tabs */}
            <div className="w-full flex flex-col items-center py-4 sm:py-6 px-2 flex-shrink-0">
              {/* Responsive Section Selector */}
              {isMobile ? (
                <div className="w-full max-w-7xl mb-4 flex justify-center">
                  <div className="pill-nav-container-mobile">
                    <nav className="pill-nav advanced-mobile-nav">
                      <div className="pill-nav-items">
                        <ul className="pill-list">
                          {TABS.map((tab, i) => (
                            <li key={tab.key}>
                              <button
                                role="menuitem"
                                className={`pill${activeTab === tab.key ? ' is-active' : ''}`}
                                aria-label={`Switch to ${tab.label} tab`}
                                onClick={() => setActiveTab(tab.key)}
                              >
                                <span className="label-stack">
                                  <span className="pill-label">{tab.label}</span>
                                </span>
                              </button>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </nav>
                  </div>
                </div>
              ) : null}
            </div>

            {/* Main content area - 3-section bordered column layout */}
            <div
              className={`relative w-full mx-auto flex-1 min-h-0 overflow-hidden`}
            >
              <div className={`absolute inset-0 px-2 md:px-4 pb-0 ${isMobile ? 'flex flex-col gap-4' : 'flex gap-4'}`}>
                {isMobile ? (
                  <div
                    className="w-full flex flex-col gap-3 px-2 flex-1 min-h-0 z-0 overflow-hidden"
                  >
                    <div
                      className="flex-1 min-h-0 overflow-y-auto pr-0 pointer-events-auto touch-pan-y custom-scrollbar advanced-column-scroll pb-24 md:pb-32"
                      onScroll={(e) => handleColumnScroll(activeTab, e)}
                      style={{
                        WebkitOverflowScrolling: 'touch',
                        scrollBehavior: 'smooth',
                        scrollbarGutter: 'stable'
                      }}
                    >
                      {(() => {
                        let mobileTokens = [];
                        if (activeTab === 'new') {
                          mobileTokens = newlyCreatedFiltered;
                        } else if (activeTab === 'about') {
                          mobileTokens = aboutToGraduateFiltered;
                        } else if (activeTab === 'graduated') {
                          mobileTokens = graduatedFiltered;
                        }

                        return mobileTokens.length > 0 ? (
                          <TokenList
                            tokens={mobileTokens}
                            advanced={advanced}
                            displaySettings={displaySettings}
                            isMobile={true}
                          />
                        ) : (
                          <div className="text-yellow-500/60 text-center py-8">No tokens found</div>
                        );
                      })()}
                    </div>
                  </div>
                ) : (
                  <>
                    <div className="flex flex-1 flex-col rounded-xl border-2 border-white/20 min-w-0 h-full overflow-hidden bg-black/0 relative" style={{ flex: '1 1 0' }}>
                      <div className="sticky top-0 z-10 bg-black/90 backdrop-blur-sm border-b border-gray-700">
                        <div className="flex items-center justify-between py-3 px-4">
                          <div className="flex items-center gap-2">
                            <div className="relative">
                              <div className="absolute inset-0 rounded-lg bg-gradient-to-r from-yellow-400/10 via-orange-500/10 to-yellow-300/10 blur-sm"></div>
                              <div className="relative bg-gradient-to-r from-yellow-300 via-orange-400 to-yellow-500 bg-clip-text font-mono text-sm font-semibold uppercase tracking-wide text-transparent">
                                Newly Created
                              </div>
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <button
                              onClick={() => openFilterModal('new')}
                              className="relative p-1.5 rounded-md transition-colors duration-75 text-orange-300 hover:text-orange-200"
                              aria-label="Filter Newly Created"
                            >
                              <Filter className="w-5 h-5" />
                              {filters?.new && Object.values(filters.new || {}).some(v => v !== undefined && v !== null && v !== '' && v !== false) && (
                                <span className="absolute -top-0.5 -right-0.5 w-[6px] h-[6px] bg-yellow-400 rounded-full shadow-[0_0_6px_rgba(234,179,8,0.8)]" />
                              )}
                            </button>
                            <button
                              onClick={() => toggleColumnPause('new')}
                              className="px-2 py-1 rounded-lg text-accent bg-black/50 hover:bg-black/70 transition-all duration-75 shadow-lg backdrop-blur-sm"
                            >
                              <img
                                src={columnPauseState.new ? playIcon : pauseIcon}
                                alt={columnPauseState.new ? "Play" : "Pause"}
                                className="w-6 h-6"
                              />
                            </button>
                          </div>
                        </div>
                      </div>
                      <div
                        className="min-h-0 flex-1 custom-scrollbar overflow-y-auto mb-[2px]"
                        style={{
                          scrollBehavior: 'smooth',
                          WebkitOverflowScrolling: 'touch',
                          scrollbarGutter: 'stable'
                        }}
                        onScroll={(e) => handleColumnScroll('new', e)}
                        onMouseEnter={() => debouncedColumnHover('new', true)}
                        onMouseLeave={() => debouncedColumnHover('new', false)}
                      >
                        {newlyCreatedFiltered.length > 0 ? (
                          <>
                            <TokenList
                              tokens={newlyCreatedFiltered
                                .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)) // SORT BY NEWEST FIRST
                              }
                              advanced={advanced}
                              displaySettings={displaySettings}
                            />
                            {/* Removed loading indicator */}
                          </>
                        ) : (
                          <div className="w-full h-full flex flex-col items-center justify-center text-white/40 font-bold">
                            No coins found
                          </div>
                        )}
                      </div>
                    </div>
                    <div className="flex flex-1 flex-col rounded-xl border-2 border-white/20 min-w-0 h-full overflow-hidden bg-black/0 relative" style={{ flex: '1 1 0' }}>
                      <div className="sticky top-0 z-10 bg-black/90 backdrop-blur-sm border-b border-gray-700">
                        <div className="flex items-center justify-between py-3 px-4">
                          <div className="flex items-center gap-2">
                            <div className="relative">
                              <div className="absolute inset-0 rounded-lg bg-gradient-to-r from-yellow-400/10 via-orange-500/10 to-yellow-300/10 blur-sm"></div>
                              <div className="relative bg-gradient-to-r from-yellow-300 via-orange-400 to-yellow-500 bg-clip-text font-mono text-sm font-semibold uppercase tracking-wide text-transparent">
                                About to Graduate
                              </div>
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <button
                              onClick={() => openFilterModal('about')}
                              className="relative p-1.5 rounded-md transition-colors duration-75 text-orange-300 hover:text-orange-200"
                              aria-label="Filter About to Graduate"
                            >
                              <Filter className="w-5 h-5" />
                              {filters?.about && Object.values(filters.about || {}).some(v => v !== undefined && v !== null && v !== '' && v !== false) && (
                                <span className="absolute -top-0.5 -right-0.5 w-[6px] h-[6px] bg-yellow-400 rounded-full shadow-[0_0_6px_rgba(234,179,8,0.8)]" />
                              )}
                            </button>
                            <button
                              onClick={() => toggleColumnPause('about')}
                              className="px-2 py-1 rounded-lg text-accent bg-black/50 hover:bg-black/70 transition-all duration-75 shadow-lg backdrop-blur-sm"
                            >
                              <img
                                src={columnPauseState.about ? playIcon : pauseIcon}
                                alt={columnPauseState.about ? "Play" : "Pause"}
                                className="w-6 h-6"
                              />
                            </button>
                          </div>
                        </div>
                      </div>
                      <div
                        className="min-h-0 flex-1 custom-scrollbar overflow-y-auto mb-[2px]"
                        style={{
                          scrollBehavior: 'smooth',
                          WebkitOverflowScrolling: 'touch',
                          scrollbarGutter: 'stable'
                        }}
                        onScroll={(e) => handleColumnScroll('about', e)}
                        onMouseEnter={() => debouncedColumnHover('about', true)}
                        onMouseLeave={() => debouncedColumnHover('about', false)}
                      >
                        {aboutToGraduateFiltered.length > 0 ? (
                          <>
                            <TokenList
                              tokens={aboutToGraduateFiltered
                                .sort((a, b) => b.bondingCurvePercent - a.bondingCurvePercent) // SORT BY BONDING CURVE PROGRESS (HIGHEST FIRST)
                              }
                              advanced={advanced}
                              displaySettings={displaySettings}
                            />
                            {/* Removed loading indicator */}
                          </>
                        ) : (
                          <div className="w-full h-full flex flex-col items-center justify-center text-white/40 font-bold">
                            No coins found
                          </div>
                        )}
                      </div>
                    </div>
                    <div className="flex flex-1 flex-col rounded-xl border-2 border-white/20 min-w-0 h-full overflow-hidden bg-black/0 relative" style={{ flex: '1 1 0' }}>
                      <div className="sticky top-0 z-10 bg-black/90 backdrop-blur-sm border-b border-gray-700">
                        <div className="flex items-center justify-between py-3 px-4">
                          <div className="flex items-center gap-2">
                            <div className="relative">
                              <div className="absolute inset-0 rounded-lg bg-gradient-to-r from-yellow-400/10 via-orange-500/10 to-yellow-300/10 blur-sm"></div>
                              <div className="relative bg-gradient-to-r from-yellow-300 via-orange-400 to-yellow-500 bg-clip-text font-mono text-sm font-semibold uppercase tracking-wide text-transparent">
                                Graduated
                              </div>
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <button
                              onClick={() => openFilterModal('graduated')}
                              className="relative p-1.5 rounded-md transition-colors duration-75 text-orange-300 hover:text-orange-200"
                              aria-label="Filter Graduated"
                            >
                              <Filter className="w-5 h-5" />
                              {filters?.graduated && Object.values(filters.graduated || {}).some(v => v !== undefined && v !== null && v !== '' && v !== false) && (
                                <span className="absolute -top-0.5 -right-0.5 w-[6px] h-[6px] bg-yellow-400 rounded-full shadow-[0_0_6px_rgba(234,179,8,0.8)]" />
                              )}
                            </button>
                            <button
                              onClick={() => toggleColumnPause('graduated')}
                              className="px-2 py-1 rounded-lg text-accent bg-black/50 hover:bg-black/70 transition-all duration-75 shadow-lg backdrop-blur-sm"
                            >
                              <img
                                src={columnPauseState.graduated ? playIcon : pauseIcon}
                                alt={columnPauseState.graduated ? "Play" : "Pause"}
                                className="w-6 h-6"
                              />
                            </button>
                          </div>
                        </div>
                      </div>
                      <div
                        className="min-h-0 flex-1 custom-scrollbar overflow-y-auto mb-[2px]"
                        style={{
                          scrollBehavior: 'smooth',
                          WebkitOverflowScrolling: 'touch',
                          scrollbarGutter: 'stable'
                        }}
                        onScroll={(e) => handleColumnScroll('graduated', e)}
                        onMouseEnter={() => debouncedColumnHover('graduated', true)}
                        onMouseLeave={() => debouncedColumnHover('graduated', false)}
                      >
                        {graduatedFiltered.length > 0 ? (
                          <>
                            <TokenList
                              tokens={graduatedFiltered
                                .sort((a, b) => {
                                  const aTime = new Date(a.graduatedAt || a.updatedAt || a.createdAt);
                                  const bTime = new Date(b.graduatedAt || b.updatedAt || b.createdAt);
                                  return bTime - aTime; // SORT BY GRADUATION DATE (NEWEST FIRST)
                                })
                              }
                              advanced={advanced}
                              displaySettings={displaySettings}
                            />
                            {/* Removed loading indicator */}
                          </>
                        ) : (
                          <div className="w-full h-full flex flex-col items-center justify-center text-white/40 font-bold">
                            No coins found
                          </div>
                        )}
                      </div>
                    </div>
                  </>
                )}
              </div>
            </div>

            {/* Filter Modals */}
            <FilterModal
              open={filterModals.new}
              onClose={() => closeFilterModal('new')}
              filters={filters.new}
              setFilters={(newFilters) => setFilters(prev => ({ ...prev, new: newFilters }))}
              onApply={(newFilters) => handleFilterApply('new', newFilters)}
              showImportModal={showImportModal}
              setShowImportModal={setShowImportModal}
            />
            <FilterModal
              open={filterModals.about}
              onClose={() => closeFilterModal('about')}
              filters={filters.about}
              setFilters={(newFilters) => setFilters(prev => ({ ...prev, about: newFilters }))}
              onApply={(newFilters) => handleFilterApply('about', newFilters)}
              showImportModal={showImportModal}
              setShowImportModal={setShowImportModal}
            />
            <FilterModal
              open={filterModals.graduated}
              onClose={() => closeFilterModal('graduated')}
              filters={filters.graduated}
              setFilters={(newFilters) => setFilters(prev => ({ ...prev, graduated: newFilters }))}
              onApply={(newFilters) => handleFilterApply('graduated', newFilters)}
              showImportModal={showImportModal}
              setShowImportModal={setShowImportModal}
            />

            {/* Advanced Trade Settings Modal */}
            <AdvancedTradeSettingsModal
              isOpen={showTradeSettings}
              onClose={() => setShowTradeSettings(false)}
              onSave={handleAdvancedTradeSettings}
            />

          </div>
        </div>
      </div>
    </AdvancedBuyAmountContext.Provider>
  );
}

export default function Advanced(props) {
  return (
    <AdvancedContent {...props} />
  );
}
