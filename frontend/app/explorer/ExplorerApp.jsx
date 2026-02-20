"use client";

import React, { useState, useEffect, useRef, useCallback, Suspense, useMemo } from 'react';
// Removed old store import - using new store integration
import { Connection } from '@solana/web3.js';
import axios from 'axios';
import useSWR from 'swr';
// Lenis integration removed - using react-window's built-in scrolling instead

import { displayErrorSafely, safeConsoleLog, safeConsoleError } from '../../src/utils/safeErrorDisplay';
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import * as d3 from 'd3';
import { clusterApiUrl } from '@solana/web3.js';
import { Search, TrendingUp, Filter, Flame, Clock4, BarChart2, DollarSign, Pause, ChevronUp } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { LogIn } from 'lucide-react';

import TokenCard from '../../src/components/TokenCard';
import TokenSkeleton from '../../src/components/TokenSkeleton';
import TrendingRibbon from '../../src/components/TrendingRibbon.jsx';
import ExplorerFilters from '../../src/components/ExplorerFilters.jsx';
import FilterChips from '../../src/components/FilterChips.jsx';
import SearchInput from '../../src/components/SearchInput.jsx';
import api from '../../src/services/api';
// import toast from 'react-hot-toast'; // Unused
import { useMainContext } from '../../src/contexts/MainContext';
import { useTradingContext } from '../../src/contexts/TradingContext';
import { useHoldersContext } from '../../src/contexts/HoldersContext';
import { useNatsContext } from '../../src/contexts/NatsContext';
import natsManager from '../../src/services/natsManager';
import { getBestImageSource, getImgProxyUrl } from '../../src/utils/imageUtils';
// import FeaturedCoinsBroadcast from '../components/FeaturedCoinsBroadcast';
import { Canvas, useFrame, useLoader } from '@react-three/fiber';
import { Sparkles } from '@react-three/drei';
import * as THREE from 'three';
import { useRaydiumExplorerAdapter } from '../../src/hooks/raydium/useRaydiumExplorerAdapter';

// 3D Background Components (restored from original)
const planetImg = '/solplanet.PNG';

// Simple 3D ellipse curve for orbit arcs
function OrbitRibbon({ radius = 2.2, hue = 0.55, speed = 0.8, phase = 0 }) {
  const ref = useRef();
  const mat = React.useMemo(() => new THREE.LineBasicMaterial({ color: new THREE.Color().setHSL(hue, 1, 0.6), transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending }), [hue]);
  const geometry = React.useMemo(() => {
    const pts = [];
    for (let i = 0; i <= 360; i++) {
      const a = (i / 180) * Math.PI + phase;
      const x = Math.cos(a) * radius;
      const y = Math.sin(a) * radius * 0.35;
      pts.push(new THREE.Vector3(x, y, -1.4));
    }
    return new THREE.BufferGeometry().setFromPoints(pts);
  }, [radius, phase]);
  useFrame((_, dt) => { if (ref.current) ref.current.rotation.z += dt * speed * 0.1; });
  return <line ref={ref} geometry={geometry} material={mat} />;
}

// Center planet using the provided PNG
function Planet() {
  const planetUrl = typeof planetImg === 'string' ? planetImg : (planetImg && planetImg.src ? planetImg.src : '/Trustfun.PNG');
  const texture = useLoader(THREE.TextureLoader, planetUrl);
  const meshRef = useRef();
  useFrame((_, dt) => {
    if (meshRef.current) {
      meshRef.current.rotation.z += dt * 0.12;
    }
  });
  return (
    <mesh ref={meshRef} position={[0, 0, -0.35]}>
      <planeGeometry args={[1.5, 1.5]} />
      <meshBasicMaterial map={texture} transparent depthWrite={false} />
    </mesh>
  );
}

// Lightweight particle field flying into the portal
function FlyingParticles({ count = 0 }) {
  const pointsRef = useRef();
  const velocities = useRef();

  const geometry = React.useMemo(() => {
    const g = new THREE.BufferGeometry();
    const positions = new Float32Array(count * 3);
    const vels = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      const i3 = i * 3;
      // Distribute roughly in a ring
      const angle = Math.random() * Math.PI * 2.0;
      const radius = 3.0 + Math.random() * 4.5;
      positions[i3 + 0] = Math.cos(angle) * radius;
      positions[i3 + 1] = Math.sin(angle) * radius;
      positions[i3 + 2] = -6.0 - Math.random() * 6.0; // far back
      vels[i] = 1.0 + Math.random() * 2.0; // slower speed toward portal
    }
    g.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    velocities.current = vels;
    return g;
  }, [count]);

  const material = React.useMemo(() => new THREE.PointsMaterial({
    color: new THREE.Color('#6fe8ff'),
    size: 0.04,
    transparent: true,
    opacity: 0.7,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    sizeAttenuation: true,
  }), []);

  useFrame((_, dt) => {
    const pos = pointsRef.current.geometry.attributes.position;
    const arr = pos.array;
    const vels = velocities.current;
    for (let i = 0; i < count; i++) {
      const i3 = i * 3;
      // Spiral toward the center
      const x = arr[i3 + 0];
      const y = arr[i3 + 1];
      const radius = Math.sqrt(x * x + y * y);
      const theta = Math.atan2(y, x) + dt * (0.6 + radius * 0.12);
      const r2 = radius - dt * 0.28; // slower inward drift
      arr[i3 + 0] = Math.cos(theta) * r2;
      arr[i3 + 1] = Math.sin(theta) * r2;
      arr[i3 + 2] += vels[i] * dt; // move toward camera (increase z)
      if (arr[i3 + 2] > 2.0 || r2 < 0.2) {
        // respawn far back
        const ang = Math.random() * Math.PI * 2.0;
        const rad = 3.0 + Math.random() * 4.5;
        arr[i3 + 0] = Math.cos(ang) * rad;
        arr[i3 + 1] = Math.sin(ang) * rad;
        arr[i3 + 2] = -10.0 - Math.random() * 10.0;
      }
    }
    pos.needsUpdate = true;
  });

  return <points ref={pointsRef} geometry={geometry} material={material} />;
}

const ExplorerBg4Scene = React.memo(() => {
  const [isMobile, setIsMobile] = useState(false);
  useEffect(() => { const f = () => setIsMobile(window.innerWidth < 768); f(); window.addEventListener('resize', f); return () => window.removeEventListener('resize', f); }, []);
  return (
    <>
      <color attach="background" args={[0x000000]} />
      <ambientLight intensity={0.4} />
      <Planet />
      <OrbitRibbon radius={1.5} hue={0.65} speed={1.2} phase={1.1} />
      {!isMobile && (
        <>
          <OrbitRibbon radius={2.1} hue={0.55} speed={0.9} />
          <OrbitRibbon radius={2.6} hue={0.8} speed={-0.7} phase={0.6} />
        </>
      )}
      <Sparkles count={140} scale={[16, 12, 16]} size={2} speed={0.3} color={'#86fff8'} />
    </>
  );
});


const ExplorerBg4Background = React.memo(() => {
  return (
    <div
      className="fixed inset-0 z-0 bg-[#0f0f0f] pointer-events-none"
      aria-hidden="true"
    />
  );
});

// Determine network from environment
const SOLANA_NETWORK = process.env.NEXT_PUBLIC_SOLANA_NETWORK || 'devnet';

// Global error handler removed - errors handled by GlobalErrorBoundary

// BubbleMap component for data visualization
function BubbleMap({ data }) {
  const ref = useRef();
  useEffect(() => {
    if (!data || !ref.current) return;
    d3.select(ref.current).selectAll('*').remove();
    const width = 400, height = 300;
    const svg = d3.select(ref.current)
      .attr('width', width)
      .attr('height', height);
    const color = d3.scaleOrdinal()
      .domain(['bonding_curve', 'dex'])
      .range(['#9945FF', '#14F195']);
    const size = d3.scaleSqrt()
      .domain([0, d3.max(data, d => d.holdings)])
      .range([5, 40]);
    svg.selectAll('circle')
      .data(data)
      .enter()
      .append('circle')
      .attr('cx', d => d.x)
      .attr('cy', d => d.y)
      .attr('r', d => size(d.holdings))
      .attr('fill', d => color(d.type))
      .attr('opacity', 0.7)
      .attr('stroke', '#222');
    svg.selectAll('title')
      .data(data)
      .enter()
      .append('title')
      .text(d => `Holdings: ${Math.round(d.holdings)}\nType: ${d.type}`);
  }, [data]);
  return <svg ref={ref} className="w-full h-72" />;
}

// Error boundary component for React errors
class TempErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    safeConsoleError('Explorer Error Boundary caught error:', error);
    displayErrorSafely(error, 'Explorer Component Error');
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <div className="text-red-400 text-6xl mb-4">⚠️</div>
            <div className="text-white text-xl mb-2">Something went wrong</div>
            <div className="text-gray-400 text-sm mb-4">We're sorry, but something unexpected happened.</div>
            <button
              onClick={() => {
                // Reset error state instead of refreshing
                this.setState({ hasError: false, error: null });
              }}
              className="bg-accent text-black px-4 py-2 rounded-lg hover:bg-accent/80 transition-colors"
            >
              Try Again
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

// RESTORED FULL EXPLORER UI WITH BEAUTIFUL BACKGROUND
export default function Explorer() {
  // All hooks restored
  const mainContext = useMainContext();
  const tradingContext = useTradingContext();
  const { dispatch } = tradingContext;
  const holdersContext = useHoldersContext();

  // Safety check
  if (!mainContext || !tradingContext) {
    return null;
  }

  const wallet = mainContext.wallet;
  const pagination = tradingContext.pagination || {};
  const hasMoreTokens = pagination?.hasMore ?? true;

  // Filters and search
  const filters = tradingContext.filters || { search: '' };
  const sortBy = tradingContext.sortBy || { field: 'trending' };
  const setFilters = tradingContext.setFilters;
  const setSort = tradingContext.setSort;

  // Pause feed updates during user interaction (hover/scroll)
  // Pause feed updates during user interaction (hover/scroll)
  const [isHovering, setIsHovering] = useState(false);
  const [isScrolling, setIsScrolling] = useState(false);
  const scrollTimeoutRef = useRef(null);

  // Derived state: paused if hovering OR scrolling
  const isUserInteracting = isHovering || isScrolling;

  // Scroll-to-top visibility
  const [showScrollTop, setShowScrollTop] = useState(false);

  // Handle scroll interaction - temporary pause
  const handleScrollInteraction = useCallback(() => {
    setIsScrolling(true);
    if (scrollTimeoutRef.current) {
      clearTimeout(scrollTimeoutRef.current);
    }
    scrollTimeoutRef.current = setTimeout(() => {
      setIsScrolling(false);
    }, 1000);
  }, []);

  // Handle hover interaction - persistent pause
  const handleMouseEnter = useCallback(() => setIsHovering(true), []);
  const handleMouseLeave = useCallback(() => setIsHovering(false), []);

  // Cleanup timeout on unmount
  useEffect(() => {
    return () => {
      if (scrollTimeoutRef.current) {
        clearTimeout(scrollTimeoutRef.current);
      }
    };
  }, []);

  // Raydium adapter for tokens
  const {
    tokens: raydiumTokens,
    isLoading: raydiumLoading,
    hasMore: raydiumHasMore,
    loadMore: raydiumLoadMore,
    error: raydiumError,
    refetch: raydiumRefetch
  } = useRaydiumExplorerAdapter({
    sortField: sortBy.field,
    search: filters.search,
    platformId: 'all', // Show all LaunchLab platforms
    enableAnimations: true,
    refreshInterval: isUserInteracting ? 0 : 5000, // Pause during interaction
    includeNsfw: true
  });

  // Search state management
  const [searchResults, setSearchResults] = useState(null);
  const [isSearching, setIsSearching] = useState(false);

  // Use Raydium tokens or search results
  const allTokens = searchResults || raydiumTokens || [];

  // Handle search
  const handleSearchResultChange = useCallback((searchData) => {
    const { searchTerm, data, isLoading } = searchData;

    // If there's an active search term, show search results (even if empty)
    if (searchTerm && searchTerm.trim()) {
      setSearchResults(data || []);
      setIsSearching(isLoading);
    } else {
      // No active search, show all tokens
      setSearchResults(null);
      setIsSearching(false);
    }

    // Update filters for consistency
    if (searchTerm !== filters.search) {
      setFilters({ search: searchTerm || '' });
    }
  }, [filters.search, setFilters]);

  // Update loading states
  const isGlobalLoading = raydiumLoading || isSearching;
  const hasMoreTokensFinal = raydiumHasMore;

  // Filtered tokens
  const filteredTokens = React.useMemo(() => {
    // 1. First apply search filter (if any)
    let tokensToFilter = raydiumTokens || [];

    if (filters.search) {
      const term = filters.search.toLowerCase();
      // Search logic: API results + Local Matches
      const apiMatches = searchResults || [];
      const localMatches = tokensToFilter.filter(t =>
        (t.name && t.name.toLowerCase().includes(term)) ||
        (t.symbol && t.symbol.toLowerCase().includes(term)) ||
        (t.address && t.address.toLowerCase().includes(term)) ||
        (t.mint && t.mint.toLowerCase().includes(term))
      );

      const seenMints = new Set(apiMatches.map(t => t.address || t.mint));
      const uniqueLocalMatches = localMatches.filter(t => !seenMints.has(t.address || t.mint));
      tokensToFilter = [...apiMatches, ...uniqueLocalMatches];
    }

    // 2. Then apply Numeric Filters (Mcap & Volume)
    return tokensToFilter.filter(t => {
      // Constants matching FilterChips
      const MCAP_LIMIT = 50000000;
      const VOL_LIMIT = 500000;

      // Market Cap Filter
      const mcapFn = (t) => t.marketCap || t.usd_market_cap || 0;
      if (filters.mcapMin && mcapFn(t) < Number(filters.mcapMin)) return false;
      // If max is set AND it's less than the "50M+" limit, apply strict filtering. 
      // If it's >= 50M, we treat it as "unlimited" so we don't filter out >50M coins.
      if (filters.mcapMax && Number(filters.mcapMax) < MCAP_LIMIT && mcapFn(t) > Number(filters.mcapMax)) return false;

      // Volume Filter (24h)
      const volFn = (t) => t.volume24h || t.volume_24h || t.total_volume || 0;
      if (filters.volMin && volFn(t) < Number(filters.volMin)) return false;
      if (filters.volMax && Number(filters.volMax) < VOL_LIMIT && volFn(t) > Number(filters.volMax)) return false;

      return true;
    });

  }, [raydiumTokens, searchResults, filters]);


  // Handle refresh
  const handleManualRefresh = () => {
    raydiumRefetch();
  };

  // Scroll container ref
  const scrollContainerRef = useRef(null);
  const searchInputRef = useRef(null);

  // Smart infinite scroll refs
  const loadMoreTriggerRef = useRef(null);
  const loadingTimeoutRef = useRef(null);

  // Load more function
  const handleLoadMore = useCallback(async () => {
    if (isGlobalLoading || !hasMoreTokensFinal) return;
    try {
      raydiumLoadMore();
    } catch (error) {
      console.error('Error loading more tokens:', error);
    }
  }, [isGlobalLoading, hasMoreTokensFinal, raydiumLoadMore]);

  // Handle scroll events for additional optimizations
  const handleScroll = useCallback(() => {
    // Window scroll handling
    const scrollTop = window.scrollY;
    const scrollHeight = document.documentElement.scrollHeight;
    const clientHeight = window.innerHeight;

    // Preload when user is 80% through current content
    const scrollPercentage = (scrollTop + clientHeight) / scrollHeight;
    if (scrollPercentage > 0.8 && !isGlobalLoading && hasMoreTokensFinal) {
      // Debounce the loading
      if (loadingTimeoutRef.current) {
        clearTimeout(loadingTimeoutRef.current);
      }
      loadingTimeoutRef.current = setTimeout(() => {
        handleLoadMore();
      }, 300);
    }

    // Check for interaction
    handleScrollInteraction();

    // Show/hide scroll-to-top button
    setShowScrollTop(scrollTop > 400);
  }, [isGlobalLoading, hasMoreTokensFinal, handleLoadMore, handleScrollInteraction]);

  const scrollToTop = useCallback(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  // Window Scroll Listener
  useEffect(() => {
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, [handleScroll]);

  // Intersection Observer for load more trigger - Updated for Window
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        const [entry] = entries;
        if (entry.isIntersecting && !isGlobalLoading && hasMoreTokensFinal) {
          handleLoadMore();
        }
      },
      {
        root: null, // null means viewport
        rootMargin: '200px', // Start loading 200px before reaching the trigger
        threshold: 0.1
      }
    );

    if (loadMoreTriggerRef.current) {
      observer.observe(loadMoreTriggerRef.current);
    }

    return () => observer.disconnect();
  }, [isGlobalLoading, hasMoreTokensFinal, handleLoadMore]);

  // Check for Native App Environment
  const [isApp, setIsApp] = useState(false);
  useEffect(() => {
    if (typeof window !== 'undefined') {
      setIsApp(window.Capacitor?.isNativePlatform() || false);
    }
  }, []);

  // King of the Hill Animation Logic
  const [newKingAnimation, setNewKingAnimation] = useState(false);

  useEffect(() => {
    // Run animation on EVERY list update (API call) if tokens exist
    if (filteredTokens.length > 0 && !isGlobalLoading) {
      setNewKingAnimation(true);
      // Reset animation class after it plays
      const timer = setTimeout(() => setNewKingAnimation(false), 2000);
      return () => clearTimeout(timer);
    }
  }, [filteredTokens, isGlobalLoading]);

  return (
    <>
      {/* RESTORED BEAUTIFUL 3D BACKGROUND - Only on Web */}
      {!isApp && <ExplorerBg4Background />}

      <TempErrorBoundary>
        <div className="min-h-screen w-full relative z-10 flex flex-col pt-20 md:pt-24" style={{ transform: 'translateZ(0)', isolation: 'isolate' }}>
          {/* Removed padding from here as requested */}
          <div className="w-full flex flex-col flex-1" style={{ position: 'relative', zIndex: 100003 }}>

            {/* Header Section (Search, Ribbon, Filters) - Added padding here */}
            <div className="relative z-[100005] bg-transparent px-2 md:px-4">
              {/* Premium Hero Section - Hidden on App */}
              {!isApp && (
                <div className="relative text-center py-6 mb-6">
                  {/* Yellow Diamonds Background - Extended to cover header gap */}
                  <div
                    className="absolute inset-0 opacity-100 pointer-events-none"
                    style={{
                      backgroundImage: 'url(/diamonds-bg-yellow.svg)',
                      backgroundSize: 'cover',
                      backgroundPosition: 'center',
                      backgroundRepeat: 'repeat',
                      top: '-120px', // Extend upward to cover black gap below header
                      bottom: '-20px', // Extend downward slightly
                    }}
                  />

                  {/* Content */}
                  <div className="relative z-10">

                  </div>
                </div>
              )}

              {/* Explorer Filters - Desktop only */}
              <ExplorerFilters />

              {/* Search Input */}
              <div className="flex justify-center items-center gap-3 mb-4">
                <SearchInput ref={searchInputRef} onSearchResultChange={handleSearchResultChange} />

                {/* Pause Indicator - minimal icon with smooth transition */}
                <div
                  className={`transition-all duration-300 ease-in-out ${isUserInteracting ? 'opacity-100 translate-x-0' : 'opacity-0 -translate-x-2 pointer-events-none'
                    }`}
                >
                  <div className="p-1.5 rounded-full bg-yellow-500/10 border border-yellow-500/20 backdrop-blur-sm">
                    <Pause size={14} className="text-yellow-500" fill="currentColor" />
                  </div>
                </div>
              </div>

              {/* Trending ribbon */}
              <div className="mb-4">
                <TrendingRibbon />
              </div>

              {/* Filter Chips - Desktop only, below trending */}
              <FilterChips />
            </div>

            {/* Token Grid Area - Added padding here */}
            <section className="flex-1 relative pb-20 px-2 md:px-4 mt-6">
              {filteredTokens.length === 0 && filters.search && !isGlobalLoading ? (
                <div className="col-span-full text-center py-12 flex flex-col items-center justify-center min-h-[60vh]">
                  <div className="text-white font-bold text-lg mb-2">🔍 No tokens found</div>
                  <div className="text-gray-500 text-sm">
                    No tokens match "{filters.search}". Try searching for a different term.
                  </div>
                  <button
                    onClick={() => {
                      setFilters({ search: '' });
                      searchInputRef.current?.clear();
                    }}
                    className="mt-4 px-4 py-2 rounded-lg bg-white/10 backdrop-blur-md border border-white/20 text-white font-medium hover:bg-white/20 hover:border-white/30 transition-all duration-200 shadow-lg shadow-cyan-500/10"
                  >
                    Clear Search
                  </button>
                </div>
              ) : (
                <div
                  className="h-full"
                  style={{ pointerEvents: 'auto' }}
                >
                  {/* Loading skeletons */}
                  {isGlobalLoading && filteredTokens.length === 0 ? (
                    <div className="grid grid-cols-2 md:grid-cols-2 xl:grid-cols-3 gap-3 sm:gap-6">
                      {Array(6).fill(0).map((_, index) => (
                        <div key={`skeleton-${index}`} className="animate-pulse">
                          <div className="bg-black/50 rounded-[20px] h-[160px] w-full"></div>
                        </div>
                      ))}
                    </div>
                  ) : filteredTokens.length === 0 && !isGlobalLoading ? (
                    <div className="text-center py-12 flex flex-col items-center justify-center min-h-[60vh]">
                      <p className="text-white font-bold">No tokens found</p>
                      <p className="text-gray-400 text-sm mt-2">
                        {raydiumError ? 'Failed to load tokens. Please try again.' : 'Try adjusting your filters.'}
                      </p>
                    </div>
                  ) : (
                    <>
                      {/* WORKING TOKENCARD GRID */}
                      <div
                        className={isApp
                          ? "flex flex-col gap-3 pb-20 px-1" // App Feed Layout
                          : "grid grid-cols-2 md:grid-cols-[repeat(auto-fill,minmax(350px,1fr))] gap-3 sm:gap-6" // Web: 2-col mobile, auto-fill desktop
                        }
                        style={{ pointerEvents: 'auto' }}
                        onMouseEnter={handleMouseEnter}
                        onMouseLeave={handleMouseLeave}
                      >
                        <AnimatePresence mode="popLayout">
                          {filteredTokens.map((token, index) => (
                            <motion.div
                              layout
                              key={token.address || token.contractAddress || token._id || index}
                              className="relative z-[100000] hover:z-[100002] w-full md:max-w-[500px] md:mx-auto"
                              initial={{ opacity: 0, y: 20 }}
                              animate={{ opacity: 1, y: 0 }}
                              exit={{ opacity: 0, y: -20 }}
                              transition={{
                                duration: 0.3,
                                delay: 0,
                                ease: "easeOut"
                              }}
                              whileHover={{
                                scale: 1.02,
                                transition: { duration: 0.2, ease: "easeOut" }
                              }}
                              style={{ pointerEvents: 'auto' }}
                            >
                              <TokenCard
                                token={token}
                                isUpdating={false}
                                showPrice={true}
                                isNewKing={index === 0 && newKingAnimation}
                              />
                            </motion.div>
                          ))}
                        </AnimatePresence>
                      </div>

                      {/* Load more trigger - silent infinite scroll */}
                      <div ref={loadMoreTriggerRef} className="h-20 w-full flex items-center justify-center">
                        {/* Can add loading spinner here if needed */}
                      </div>
                    </>
                  )}
                </div>
              )}
            </section>
          </div>
        </div >
      </TempErrorBoundary>

      {/* Scroll to Top Button */}
      <button
        onClick={scrollToTop}
        className={`fixed bottom-24 right-4 z-[100010] w-10 h-10 rounded-full bg-[#1c1c1e]/90 backdrop-blur-md border border-white/10 flex items-center justify-center text-gray-400 hover:text-yellow-500 hover:border-yellow-500/30 hover:shadow-[0_0_15px_rgba(234,179,8,0.15)] transition-all duration-300 ${showScrollTop ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4 pointer-events-none'}`}
        aria-label="Scroll to top"
      >
        <ChevronUp size={20} strokeWidth={2.5} />
      </button>
    </>
  );
}
