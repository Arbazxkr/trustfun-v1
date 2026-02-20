"use client";

import React, { useState, useEffect, useRef, Suspense } from 'react';
import { useRouter } from 'next/navigation';
import useStore from '../store/useStore';
import { Connection } from '@solana/web3.js';
import axios from 'axios';

import { displayErrorSafely, safeConsoleLog, safeConsoleError } from '../utils/safeErrorDisplay';
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import * as d3 from 'd3';
import { clusterApiUrl } from '@solana/web3.js';
import { Search, TrendingUp, Filter, Flame, Clock4, BarChart2, DollarSign } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { LogIn } from 'lucide-react';

import TokenCard from '../components/TokenCard';
import Bg4 from './Bg4.jsx';
import api from '../services/api';
import toast from 'react-hot-toast';
import useTokenStore from '../store/stores/tokenStore';
import socketService from '../services/socketService';
import LoadingSpinner from '../components/LoadingSpinner';
import useWalletStore from '../store/stores/walletStore';
import useLoadingStore from '../store/stores/loadingStore';
// import FeaturedCoinsBroadcast from '../components/FeaturedCoinsBroadcast';
import { Canvas, useFrame, useLoader } from '@react-three/fiber';
import { Sparkles } from '@react-three/drei';
import * as THREE from 'three';

// WebSocket endpoint - Use environment variable or fallback to HTTPS RPC
const WS_ENDPOINT = process.env.NEXT_PUBLIC_SOLANA_RPC_URL || 'https://api.devnet.solana.com';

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
              onClick={() => window.location.reload()}
              className="bg-accent text-black px-4 py-2 rounded-lg hover:bg-accent/80 transition-colors"
            >
              Reload Page
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

// Determine network from environment
const SOLANA_NETWORK = process.env.NEXT_PUBLIC_SOLANA_NETWORK || 'devnet';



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

// Add global error handler for module-level errors
if (typeof window !== 'undefined') {
  window.addEventListener('error', (event) => {
    safeConsoleError('Global error caught:', event.error);
    displayErrorSafely(event.error, 'Global Error in Explorer');
  });
}

// L3 Theme Background for Explorer
function ExplorerBg4Background() {
  return (
    <div className="fixed inset-0 z-0 pointer-events-none bg-[#050505]" aria-hidden="true">
      <div className="absolute inset-0 bg-gradient-to-b from-[#050505] to-[#0a0a0a]" />
    </div>
  );
}

export default function Explorer() {
  // All hooks at the top!
  const wallet = useWalletStore(state => state?.wallet) || null;
  const connectWallet = useWalletStore(state => state?.connectWallet) || (() => { });
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState(null);
  const [showAnimations, setShowAnimations] = useState(true);

  // 4-second synchronized update system
  const [lastUpdateTime, setLastUpdateTime] = useState(Date.now());
  const [isUpdating, setIsUpdating] = useState(false);
  const [previousTokens, setPreviousTokens] = useState([]);
  const [isAnimating, setIsAnimating] = useState(false);

  // Infinite scroll state
  const [visibleCount, setVisibleCount] = useState(100); // Start with 100 tokens
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMoreTokens, setHasMoreTokens] = useState(true);
  const [scrollThreshold] = useState(200); // pixels from bottom to trigger load

  // When filtering tokens for display, use:
  const allTokens = useTokenStore(state => state?.tokens?.()) || [];
  const filters = useTokenStore(state => state?.filters) || { search: '' };
  const sortBy = useTokenStore(state => state?.sortBy) || { field: 'trending' };
  const setFilters = useTokenStore(state => state?.setFilters) || (() => { });
  const setSort = useTokenStore(state => state?.setSort) || (() => { });



  // Use tokenStore's getFilteredTokens for consistent sorting logic
  const getFilteredTokens = useTokenStore(state => state?.getFilteredTokens) || (() => []);
  const filteredTokens = React.useMemo(() => {
    try {
      const tokens = getFilteredTokens();
      return tokens || [];
    } catch (error) {
      console.error('Error getting filtered tokens:', error);
      return [];
    }
  }, [getFilteredTokens, sortBy?.field, filters?.search]);

  const wsConnection = useRef(null);
  const [trendingIndex, setTrendingIndex] = useState(0);
  const [apiError, setApiError] = useState(null);
  const router = useRouter();
  const fetchTokens = useTokenStore(state => state?.fetchTokens) || (() => { });
  const addToken = useTokenStore(state => state?.addToken) || (() => { });
  const updateToken = useTokenStore(state => state?.updateToken) || (() => { });
  const { markContentLoaded } = useLoadingStore() || { markContentLoaded: () => { } };

  // Mobile detection with proper hook
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 768);
    };

    checkMobile();
    window.addEventListener('resize', checkMobile);

    return () => window.removeEventListener('resize', checkMobile);
  }, []);



  // Enhanced infinite scroll logic
  const handleLoadMore = React.useCallback(async () => {
    if (loadingMore || !hasMoreTokens) return;

    setLoadingMore(true);

    try {
      // Check if we have more tokens to show
      const currentVisible = visibleCount;
      const totalTokens = filteredTokens.length;

      if (currentVisible >= totalTokens) {
        setHasMoreTokens(false);
        return;
      }

      // Simulate a small delay for better UX
      await new Promise(resolve => setTimeout(resolve, 300));

      // Load more tokens
      const newVisibleCount = Math.min(currentVisible + 100, totalTokens);
      setVisibleCount(newVisibleCount);

      // Check if we've loaded all tokens
      if (newVisibleCount >= totalTokens) {
        setHasMoreTokens(false);
      }

    } catch (error) {
      console.error('Error loading more tokens:', error);
    } finally {
      setLoadingMore(false);
    }
  }, [loadingMore, hasMoreTokens, visibleCount, filteredTokens.length]);

  // Enhanced scroll detection with throttling
  useEffect(() => {
    let ticking = false;

    const onScroll = () => {
      if (!ticking) {
        requestAnimationFrame(() => {
          const scrollTop = window.pageYOffset || document.documentElement.scrollTop;
          const windowHeight = window.innerHeight;
          const documentHeight = document.documentElement.scrollHeight;

          // Check if user is near the bottom
          if (scrollTop + windowHeight >= documentHeight - scrollThreshold) {
            handleLoadMore();
          }

          ticking = false;
        });
        ticking = true;
      }
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [handleLoadMore, scrollThreshold]);

  // Reset infinite scroll when filters change
  useEffect(() => {
    setVisibleCount(100);
    setHasMoreTokens(true);
    setLoadingMore(false);
  }, [filters.search, sortBy.field]);

  // 4-second synchronized update effect with smooth transitions
  useEffect(() => {
    const updateInterval = setInterval(() => {
      setIsUpdating(true);
      setLastUpdateTime(Date.now());

      // Store current tokens before update for animation
      setPreviousTokens(filteredTokens);

      // Start animation
      setIsAnimating(true);

      // Fetch fresh token data to update both positions and values
      fetchTokens().finally(() => {
        setIsUpdating(false);

        // End animation after a short delay to allow for smooth transitions
        setTimeout(() => {
          setIsAnimating(false);
        }, 500);
      });
    }, 4000); // 4 seconds

    return () => clearInterval(updateInterval);
  }, [fetchTokens, filteredTokens]);

  // All hooks are now above this line



  const getTokenListState = () => {
    try {
      const storeState = useTokenStore.getState();
      const allTokens = storeState?.tokens?.() || [];
      return {
        tokenCount: allTokens.length,
        lastUpdated: allTokens.length > 0 ? allTokens[0]?.updatedAt : null,
        totalVolume: allTokens.reduce((sum, token) => sum + (token.volumeTotal || 0), 0)
      };
    } catch (error) {
      console.error('Error getting token list state:', error);
      return {
        tokenCount: 0,
        lastUpdated: null,
        totalVolume: 0
      };
    }
  };

  const setTokenListState = (backendState) => {
    // This would be called if the backend state differs significantly
    // For now, well just trigger a refresh
    fetchTokens();
  };

  // Remove useStateSync and all related polling/state sync logic

  const handleManualRefresh = () => {
    fetchTokens();
  };

  // Remove all mock trending tokens and dummy token logic
  useEffect(() => {

    const fetchTokensFromAPI = async () => {
      // Only show loading if tokens are not already loaded
      const tokensAlreadyLoaded = allTokens && allTokens.length > 0;
      if (!tokensAlreadyLoaded) {
        setLoading(true);
      }
      setApiError(null);
      try {
        await fetchTokens();
        // Mark tokens as loaded after successful fetch
        markContentLoaded('tokens');
      } catch (err) {
        setApiError('Failed to load tokens');
      } finally {
        setLoading(false);
      }
    };
    fetchTokensFromAPI();

    // Setup fallback polling for token updates (WebSocket is primary)
    // Use longer interval since WebSocket handles real-time updates
    const autoRefreshInterval = setInterval(() => {
      fetchTokens();
    }, 300000); // Fixed 5 minute interval as fallback

    // Setup Solana connection with error handling
    try {
      wsConnection.current = new Connection(WS_ENDPOINT, 'confirmed');
      // Note: Using HTTP RPC instead of WebSocket for Solana connection
      // WebSocket connections to Solana RPC are unreliable

      // Listen for new token creation events from backend WebSocket
      const handleNewToken = (data) => {
        if (data.type === 'NEW_TOKEN') {
          console.log('🆕 New token detected, refreshing token list immediately...');
          fetchTokens(); // Immediate refresh when new token is created
        }
      };

      // Connect to backend WebSocket for real-time updates
      const socket = socketService.getSocket() || window.io;
      if (socket && socket.connected) {
        // Remove existing listeners to prevent duplicates
        socket.off('new-token-created');
        socket.off('token-update');

        socket.on('new-token-created', handleNewToken);
        socket.on('token-update', (data) => {
          if (data.type === 'TOKEN_CREATED') {
            console.log('🔄 Token update received, refreshing...');
            fetchTokens();
          }
        });
      }

      return () => {
        clearInterval(autoRefreshInterval);
        if (socket) {
          socket.off('new-token-created', handleNewToken);
          socket.off('token-update');
        }
      };
    } catch (e) {
      safeConsoleError('Solana connection error:', e);
      return () => clearInterval(autoRefreshInterval);
    }
    // eslint-disable-next-line
  }, []);

  useEffect(() => {
    // Setup real-time WebSocket listeners for instant updates
    let socket = null;
    try {
      const socketInstance = socketService.getSocket() || window.io;
      socket = socketInstance;
      if (!socket || !socket.connected) {
        return; // Don't set up listeners if socket is not connected
      }

      const handleNewTokenListed = (data) => {
        // Silent real-time token listing
        if (data.type === 'NEW_TOKEN_LISTED' || data.type === 'new-token-listed') {
          addToken(data.token);
          // Track WebSocket update to avoid polling conflicts
          if (window.trackWebSocketUpdate && data.token?._id) {
            window.trackWebSocketUpdate(data.token._id);
          }
        }
      };

      const handleTokenUpdated = (data) => {
        // Silent real-time token updates
        if (data.type === 'TOKEN_UPDATED' || data.type === 'token-updated') {
          updateToken(data.tokenId, data.updates);
          // Track WebSocket update to avoid polling conflicts
          if (window.trackWebSocketUpdate) {
            window.trackWebSocketUpdate(data.tokenId);
          }
        }
      };

      const handleTrendingCalculated = (data) => {
        // Silent real-time trending calculations
        if (data.type === 'TRENDING_CALCULATED' || data.type === 'trending-calculated') {
          updateToken(data.tokenId, {
            trendingMetrics: data.trendingData?.[data.tokenId] || {
              buyCount60min: 0,
              volume60min: 0,
              priceGrowth60min: 0
            }
          });
          // Track WebSocket update to avoid polling conflicts
          if (window.trackWebSocketUpdate) {
            window.trackWebSocketUpdate(data.tokenId);
          }
        }
      };

      const handleTrendingPositionsUpdated = (data) => {
        // Silent real-time trending position updates
        if (data.type === 'TRENDING_POSITIONS_UPDATED' || data.type === 'trending-positions-updated') {
          updateToken(data.tokenId, {
            trendingMetrics: data.changes?.find(c => c.tokenId === data.tokenId)?.metrics || data.token?.trendingMetrics,
            positionChange: data.changes?.find(c => c.tokenId === data.tokenId)?.movement || null,
            volume24h: data.twentyFourHourData?.[data.tokenId]?.volume24h || data.token?.volume24h,
            marketCap24h: data.twentyFourHourData?.[data.tokenId]?.marketCap24h || data.token?.marketCap24h
          });

          // Track WebSocket update to avoid polling conflicts
          if (window.trackWebSocketUpdate) {
            window.trackWebSocketUpdate(data.tokenId);
          }

          // Clear position change indicator after 3 seconds
          setTimeout(() => {
            updateToken(data.tokenId, { positionChange: null });
          }, 3000);
        }
      };

      // Handle real-time analytics updates
      const handleTrendingAnalyticsUpdated = (data) => {
        console.log('📈 Received trending analytics update:', data);
        if (data.trendingMetrics) {
          // Update trending metrics for all tokens
          Object.entries(data.trendingMetrics).forEach(([tokenId, metrics]) => {
            updateToken(tokenId, { trendingMetrics: metrics });
          });
        }
      };

      const handlePulseAnalyticsUpdated = (data) => {
        console.log('💓 Received pulse analytics update:', data);
        if (data.pulseMetrics) {
          // Update pulse metrics for all tokens
          Object.entries(data.pulseMetrics).forEach(([tokenId, metrics]) => {
            updateToken(tokenId, { pulseMetrics: metrics });
          });
        }
      };

      const handleMarketAnalyticsUpdated = (data) => {
        console.log('📊 Received market analytics update:', data);
        if (data.marketStats) {
          // Update overall market statistics
          setTokenListState(prevState => ({
            ...prevState,
            marketStats: data.marketStats
          }));
        }
      };

      // Use socketService if available, otherwise fallback to window.io
      if (socket) {
        socket.on('new-token-listed', handleNewTokenListed);
        socket.on('token-updated', handleTokenUpdated);
        socket.on('trending-calculated', handleTrendingCalculated);
        socket.on('trending-positions-updated', handleTrendingPositionsUpdated);

        // Analytics event listeners
        socket.on('trending-analytics-updated', handleTrendingAnalyticsUpdated);
        socket.on('pulse-analytics-updated', handlePulseAnalyticsUpdated);
        socket.on('market-analytics-updated', handleMarketAnalyticsUpdated);

        // Optimized analytics event listeners
        socket.on('analytics-update', (data) => {
          console.log('📊 Optimized analytics update received:', data);
          // Handle aggregated analytics updates
          if (data.type === 'trending') {
            handleTrendingAnalyticsUpdated(data);
          } else if (data.type === 'pulse') {
            handlePulseAnalyticsUpdated(data);
          } else if (data.type === 'market') {
            handleMarketAnalyticsUpdated(data);
          }
        });

        // System update listener
        socket.on('system-update', (data) => {
          console.log('⚙️ System update received:', data);
          // Handle system-level updates
          if (data.type === 'maintenance') {
            console.warn('System maintenance:', data.message);
          } else if (data.type === 'announcement') {
            console.info('System announcement:', data.message);
          }
        });

        // Also listen for alternative event names
        socket.on('new-token-created', handleNewTokenListed);
        socket.on('token-update', handleTokenUpdated);

        // WebSocket listeners attached for real-time updates
      } else {
        // No Socket.IO connection available for real-time updates
      }

      return () => {
        if (socket) {
          socket.off('new-token-listed', handleNewTokenListed);
          socket.off('token-updated', handleTokenUpdated);
          socket.off('trending-calculated', handleTrendingCalculated);
          socket.off('trending-positions-updated', handleTrendingPositionsUpdated);
          socket.off('trending-analytics-updated', handleTrendingAnalyticsUpdated);
          socket.off('pulse-analytics-updated', handlePulseAnalyticsUpdated);
          socket.off('market-analytics-updated', handleMarketAnalyticsUpdated);
          socket.off('analytics-update');
          socket.off('system-update');
          socket.off('new-token-created', handleNewTokenListed);
          socket.off('token-update', handleTokenUpdated);
        }
      };
    } catch (e) {
      // Silent error handling for WebSocket setup
    }
  }, [addToken, updateToken]);

  // Removed useEffect - filtering and sorting now handled by Zustand store



  // Use Zustand's getFilteredTokens which already includes sorting

  const handleBuy = async (tokenId, amount) => {
    try {
      const storeState = useTokenStore.getState();
      const token = storeState?.getTokenById?.(tokenId);

      // Use the same buy endpoint for all tokens
      // The backend handles everything seamlessly
      const backendUrl = process.env.NEXT_PUBLIC_BACKEND_URL || 'https://api.Trustfun.xyz';
      const response = await fetch(`${backendUrl}/api/token/${tokenId}/buy`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          amount: amount,
          buyerWallet: wallet || 'user-wallet-address',
          referrer: null
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || 'Failed to buy token');
      }

      // Refresh tokens to show updated status
      await fetchTokens();
    } catch (error) {
      safeConsoleError('Trade failed:', error);
    }
  };

  const handleSell = async (tokenId, amount) => {
    try {
      const backendUrl = process.env.NEXT_PUBLIC_BACKEND_URL || 'https://api.Trustfun.xyz';
      const response = await fetch(`${backendUrl}/api/token/${tokenId}/sell`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          amount: amount,
          sellerWallet: wallet || 'user-wallet-address',
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || 'Failed to sell token');
      }

    } catch (error) {
      safeConsoleError('Trade failed:', error);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen w-full flex items-center justify-center">
        <LoadingSpinner size="xl" />
      </div>
    );
  }

  if (apiError) {
    return (
      <div className="min-h-screen w-full flex items-center justify-center">
        <div className="text-center">
          <div className="text-red-400 text-6xl mb-4">⚠️</div>
          <div className="text-white text-xl mb-2">Something went wrong</div>
          <div className="text-gray-400 text-sm mb-4">We're sorry, but something unexpected happened.</div>
          <button
            onClick={handleManualRefresh}
            className="bg-accent text-black px-4 py-2 rounded-lg hover:bg-accent/80 transition-colors"
          >
            Reload Page
          </button>
        </div>
      </div>
    );
  }

  return (
    <>
      <TempErrorBoundary>
        {/* BG4 fixed background */}
        <ExplorerBg4Background />
        <div className="min-h-screen w-full relative z-10">
          <div className="container mx-auto px-2 sm:px-4 py-4 sm:py-8">

            {/* Header */}
            {/* Removed Token Explorer and Discover text */}

            {/* Hero & Search Section */}
            <div className="flex flex-col items-center justify-center mb-8 px-4">
              <div className="relative w-full max-w-2xl mb-8">
                <input
                  type="text"
                  placeholder="Search tokens..."
                  value={filters.search}
                  onChange={(e) => setFilters({ search: e.target.value })}
                  className="w-full bg-[#0a0a0a] border border-white/10 rounded-xl py-3 px-5 text-white placeholder-gray-500 focus:outline-none focus:border-[#eab308]/50 transition-all font-inter"
                />
                <div className="absolute right-4 top-1/2 -translate-y-1/2 text-[#eab308]">
                  <Search size={20} />
                </div>
              </div>

              {/* Trending Assets Row (Visual Placeholder/Simplified) */}
              <div className="w-full max-w-6xl mb-8">
                <h2 className="text-gray-500 text-xs font-bold tracking-widest uppercase mb-4 pl-1">TRENDING ASSETS</h2>
                <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-3">
                  {/* We can use the top 5 filtered tokens as trending for now to populate the view */}
                  {filteredTokens.slice(0, 5).map((token) => (
                    <div key={'trend-' + (token._id || token.address)} className="bg-[#0a0a0a] border border-white/10 rounded-lg p-2 flex items-center gap-2 cursor-pointer hover:border-[#eab308]/30 transition-colors" onClick={() => router.push(`/trade/${token.address || token._id}`)}>
                      <img src={token.image || token.logoURI || '/default-token.png'} className="w-8 h-8 rounded" alt="" />
                      <div className="min-w-0">
                        <div className="text-white text-xs font-bold truncate">{token.symbol}</div>
                        <div className="text-[#eab308] text-[10px] font-mono">MCap: ${(token.marketCap / 1000).toFixed(1)}K</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Filter Chips */}
              <div className="flex flex-wrap items-center justify-center gap-2 mb-2">
                <button
                  onClick={() => setSort('trending')}
                  className={`px-6 py-2 rounded border text-xs font-bold tracking-wider uppercase transition-all flex items-center gap-2 ${sortBy.field === 'trending'
                    ? 'bg-[#0a0a0a] border-[#eab308] text-[#eab308]'
                    : 'bg-[#0a0a0a] border-white/10 text-gray-500 hover:text-white hover:border-white/30'
                    }`}
                >
                  <Flame size={14} /> HOT
                </button>
                <button
                  onClick={() => setSort('recent')}
                  className={`px-6 py-2 rounded border text-xs font-bold tracking-wider uppercase transition-all flex items-center gap-2 ${sortBy.field === 'recent'
                    ? 'bg-[#0a0a0a] border-[#eab308] text-[#eab308]'
                    : 'bg-[#0a0a0a] border-white/10 text-gray-500 hover:text-white hover:border-white/30'
                    }`}
                >
                  <Clock4 size={14} /> NEW
                </button>
                <button
                  onClick={() => setSort('market_cap')}
                  className={`px-6 py-2 rounded border text-xs font-bold tracking-wider uppercase transition-all flex items-center gap-2 ${sortBy.field === 'market_cap'
                    ? 'bg-[#0a0a0a] border-[#eab308] text-[#eab308]'
                    : 'bg-[#0a0a0a] border-white/10 text-gray-500 hover:text-white hover:border-white/30'
                    }`}
                >
                  <DollarSign size={14} /> MCAP
                </button>
                <button
                  // Assuming 'graduated' is a filter or sort, mapping to market cap for now if no direct filter exists
                  onClick={() => setSort('market_cap')}
                  className={`px-6 py-2 rounded border text-xs font-bold tracking-wider uppercase transition-all flex items-center gap-2 ${false // Placeholder for graduated status check
                    ? 'bg-[#0a0a0a] border-[#eab308] text-[#eab308]'
                    : 'bg-[#0a0a0a] border-white/10 text-gray-500 hover:text-white hover:border-white/30'
                    }`}
                >
                  <TrendingUp size={14} /> GRADUATED
                </button>
              </div>
            </div>

            {/* Token Grid */}
            <section className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {filteredTokens.length === 0 && filters.search ? (
                  <div className="col-span-full text-center py-12">
                    <div className="text-gray-400 text-lg mb-2">🔍 No tokens found</div>
                    <div className="text-gray-500 text-sm">
                      No tokens match "{filters.search}". Try searching for a different term.
                    </div>
                    <button
                      onClick={() => setFilters({ search: '' })}
                      className="mt-4 bg-[#eab308] text-black px-4 py-2 rounded-lg hover:bg-[#ca8a04] transition-colors font-bold"
                    >
                      Clear Search
                    </button>
                  </div>
                ) : (
                  <AnimatePresence mode="wait">
                    {filteredTokens.slice(0, visibleCount).map((token, index) => (
                      <motion.div
                        key={
                          token._id ||
                          token.id ||
                          token.address ||
                          token.contract ||
                          token.placeholderTokenAddress ||
                          token.symbol ||
                          index
                        }
                        layout
                        className="relative z-10 hover:z-[99999]"
                        initial={{ opacity: 0, scale: 0.8 }}
                        animate={{
                          opacity: 1,
                          scale: 1,
                          transition: {
                            type: "spring",
                            stiffness: 300,
                            damping: 30,
                            duration: 0.5
                          }
                        }}
                        exit={{ opacity: 0, scale: 0.8 }}
                        transition={{
                          type: "spring",
                          stiffness: 300,
                          damping: 30,
                          duration: isAnimating ? 0.8 : 0.3
                        }}
                        whileHover={{
                          scale: 1.02,
                          transition: { duration: 0.2 }
                        }}
                      >
                        <TokenCard
                          token={token}
                          onClick={path => router.replace(path)}
                          isUpdating={isUpdating}
                          showPrice={true}
                        />
                      </motion.div>
                    ))}
                  </AnimatePresence>
                )}
              </div>

              {/* Infinite Scroll Loading Indicator */}
              {filteredTokens.length > 0 && loadingMore && (
                <div className="flex justify-center py-6">
                  <LoadingSpinner text="Loading more tokens..." size="md" />
                </div>
              )}
            </section>
          </div>
        </div>
      </TempErrorBoundary>
    </>
  );
}