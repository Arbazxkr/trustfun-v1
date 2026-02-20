// FORCE CACHE BUST - VERSION 1753578452 - 26644781-7291-457E-9DF3-D22DADE4C873
import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { useRouter } from 'next/navigation';
import * as THREE from 'three';

// Inline Starfield Background Component
function PulseNewBackground() {
  const containerRef = useRef(null);

  useEffect(() => {
    // SSR guard - don't initialize during server-side rendering
    if (typeof window === 'undefined') {
      console.log('🔌 PulseNewBackground: Skipping initialization during SSR');
      return;
    }

    const container = containerRef.current;
    if (!container) return;

    // Scene setup
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(60, 1, 0.1, 1000);
    camera.position.z = 120;

    const renderer = new THREE.WebGLRenderer({ antialias: false, alpha: true, powerPreference: 'high-performance' });
    // SSR guard - don't access window.devicePixelRatio during server-side rendering
    if (typeof window !== 'undefined') {
      renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    }

    const setSize = () => {
      // SSR guard - don't access window during server-side rendering
      if (typeof window === 'undefined') return;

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
      // SSR guard - don't access window during server-side rendering
      if (typeof window === 'undefined') return;

      const mouseX = (e.clientX / window.innerWidth) * 2 - 1;
      const mouseY = (e.clientY / window.innerHeight) * 2 - 1;
      targetRotY = mouseX * 0.15;
      targetRotX = mouseY * 0.1;
    };
    const onTouchMove = (e) => {
      // SSR guard - don't access window during server-side rendering
      if (typeof window === 'undefined') return;

      const t = e.touches && e.touches[0];
      if (!t) return;
      const mouseX = (t.clientX / window.innerWidth) * 2 - 1;
      const mouseY = (t.clientY / window.innerHeight) * 2 - 1;
      targetRotY = mouseX * 0.15;
      targetRotX = mouseY * 0.1;
    };

    // Only add event listeners if we're in browser environment
    if (typeof window !== 'undefined') {
      window.addEventListener('mousemove', onMouseMove, { passive: true });
      window.addEventListener('touchmove', onTouchMove, { passive: true });
    }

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

    // Only add resize listener if we're in browser environment
    if (typeof window !== 'undefined') {
      window.addEventListener('resize', setSize);
    }

    return () => {
      renderer.setAnimationLoop(null);

      // Only remove event listeners if we're in browser environment
      if (typeof window !== 'undefined') {
        window.removeEventListener('resize', setSize);
        window.removeEventListener('mousemove', onMouseMove);
        window.removeEventListener('touchmove', onTouchMove);
      }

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
import { TrendingUp, TrendingDown, ShoppingCart, Wallet, BarChart2, X, RotateCcw, Filter, Twitter, Send, Search, Users, User, DollarSign, Layers, Target, ChefHat, Crown } from 'lucide-react';
import SniperIcon from '../components/SniperIcon';
const telegramIcon = '/icons8-telegram-logo.svg';
const xIcon = '/x-social-media-white-icon.svg';
const globeIcon = '/globe.svg';
const solanaLogo = '/solana-sol-logo.svg';
const playIcon = '/play-icon.svg';
const pauseIcon = '/pause-icon.svg';
import ScoreBadge from '../components/ScoreBadge';
import AdvancedTradeSettingsModal from '../components/AdvancedTradeSettingsModal';
import { useWalletStore, useTokenStore, useUIStore, useLoadingStore, useErrorStore, useUserStore } from '../store';
import { LOADING_STATES } from '../store/types';
import socketService from '../services/socketService';


import toast from 'react-hot-toast';
import * as api from '../services/api';
import apiClient from '../services/apiClient.js';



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
import { handleImageError, getBestImageSource } from '../utils/imageUtils';
import secureStorage from '../utils/secureStorage';
import { fetchPulseMetrics } from '../services/pulseMetrics.js';
import LoadingSpinner from '../components/LoadingSpinner';
import { useTokenData } from '../hooks/useTokenData';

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

// Hide number input spinners for all browsers
const inputNoSpinner = {
  MozAppearance: 'textfield',
  appearance: 'textfield',
};

// For Chrome, Safari, Edge, Opera
const inputNoSpinnerWebkit = {
  '::-webkit-outer-spin-button': { WebkitAppearance: 'none', margin: 0 },
  '::-webkit-inner-spin-button': { WebkitAppearance: 'none', margin: 0 },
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
      <button onClick={onClear} className="ml-4 px-3 py-1 btn-neon-green text-xs">Clear all filters</button>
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
        stroke="#00FFC6"
        strokeWidth="3"
        points={points}
      />
    </svg>
  );
}

function PulseTokenValues({ token, children }) {
  const mint = token.address || token.placeholderTokenAddress;
  const { data: unified } = useTokenData(mint);

  const priceUSD = unified?.priceUSD ?? token.priceUSD ?? null;
  const marketCapUSD = unified?.marketCapUSD ?? token.pulseMetrics?.marketCap ?? token.marketCap ?? null;
  const progress = (typeof unified?.progress === 'number') ? Math.round(unified.progress) : token.pulseMetrics?.progress ?? token.progress ?? null;
  const volume24h = unified?.volume24h ?? token.pulseMetrics?.volume24h ?? null;
  const holders = unified?.holders ?? token.pulseMetrics?.holderCount ?? token.holderCount ?? 0;

  return children({ priceUSD, marketCapUSD, progress, volume24h, holders, unified });
}

function TokenRow({ token, advanced, displaySettings }) {
  const router = useRouter();
  const isLarge = advanced.fontSize === 'large';
  const fontSize = isLarge ? 'text-base' : 'text-xs';
  const iconSize = isLarge ? 'w-5 h-5' : 'w-3 h-3';
  const valueSize = isLarge ? 'text-sm' : 'text-[10px]';
  const buttonSize = isLarge ? 'px-5 py-2 text-sm' : 'px-3 py-1 text-xs';
  const compact = advanced.compactTables;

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
  const tokenMintAddress = token.address || token.contract || token._id;

  // Fetch real-time metrics


  // Social links resolution
  const normalizeUrl = (url) => {
    if (!url || typeof url !== 'string') return null;
    const trimmed = url.trim();
    if (/^https?:\/\//i.test(trimmed)) return trimmed;
    return `https://${trimmed}`;
  };
  const contractId = token.address || token.contractAddress || token.contract || token._id || token.id;
  // Prefer on-chain address for display over internal ids
  const displayAddress = token.address || token.contractAddress || token.contract || token.placeholderTokenAddress || token.mint || token.id || token._id;
  const websiteProvided = normalizeUrl(token.website || token.links?.website || token.site || token.web || token.url);
  const twitterProvided = normalizeUrl(token.twitter || token.links?.twitter || token.x || token.socials?.twitter);
  const telegramProvided = normalizeUrl(token.telegram || token.links?.telegram || token.tg || token.socials?.telegram);
  const websiteHref = websiteProvided || `https://www.google.com/search?q=${encodeURIComponent(token.name || token.symbol || contractId || '')}`;
  const xHref = twitterProvided || `https://x.com/search?q=${encodeURIComponent(contractId || '')}&src=typed_query`;
  const handleSearch = () => {
    const tokenId = token._id || token.address || token.id;
    navigator.clipboard.writeText(tokenId);
    window.open(`https://twitter.com/search?q=${encodeURIComponent(tokenId)}`, '_blank');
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
  return (
    <>
      <style>{sparkleStyle}</style>
      <div
        className={`border border-sky-400/40 rounded-lg p-3 hover:border-sky-300 hover:shadow-lg hover:shadow-sky-400/30 transition-all duration-100 group w-full flex flex-col gap-0.5 min-h-[37px] max-w-full ${fontSize} cursor-pointer`}
        onClick={e => {
          if (e.target.closest('.buy-btn')) return;
          if (e.target.closest('.social-link')) return;
          // Use mint address for trade URLs instead of MongoDB ID
          const tokenId = token.address || token.contractAddress || token.contract || token.placeholderTokenAddress || token._id;
          router.replace(`/trade/${tokenId}`);
        }}
      >
        <div className="flex items-center gap-1.5">
          <div className="relative flex items-center justify-center flex-shrink-0">
            {/* Progress Border Frame */}
            <PulseTokenValues token={token}>
              {({ progress }) => (
                <div
                  className="absolute inset-0 rounded border-2"
                  style={{
                    background: `linear-gradient(to right, #FFD700 ${progress || 0}%, #1A1A1A ${progress || 0}%)`,
                    border: '2px solid transparent',
                    backgroundClip: 'padding-box'
                  }}
                />
              )}
            </PulseTokenValues>
            <div className="relative">
              <PulseTokenValues token={token}>
                {({ priceUSD, marketCapUSD, progress, unified }) => (
                  <img
                    src={getBestImageSource(token)}
                    alt={token.symbol}
                    className={`${advanced.circleImages ? 'w-[60px] h-[60px] rounded-full' : 'w-[60px] h-[60px] rounded'} object-cover relative z-10 ${token.nsfw ? 'blur-lg' : ''}`}
                    onError={(e) => {
                      console.log('🔍 Image error for token:', token.name || token.symbol);
                      console.log('🔍 Error target src:', e.target.src.substring(0, 100) + '...');
                      console.log('🔍 Token image data:', token.image ? token.image.substring(0, 100) + '...' : 'null');
                      console.log('🔍 Token logo data:', token.logo ? token.logo.substring(0, 100) + '...' : 'null');
                      console.log('🔍 Token icon data:', token.icon ? token.icon.substring(0, 100) + '...' : 'null');
                      handleImageError(e, token);
                    }}
                    onLoad={(e) => {
                      console.log('🔍 Image loaded successfully for token:', token.name || token.symbol);
                      console.log('🔍 Loaded image src:', e.target.src.substring(0, 100) + '...');
                      e.target.style.display = 'block';
                    }}
                    style={{
                      minWidth: '60px',
                      minHeight: '60px',
                      maxWidth: '60px',
                      maxHeight: '60px'
                    }}
                  />
                )}
              </PulseTokenValues>
              {token.nsfw && (
                <button
                  type="button"
                  className="absolute inset-0 z-20 flex items-center justify-center text-white bg-black/40 rounded"
                  onClick={(e) => {
                    e.stopPropagation();
                    e.preventDefault();
                    // Toggle local reveal
                    e.currentTarget.previousSibling.classList.remove('blur-lg');
                    e.currentTarget.remove();
                  }}
                  title="NSFW – click to reveal"
                >
                  <span className="px-2 py-1 text-[10px] bg-black/50 rounded border border-white/20 flex items-center gap-1">
                    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-3.5 h-3.5">
                      <path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7-11-7-11-7z"></path>
                      <circle cx="12" cy="12" r="3"></circle>
                      <line x1="1" y1="1" x2="23" y2="23"></line>
                    </svg>
                    <span>NSFW</span>
                  </span>
                </button>
              )}
            </div>
          </div>
          <div className="flex flex-col flex-1 min-w-0">
            <div className="flex justify-between items-center">
              <div className="flex items-center gap-2">
                <span className={`font-bold ${isLarge ? 'text-sm md:text-lg' : 'text-xs'} truncate`} style={{ color: '#8bfff1' }}>${token.symbol}</span>
                {/* Sniper Detection Icon */}
                {token.sniperPercentage > 0 && (
                  <SniperIcon
                    size={isLarge ? 18 : 14}
                    sniperPercentage={token.sniperPercentage}
                    showTooltip={true}
                  />
                )}
              </div>
              <span className={`font-bold ${isLarge ? 'text-sm md:text-lg' : 'text-xs'} truncate`} style={{ color: '#8bfff1' }}>{token.name}</span>
            </div>
            <span className={`${isLarge ? 'text-xs' : 'text-[10px]'} text-text-muted font-mono truncate`}>{(displayAddress || '').slice(0, 6)}...{(displayAddress || '').slice(-4)}</span>
            {/* Age display below address */}
            <span className={`${isLarge ? 'text-xs' : 'text-[10px]'} font-medium`} style={{ color: '#8bfff1' }}>
              {token.age || (token.createdAt ? formatAge(token.createdAt) : 'New')}
            </span>
          </div>
        </div>

        {/* Key Metrics Display - Backend pulse metrics with real-time fallback */}
        <div className={`flex items-center gap-2 mt-1 font-mono ${valueSize}`}>
          <PulseTokenValues token={token}>
            {({ marketCapUSD }) => (
              <>
                <span className="text-gray-400">
                  MCAP <span className="font-bold" style={{ color: '#D4FFDA' }}>
                    {typeof marketCapUSD === 'number' && marketCapUSD > 0
                      ? formatCompactNumber(marketCapUSD)
                      : 'N/A'}
                  </span>
                </span>
              </>
            )}
          </PulseTokenValues>
          <PulseTokenValues token={token}>
            {({ volume24h }) => (
              <span className="text-gray-400">
                V <span className="font-bold" style={{ color: '#D4FFDA' }}>
                  {volume24h ?
                    formatCompactNumber(volume24h) :
                    'N/A'
                  }
                </span>
              </span>
            )}
          </PulseTokenValues>
          {(() => {
            const total = (typeof token.pulseMetrics?.txCount24h === 'number')
              ? token.pulseMetrics.txCount24h
              : (typeof token.advanced?.metrics?.totalTransactions === 'number'
                ? token.advanced.metrics.totalTransactions
                : undefined);
            const buysRaw = (typeof token.pulseMetrics?.buyCount24h === 'number')
              ? token.pulseMetrics.buyCount24h
              : (typeof token.advanced?.metrics?.buyTransactions === 'number'
                ? token.advanced.metrics.buyTransactions
                : undefined);
            const sellsRaw = (typeof token.pulseMetrics?.sellCount24h === 'number')
              ? token.pulseMetrics.sellCount24h
              : (typeof token.advanced?.metrics?.sellTransactions === 'number'
                ? token.advanced.metrics.sellTransactions
                : undefined);

            if (typeof total === 'number' && total > 0 && (typeof buysRaw === 'number' || typeof sellsRaw === 'number')) {
              const buys = typeof buysRaw === 'number' ? Math.max(0, buysRaw) : Math.max(0, total - (sellsRaw || 0));
              const sells = typeof sellsRaw === 'number' ? Math.max(0, sellsRaw) : Math.max(0, total - buys);
              const safeTotal = Math.max(1, total);
              const buyPct = Math.min(100, Math.max(0, (buys / safeTotal) * 100));
              const sellPct = Math.min(100, Math.max(0, (sells / safeTotal) * 100));
              const totalDisplay = total;
              return (
                <span className="text-gray-400 flex items-center gap-1" title={`Buys ${buys} / Sells ${sells}`}>
                  TX <span className="font-bold" style={{ color: '#D4FFDA' }}>{totalDisplay}</span>
                  <span className="relative inline-block align-middle h-1.5 w-16 rounded overflow-hidden bg-black/40 border border-black/40">
                    <span className="absolute left-0 top-0 h-full" style={{ width: `${buyPct}%`, backgroundColor: '#D4FFDA' }} />
                    <span className="absolute right-0 top-0 h-full" style={{ width: `${sellPct}%`, backgroundColor: '#FF5A5A' }} />
                  </span>
                </span>
              );
            }
            // Fallback: just show the total value as before
            return (
              <span className="text-gray-400">
                TX <span className="font-bold" style={{ color: '#D4FFDA' }}>
                  {token.pulseMetrics?.txCount24h !== undefined ?
                    token.pulseMetrics.txCount24h :
                    'N/A'
                  }
                </span>
              </span>
            );
          })()}
          {/* Social Media Icons - aligned with metrics */}
          <div className="ml-auto flex items-center gap-1">
            {/* Website: if provided use it; else search Google for token name */}
            <a href={websiteHref} target="_blank" rel="noopener noreferrer" title="Website" className="social-link" onClick={(e) => e.stopPropagation()} onMouseDown={(e) => e.stopPropagation()}>
              <img src={globeIcon} alt="Website" className="w-4 h-4 opacity-80 hover:opacity-100 transition-opacity duration-75" />
            </a>
            {/* X/Twitter: if provided use it; else search X for contract address */}
            <a href={xHref} target="_blank" rel="noopener noreferrer" title="Twitter" className="social-link" onClick={(e) => e.stopPropagation()} onMouseDown={(e) => e.stopPropagation()}>
              <img src={xIcon} alt="Twitter" className="w-4 h-4 opacity-80 hover:opacity-100 transition-opacity duration-75" />
            </a>
            {/* Telegram: only show when provided */}
            {telegramProvided && (
              <a href={telegramProvided} target="_blank" rel="noopener noreferrer" title="Telegram" className="social-link" onClick={(e) => e.stopPropagation()} onMouseDown={(e) => e.stopPropagation()}>
                <img src={telegramIcon} alt="Telegram" className="w-4 h-4 opacity-80 hover:opacity-100 transition-opacity duration-75" />
              </a>
            )}
          </div>
        </div>

        <div className="flex items-center gap-0.5 mt-0.5">
          {/* Holders count with threshold coloring: <10 = red, >=10 = green */}
          <PulseTokenValues token={token}>
            {({ holders }) => {
              const colorClass = holders < 10 ? 'text-[#FF5A5A]' : 'text-[#D4FFDA]';
              return (
                <span className={`flex items-center gap-0.5 px-1 py-0.5 rounded bg-[#23272b] ${valueSize} font-bold ${colorClass}`} title="Total holders">
                  <User className={iconSize} />{holders}
                </span>
              );
            }}
          </PulseTokenValues>

          {/* Dev held percentage (from token.devHoldPercent or 0) */}
          {(() => {
            const devPct = typeof token.pulseMetrics?.devHoldPercent === 'number' ? token.pulseMetrics.devHoldPercent : (typeof token.devHoldPercent === 'number' ? token.devHoldPercent : 0);
            const colorClass = devPct <= 20 ? 'text-[#D4FFDA]' : 'text-[#FF5A5A]';
            return (
              <span
                className={`flex items-center gap-0.5 px-1 py-0.5 rounded bg-[#23272b] ${valueSize} font-bold ${colorClass}`}
                title={`Developer holding % of total supply`}
              >
                <ChefHat className={iconSize} />{Math.round(devPct)}%
              </span>
            );
          })()}
          {/* Top 10 holders percentage (from token.top10 or 0) */}
          {(() => {
            const top10Pct = typeof token.pulseMetrics?.top10Percent === 'number' ? token.pulseMetrics.top10Percent : (typeof token.top10 === 'number' ? token.top10 : 0);
            const colorClass = top10Pct <= 20 ? 'text-[#D4FFDA]' : 'text-[#FF5A5A]';
            return (
              <span
                className={`flex items-center gap-0.5 px-1 py-0.5 rounded bg-[#23272b] ${valueSize} font-bold ${colorClass}`}
                title={`Top 10 holders % of total supply`}
              >
                <Crown className={iconSize} />{Math.round(top10Pct)}%
              </span>
            );
          })()}
          {/* Bundle percent: <10% green, >=10% red */}
          {(() => {
            const bundlePct = typeof token.bundle === 'number' ? token.bundle : 0;
            const colorClass = bundlePct < 10 ? 'text-[#D4FFDA]' : 'text-[#FF5A5A]';
            return (
              <span className={`flex items-center gap-0.5 px-1 py-0.5 rounded bg-[#23272b] ${valueSize} font-bold ${colorClass}`} title="Bundle % (internal liquidity metric)">
                <Layers className={iconSize} />{bundlePct}%
              </span>
            );
          })()}

          {/* Bonding Curve Progress Bar */}
          <PulseTokenValues token={token}>
            {({ progress }) => (
              <div className="flex-1 mr-4">
                {/* Progress Labels */}
                <div className="flex justify-between items-center mb-1">
                  <span className={`text-gray-400 ${valueSize} font-medium`}>Progress</span>
                  <span className={`${valueSize} font-bold`} style={{ color: '#8bfff1' }}>{Math.round(progress || 0)}%</span>
                </div>
                {/* Progress Bar */}
                <div className="h-2 bg-black/40 rounded-lg overflow-hidden relative">
                  <div
                    className="h-2 rounded-lg transition-all duration-300"
                    style={{
                      width: `${progress || 0}%`,
                      background: 'linear-gradient(90deg, #9945FF 0%, #8bfff1 100%)',
                      boxShadow: '0 0 8px #9945FF66, 0 0 16px #8bfff144'
                    }}
                  />
                  {/* Animated Spark */}
                  <div
                    className="absolute top-0 h-2 w-1 bg-white rounded-full animate-pulse"
                    style={{
                      left: `${progress || 0}%`,
                      transform: 'translateX(-50%)',
                      boxShadow: '0 0 4px #8bfff1, 0 0 8px #8bfff1, 0 0 12px #8bfff1',
                      animation: 'sparkle 1.5s ease-in-out infinite'
                    }}
                  />
                </div>
              </div>
            )}
          </PulseTokenValues>

          <button
            className={`bg-gradient-to-r from-green-400 to-cyan-400 text-black font-bold border-none transition-all duration-300 transform hover:scale-105 hover:from-green-500 hover:to-cyan-500 hover:shadow-[0_0_15px_#00FFFF] rounded-lg px-4 py-2 buy-btn ${buttonSize}`}
            onClick={(e) => {
              e.stopPropagation();
              // Navigate to trade page instead of executing buy logic
              const tokenId = token.address || token.contractAddress || token.contract || token.placeholderTokenAddress || token._id;
              router.replace(`/trade/${tokenId}`);
            }}
          >
            Trade
          </button>
        </div>
      </div>
    </>
  );
}

function TokenList({ tokens, advanced, displaySettings }) {
  // Ensure tokens is always an array
  const safeTokens = Array.isArray(tokens) ? tokens : [];
  const filteredTokens = advanced.showHiddenTokens ? safeTokens : safeTokens.filter(t => !t.hidden);
  return (
    <div className="flex flex-col w-full gap-2 pb-8">
      {filteredTokens.map((token, i) => (
        <TokenRow key={token._id || token.address || token.id || i} token={token} advanced={advanced} displaySettings={displaySettings} />
      ))}
    </div>
  );
}

function Legend() {
  return (
    <div className="fixed bottom-20 left-4 bg-[#181818] border border-[#2F2F2F] rounded-lg p-4 text-xs text-secondary z-50 max-w-xs">
      <div className="font-bold text-accent mb-2">Legend</div>
      <div><b>MC</b>: Market Cap, <b>LQ</b>: Liquidity, <b>FDV</b>: Fully Diluted Valuation</div>
      <div><b>Tx</b>: Transactions, <b>Vol</b>: Volume, <b>Chg</b>: % Change</div>
      <div className="mt-2">Use filters above each column to refine results.</div>
    </div>
  );
}

function Feedback() {
  return (
    <button className="fixed bottom-20 right-4 px-4 py-2 btn-neon-green z-50">Submit Feedback</button>
  );
}

function FilterModal({ open, onClose, filters, setFilters, onApply }) {
  const [activeTab, setActiveTab] = useState('audit');
  const [localFilters, setLocalFilters] = useState(filters || {});

  useEffect(() => {
    if (open) {
      setLocalFilters(filters || {});
    }
  }, [filters, open]);

  if (!open) return null;

  const handleApply = async () => {
    try {
      setFilters(localFilters);
      // Save filters to localStorage
      localStorage.setItem('Trustfun-pulse-filters', JSON.stringify(localFilters));
      onApply(localFilters);
      onClose();
    } catch (error) {
      console.error('Error applying filters:', error);
      toast.error('Error applying filters');
    }
  };

  const handleReset = () => {
    try {
      setLocalFilters({});
      // Clear filters from localStorage
      localStorage.removeItem('Trustfun-pulse-filters');
      // Also reset the main filters state
      setFilters({});
      toast.success('Filters reset');
    } catch (error) {
      console.error('Error resetting filters:', error);
      toast.error('Error resetting filters');
    }
  };

  return (
    <div className="fixed inset-0 z-[9999999] flex items-center justify-center bg-black/70 backdrop-blur-sm">
      {/* Main Filter Modal */}
      <div className="bg-black bg-[radial-gradient(#1f1f1f_1px,transparent_1px)] [background-size:20px_20px] border border-cyan-400 rounded-2xl p-6 w-full max-w-lg max-w-[90vw] max-h-[70vh] shadow-neon relative animate-fade-in overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-bold text-white">Advanced Filters</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-white transition-colors">
            <X className="w-6 h-6" />
          </button>
        </div>
        {/* Top Action Buttons */}
        <div className="flex gap-2 mb-6">
          <button
            onClick={handleReset}
            className="flex items-center gap-2 px-3 py-2 bg-[#1A1A1C] border border-[#2A2A2C] rounded-lg text-sm text-gray-300 hover:bg-[#2A2A2C] transition-colors"
          >
            <RotateCcw className="w-4 h-4" />
            Reset
          </button>
        </div>
        {/* Top Inputs */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
          <div>
            <label className="text-sm text-gray-300 mb-2 block">Search Keywords</label>
            <input
              className="w-full bg-[#1A1A1C] border border-[#2A2A2C] rounded-lg px-3 py-2 text-white placeholder:text-gray-500 focus:outline-none focus:border-cyan-400 transition-colors"
              placeholder="keyword1, keyword2..."
              value={localFilters.keywords || ''}
              onChange={e => setLocalFilters(f => ({ ...f, keywords: e.target.value }))}
            />
          </div>
          <div>
            <label className="text-sm text-gray-300 mb-2 block">Exclude Keywords</label>
            <input
              className="w-full bg-[#1A1A1C] border border-[#2A2A2C] rounded-lg px-3 py-2 text-white placeholder:text-gray-500 focus:outline-none focus:border-cyan-400 transition-colors"
              placeholder="keyword1, keyword2..."
              value={localFilters.exclude || ''}
              onChange={e => setLocalFilters(f => ({ ...f, exclude: e.target.value }))}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
          <div>
            <label className="text-sm text-gray-300 mb-2 block">Bonding Curve % Min</label>
            <input
              className="w-full bg-[#1A1A1C] border border-[#2A2A2C] rounded-lg px-3 py-2 text-white placeholder:text-gray-500 focus:outline-none focus:border-cyan-400 transition-colors"
              type="number"
              placeholder="0"
              value={localFilters.bcurveMin || ''}
              onChange={e => setLocalFilters(f => ({ ...f, bcurveMin: e.target.value }))}
              style={inputNoSpinner}
            />
          </div>
          <div>
            <label className="text-sm text-gray-300 mb-2 block">Bonding Curve % Max</label>
            <input
              className="w-full bg-[#1A1A1C] border border-[#2A2A2C] rounded-lg px-3 py-2 text-white placeholder:text-gray-500 focus:outline-none focus:border-cyan-400 transition-colors"
              type="number"
              placeholder="100"
              value={localFilters.bcurveMax || ''}
              onChange={e => setLocalFilters(f => ({ ...f, bcurveMax: e.target.value }))}
              style={inputNoSpinner}
            />
          </div>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-cyan-400/30 mb-6">
          {[
            { key: 'audit', label: 'Audit' },
            { key: 'metrics', label: 'Metrics' },
            { key: 'socials', label: 'Socials' }
          ].map(tab => (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={`px-6 py-3 text-sm font-medium transition-colors ${activeTab === tab.key
                ? 'text-cyan-400 border-b-2 border-cyan-400'
                : 'text-gray-400 hover:text-white'
                }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Tab Content */}
        <div className="mb-6">
          {activeTab === 'audit' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="text-sm text-gray-300 mb-2 block">Age (mins)</label>
                <input
                  className="w-full bg-[#1A1A1C] border border-[#2A2A2C] rounded-lg px-3 py-2 text-white placeholder:text-gray-500 focus:outline-none focus:border-cyan-400 transition-colors"
                  type="number"
                  placeholder="0"
                  value={localFilters.ageMin || ''}
                  onChange={e => setLocalFilters(f => ({ ...f, ageMin: e.target.value }))}
                  style={inputNoSpinner}
                />
              </div>
              <div>
                <label className="text-sm text-gray-300 mb-2 block">Age (max)</label>
                <input
                  className="w-full bg-[#1A1A1C] border border-[#2A2A2C] rounded-lg px-3 py-2 text-white placeholder:text-gray-500 focus:outline-none focus:border-cyan-400 transition-colors"
                  type="number"
                  placeholder="1440"
                  value={localFilters.ageMax || ''}
                  onChange={e => setLocalFilters(f => ({ ...f, ageMax: e.target.value }))}
                  style={inputNoSpinner}
                />
              </div>
              <div>
                <label className="text-sm text-gray-300 mb-2 block">Top 10 Holders % Min</label>
                <input
                  className="w-full bg-[#1A1A1C] border border-[#2A2A2C] rounded-lg px-3 py-2 text-white placeholder:text-gray-500 focus:outline-none focus:border-cyan-400 transition-colors"
                  type="number"
                  placeholder="0"
                  value={localFilters.topHoldersMin || ''}
                  onChange={e => setLocalFilters(f => ({ ...f, topHoldersMin: e.target.value }))}
                  style={inputNoSpinner}
                />
              </div>
              <div>
                <label className="text-sm text-gray-300 mb-2 block">Top 10 Holders % Max</label>
                <input
                  className="w-full bg-[#1A1A1C] border border-[#2A2A2C] rounded-lg px-3 py-2 text-white placeholder:text-gray-500 focus:outline-none focus:border-cyan-400 transition-colors"
                  type="number"
                  placeholder="100"
                  value={localFilters.topHoldersMax || ''}
                  onChange={e => setLocalFilters(f => ({ ...f, topHoldersMax: e.target.value }))}
                  style={inputNoSpinner}
                />
              </div>
              <div>
                <label className="text-sm text-gray-300 mb-2 block">Dev Holdings % Min</label>
                <input
                  className="w-full bg-[#1A1A1C] border border-[#2A2A2C] rounded-lg px-3 py-2 text-white placeholder:text-gray-500 focus:outline-none focus:border-cyan-400 transition-colors"
                  type="number"
                  placeholder="0"
                  value={localFilters.devHoldingsMin || ''}
                  onChange={e => setLocalFilters(f => ({ ...f, devHoldingsMin: e.target.value }))}
                  style={inputNoSpinner}
                />
              </div>
              <div>
                <label className="text-sm text-gray-300 mb-2 block">Dev Holdings % Max</label>
                <input
                  className="w-full bg-[#1A1A1C] border border-[#2A2A2C] rounded-lg px-3 py-2 text-white placeholder:text-gray-500 focus:outline-none focus:border-cyan-400 transition-colors"
                  type="number"
                  placeholder="100"
                  value={localFilters.devHoldingsMax || ''}
                  onChange={e => setLocalFilters(f => ({ ...f, devHoldingsMax: e.target.value }))}
                  style={inputNoSpinner}
                />
              </div>

              <div>
                <label className="text-sm text-gray-300 mb-2 block">Total Holders Min</label>
                <input
                  className="w-full bg-[#1A1A1C] border border-[#2A2A2C] rounded-lg px-3 py-2 text-white placeholder:text-gray-500 focus:outline-none focus:border-cyan-400 transition-colors"
                  type="number"
                  placeholder="0"
                  value={localFilters.totalHoldersMin || ''}
                  onChange={e => setLocalFilters(f => ({ ...f, totalHoldersMin: e.target.value }))}
                  style={inputNoSpinner}
                />
              </div>
              <div>
                <label className="text-sm text-gray-300 mb-2 block">Total Holders Max</label>
                <input
                  className="w-full bg-[#1A1A1C] border border-[#2A2A2C] rounded-lg px-3 py-2 text-white placeholder:text-gray-500 focus:outline-none focus:border-cyan-400 transition-colors"
                  type="number"
                  placeholder="10000"
                  value={localFilters.totalHoldersMax || ''}
                  onChange={e => setLocalFilters(f => ({ ...f, totalHoldersMax: e.target.value }))}
                  style={inputNoSpinner}
                />
              </div>
            </div>
          )}

          {activeTab === 'metrics' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="text-sm text-gray-300 mb-2 block">Volume Min ($)</label>
                <input
                  className="w-full bg-[#1A1A1C] border border-[#2A2A2C] rounded-lg px-3 py-2 text-white placeholder:text-gray-500 focus:outline-none focus:border-cyan-400 transition-colors"
                  type="number"
                  placeholder="0"
                  value={localFilters.volumeMin || ''}
                  onChange={e => setLocalFilters(f => ({ ...f, volumeMin: e.target.value }))}
                  style={inputNoSpinner}
                />
              </div>
              <div>
                <label className="text-sm text-gray-300 mb-2 block">Volume Max ($)</label>
                <input
                  className="w-full bg-[#1A1A1C] border border-[#2A2A2C] rounded-lg px-3 py-2 text-white placeholder:text-gray-500 focus:outline-none focus:border-cyan-400 transition-colors"
                  type="number"
                  placeholder="1000000"
                  value={localFilters.volumeMax || ''}
                  onChange={e => setLocalFilters(f => ({ ...f, volumeMax: e.target.value }))}
                  style={inputNoSpinner}
                />
              </div>
              <div>
                <label className="text-sm text-gray-300 mb-2 block">Market Cap Min ($)</label>
                <input
                  className="w-full bg-[#1A1A1C] border border-[#2A2A2C] rounded-lg px-3 py-2 text-white placeholder:text-gray-500 focus:outline-none focus:border-cyan-400 transition-colors"
                  type="number"
                  placeholder="0"
                  value={localFilters.marketCapMin || ''}
                  onChange={e => setLocalFilters(f => ({ ...f, marketCapMin: e.target.value }))}
                  style={inputNoSpinner}
                />
              </div>
              <div>
                <label className="text-sm text-gray-300 mb-2 block">Market Cap Max ($)</label>
                <input
                  className="w-full bg-[#1A1A1C] border border-[#2A2A2C] rounded-lg px-3 py-2 text-white placeholder:text-gray-500 focus:outline-none focus:border-cyan-400 transition-colors"
                  type="number"
                  placeholder="10000000"
                  value={localFilters.marketCapMax || ''}
                  onChange={e => setLocalFilters(f => ({ ...f, marketCapMax: e.target.value }))}
                  style={inputNoSpinner}
                />
              </div>
              <div>
                <label className="text-sm text-gray-300 mb-2 block">Buy Transactions Min</label>
                <input
                  className="w-full bg-[#1A1A1C] border border-[#2A2A2C] rounded-lg px-3 py-2 text-white placeholder:text-gray-500 focus:outline-none focus:border-cyan-400 transition-colors"
                  type="number"
                  placeholder="0"
                  value={localFilters.buyTxMin || ''}
                  onChange={e => setLocalFilters(f => ({ ...f, buyTxMin: e.target.value }))}
                  style={inputNoSpinner}
                />
              </div>
              <div>
                <label className="text-sm text-gray-300 mb-2 block">Buy Transactions Max</label>
                <input
                  className="w-full bg-[#1A1A1C] border border-[#2A2A2C] rounded-lg px-3 py-2 text-white placeholder:text-gray-500 focus:outline-none focus:border-cyan-400 transition-colors"
                  type="number"
                  placeholder="10000"
                  value={localFilters.buyTxMax || ''}
                  onChange={e => setLocalFilters(f => ({ ...f, buyTxMax: e.target.value }))}
                  style={inputNoSpinner}
                />
              </div>
              <div>
                <label className="text-sm text-gray-300 mb-2 block">Sell Transactions Min</label>
                <input
                  className="w-full bg-[#1A1A1C] border border-[#2A2A2C] rounded-lg px-3 py-2 text-white placeholder:text-gray-500 focus:outline-none focus:border-cyan-400 transition-colors"
                  type="number"
                  placeholder="0"
                  value={localFilters.sellTxMin || ''}
                  onChange={e => setLocalFilters(f => ({ ...f, sellTxMin: e.target.value }))}
                  style={inputNoSpinner}
                />
              </div>
              <div>
                <label className="text-sm text-gray-300 mb-2 block">Sell Transactions Max</label>
                <input
                  className="w-full bg-[#1A1A1C] border border-[#2A2A2C] rounded-lg px-3 py-2 text-white placeholder:text-gray-500 focus:outline-none focus:border-cyan-400 transition-colors"
                  type="number"
                  placeholder="10000"
                  value={localFilters.sellTxMax || ''}
                  onChange={e => setLocalFilters(f => ({ ...f, sellTxMax: e.target.value }))}
                  style={inputNoSpinner}
                />
              </div>
              <div>
                <label className="text-sm text-gray-300 mb-2 block">Total Transactions Min</label>
                <input
                  className="w-full bg-[#1A1A1C] border border-[#2A2A2C] rounded-lg px-3 py-2 text-white placeholder:text-gray-500 focus:outline-none focus:border-cyan-400 transition-colors"
                  type="number"
                  placeholder="0"
                  value={localFilters.totalTxMin || ''}
                  onChange={e => setLocalFilters(f => ({ ...f, totalTxMin: e.target.value }))}
                  style={inputNoSpinner}
                />
              </div>
              <div>
                <label className="text-sm text-gray-300 mb-2 block">Total Transactions Max</label>
                <input
                  className="w-full bg-[#1A1A1C] border border-[#2A2A2C] rounded-lg px-3 py-2 text-white placeholder:text-gray-500 focus:outline-none focus:border-cyan-400 transition-colors"
                  type="number"
                  placeholder="20000"
                  value={localFilters.totalTxMax || ''}
                  onChange={e => setLocalFilters(f => ({ ...f, totalTxMax: e.target.value }))}
                  style={inputNoSpinner}
                />
              </div>
            </div>
          )}

          {activeTab === 'socials' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="text-sm text-gray-300 mb-2 block">Twitter Reuses Min</label>
                  <input
                    className="w-full bg-[#1A1A1C] border border-[#2A2A2C] rounded-lg px-3 py-2 text-white placeholder:text-gray-500 focus:outline-none focus:border-cyan-400 transition-colors"
                    type="number"
                    placeholder="0"
                    value={localFilters.twitterReusesMin || ''}
                    onChange={e => setLocalFilters(f => ({ ...f, twitterReusesMin: e.target.value }))}
                    style={inputNoSpinner}
                  />
                </div>
                <div>
                  <label className="text-sm text-gray-300 mb-2 block">Twitter Reuses Max</label>
                  <input
                    className="w-full bg-[#1A1A1C] border border-[#2A2A2C] rounded-lg px-3 py-2 text-white placeholder:text-gray-500 focus:outline-none focus:border-cyan-400 transition-colors"
                    type="number"
                    placeholder="100"
                    value={localFilters.twitterReusesMax || ''}
                    onChange={e => setLocalFilters(f => ({ ...f, twitterReusesMax: e.target.value }))}
                    style={inputNoSpinner}
                  />
                </div>
              </div>

              <div className="space-y-3">
                <div className="flex items-center">
                  <input
                    type="checkbox"
                    id="hasTwitter"
                    checked={localFilters.hasTwitter || false}
                    onChange={e => setLocalFilters(f => ({ ...f, hasTwitter: e.target.checked }))}
                    className="w-4 h-4 text-green-500 bg-[#1A1A1C] border-white rounded"
                  />
                  <label htmlFor="hasTwitter" className="ml-3 text-sm text-gray-300">Has Twitter</label>
                </div>
                <div className="flex items-center">
                  <input
                    type="checkbox"
                    id="hasTelegram"
                    checked={localFilters.hasTelegram || false}
                    onChange={e => setLocalFilters(f => ({ ...f, hasTelegram: e.target.checked }))}
                    className="w-4 h-4 text-green-500 bg-[#1A1A1C] border-white rounded"
                  />
                  <label htmlFor="hasTelegram" className="ml-3 text-sm text-gray-300">Has Telegram</label>
                </div>
                <div className="flex items-center">
                  <input
                    type="checkbox"
                    id="hasWebsite"
                    checked={localFilters.hasWebsite || false}
                    onChange={e => setLocalFilters(f => ({ ...f, hasWebsite: e.target.checked }))}
                    className="w-4 h-4 text-green-500 bg-[#1A1A1C] border-white rounded"
                  />
                  <label htmlFor="hasWebsite" className="ml-3 text-sm text-gray-300">Has Website</label>
                </div>
                <div className="flex items-center">
                  <input
                    type="checkbox"
                    id="hasAtLeastOneSocial"
                    checked={localFilters.hasAtLeastOneSocial || false}
                    onChange={e => setLocalFilters(f => ({ ...f, hasAtLeastOneSocial: e.target.checked }))}
                    className="w-4 h-4 text-green-500 bg-[#1A1A1C] border-white rounded"
                  />
                  <label htmlFor="hasAtLeastOneSocial" className="ml-3 text-sm text-gray-300">At Least One Social</label>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Bottom Buttons */}
        <div className="flex justify-end gap-3 pt-4 border-t border-[#2A2A2C]">
          <button
            onClick={onClose}
            className="px-6 py-2 bg-[#1A1A1C] border border-[#2A2A2C] rounded-lg text-gray-300 hover:bg-[#2A2A2C] transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={handleApply}
            className="px-6 py-2 bg-cyan-600 text-white rounded-lg hover:bg-cyan-700 transition-colors"
          >
            Apply All
          </button>
        </div>
      </div>
    </div>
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
          <input type="checkbox" className="accent-accent w-5 h-5" checked={advanced.showHiddenTokens} onChange={() => setAdvanced(prev => ({ ...prev, showHiddenTokens: !prev.showHiddenTokens }))} />
          <span className="text-white font-medium">Show Hidden Tokens</span>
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
      showHiddenTokens: false,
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
  raw.showHiddenTokens = raw.showHiddenTokens || false;
  raw.showTradeButtons = raw.showTradeButtons !== false; // default to true
  raw.showProgressBars = raw.showProgressBars !== false; // default to true

  return raw;
}

export default function Pulse({ buyAmount = '0.01' }) {


  const router = useRouter();
  const { publicKey } = useWalletStore() || { publicKey: null };
  // Use the same pattern as Explorer page with proper fallbacks
  const allTokens = useTokenStore(state => state?.tokens?.()) || [];
  const fetchTokens = useTokenStore(state => state?.fetchTokens) || (() => { });
  const setTokens = useTokenStore(state => state?.setTokens) || (() => { });
  const updateToken = useTokenStore(state => state?.updateToken) || (() => { });
  const { setShowConnectModal } = useUIStore() || { setShowConnectModal: () => { } };
  const { setLoadingState, clearLoadingState, markContentLoaded } = useLoadingStore() || {
    setLoadingState: () => { },
    clearLoadingState: () => { },
    markContentLoaded: () => { }
  };
  const getLoadingState = useLoadingStore(state => state?.getLoadingState) || (() => null);
  const { setError, clearError } = useErrorStore() || { setError: () => { }, clearError: () => { } };

  const [graduatedTokens, setGraduatedTokens] = useState([]);
  const [loadingGraduated, setLoadingGraduated] = useState(false);
  const [activeTab, setActiveTab] = useState('trending');
  const [filters, setFilters] = useState({});
  const [showFilters, setShowFilters] = useState(false);
  const [filterModalOpen, setFilterModalOpen] = useState(false);
  const [displaySettings, setDisplaySettings] = useState(safeDisplaySettings(
    typeof window !== 'undefined' ? secureStorage.getItem('pulseDisplaySettings') : null
  ));
  const [advanced, setAdvanced] = useState(safeAdvancedSettings(
    typeof window !== 'undefined' ? secureStorage.getItem('pulseAdvancedSettings') : null
  ));
  const [pausedColumns, setPausedColumns] = useState(new Set());
  const [lastUpdate, setLastUpdate] = useState(Date.now());
  const [isConnected, setIsConnected] = useState(false);
  const [socketConnected, setSocketConnected] = useState(false);
  const [pulseMetrics, setPulseMetrics] = useState({});
  const [showAdvancedTradeSettings, setShowAdvancedTradeSettings] = useState(false);
  const [advancedTradeSettings, setAdvancedTradeSettings] = useState({});

  // Local state
  const [page, setPage] = useState(0);
  const [quickBuyAmount, setQuickBuyAmount] = useState('0.01');
  const [tradePreset, setTradePreset] = useState('P1');
  const [trackedWallets, setTrackedWallets] = useState([]);
  const [filterModals, setFilterModals] = useState({ new: false, about: false, graduated: false });


  const [isMobile, setIsMobile] = useState(false);
  const [displaySettingsModalOpen, setDisplaySettingsModalOpen] = useState(false);
  const [displaySettingsClosing, setDisplaySettingsClosing] = useState(false);
  const [showTradeSettings, setShowTradeSettings] = useState(false);
  const [showImportExport, setShowImportExport] = useState(false);
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false);
  const [advancedFilters, setAdvancedFilters] = useState({});
  const [selectedToken, setSelectedToken] = useState(null);
  // In the Pulse component, add state for trade settings:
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

  // Lock body scroll on desktop only; allow full-page scroll on mobile to avoid footer overlap
  useEffect(() => {
    // SSR guard - don't access document/window during server-side rendering
    if (typeof window === 'undefined' || typeof document === 'undefined') {
      return;
    }

    const prevBodyOverflow = document.body.style.overflow;
    const prevHtmlOverflow = document.documentElement.style.overflow;
    const isMobileViewport = window.innerWidth < 768;
    if (!isMobileViewport) {
      document.body.style.overflow = 'hidden';
      document.documentElement.style.overflow = 'hidden';
    }
    return () => {
      document.body.style.overflow = prevBodyOverflow;
      document.documentElement.style.overflow = prevHtmlOverflow;
    };
  }, []);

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



  // State for shuffled tokens based on live metrics
  const [shuffledTokens, setShuffledTokens] = useState([]);
  const [lastShuffleTime, setLastShuffleTime] = useState(Date.now());

  // Get loading state for this component
  const loadingKey = 'pulse-tokens';
  const loadingState = getLoadingState('component', loadingKey) || null;
  const loading = loadingState?.state === LOADING_STATES?.LOADING;

  // Track if we've already fetched tokens initially
  const hasInitialFetch = useRef(false);

  // Define fetchTokensWithPulse function before it's used
  const fetchTokensWithPulse = async () => {
    console.log("🚨 NEW VERSION - fetchTokensWithPulse called");

    // Check if tokens are already loaded - if so, don't show loading state
    const tokensAlreadyLoaded = allTokens && allTokens.length > 0;

    if (!tokensAlreadyLoaded) {
      setLoadingState('component', loadingKey, LOADING_STATES.LOADING);
    }
    clearError('tokens');

    try {
      // Only fetch tokens if they're not already loaded
      if (!tokensAlreadyLoaded) {
        console.log("📥 Fetching tokens from API...");
        await fetchTokens();
        console.log("✅ Tokens fetched successfully");
      } else {
        console.log("✅ Tokens already pre-loaded, skipping fetch");
      }

      // Mark tokens as loaded
      markContentLoaded('tokens');

      // Fetch pulse metrics from backend
      console.log("📊 Fetching pulse metrics from backend...");
      const pulseMetrics = await fetchPulseMetrics();
      console.log("📊 Pulse metrics fetched:", Object.keys(pulseMetrics).length, "tokens");

      // Update tokens with pulse metrics
      if (pulseMetrics && Object.keys(pulseMetrics).length > 0) {
        const currentTokens = allTokens || [];
        const updatedTokens = currentTokens.map(token => ({
          ...token,
          pulseMetrics: pulseMetrics[token._id] || token.pulseMetrics
        }));

        // Only update if tokens actually changed to prevent infinite loops
        const hasChanges = updatedTokens.some((token, index) => {
          const currentToken = currentTokens[index];
          return JSON.stringify(token.pulseMetrics) !== JSON.stringify(currentToken.pulseMetrics);
        });

        if (hasChanges) {
          // Update the store with pulse metrics
          setTokens(updatedTokens);
          console.log("✅ Tokens updated with pulse metrics");
        } else {
          console.log("✅ No pulse metrics changes detected, skipping update");
        }

        // Mark pulse metrics as loaded
        markContentLoaded('pulseMetrics');
      }

      setLoadingState('component', loadingKey, LOADING_STATES.SUCCESS);
    } catch (error) {
      console.error('Failed to fetch tokens or pulse metrics:', error);
      setError('tokens', 'Failed to fetch tokens', 'medium', {
        operation: 'fetch_tokens',
        error: error.message
      });
      setLoadingState('component', loadingKey, LOADING_STATES.ERROR);
    }
  };

  useEffect(() => {
    // Only fetch tokens if fetchTokens function is available and we haven't fetched yet
    if (fetchTokens && !hasInitialFetch.current) {
      hasInitialFetch.current = true;
      fetchTokensWithPulse();
    }

    // Load saved filters from localStorage with better error handling
    const loadSavedFilters = async () => {
      // SSR guard - don't access localStorage during server-side rendering
      if (typeof window === 'undefined' || typeof localStorage === 'undefined') {
        return;
      }

      try {
        const savedFilters = localStorage.getItem('Trustfun-pulse-filters');
        if (savedFilters && typeof savedFilters === 'string') {
          const parsedFilters = JSON.parse(savedFilters);
          if (parsedFilters && typeof parsedFilters === 'object') {
            setFilters(prev => ({
              ...prev,
              new: parsedFilters.new || {},
              about: parsedFilters.about || {},
              graduated: parsedFilters.graduated || {}
            }));
            console.log('✅ Loaded saved filters from localStorage:', parsedFilters);
          }
        }
      } catch (error) {
        console.error('Failed to parse saved filters:', error);
        // Clear invalid saved filters
        if (typeof localStorage !== 'undefined') {
          localStorage.removeItem('Trustfun-pulse-filters');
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
  }, [fetchTokens]);

  // Debug effect to monitor token loading
  useEffect(() => {
    // Token loading monitoring (silent)
  }, [allTokens]);

  // Track if we've already attempted to fetch tokens to prevent infinite loops
  const hasAttemptedFetch = useRef(false);

  // Fallback effect to ensure tokens are loaded on first visit (only once)
  useEffect(() => {
    // If no tokens are loaded and fetchTokens is available, fetch them
    // But only if we haven't already started loading and haven't attempted fetch yet
    if (allTokens.length === 0 && fetchTokens && !loading && !loadingState?.state && !hasAttemptedFetch.current) {
      console.log("🔄 No tokens found, triggering fetch on first visit");
      hasAttemptedFetch.current = true;
      fetchTokensWithPulse();
    }
  }, [fetchTokens, loading, loadingState?.state]); // Removed allTokens.length to prevent infinite loop

  useEffect(() => {
    // SSR guard - don't access window during server-side rendering
    if (typeof window === 'undefined') {
      return;
    }

    function handleResize() {
      setIsMobile(window.innerWidth < 768);
    }
    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // WebSocket listeners for real-time pulse metrics updates
  useEffect(() => {
    try {
      const socket = socketService.getSocket();
      if (!socket) {
        console.log('🔌 No WebSocket connection available for pulse metrics');
        return;
      }

      const handlePulseMetricsUpdate = (data) => {
        try {
          if (data.type === 'PULSE_METRICS_UPDATED') {
            console.log('📊 Pulse metrics updated:', data.metrics);

            // Check if any column is paused - if all are paused, don't update
            const allPaused = columnPauseState.new && columnPauseState.about && columnPauseState.graduated;
            if (allPaused) {
              console.log('⏸️ All columns paused, skipping metrics update');
              return;
            }

            // Update tokens with new pulse metrics
            if (data.metrics && Array.isArray(allTokens)) {
              const updatedTokens = allTokens.map(token => ({
                ...token,
                pulseMetrics: data.metrics[token._id] || token.pulseMetrics
              }));

              // Only update if there are actual changes
              const hasChanges = updatedTokens.some((token, index) => {
                const currentToken = allTokens[index];
                return JSON.stringify(token.pulseMetrics) !== JSON.stringify(currentToken.pulseMetrics);
              });

              if (hasChanges) {
                // Update the store with new metrics
                setTokens(updatedTokens);
                console.log('📊 Pulse metrics updated via WebSocket');
              }
            }
          }
        } catch (error) {
          console.error('🔌 Error handling pulse metrics update:', error);
        }
      };

      // Handle real-time analytics updates
      const handleTrendingAnalyticsUpdated = (data) => {
        console.log('📈 Received trending analytics update:', data);
        if (data.trendingMetrics && Array.isArray(allTokens)) {
          const updatedTokens = allTokens.map(token => ({
            ...token,
            trendingMetrics: data.trendingMetrics[token._id] || token.trendingMetrics
          }));

          // Only update if there are actual changes
          const hasChanges = updatedTokens.some((token, index) => {
            const currentToken = allTokens[index];
            return JSON.stringify(token.trendingMetrics) !== JSON.stringify(currentToken.trendingMetrics);
          });

          if (hasChanges) {
            setTokens(updatedTokens);
            console.log('📈 Trending analytics updated via WebSocket');
          }
        }
      };

      const handlePulseAnalyticsUpdated = (data) => {
        console.log('💓 Received pulse analytics update:', data);
        if (data.pulseMetrics && Array.isArray(allTokens)) {
          const updatedTokens = allTokens.map(token => ({
            ...token,
            pulseMetrics: data.pulseMetrics[token._id] || token.pulseMetrics
          }));

          // Only update if there are actual changes
          const hasChanges = updatedTokens.some((token, index) => {
            const currentToken = allTokens[index];
            return JSON.stringify(token.pulseMetrics) !== JSON.stringify(currentToken.pulseMetrics);
          });

          if (hasChanges) {
            setTokens(updatedTokens);
            console.log('💓 Pulse analytics updated via WebSocket');
          }
        }
      };

      const handleMarketAnalyticsUpdated = (data) => {
        console.log('📊 Received market analytics update:', data);
        if (data.marketStats) {
          // Update overall market statistics
          console.log('📈 Market stats updated:', data.marketStats);
        }
      };

      socket.on('pulse-metrics-updated', handlePulseMetricsUpdate);
      socket.on('trending-analytics-updated', handleTrendingAnalyticsUpdated);
      socket.on('pulse-analytics-updated', handlePulseAnalyticsUpdated);
      socket.on('market-analytics-updated', handleMarketAnalyticsUpdated);

      return () => {
        try {
          socket.off('pulse-metrics-updated', handlePulseMetricsUpdate);
          socket.off('trending-analytics-updated', handleTrendingAnalyticsUpdated);
          socket.off('pulse-analytics-updated', handlePulseAnalyticsUpdated);
          socket.off('market-analytics-updated', handleMarketAnalyticsUpdated);
        } catch (error) {
          console.error('🔌 Error cleaning up WebSocket listener:', error);
        }
      };
    } catch (error) {
      console.error('🔌 Error setting up WebSocket listeners:', error);
    }
  }, [allTokens, setTokens, columnPauseState]); // Added columnPauseState to dependencies

  // Automatic shuffling based on original column sorting criteria every 4 seconds
  const shuffleTokensByMetrics = useCallback(() => {
    if (!Array.isArray(allTokens) || allTokens.length === 0) return;

    console.log('🔄 Shuffling tokens based on original column sorting...');

    // Create a copy of tokens for shuffling
    const tokensForShuffling = [...allTokens];

    // Sort tokens based on their category and original sorting criteria
    const shuffled = tokensForShuffling.sort((a, b) => {
      // First, categorize tokens
      const aIsNew = (a.bondingCurvePercent < 25) && a.status !== 'graduated';
      const aIsAboutToGraduate = (a.bondingCurvePercent >= 25 && a.bondingCurvePercent < 100) && a.status !== 'graduated';
      const aIsGraduated = a.status === 'graduated';

      const bIsNew = (b.bondingCurvePercent < 25) && b.status !== 'graduated';
      const bIsAboutToGraduate = (b.bondingCurvePercent >= 25 && b.bondingCurvePercent < 100) && b.status !== 'graduated';
      const bIsGraduated = b.status === 'graduated';

      // Sort by category first, then by original sorting criteria within each category
      if (aIsNew && !bIsNew) return -1;
      if (!aIsNew && bIsNew) return 1;
      if (aIsAboutToGraduate && !bIsAboutToGraduate) return -1;
      if (!aIsAboutToGraduate && bIsAboutToGraduate) return 1;
      if (aIsGraduated && !bIsGraduated) return -1;
      if (!aIsGraduated && bIsGraduated) return 1;

      // Within each category, use original sorting criteria:
      // New: Sort by creation time (newest first)
      if (aIsNew && bIsNew) {
        return new Date(b.createdAt) - new Date(a.createdAt);
      }
      // About to Graduate: Sort by bonding curve progress (highest first)
      if (aIsAboutToGraduate && bIsAboutToGraduate) {
        return b.bondingCurvePercent - a.bondingCurvePercent;
      }
      // Graduated: Sort by graduation time (newest first)
      if (aIsGraduated && bIsGraduated) {
        const aTime = new Date(a.graduatedAt || a.updatedAt || a.createdAt);
        const bTime = new Date(b.graduatedAt || b.updatedAt || b.createdAt);
        return bTime - aTime;
      }

      return 0;
    });

    setShuffledTokens(shuffled);
    setLastShuffleTime(Date.now());
    console.log('✅ Tokens shuffled by original column sorting:', shuffled.length, 'tokens');
  }, [allTokens]);

  // Set up automatic shuffling every 4 seconds
  useEffect(() => {
    const shuffleInterval = setInterval(() => {
      shuffleTokensByMetrics();
    }, 4000); // 4 seconds

    return () => clearInterval(shuffleInterval);
  }, [shuffleTokensByMetrics]);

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
      const tokenText = `${token.name || ''} ${token.symbol || ''} ${token.contract || ''}`.toLowerCase();
      if (!keywords.some(keyword => tokenText.includes(keyword))) return false;
    }

    // Exclude keywords
    if (currentFilters.exclude) {
      const excludeKeywords = currentFilters.exclude.toLowerCase().split(',').map(k => k.trim());
      const tokenText = `${token.name || ''} ${token.symbol || ''} ${token.contract || ''}`.toLowerCase();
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

    // Age filtering (in minutes)
    if (currentFilters.ageMin !== undefined && currentFilters.ageMin !== '') {
      const minAge = parseFloat(currentFilters.ageMin);
      const tokenAge = (Date.now() - new Date(token.createdAt).getTime()) / (1000 * 60);
      if (tokenAge < minAge) return false;
    }
    if (currentFilters.ageMax !== undefined && currentFilters.ageMax !== '') {
      const maxAge = parseFloat(currentFilters.ageMax);
      const tokenAge = (Date.now() - new Date(token.createdAt).getTime()) / (1000 * 60);
      if (tokenAge > maxAge) return false;
    }

    // Top holders percentage filtering
    if (currentFilters.topHoldersMin !== undefined && currentFilters.topHoldersMin !== '') {
      const min = parseFloat(currentFilters.topHoldersMin);
      if ((token.advanced?.metrics?.topHoldersPercent || 0) < min) return false;
    }
    if (currentFilters.topHoldersMax !== undefined && currentFilters.topHoldersMax !== '') {
      const max = parseFloat(currentFilters.topHoldersMax);
      if ((token.advanced?.metrics?.topHoldersPercent || 0) > max) return false;
    }

    // Dev holdings percentage filtering
    if (currentFilters.devHoldingsMin !== undefined && currentFilters.devHoldingsMin !== '') {
      const min = parseFloat(currentFilters.devHoldingsMin);
      if ((token.advanced?.metrics?.devHoldingsPercent || 0) < min) return false;
    }
    if (currentFilters.devHoldingsMax !== undefined && currentFilters.devHoldingsMax !== '') {
      const max = parseFloat(currentFilters.devHoldingsMax);
      if ((token.advanced?.metrics?.devHoldingsPercent || 0) > max) return false;
    }



    // Total holders filtering
    if (currentFilters.totalHoldersMin !== undefined && currentFilters.totalHoldersMin !== '') {
      const min = parseFloat(currentFilters.totalHoldersMin);
      if ((token.advanced?.metrics?.totalHolders || 0) < min) return false;
    }
    if (currentFilters.totalHoldersMax !== undefined && currentFilters.totalHoldersMax !== '') {
      const max = parseFloat(currentFilters.totalHoldersMax);
      if ((token.advanced?.metrics?.totalHolders || 0) > max) return false;
    }

    // Volume filtering
    if (currentFilters.volumeMin !== undefined && currentFilters.volumeMin !== '') {
      const min = parseFloat(currentFilters.volumeMin);
      if ((token.advanced?.metrics?.volume || 0) < min) return false;
    }
    if (currentFilters.volumeMax !== undefined && currentFilters.volumeMax !== '') {
      const max = parseFloat(currentFilters.volumeMax);
      if ((token.advanced?.metrics?.volume || 0) > max) return false;
    }

    // Market cap filtering
    if (currentFilters.marketCapMin !== undefined && currentFilters.marketCapMin !== '') {
      const min = parseFloat(currentFilters.marketCapMin);
      if ((token.advanced?.metrics?.marketCap || 0) < min) return false;
    }
    if (currentFilters.marketCapMax !== undefined && currentFilters.marketCapMax !== '') {
      const max = parseFloat(currentFilters.marketCapMax);
      if ((token.advanced?.metrics?.marketCap || 0) > max) return false;
    }

    // Transaction filtering
    if (currentFilters.buyTxMin !== undefined && currentFilters.buyTxMin !== '') {
      const min = parseFloat(currentFilters.buyTxMin);
      if ((token.advanced?.metrics?.buyTransactions || 0) < min) return false;
    }
    if (currentFilters.buyTxMax !== undefined && currentFilters.buyTxMax !== '') {
      const max = parseFloat(currentFilters.buyTxMax);
      if ((token.advanced?.metrics?.buyTransactions || 0) > max) return false;
    }

    if (currentFilters.sellTxMin !== undefined && currentFilters.sellTxMin !== '') {
      const min = parseFloat(currentFilters.sellTxMin);
      if ((token.advanced?.metrics?.sellTransactions || 0) < min) return false;
    }
    if (currentFilters.sellTxMax !== undefined && currentFilters.sellTxMax !== '') {
      const max = parseFloat(currentFilters.sellTxMax);
      if ((token.advanced?.metrics?.sellTransactions || 0) > max) return false;
    }

    if (currentFilters.totalTxMin !== undefined && currentFilters.totalTxMin !== '') {
      const min = parseFloat(currentFilters.totalTxMin);
      if ((token.advanced?.metrics?.totalTransactions || 0) < min) return false;
    }
    if (currentFilters.totalTxMax !== undefined && currentFilters.totalTxMax !== '') {
      const max = parseFloat(currentFilters.totalTxMax);
      if ((token.advanced?.metrics?.totalTransactions || 0) > max) return false;
    }

    // Social media filtering
    if (currentFilters.twitterReusesMin !== undefined && currentFilters.twitterReusesMin !== '') {
      const min = parseFloat(currentFilters.twitterReusesMin);
      if ((token.advanced?.metrics?.twitterReuses || 0) < min) return false;
    }
    if (currentFilters.twitterReusesMax !== undefined && currentFilters.twitterReusesMax !== '') {
      const max = parseFloat(currentFilters.twitterReusesMax);
      if ((token.advanced?.metrics?.twitterReuses || 0) > max) return false;
    }

    // Social presence filtering
    if (currentFilters.hasTwitter && !token.advanced?.socials?.twitter) return false;
    if (currentFilters.hasTelegram && !token.advanced?.socials?.telegram) return false;
    if (currentFilters.hasWebsite && !token.advanced?.socials?.website) return false;
    if (currentFilters.hasAtLeastOneSocial) {
      const hasAnySocial = token.advanced?.socials?.twitter || token.advanced?.socials?.telegram || token.advanced?.socials?.website;
      if (!hasAnySocial) return false;
    }

    return true;
  };

  // Use shuffled tokens for filtering and display
  const tokensToFilter = shuffledTokens.length > 0 ? shuffledTokens : safeTokens;

  // Apply filters per column/section
  const applyFiltersForSection = (token, section) => {
    if (!token || typeof token !== 'object') return false;

    // Get section-specific filters
    const currentFilters = filters[section] || {};

    // Keyword filtering
    if (currentFilters.keywords) {
      const keywords = currentFilters.keywords.toLowerCase().split(',').map(k => k.trim());
      const tokenText = `${token.name || ''} ${token.symbol || ''} ${token.contract || ''}`.toLowerCase();
      if (!keywords.some(keyword => tokenText.includes(keyword))) return false;
    }

    // Exclude keywords
    if (currentFilters.exclude) {
      const excludeKeywords = currentFilters.exclude.toLowerCase().split(',').map(k => k.trim());
      const tokenText = `${token.name || ''} ${token.symbol || ''} ${token.contract || ''}`.toLowerCase();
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

    // Age filtering (in minutes)
    if (currentFilters.ageMin !== undefined && currentFilters.ageMin !== '') {
      const minAge = parseFloat(currentFilters.ageMin);
      const tokenAge = (Date.now() - new Date(token.createdAt).getTime()) / (1000 * 60);
      if (tokenAge < minAge) return false;
    }
    if (currentFilters.ageMax !== undefined && currentFilters.ageMax !== '') {
      const maxAge = parseFloat(currentFilters.ageMax);
      const tokenAge = (Date.now() - new Date(token.createdAt).getTime()) / (1000 * 60);
      if (tokenAge > maxAge) return false;
    }

    // Top holders percentage filtering
    if (currentFilters.topHoldersMin !== undefined && currentFilters.topHoldersMin !== '') {
      const min = parseFloat(currentFilters.topHoldersMin);
      if ((token.advanced?.metrics?.topHoldersPercent || 0) < min) return false;
    }
    if (currentFilters.topHoldersMax !== undefined && currentFilters.topHoldersMax !== '') {
      const max = parseFloat(currentFilters.topHoldersMax);
      if ((token.advanced?.metrics?.topHoldersPercent || 0) > max) return false;
    }

    // Dev holdings percentage filtering
    if (currentFilters.devHoldingsMin !== undefined && currentFilters.devHoldingsMin !== '') {
      const min = parseFloat(currentFilters.devHoldingsMin);
      if ((token.advanced?.metrics?.devHoldingsPercent || 0) < min) return false;
    }
    if (currentFilters.devHoldingsMax !== undefined && currentFilters.devHoldingsMax !== '') {
      const max = parseFloat(currentFilters.devHoldingsMax);
      if ((token.advanced?.metrics?.devHoldingsPercent || 0) > max) return false;
    }

    // Snipers owned percentage filtering
    if (currentFilters.snipersOwnedMin !== undefined && currentFilters.snipersOwnedMin !== '') {
      const min = parseFloat(currentFilters.snipersOwnedMin);
      if ((token.advanced?.metrics?.snipersOwnedPercent || 0) < min) return false;
    }
    if (currentFilters.snipersOwnedMax !== undefined && currentFilters.snipersOwnedMax !== '') {
      const max = parseFloat(currentFilters.snipersOwnedMax);
      if ((token.advanced?.metrics?.snipersOwnedPercent || 0) > max) return false;
    }

    // Total holders filtering
    if (currentFilters.totalHoldersMin !== undefined && currentFilters.totalHoldersMin !== '') {
      const min = parseFloat(currentFilters.totalHoldersMin);
      if ((token.advanced?.metrics?.totalHolders || 0) < min) return false;
    }
    if (currentFilters.totalHoldersMax !== undefined && currentFilters.totalHoldersMax !== '') {
      const max = parseFloat(currentFilters.totalHoldersMax);
      if ((token.advanced?.metrics?.totalHolders || 0) > max) return false;
    }

    // Volume filtering
    if (currentFilters.volumeMin !== undefined && currentFilters.volumeMin !== '') {
      const min = parseFloat(currentFilters.volumeMin);
      if ((token.advanced?.metrics?.volume || 0) < min) return false;
    }
    if (currentFilters.volumeMax !== undefined && currentFilters.volumeMax !== '') {
      const max = parseFloat(currentFilters.volumeMax);
      if ((token.advanced?.metrics?.volume || 0) > max) return false;
    }

    // Market cap filtering
    if (currentFilters.marketCapMin !== undefined && currentFilters.marketCapMin !== '') {
      const min = parseFloat(currentFilters.marketCapMin);
      if ((token.advanced?.metrics?.marketCap || 0) < min) return false;
    }
    if (currentFilters.marketCapMax !== undefined && currentFilters.marketCapMax !== '') {
      const max = parseFloat(currentFilters.marketCapMax);
      if ((token.advanced?.metrics?.marketCap || 0) > max) return false;
    }

    // Transaction filtering
    if (currentFilters.buyTxMin !== undefined && currentFilters.buyTxMin !== '') {
      const min = parseFloat(currentFilters.buyTxMin);
      if ((token.advanced?.metrics?.buyTransactions || 0) < min) return false;
    }
    if (currentFilters.buyTxMax !== undefined && currentFilters.buyTxMax !== '') {
      const max = parseFloat(currentFilters.buyTxMax);
      if ((token.advanced?.metrics?.buyTransactions || 0) > max) return false;
    }

    if (currentFilters.sellTxMin !== undefined && currentFilters.sellTxMin !== '') {
      const min = parseFloat(currentFilters.sellTxMin);
      if ((token.advanced?.metrics?.sellTransactions || 0) < min) return false;
    }
    if (currentFilters.sellTxMax !== undefined && currentFilters.sellTxMax !== '') {
      const max = parseFloat(currentFilters.sellTxMax);
      if ((token.advanced?.metrics?.sellTransactions || 0) > max) return false;
    }

    if (currentFilters.totalTxMin !== undefined && currentFilters.totalTxMin !== '') {
      const min = parseFloat(currentFilters.totalTxMin);
      if ((token.advanced?.metrics?.totalTransactions || 0) < min) return false;
    }
    if (currentFilters.totalTxMax !== undefined && currentFilters.totalTxMax !== '') {
      const max = parseFloat(currentFilters.totalTxMax);
      if ((token.advanced?.metrics?.totalTransactions || 0) > max) return false;
    }

    // Social media filtering
    if (currentFilters.twitterReusesMin !== undefined && currentFilters.twitterReusesMin !== '') {
      const min = parseFloat(currentFilters.twitterReusesMin);
      if ((token.advanced?.metrics?.twitterReuses || 0) < min) return false;
    }
    if (currentFilters.twitterReusesMax !== undefined && currentFilters.twitterReusesMax !== '') {
      const max = parseFloat(currentFilters.twitterReusesMax);
      if ((token.advanced?.metrics?.twitterReuses || 0) > max) return false;
    }

    // Social presence filtering
    if (currentFilters.hasTwitter && !token.advanced?.socials?.twitter) return false;
    if (currentFilters.hasTelegram && !token.advanced?.socials?.telegram) return false;
    if (currentFilters.hasWebsite && !token.advanced?.socials?.website) return false;
    if (currentFilters.hasAtLeastOneSocial) {
      const hasAnySocial = token.advanced?.socials?.twitter || token.advanced?.socials?.telegram || token.advanced?.socials?.website;
      if (!hasAnySocial) return false;
    }

    return true;
  };

  // Filter tokens for each section
  const newlyCreatedFiltered = tokensToFilter.filter(t => {
    // Handle undefined bondingCurvePercent by treating it as 0% (won't pass this filter)
    const bondingCurvePercent = t.bondingCurvePercent ?? 0;
    const isNewlyCreated = (t.status === 'draft' || bondingCurvePercent < 25) && t.status !== 'graduated';
    console.log(`🔍 Token ${t.name || t.symbol}: status=${t.status}, bondingCurvePercent=${t.bondingCurvePercent} (treated as ${bondingCurvePercent}), isNewlyCreated=${isNewlyCreated}`);
    return isNewlyCreated;
  }).filter(t => applyFiltersForSection(t, 'new'));

  const aboutToGraduateFiltered = tokensToFilter.filter(t => {
    // Handle undefined bondingCurvePercent by treating it as 0% (won't pass this filter)
    const bondingCurvePercent = t.bondingCurvePercent ?? 0;
    const isAboutToGraduate = bondingCurvePercent >= 25 && bondingCurvePercent < 100 && t.status !== 'graduated';
    console.log(`🔍 Token ${t.name || t.symbol}: status=${t.status}, bondingCurvePercent=${t.bondingCurvePercent} (treated as ${bondingCurvePercent}), isAboutToGraduate=${isAboutToGraduate}`);
    return isAboutToGraduate;
  }).filter(t => applyFiltersForSection(t, 'about'));

  const graduatedFiltered = tokensToFilter.filter(t => {
    const isGraduated = t.status === 'graduated';
    console.log(`🔍 Token ${t.name || t.symbol}: status=${t.status}, bondingCurvePercent=${t.bondingCurvePercent}, isGraduated=${isGraduated}`);
    return isGraduated;
  }).filter(t => applyFiltersForSection(t, 'graduated'));

  console.log(`📊 Filtered tokens: newlyCreated=${newlyCreatedFiltered.length}, aboutToGraduate=${aboutToGraduateFiltered.length}, graduated=${graduatedFiltered.length}`);

  const tokensToShow = newlyCreatedFiltered.slice(page * 60, (page + 1) * 60);
  const totalPages = Math.ceil(newlyCreatedFiltered.length / 60);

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
      localStorage.setItem('Trustfun-pulse-filters', JSON.stringify(allFilters));

      // Filters are now applied - they will be used in the token filtering logic
      toast.success(`Filters applied to ${section} section`);
    } catch (error) {
      console.error('Error applying filters:', error);
      toast.error('Error applying filters');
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
      toast.error('Error opening filter modal');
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
      localStorage.removeItem('Trustfun-pulse-filters');
      toast.success('All filters cleared');
    } catch (error) {
      console.error('Error clearing all filters:', error);
      toast.error('Error clearing filters');
    }
  };

  const handleAdvancedTradeSettings = (settings) => {
    setTradeSettings(settings);
    console.log('Advanced trade settings updated:', settings);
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
            const response = await fetch(`${backendUrl}/api/blockchain/wallet/${wallet.address}/transactions?limit=5`);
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

  // Bottom bar: Trustfun logo (links to /pulse), TrustScan
  const handleLogoClick = () => router.replace('/pulse');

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

  // Add these filtered arrays after tokens are loaded (using shuffled tokens):
  // Removed duplicate filtering logic that was inconsistent with the main filtering
  // const newlyCreatedTokens = tokensToFilter.filter(t => (t.bondingCurvePercent < 40) && t.status !== 'graduated');
  // const aboutToGraduateTokens = tokensToFilter.filter(t => (t.bondingCurvePercent >= 40 && t.bondingCurvePercent < 100) && t.status !== 'graduated');
  // const localGraduatedTokens = tokensToFilter.filter(t => t.status === 'graduated');

  const fetchGraduatedTokens = async () => {
    try {
      setLoadingGraduated(true);
      const backendUrl = process.env.NEXT_PUBLIC_BACKEND_URL || 'https://api.Trustfun.xyz';
      const response = await fetch(`${backendUrl}/api/raydium/graduated-tokens`);
      if (response.ok) {
        const data = await response.json();
        setGraduatedTokens(data.tokens || []);
      } else {
        console.error('Failed to fetch graduated tokens');
      }
    } catch (error) {
      console.error('Error fetching graduated tokens:', error);
    } finally {
      setLoadingGraduated(false);
    }
  };

  // Show loading state when content is being fetched
  if (loading) {
    return (
      <div className="min-h-screen w-full flex items-center justify-center bg-black">
        <LoadingSpinner size="xl" />
      </div>
    );
  }

  return (
    <div className="h-screen w-full flex flex-col items-center py-4 sm:py-6 px-2 font-inter relative z-0">
      {/* BG1 starfield background for Pulse */}
      <PulseNewBackground />
      <div className="relative z-10 w-full">
        {/* Top Bar removed - only tab filtering remains */}

        {/* Responsive Section Selector */}
        {isMobile ? (
          <div className="w-full max-w-7xl mb-4 flex justify-center">
            <div className="flex space-x-1 bg-black/60 border border-[#232323] rounded-lg p-1 overflow-x-auto">
              {TABS.map(tab => (
                <button
                  key={tab.key}
                  onClick={() => setActiveTab(tab.key)}
                  className={`flex items-center gap-1 px-3 py-2 rounded-lg font-semibold transition-all duration-200 whitespace-nowrap ${activeTab === tab.key
                    ? 'bg-cyan-400 text-black'
                    : 'text-cyan-400/60 hover:text-cyan-400 hover:bg-cyan-400/10'
                    }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>
        ) : null}

        {/* 3-section vertical list layout */}
        <div
          className={`relative w-full max-w-7xl mx-auto px-2 md:px-4 ${isMobile ? '' : 'grid grid-cols-1 md:grid-cols-3 gap-2 md:gap-6 items-stretch'} flex-1 min-h-0`}
          style={isMobile ? { height: 'calc(100vh - 120px)' } : { height: 'calc(100vh - 120px)' }}
        >
          {isMobile ? (
            <div
              className="w-full flex flex-col gap-3 px-2 flex-1 min-h-0 z-0"
              style={{ height: 'calc(100vh - 160px)' }}
            >
              <div
                className="flex-1 min-h-0 overflow-y-auto pr-0 pointer-events-auto touch-pan-y"
                style={{ paddingBottom: '20px', WebkitOverflowScrolling: 'touch', scrollBehavior: 'smooth', scrollbarGutter: 'stable' }}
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
                      tokens={mobileTokens.slice(0, 20)}
                      advanced={advanced}
                      displaySettings={displaySettings}
                    />
                  ) : (
                    <div className="text-cyan-400 text-center py-8">No tokens found</div>
                  );
                })()}
              </div>
            </div>
          ) : (
            <>
              <div className="flex flex-col h-full rounded-lg border border-gray-600 relative z-0 transition-all duration-200">
                <div className="z-20 flex items-center justify-between py-4 px-6 border-b border-gray-600 rounded-t-lg">
                  <h2 className="text-xl font-bold font-orbitron drop-shadow-lg">
                    <span className="text-cyan-400">Newly Created</span>
                  </h2>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => openFilterModal('new')}
                      className="px-2 py-1 rounded-lg text-cyan-400 bg-black/50 hover:bg-black/70 transition-all duration-75 shadow-lg backdrop-blur-sm border border-white/10"
                    >
                      <Filter className="w-5 h-5 text-cyan-400" />
                    </button>
                    <button
                      onClick={() => toggleColumnPause('new')}
                      className="px-2 py-1 rounded-lg text-accent bg-black/50 hover:bg-black/70 transition-all duration-75 shadow-lg backdrop-blur-sm border border-white/10"
                      title={columnPauseState.new ? "Play" : "Pause"}
                    >
                      <img
                        src={columnPauseState.new ? playIcon : pauseIcon}
                        alt={columnPauseState.new ? "Play" : "Pause"}
                        className="w-5 h-5"
                      />
                    </button>
                  </div>
                </div>
                <div
                  className="flex-1 min-h-0 overflow-y-auto pr-0 rounded-b-none pointer-events-auto touch-pan-y no-scrollbar"
                  style={{ minHeight: 'calc(100vh - 250px)', maxHeight: 'calc(100vh - 250px)', paddingBottom: '60px', scrollBehavior: 'smooth', WebkitOverflowScrolling: 'touch', scrollbarGutter: 'stable' }}
                  onMouseEnter={() => {
                    // Only pause on hover if not manually paused
                    if (!manuallyPausedColumns.new) {
                      setColumnPauseState(prev => ({ ...prev, new: true }));
                    }
                  }}
                  onMouseLeave={() => {
                    // Only resume on hover leave if not manually paused
                    if (!manuallyPausedColumns.new) {
                      setColumnPauseState(prev => ({ ...prev, new: false }));
                    }
                  }}
                >
                  {newlyCreatedFiltered.length > 0 ? (
                    <TokenList
                      tokens={newlyCreatedFiltered
                        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)) // SORT BY NEWEST FIRST
                      }
                      advanced={advanced}
                      displaySettings={displaySettings}
                    />
                  ) : (
                    <div className="w-full flex flex-col items-center justify-center py-8">
                      <div className="text-base sm:text-lg font-bold mb-2" style={{ color: '#8bfff1' }}>No coins found</div>
                    </div>
                  )}
                </div>
              </div>
              <div className="flex flex-col h-full rounded-lg border border-gray-600 relative z-0 transition-all duration-200">
                <div className="z-20 flex items-center justify-between py-4 px-6 border-b border-gray-600 rounded-t-lg">
                  <h2 className="text-xl font-bold font-orbitron drop-shadow-lg">
                    <span className="text-cyan-400">About to Graduate</span>
                  </h2>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => openFilterModal('about')}
                      className="px-2 py-1 rounded-lg text-cyan-400 bg-black/50 hover:bg-black/70 transition-all duration-75 shadow-lg backdrop-blur-sm border border-white/10"
                    >
                      <Filter className="w-5 h-5" />
                    </button>
                    <button
                      onClick={() => toggleColumnPause('about')}
                      className="px-2 py-1 rounded-lg text-accent bg-black/50 hover:bg-black/70 transition-all duration-75 shadow-lg backdrop-blur-sm border border-white/10"
                      title={columnPauseState.about ? "Play" : "Pause"}
                    >
                      <img
                        src={columnPauseState.about ? playIcon : pauseIcon}
                        alt={columnPauseState.about ? "Play" : "Pause"}
                        className="w-5 h-5"
                      />
                    </button>
                  </div>
                </div>
                <div
                  className="flex-1 min-h-0 overflow-y-auto pr-0 rounded-b-none pointer-events-auto touch-pan-y no-scrollbar"
                  style={{ minHeight: 'calc(100vh - 250px)', maxHeight: 'calc(100vh - 250px)', paddingBottom: '60px', scrollBehavior: 'smooth', WebkitOverflowScrolling: 'touch', scrollbarGutter: 'stable' }}
                  onMouseEnter={() => {
                    // Only pause on hover if not manually paused
                    if (!manuallyPausedColumns.about) {
                      setColumnPauseState(prev => ({ ...prev, about: true }));
                    }
                  }}
                  onMouseLeave={() => {
                    // Only resume on hover leave if not manually paused
                    if (!manuallyPausedColumns.about) {
                      setColumnPauseState(prev => ({ ...prev, about: false }));
                    }
                  }}
                >
                  {aboutToGraduateFiltered.length > 0 ? (
                    <TokenList
                      tokens={aboutToGraduateFiltered
                        .sort((a, b) => b.bondingCurvePercent - a.bondingCurvePercent) // SORT BY BONDING CURVE PROGRESS (HIGHEST FIRST)
                      }
                      advanced={advanced}
                      displaySettings={displaySettings}
                    />
                  ) : (
                    <div className="w-full flex flex-col items-center justify-center py-8">
                      <div className="text-base sm:text-lg font-bold mb-2" style={{ color: '#8bfff1' }}>No coins found</div>
                    </div>
                  )}
                </div>
              </div>
              <div className="flex flex-col h-full rounded-lg border border-gray-600 relative z-0 transition-all duration-200">
                <div className="z-20 flex items-center justify-between py-4 px-6 border-b border-gray-600 rounded-t-lg">
                  <h2 className="text-xl font-bold font-orbitron drop-shadow-lg">
                    <span className="text-cyan-400">Graduated</span>
                  </h2>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => openFilterModal('graduated')}
                      className="px-2 py-1 rounded-lg text-cyan-400 bg-black/50 hover:bg-black/70 transition-all duration-75 shadow-lg backdrop-blur-sm border border-white/10"
                    >
                      <Filter className="w-5 h-5 text-cyan-400" />
                    </button>
                    <button
                      onClick={() => toggleColumnPause('graduated')}
                      className="px-2 py-1 rounded-lg text-accent bg-black/50 hover:bg-black/70 transition-all duration-75 shadow-lg backdrop-blur-sm border border-white/10"
                      title={columnPauseState.graduated ? "Play" : "Pause"}
                    >
                      <img
                        src={columnPauseState.graduated ? playIcon : pauseIcon}
                        alt={columnPauseState.graduated ? "Play" : "Pause"}
                        className="w-5 h-5"
                      />
                    </button>
                  </div>
                </div>
                <div
                  className="flex-1 min-h-0 overflow-y-auto pr-0 rounded-b-none pointer-events-auto touch-pan-y no-scrollbar"
                  style={{ minHeight: 'calc(100vh - 250px)', maxHeight: 'calc(100vh - 250px)', paddingBottom: '60px', scrollBehavior: 'smooth', WebkitOverflowScrolling: 'touch', scrollbarGutter: 'stable' }}
                  onMouseEnter={() => {
                    // Only pause on hover if not manually paused
                    if (!manuallyPausedColumns.graduated) {
                      setColumnPauseState(prev => ({ ...prev, graduated: true }));
                    }
                  }}
                  onMouseLeave={() => {
                    // Only resume on hover leave if not manually paused
                    if (!manuallyPausedColumns.graduated) {
                      setColumnPauseState(prev => ({ ...prev, graduated: false }));
                    }
                  }}
                >
                  {graduatedFiltered.length > 0 ? (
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
                  ) : (
                    <div className="w-full flex flex-col items-center justify-center py-8">
                      <div className="text-base sm:text-lg font-bold mb-2" style={{ color: '#8bfff1' }}>No coins found</div>
                    </div>
                  )}
                </div>
              </div>
            </>
          )}
        </div>

        {/* Filter Modals */}
        <FilterModal
          open={filterModals.new}
          onClose={() => closeFilterModal('new')}
          filters={filters.new}
          setFilters={(newFilters) => setFilters(prev => ({ ...prev, new: newFilters }))}
          onApply={(newFilters) => handleFilterApply('new', newFilters)}
        />
        <FilterModal
          open={filterModals.about}
          onClose={() => closeFilterModal('about')}
          filters={filters.about}
          setFilters={(newFilters) => setFilters(prev => ({ ...prev, about: newFilters }))}
          onApply={(newFilters) => handleFilterApply('about', newFilters)}
        />
        <FilterModal
          open={filterModals.graduated}
          onClose={() => closeFilterModal('graduated')}
          filters={filters.graduated}
          setFilters={(newFilters) => setFilters(prev => ({ ...prev, graduated: newFilters }))}
          onApply={(newFilters) => handleFilterApply('graduated', newFilters)}
        />

        {/* TrustScan Modal */}


        {/* Advanced Trade Settings Modal */}
        <AdvancedTradeSettingsModal
          isOpen={showTradeSettings}
          onClose={() => setShowTradeSettings(false)}
          onSave={handleAdvancedTradeSettings}
        />

        {/* Graduated Tokens Section (hidden on Pulse to avoid page-level scroll) */}
      </div>
    </div>
  );
} // Version: 1753578107
