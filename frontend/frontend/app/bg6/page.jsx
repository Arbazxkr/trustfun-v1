"use client";

import React, { useState, useEffect, useRef, useMemo } from 'react';
import { useRouter, useParams } from 'next/navigation';
import Link from 'next/link';
import * as THREE from 'three';
import { ArrowLeft, Info, Users, Calendar, Shield, AlertTriangle, CheckCircle, Plus, Minus, BarChart3, Heart, MessageCircle, Trash2, Edit, Target, ChefHat, Crown } from 'lucide-react';
import EnhancedTradingViewChart from '../../../src/components/EnhancedTradingViewChart';

import ScoreBadge from '../../../src/components/ScoreBadge';



import { FaAtom, FaRocket, FaMicrochip, FaBrain, FaSatellite, FaRobot, FaUsers, FaCoins, FaComments, FaUser, FaClock, FaCopy } from 'react-icons/fa';

import { useMainContext } from '../../../src/contexts/MainContext';
import { useHoldersContext } from '../../../src/contexts/HoldersContext';
import { useTradingContext } from '../../../src/contexts/TradingContext';
import * as api from '../../../src/services/api';
import { TokenService } from '../../../src/services/apiService';
import apiClient from '../../../src/services/apiClient';
import LoadingSpinner from '../../../src/components/LoadingSpinner';
import { useNatsContext } from '../../../src/contexts/NatsContext';
import natsManager from '../../../src/services/natsManager';
import { FaRegCopy } from 'react-icons/fa';
const telegramIcon = '/icons8-telegram-logo.svg';
const xIcon = '/x-social-media-white-icon.svg';
const globeIcon = '/globe.svg';

import { connectSolanaWallet, getTokenBalance } from '../../../src/services/blockchain/solana.js';
import { handleImageError, getBestImageSource } from '../../../src/utils/imageUtils';
import HologramShare from '../../../src/components/HologramShare';
import { fetchPulseMetrics, fetchTokenPulseMetrics } from '../../../src/services/pulseMetrics.js';
import { safeConsoleLog, safeConsoleError } from '../../../src/utils/safeErrorDisplay';
import { formatPrice, formatLargeNumber, formatPriceDecimal } from '../../../src/utils/formatters.js';
import { calculateTokensForSol, calculateSolForTokens, calculatePrice, calculateBondingCurveProgressFromTokens } from '../../../src/utils/bondingCurve.js';

import { useTradeComments } from '../../../src/hooks/trade/useTradeComments';
import { useTradeData } from '../../../src/hooks/trade/useTradeData';
import { useTradeTransactions } from '../../../src/hooks/trade/useTradeTransactions';
import { useTradeUI } from '../../../src/hooks/trade/useTradeUI';
import { useLiveTrades } from '../../../src/hooks/trade/useLiveTrades';
import { useRealTimeMetrics } from '../../../src/hooks/useRealTimeMetrics';
import { usePriceAlerts } from '../../../src/hooks/usePriceAlerts';
import { useRealTimeVolume } from '../../../src/hooks/useRealTimeVolume';
import { useRealTimePriceFeed } from '../../../src/hooks/useRealTimePriceFeed';
import socketService from '../../../src/services/socketService';

import toast from 'react-hot-toast';
import { useRecentTokens } from '../../../src/hooks/useRecentTokens';
import { useSolanaConnection } from '../../../src/contexts/SolanaConnectionContext';
import { PublicKey, LAMPORTS_PER_SOL } from '@solana/web3.js';
import { Buffer } from 'buffer';
import { Trustfun_PROGRAM_ID } from '../../../src/services/blockchain/solana.js';
import { decodeBondingCurveAccount } from '../../../src/utils/solana/decodeBondingCurveAccount.js';

const INFO_TOOLTIPS = {
  slippage: 'Maximum price movement you\'ll tolerate for this trade. Higher slippage increases the chance of execution but may result in a worse price.',
  mev: 'Protects your transaction from being exploited by bots or validators for profit.'
};




// Inline Starfield Background Component
function TradeBackground() {
  const containerRef = useRef(null);

  useEffect(() => {
    // SSR guard - don't initialize during server-side rendering
    if (typeof window === 'undefined') {
      console.log('🔌 TradeBackground: Skipping initialization during SSR');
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

export default function Trade() {
  const router = useRouter();

  // Simple approach like Trustfun - no complex initialization
  const [isInitialized] = useState(true);

  // Use new store integration
  const tradingContext = useTradingContext();
  const { add: addRecentToken } = useRecentTokens();

  // Record recent on token load
  useEffect(() => {
    try {
      const t = tradingContext?.tokenInfo || tokenInfo;
      if (t?.address) addRecentToken(t);
    } catch { }
  }, [tradingContext?.tokenInfo?.address]);
  const holdersContext = useHoldersContext();
  const mainContext = useMainContext();

  const wallet = mainContext.wallet || null;
  const chain = mainContext.chain || null;
  const connectWalletStore = mainContext.connectWallet || (() => { });
  const disconnectWallet = mainContext.disconnectWallet || (() => { });

  // User authentication state for custodial wallet detection
  const { user, isAuthenticated } = mainContext || { user: null, isAuthenticated: false };

  // Debug logging for wallet state
  useEffect(() => {
    console.log('🔍 Trade page wallet state:', { wallet, chain, isAuthenticated, user: user?.username });
  }, [wallet, chain, isAuthenticated, user]);

  // NATS connection for real-time updates - use TRADING instance for trading operations
  const {
    isConnected: natsConnected,
  } = useNatsContext(); // Use global NATS context like pump.fun


  const getTokenById = tradingContext.getTokenById || (() => { });
  const setTokens = tradingContext.setTokens || (() => { });
  const isFreshByAddress = tradingContext.isFreshByAddress || (() => false);
  const tokenStore = tradingContext || {};
  const updateToken = tradingContext.updateToken || (() => { });

  const startLoading = mainContext.startOperation || (() => { });
  const stopLoading = mainContext.completeOperation || (() => { });
  const getLoadingState = mainContext.getLoadingState || (() => null);
  const setError = mainContext.setError || (() => { });
  const clearError = mainContext.clearError || (() => { });
  const setLoadingState = mainContext.setLoadingState || (() => { });
  const clearLoading = mainContext.clearLoading || (() => { });



  // Get address from URL params
  const { address } = useParams();

  // Data state - using custom hook
  const {
    tokenInfo,
    setTokenInfo,
    analytics,
    setAnalytics,
    setLivePrice,
    solPrice,
    setSolPrice,
    otherDevTokens,
    loadingOtherTokens,
    devWallet
  } = useTradeData(address);

  const { status: solanaConnectionStatus, subscribeToAccount, getAccountInfo } = useSolanaConnection();

  // Live trades - using new hook
  const {
    liveTrades,
    isLoading: isLoadingTrades,
    error: tradesError,
    lastUpdate: tradesLastUpdate,
    isConnected: tradesConnected,
    fetchRecentTrades,
    addLiveTrade,
    clearLiveTrades,
    setLiveTradesData
  } = useLiveTrades(tokenInfo);

  // Price alerts - real-time monitoring
  const {
    alerts,
    createAlert,
    updateAlert,
    deleteAlert,
    triggeredAlerts,
    clearTriggeredAlert,
    requestNotificationPermission,
    isNotificationSupported,
    notificationPermission
  } = usePriceAlerts(address);

  // Real-time volume tracking
  const {
    volumeData,
    isSubscribed: volumeSubscribed,
    getVWAP,
    getVolumeMetrics
  } = useRealTimeVolume(address);

  // Real-time price feed for live price display in token card
  const {
    priceFeed,
    currentPrice: livePrice,
    isSubscribed: priceSubscribed
  } = useRealTimePriceFeed(address);

  // Handle triggered price alerts
  useEffect(() => {
    triggeredAlerts.forEach(alert => {
      // Show in-app notification
      toast.success(alert.message, {
        duration: 8000,
        icon: '🚨',
        style: {
          background: 'linear-gradient(135deg, #ff6b6b 0%, #ee5a24 100%)',
          color: 'white',
          borderRadius: '12px',
          padding: '16px',
          fontSize: '14px',
          fontWeight: '600',
          boxShadow: '0 8px 32px rgba(255, 107, 107, 0.3)',
          border: '1px solid rgba(255, 255, 255, 0.1)',
          backdropFilter: 'blur(10px)',
        }
      });

      // Browser notification if permission granted
      if (notificationPermission === 'granted' && 'Notification' in window) {
        new Notification('Price Alert Triggered', {
          body: alert.message,
          icon: '/trustfavicon.png',
          tag: `price-alert-${alert.id}`
        });
      }

      // Auto-clear triggered alert after 10 seconds
      setTimeout(() => {
        clearTriggeredAlert(alert.id);
      }, 10000);
    });
  }, [triggeredAlerts, notificationPermission, clearTriggeredAlert]);

  // UI state - using custom hook (moved after data state)
  const {
    isMobile,
    activeTab,
    setActiveTab,
    buyAmount,
    setBuyAmount,
    sellAmount,
    setSellAmount,
    slippage,
    setSlippage,
    tradeMode,
    setTradeMode,
    buyPresets,
    setBuyPresets,
    sellPresets,
    setSellPresets,
    isEditingBuyPresets,
    setIsEditingBuyPresets,
    isEditingSellPresets,
    setIsEditingSellPresets,
    userTokenBalance,
    setUserTokenBalance,
    isEditingSlippage,
    setIsEditingSlippage,
    customSlippageValues,
    setCustomSlippageValues,
    editingSlippageIndex,
    setEditingSlippageIndex,
    editingSlippageValue,
    setEditingSlippageValue,
    slippageOptions,
    DEFAULT_PANEL_ORDER
  } = useTradeUI(wallet, tokenInfo);

  // Simple approach like Trustfun - no complex WebSocket cycling
  const [isConnected] = useState(false);

  const mintPublicKey = useMemo(() => {
    const candidate = tokenInfo?.mint || tokenInfo?.address || address;
    if (!candidate) return null;
    try {
      return new PublicKey(candidate);
    } catch (mintError) {
      console.warn('Invalid mint address, skipping Solana subscription', mintError);
      return null;
    }
  }, [tokenInfo?.mint, tokenInfo?.address, address]);

  const bondingCurvePublicKey = useMemo(() => {
    if (tokenInfo?.bondingCurveAddress) {
      try {
        return new PublicKey(tokenInfo.bondingCurveAddress);
      } catch (addressError) {
        console.warn('Invalid bonding curve address from API', addressError);
      }
    }

    if (!mintPublicKey) return null;

    try {
      const [pda] = PublicKey.findProgramAddressSync(
        [Buffer.from('bonding_curve'), mintPublicKey.toBuffer()],
        new PublicKey(Trustfun_PROGRAM_ID)
      );
      return pda;
    } catch (deriveError) {
      console.warn('Failed to derive bonding curve PDA', deriveError);
      return null;
    }
  }, [tokenInfo?.bondingCurveAddress, mintPublicKey]);

  useEffect(() => {
    if (!bondingCurvePublicKey || solanaConnectionStatus !== 'connected') {
      return undefined;
    }

    let unsubscribe;
    let cancelled = false;

    const applyAccountUpdate = (accountInfo) => {
      if (!accountInfo?.data) return;
      const decoded = decodeBondingCurveAccount(accountInfo.data);
      if (!decoded) return;

      const realTokenReservesLamports = Number(decoded.realTokenReserves);
      const realSolReservesLamports = Number(decoded.realSolReserves);
      const currentSolInvestedLamports = Number(decoded.currentSolInvested);
      const tokensRemainingDisplay = realTokenReservesLamports / 1_000_000;
      const solInvested = currentSolInvestedLamports / LAMPORTS_PER_SOL;
      const progressPercent = calculateBondingCurveProgressFromTokens(tokensRemainingDisplay);
      const derivedPrice = calculatePrice(solInvested);
      const bondingCurveAddress = bondingCurvePublicKey.toBase58();

      setTokenInfo((previous) => {
        if (!previous) return previous;

        const nextFields = {
          bondingCurveAddress,
          bondingCurveTokensRemaining: realTokenReservesLamports,
          currentSolInvested: currentSolInvestedLamports,
          currentSolInvestedInSol: solInvested,
          bondingCurvePercent: progressPercent,
          bondingCurveLastUpdatedAt: Date.now(),
          bondingCurveCompleteOnChain: decoded.complete,
          bondingCurveAccount: {
            address: bondingCurveAddress,
            complete: decoded.complete,
            bump: decoded.bump,
            creator: decoded.creator?.toBase58?.() ?? decoded.creator,
            realTokenReservesLamports,
            realSolReservesLamports,
            currentSolInvestedLamports,
          },
          bondingCurvePrice: derivedPrice,
        };

        if (!previous?.graduated && Number.isFinite(derivedPrice)) {
          nextFields.currentPrice = derivedPrice;
        }

        const hasPriceChange =
          !previous?.graduated &&
          Number.isFinite(derivedPrice) &&
          Math.abs((previous?.currentPrice ?? 0) - derivedPrice) > 1e-9;

        const hasProgressChange =
          typeof previous?.bondingCurvePercent !== 'number' ||
          Math.abs((previous?.bondingCurvePercent ?? 0) - progressPercent) > 0.0001;

        const hasReserveChange =
          previous?.bondingCurveTokensRemaining !== realTokenReservesLamports ||
          previous?.currentSolInvested !== currentSolInvestedLamports;

        if (!hasPriceChange && !hasProgressChange && !hasReserveChange) {
          return previous;
        }

        return { ...previous, ...nextFields };
      });
    };

    const fetchInitialAccount = async () => {
      try {
        const info = await getAccountInfo(bondingCurvePublicKey);
        if (info) {
          applyAccountUpdate(info);
        }
      } catch (initialError) {
        console.warn('Failed to load initial bonding curve account state', initialError);
      }
    };

    fetchInitialAccount();

    (async () => {
      try {
        const removeListener = await subscribeToAccount(
          bondingCurvePublicKey,
          (accountInfo) => {
            applyAccountUpdate(accountInfo);
          },
          'confirmed'
        );
        if (cancelled) {
          if (removeListener) await removeListener();
        } else {
          unsubscribe = removeListener;
        }
      } catch (subscribeError) {
        console.error('Failed to subscribe to bonding curve account', subscribeError);
      }
    })();

    return () => {
      cancelled = true;
      if (unsubscribe) {
        Promise.resolve(unsubscribe()).catch((cleanupError) => {
          console.warn('Failed to cleanup bonding curve listener', cleanupError);
        });
      }
    };
  }, [
    bondingCurvePublicKey,
    getAccountInfo,
    solanaConnectionStatus,
    subscribeToAccount,
    setTokenInfo,
  ]);


  // Transaction handling - using custom hook
  const {
    isBuyingToken,
    isSellingToken,
    connectWallet,
    buyToken,
    sellToken
  } = useTradeTransactions();

  // Comments state - using custom hook
  const {
    comments,
    newComment,
    setNewComment,
    loadingComments,
    submittingComment,
    sortBy,
    setSortBy,
    sortOrder,
    setSortOrder,
    replyingTo,
    setReplyingTo,
    replyContent,
    setReplyContent,
    submittingReply,
    submitComment,
    submitReply,
    likeComment,
    deleteComment,
    isCommentAuthor,
    formatRelativeTime
  } = useTradeComments();

  // Real-time metrics for pricing/MCAP display (works for drafts and live) - MUST be called before early return
  const metricMintAddress = useMemo(() => {
    return (tokenInfo?.status === 'draft'
      ? (tokenInfo?.placeholderTokenAddress || address)
      : (tokenInfo?.address || address)) || address;
  }, [tokenInfo?.status, tokenInfo?.placeholderTokenAddress, tokenInfo?.address, address]);

  const tokenDataForMetrics = useMemo(() => {
    const inferredStatus = tokenInfo?.status ?? (tokenInfo?.placeholderTokenAddress ? 'draft' : 'active');
    return { ...(tokenInfo || {}), status: inferredStatus };
  }, [tokenInfo]);

  // Real-time metrics hook - moved to top level to fix React error #310
  const { unified: rtMetrics } = useRealTimeMetrics(metricMintAddress);

  // Optimized state monitoring (reduced logging) - MUST be called before early return
  useEffect(() => {
    if (!Array.isArray(liveTrades)) {
      console.error('❌ liveTrades is not an array:', liveTrades, typeof liveTrades);
    }
  }, [liveTrades]);

  // Trustfun-style prefetching for instant navigation - MUST be called before early return
  useEffect(() => {
    // Prefetch related data for instant loading
    if (address && tokenInfo) {
      // Prefetch analytics data
      apiClient.get(`/tokens/${address}/analytics`).catch(() => { });

      // Prefetch holder data
      apiClient.get(`/tokens/${address}/holders`).catch(() => { });

      // Prefetch recent trades
      apiClient.get(`/tokens/${address}/trades`).catch(() => { });
    }
  }, [address, tokenInfo]);

  // Real-time NATS updates for all token data
  useEffect(() => {
    if (!address || !tokenInfo || !natsConnected) return;

    console.log('🔌 Setting up NATS subscriptions for token:', address);

    // Use global subscription system like pump.fun
    const subscriptions = [];

    // Subscribe to price updates
    const priceSubId = natsManager.subscribe('TRADING', `Trustfun.token.${address}.price`, (data) => {
      console.log('💰 Received price update via NATS:', data);
      if (data && typeof data === 'object') {
        setTokenInfo(prev => ({
          ...prev,
          currentPrice: data.price || prev?.currentPrice,
          priceChange: data.priceChange || prev?.priceChange,
          priceChangePercent: data.priceChangePercent || prev?.priceChangePercent,
          marketCap: data.marketCap || prev?.marketCap,
          volume: data.volume || prev?.volume
        }));
      }
    });
    subscriptions.push({ instance: 'ANALYTICS', id: priceSubId });

    // Subscribe to trade events (buy/sell transactions)
    const tradeSubId = natsManager.subscribe('TRADING', `Trustfun.token.${address}.trade`, (data) => {
      console.log('🔄 Received trade event via NATS:', data);
      if (data && typeof data === 'object') {
        // Update token info with trade data
        setTokenInfo(prev => ({
          ...prev,
          currentPrice: data.price || prev?.currentPrice,
          volume: data.volume || prev?.volume,
          marketCap: data.marketCap || prev?.marketCap,
          supply: data.supply || prev?.supply
        }));

        // Add to recent trades
        if (data.type && (data.type === 'buy' || data.type === 'sell')) {
          setRecentTrades(prev => {
            const newTrade = {
              id: data.id || Date.now(),
              type: data.type,
              amount: data.amount || data.volume || 0,
              price: data.price || 0,
              timestamp: data.timestamp || new Date().toISOString(),
              wallet: data.wallet || data.buyerWallet || data.sellerWallet || 'Unknown',
              usdValue: data.usdValue || 0
            };

            // Add to beginning of array and limit to 50 trades
            const updated = [newTrade, ...(prev || [])].slice(0, 50);
            return updated;
          });
        }
      }
    });
    subscriptions.push({ instance: 'TRADING', id: tradeSubId });

    // Subscribe to volume updates
    const volumeSubId = natsManager.subscribe('TRADING', `Trustfun.token.${address}.volume`, (data) => {
      console.log('📊 Received volume update via NATS:', data);
      if (data && typeof data === 'object') {
        setTokenInfo(prev => ({
          ...prev,
          volume: data.volume || prev?.volume,
          volumeChangePercent: data.volumeChangePercent || prev?.volumeChangePercent
        }));
      }
    });
    subscriptions.push({ instance: 'TRADING', id: volumeSubId });

    // Subscribe to market cap updates
    const marketCapSubId = natsManager.subscribe('TRADING', `Trustfun.token.${address}.market-cap`, (data) => {
      console.log('💎 Received market cap update via NATS:', data);
      if (data && typeof data === 'object') {
        setTokenInfo(prev => ({
          ...prev,
          marketCap: data.marketCap || prev?.marketCap
        }));
      }
    });
    subscriptions.push({ instance: 'TRADING', id: marketCapSubId });

    // Subscribe to holder count updates
    const holderSubId = natsManager.subscribe('TRADING', `Trustfun.token.${address}.holders`, (data) => {
      console.log('👥 Received holder count update via NATS:', data);
      if (data && typeof data === 'object') {
        setTokenInfo(prev => ({
          ...prev,
          holderCount: data.holderCount || prev?.holderCount,
          uniqueHolders: data.uniqueHolders || prev?.uniqueHolders
        }));
      }
    });
    subscriptions.push({ instance: 'TRADING', id: holderSubId });

    // Subscribe to chart data updates
    const chartSubId = natsManager.subscribe('TRADING', `Trustfun.token.${address}.chart`, (data) => {
      console.log('📈 Received chart data update via NATS:', data);
      if (data && typeof data === 'object' && data.ohlcv) {
        setChartData(prev => {
          if (!prev || !Array.isArray(prev)) return prev;

          const newDataPoint = {
            time: Math.floor(Date.now() / 1000),
            open: data.ohlcv.open || 0,
            high: data.ohlcv.high || 0,
            low: data.ohlcv.low || 0,
            close: data.ohlcv.close || 0,
            volume: data.ohlcv.volume || 0
          };

          // Add new data point and limit to 1000 points
          return [...prev, newDataPoint].slice(-1000);
        });
      }
    });
    subscriptions.push({ instance: 'TRADING', id: chartSubId });

    // Subscribe to bonding curve updates
    const bondingCurveSubId = natsManager.subscribe('TRADING', `Trustfun.token.${address}.bonding-curve`, (data) => {
      console.log('📊 Received bonding curve update via NATS:', data);
      if (data && typeof data === 'object') {
        setTokenInfo(prev => ({
          ...prev,
          currentSupply: data.currentSupply || prev?.currentSupply,
          currentPrice: data.currentPrice || prev?.currentPrice,
          marketCap: data.marketCap || prev?.marketCap,
          bondingCurvePercent: data.bondingCurvePercent || prev?.bondingCurvePercent
        }));
      }
    });
    subscriptions.push({ instance: 'TRADING', id: bondingCurveSubId });

    // Subscribe to batch events for high-frequency trading updates
    const batchSubId = natsManager.subscribe('TRADING', `Trustfun.token.${address}.batch`, (data) => {
      console.log('📦 Received batch update via NATS:', data);
      if (data && Array.isArray(data.trades)) {
        // Process batch trades efficiently
        data.trades.forEach(trade => {
          addLiveTrade(normalizeTrade(trade, tokenInfo, solPrice));
        });
      }
    });
    subscriptions.push({ instance: 'TRADING', id: batchSubId });

    // Cleanup function
    return () => {
      console.log('🔌 Cleaning up NATS subscriptions for token:', address);
      subscriptions.forEach(sub => {
        natsManager.unsubscribe(sub.instance, sub.id);
      });
    };
  }, [address, tokenInfo?.address, natsConnected]);

  // WebSocket listeners for real-time pulse metrics updates (dev held, snipers, top holders)
  useEffect(() => {
    if (!address || !tokenInfo) return;

    console.log('🔌 Setting up WebSocket listeners for pulse metrics:', address);

    // Connect to WebSocket for pulse metrics
    const socket = socketService.connect();
    if (!socket) return;

    // Handle pulse metrics updates
    const handlePulseMetricsUpdate = (data) => {
      console.log('📊 Received pulse metrics update via WebSocket:', data);

      if (data && typeof data === 'object') {
        // Check if this update is for the current token
        const tokenId = data.tokenId || data.tokenAddress || data.address;
        if (tokenId === address || tokenId === tokenInfo?.address || tokenId === tokenInfo?.contractAddress) {
          console.log('🔄 Updating pulse metrics for current token:', tokenInfo.symbol);

          setTokenInfo(prev => {
            if (!prev) return prev;

            const updated = { ...prev };

            // Update pulse metrics if provided
            if (data.pulseMetrics) {
              updated.pulseMetrics = {
                ...prev.pulseMetrics,
                ...data.pulseMetrics
              };
            }

            // Update individual metrics if provided directly
            if (typeof data.devHoldPercent === 'number') {
              updated.devHoldPercent = data.devHoldPercent;
              if (updated.pulseMetrics) {
                updated.pulseMetrics.devHoldPercent = data.devHoldPercent;
              }
            }

            if (typeof data.sniperPercent === 'number') {
              updated.sniperPercent = data.sniperPercent;
              if (updated.pulseMetrics) {
                updated.pulseMetrics.sniperPercent = data.sniperPercent;
              }
            }

            if (Array.isArray(data.topHolders)) {
              updated.topHolders = data.topHolders;
              if (updated.pulseMetrics) {
                updated.pulseMetrics.topHolders = data.topHolders;
              }
            }

            console.log('✅ Updated token info with pulse metrics:', {
              devHoldPercent: updated.devHoldPercent || updated.pulseMetrics?.devHoldPercent,
              sniperPercent: updated.sniperPercent || updated.pulseMetrics?.sniperPercent,
              topHoldersCount: updated.topHolders?.length
            });

            return updated;
          });
        }
      }
    };

    // Handle individual token pulse updates
    const handleTokenPulseUpdate = (data) => {
      console.log('⚡ Received individual token pulse update via WebSocket:', data);

      if (data && typeof data === 'object') {
        const tokenId = data.tokenId || data.tokenAddress || data.address;
        if (tokenId === address || tokenId === tokenInfo?.address || tokenId === tokenInfo?.contractAddress) {
          handlePulseMetricsUpdate(data);
        }
      }
    };

    // Listen to pulse metrics events
    socket.on('pulse-metrics-update', handlePulseMetricsUpdate);
    socket.on('token-pulse-update', handleTokenPulseUpdate);
    socket.on('pulse-metrics-updated', handlePulseMetricsUpdate);

    // Cleanup function
    return () => {
      console.log('🔌 Cleaning up WebSocket listeners for pulse metrics');
      if (socket) {
        socket.off('pulse-metrics-update', handlePulseMetricsUpdate);
        socket.off('token-pulse-update', handleTokenPulseUpdate);
        socket.off('pulse-metrics-updated', handlePulseMetricsUpdate);
      }
    };
  }, [address, tokenInfo?.address, tokenInfo?.contractAddress, tokenInfo?.symbol]);

  // Early return if not initialized or tokenInfo is not available
  if (!isInitialized || !tokenInfo) {
    return (
      <div className="min-h-screen w-full bg-transparent flex items-center justify-center">
        <div className="text-center">
          <img
            src="/Trustfunxyz.PNG"
            alt="Trustfun Logo"
            className="w-24 h-24 animate-bounce mx-auto mb-6"
          />
        </div>
      </div>
    );
  }
  // Tab definitions for mobile navigation
  const TRADE_TABS = [
    { key: 'tradebox', label: 'Trade Box' },
    { key: 'trades', label: 'Live Trades' },
    { key: 'holders', label: 'Holders' },
    { key: 'comments', label: 'Comments' },
    { key: 'info', label: 'Info' }
  ];

  const formatDate = (iso) => {
    return new Date(iso).toLocaleString();
  };



  const handleCopy = (text, field) => {
    // Defensive check for clipboard API availability
    if (typeof navigator === 'undefined' || !navigator.clipboard || typeof navigator.clipboard.writeText !== 'function') {
      console.warn('⚠️ Clipboard API not available');
      toast.error('Copy not supported in this browser');
      return;
    }

    try {
      navigator.clipboard.writeText(text);
      toast.success(`${field} copied to clipboard!`);
    } catch (error) {
      console.error('❌ Failed to copy to clipboard:', error);
      toast.error('Failed to copy to clipboard');
    }
  };

  // Renders a compact token information card similar to the reference preview
  const renderTokenInfoCard = () => {
    if (!tokenInfo) {
      return null;
    }

    const addressToShow = tokenInfo.address;
    const truncated = addressToShow ? `${addressToShow.slice(0, 4)}...${addressToShow.slice(-4)}` : 'N/A';
    // Use real-time metrics from top-level hook
    const tokenMintAddress = metricMintAddress;

    // Derive priceUSD if we have marketCap and a circulating supply approximation
    let priceUsd = null;
    if (typeof tokenInfo.currentPrice === 'number' && typeof solPrice === 'number' && tokenInfo.status !== 'draft') {
      priceUsd = (tokenInfo.currentPrice / 1_000_000_000) * solPrice;
    } else if (tokenInfo.status === 'draft') {
      const circulating = 1_000_000_000; // approximate total tokens
      const mcap = rtMetrics?.marketCapUSD;
      if (typeof mcap === 'number' && mcap > 0 && circulating > 0) {
        priceUsd = mcap / circulating;
      }
    }

    return (
      <div className="mb-4 bg-black/50 backdrop-blur-md border border-cyan-400/30 rounded-xl p-3 shadow-[0_0_24px_#00FFFF22]">
        <div className="flex items-center gap-3">
          <img
            src={getBestImageSource(tokenInfo)}
            alt={tokenInfo.symbol}
            className={`w-12 h-12 sm:w-16 sm:h-16 lg:w-20 lg:h-20 rounded-lg object-cover ring-2 ring-cyan-400/40 ${/* tokenInfo.nsfw ? 'blur-lg' : '' */ ''} cursor-pointer`}
            onError={(e) => handleImageError(e, tokenInfo)}
            title="Token image"
          />
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="text-white font-bold truncate">{tokenInfo.name}</span>
              <span className="text-cyan-400 font-mono">${tokenInfo.symbol}</span>
            </div>
            <div className="flex items-center gap-2 text-xs text-gray-300 mt-0.5">
              <span className="font-mono">{truncated}</span>
              {addressToShow && (
                <button
                  className="p-1 rounded-md bg-cyan-400/10 text-cyan-300 hover:bg-cyan-400/20 border border-cyan-400/30"
                  onClick={() => handleCopy(addressToShow, 'Token address')}
                  title="Copy token address"
                >
                  <FaCopy size={12} />
                </button>
              )}
            </div>
            {/* Social icons styled like Pulse cards - moved below address row */}
            <div className="mt-1 flex items-center gap-2">
              {(() => {
                const normalizeUrl = (url) => {
                  if (!url || typeof url !== 'string') return null;
                  const trimmed = url.trim();
                  if (/^https?:\/\//i.test(trimmed)) return trimmed;
                  return `https://${trimmed}`;
                };
                const contractId = tokenInfo.address || tokenInfo.contractAddress || tokenInfo.placeholderTokenAddress;
                const websiteProvided = normalizeUrl(
                  tokenInfo.website || tokenInfo.links?.website || tokenInfo.socials?.website || tokenInfo.site || tokenInfo.web || tokenInfo.url
                );
                const websiteHref = websiteProvided || (contractId ? `https://www.google.com/search?q=${encodeURIComponent(tokenInfo.name || tokenInfo.symbol || contractId || '')}` : null);
                const twitterProvided = normalizeUrl(
                  tokenInfo.twitter || tokenInfo.links?.twitter || tokenInfo.x || tokenInfo.socials?.x || tokenInfo.socials?.twitter
                );
                const xHref = twitterProvided || (contractId ? `https://x.com/search?q=${encodeURIComponent(contractId)}&src=typed_query` : null);
                const telegramProvided = normalizeUrl(
                  tokenInfo.telegram || tokenInfo.links?.telegram || tokenInfo.tg || tokenInfo.socials?.telegram
                );
                return (
                  <>
                    {websiteHref && (
                      <a href={websiteHref} target="_blank" rel="noopener noreferrer" title="Website" className="social-link" onClick={(e) => e.stopPropagation()} onMouseDown={(e) => e.stopPropagation()}>
                        <img src={globeIcon} alt="Website" className="w-4 h-4 opacity-80 hover:opacity-100 transition-opacity duration-75" />
                      </a>
                    )}
                    {xHref && (
                      <a href={xHref} target="_blank" rel="noopener noreferrer" title="Twitter" className="social-link" onClick={(e) => e.stopPropagation()} onMouseDown={(e) => e.stopPropagation()}>
                        <img src={xIcon} alt="Twitter" className="w-4 h-4 opacity-80 hover:opacity-100 transition-opacity duration-75" />
                      </a>
                    )}
                    {telegramProvided && (
                      <a href={telegramProvided} target="_blank" rel="noopener noreferrer" title="Telegram" className="social-link" onClick={(e) => e.stopPropagation()} onMouseDown={(e) => e.stopPropagation()}>
                        <img src={telegramIcon} alt="Telegram" className="w-4 h-4 opacity-80 hover:opacity-100 transition-opacity duration-75" />
                      </a>
                    )}
                  </>
                );
              })()}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 mt-3 text-xs">
          <div>
            <span className="block text-gray-400">Created</span>
            <span className="text-indigo-400">{tokenInfo.createdAt ? formatRelativeTime(tokenInfo.createdAt) : 'N/A'}</span>
          </div>
          <div>
            <span className="block text-gray-400">Price USD</span>
            <span className="font-semibold text-white">
              {livePrice != null
                ? `${formatPriceDecimal(livePrice, { showCurrency: false, autoDecimals: true })} SOL`
                : (priceUsd != null
                  ? formatPriceDecimal(priceUsd, { showCurrency: true, autoDecimals: true })
                  : 'N/A'
                )
              }
            </span>
          </div>
          <div>
            <span className="block text-gray-400">Market Cap</span>
            <span className="font-semibold text-white">{typeof tokenInfo.marketCap === 'number' ? formatLargeNumber(tokenInfo.marketCap, { showCurrency: true, decimals: 1 }) : 'N/A'}</span>
          </div>
          <div>
            <span className="block text-white text-[11px]">24h Volume</span>
            <span className="text-purple-400">{typeof volumeData?.volume24h === 'number' ? formatLargeNumber(volumeData.volume24h, { showCurrency: true, decimals: 1 }) : (typeof tokenInfo.volume24h === 'number' ? formatLargeNumber(tokenInfo.volume24h, { showCurrency: true, decimals: 1 }) : 'N/A')}</span>
          </div>
        </div>

        {/* Progress */}
        <div className="mt-3">
          <div className="flex justify-between items-center mb-1">
            <span className="text-gray-400 text-sm font-medium">Progress</span>
            <span className="text-sm font-bold" style={{ color: '#8bfff1' }}>{Math.round(tokenInfo?.bondingCurvePercent || 0)}%</span>
          </div>
          <div className="h-2 bg-black/40 rounded-lg overflow-hidden relative">
            <div
              className="h-2 rounded-lg transition-all duration-300"
              style={{
                width: `${Math.min(tokenInfo?.bondingCurvePercent || 0, 100)}%`,
                background: 'linear-gradient(90deg, #9945FF 0%, #8bfff1 100%)',
                boxShadow: '0 0 8px #9945FF66, 0 0 16px #8bfff144'
              }}
            />
          </div>
        </div>

        {/* Compact analytics & metrics row under progress */}
        <div className="flex items-center justify-between mt-3 text-[12px] text-[#FFB380]">
          {/* Holders */}
          <div className="flex items-center gap-1 min-w-0">
            <span className="font-semibold text-white/90">{tokenInfo?.holderCount ?? analytics?.holderCount ?? 0}</span>
            <FaUsers size={14} />
          </div>



          {/* Dev % (icons in #FFB380; value neutral) */}
          <div className="flex items-center gap-1">
            {(() => {
              const devPct = typeof tokenInfo?.pulseMetrics?.devHoldPercent === 'number'
                ? tokenInfo.pulseMetrics.devHoldPercent
                : (typeof tokenInfo?.devHoldPercent === 'number' ? tokenInfo.devHoldPercent : 0);
              return (
                <>
                  <span className="font-semibold text-white/90">{Math.round(devPct)}%</span>
                  <ChefHat size={14} className="text-[#FFB380]" />
                </>
              );
            })()}
          </div>

          {/* Crown = Top 10 holders percent of total supply */}
          <div className="flex items-center gap-1">
            {(() => {
              let top10Pct = 0;
              if (Array.isArray(tokenInfo?.topHolders) && tokenInfo.topHolders.length > 0) {
                top10Pct = tokenInfo.topHolders
                  .slice(0, 10)
                  .reduce((sum, h) => sum + (typeof h.percentage === 'number' ? h.percentage : 0), 0);
              } else if (Array.isArray(tokenInfo?.topHolders) && tokenInfo.totalSupply && tokenInfo.topHolders[0]?.tokens) {
                // Fallback: compute from token counts when percentage missing
                const total = Number(tokenInfo.totalSupply) || 0;
                const top10Tokens = tokenInfo.topHolders.slice(0, 10).reduce((sum, h) => sum + (Number(h.tokens) || 0), 0);
                top10Pct = total > 0 ? (top10Tokens / total) * 100 : 0;
              }
              return (
                <>
                  <span className="font-semibold text-white/90">{`${Math.round(top10Pct)}%`}</span>
                  <Crown size={14} />
                </>
              );
            })()}
          </div>

          {/* Sniper indicator */}
          <div className="flex items-center gap-1">
            {(() => {
              const sniperPct = typeof tokenInfo?.pulseMetrics?.sniperPercent === 'number'
                ? tokenInfo.pulseMetrics.sniperPercent
                : (typeof tokenInfo?.sniperPercent === 'number' ? tokenInfo.sniperPercent : 0);
              return (
                <>
                  <span className="font-semibold text-white">{Math.round(sniperPct)}%</span>
                  <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="2" />
                    <line x1="22" x2="18" y1="12" y2="12" stroke="currentColor" strokeWidth="2" />
                    <line x1="6" x2="2" y1="12" y2="12" stroke="currentColor" strokeWidth="2" />
                    <line x1="12" x2="12" y1="6" y2="2" stroke="currentColor" strokeWidth="2" />
                    <line x1="12" x2="12" y1="22" y2="18" stroke="currentColor" strokeWidth="2" />
                  </svg>
                </>
              );
            })()}
          </div>

          {/* Comments count */}
          <div className="flex items-center gap-1">
            <span className="font-semibold text-white/90">{Array.isArray(comments) ? comments.length : 0}</span>
            <FaComments size={14} />
          </div>
        </div>
      </div>
    );
  };







  // Custom slippage functions
  const handleEditSlippage = (index) => {
    setEditingSlippageIndex(index);
    setEditingSlippageValue(customSlippageValues[index].toString());
    setIsEditingSlippage(true);
  };

  const handleSaveSlippage = (index) => {
    const newValue = parseFloat(editingSlippageValue);
    if (isNaN(newValue) || newValue < 0.1 || newValue > 100) {
      toast.error('Please enter a valid slippage value between 0.1% and 100%');
      return;
    }

    const newValues = [...customSlippageValues];
    newValues[index] = newValue;
    setCustomSlippageValues(newValues);

    // Save to localStorage
    localStorage.setItem('customSlippageValues', JSON.stringify(newValues));

    // If the current slippage was the one being edited, update it
    if (slippage === customSlippageValues[index]) {
      setSlippage(newValue);
    }

    setIsEditingSlippage(false);
    setEditingSlippageIndex(null);
    setEditingSlippageValue('');
    toast.success('Slippage value saved!');
  };

  const handleCancelEdit = () => {
    setIsEditingSlippage(false);
    setEditingSlippageIndex(null);
    setEditingSlippageValue('');
  };

  const handleKeyPress = (e, index) => {
    if (e.key === 'Enter') {
      handleSaveSlippage(index);
    } else if (e.key === 'Escape') {
      handleCancelEdit();
    }
  };







  // (reverted) remove panel order persistence

  // (reverted) no-op handlers retained to avoid reference errors










  return (
    <div className="min-h-screen font-inter overflow-x-hidden relative">
      <TradeBackground />
      <div className="relative z-10">
        {/* Sparkle Animation CSS */}
        <style>{`
        @keyframes sparkle {
          0%, 100% { opacity: 0.4; transform: translateX(-50%) scale(1); }
          50% { opacity: 1; transform: translateX(-50%) scale(1.2); }
        }

        /* Remove number input spinners from trade page */
        input[type="number"]::-webkit-outer-spin-button,
        input[type="number"]::-webkit-inner-spin-button {
          -webkit-appearance: none !important;
          margin: 0 !important;
          display: none !important;
        }

        input[type="number"] {
          -moz-appearance: textfield !important;
          appearance: textfield !important;
        }
      `}</style>



        {/* Main Trading Interface */}
        <div className="max-w-7xl mx-auto px-2 sm:px-4 py-6 pb-8 flex flex-col">
          <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 items-start">

            {/* Chart Section - Takes 3/4 of the width */}
            <div className="lg:col-span-3 bg-black/40 backdrop-blur-md border border-cyan-400/30 rounded-xl p-2 shadow-[0_0_30px_#00FFFF22]" style={{ minHeight: isMobile ? '420px' : '500px', overflow: 'visible', position: 'relative', zIndex: 10 }}>
              {/* Enhanced TradingView Chart with SOL/USD and Price/MCap selectors */}
              <div className="w-full rounded-xl overflow-hidden" style={{ minHeight: isMobile ? '420px' : '500px' }}>
                <EnhancedTradingViewChart
                  token={tokenInfo}
                  height={isMobile ? 420 : 500}
                />
              </div>

            </div>

            {/* Trading Panel - Takes 1/4 of the width */}
            <div className={`lg:col-span-1 ${isMobile ? 'hidden' : ''}`}>
              {renderTokenInfoCard()}
              <div className="bg-black/40 backdrop-blur-md border border-cyan-400/30 rounded-xl p-4">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2">
                    <h3 className="text-lg font-bold text-white">Trade Box</h3>
                  </div>
                  <div className="flex items-center gap-2">
                    {/* Price Alerts Button */}
                    <button
                      onClick={() => {
                        if (notificationPermission !== 'granted') {
                          requestNotificationPermission();
                        }
                        // Simple alert creation for demo - user can set price target
                        const targetPrice = prompt('Enter target price (in SOL):');
                        if (targetPrice && !isNaN(parseFloat(targetPrice))) {
                          createAlert({
                            targetPrice: parseFloat(targetPrice),
                            condition: 'above',
                            message: `Price alert: Above ${targetPrice} SOL`
                          });
                          toast.success('Price alert created!');
                        }
                      }}
                      className={`p-2 rounded-lg transition-all duration-300 ${alerts.length > 0 ? 'bg-yellow-500/20 text-yellow-400' : 'bg-gray-500/20 text-gray-400'
                        } hover:bg-yellow-500/30`}
                      title={`${alerts.length} active alerts`}
                    >
                      <Target className="w-4 h-4" />
                      {alerts.length > 0 && (
                        <span className="ml-1 text-xs">{alerts.length}</span>
                      )}
                    </button>
                    <FaAtom className="w-5 h-5 text-cyan-400 animate-spin" />
                  </div>
                </div>

                {/* Buy/Sell Mode Selector */}
                <div className="flex gap-1 mb-4">
                  <button
                    onClick={() => setTradeMode('buy')}
                    className={`flex-1 py-2 px-3 rounded-lg font-semibold transition-all duration-300 ${tradeMode === 'buy'
                        ? 'bg-gradient-to-r from-green-400 to-cyan-400 text-black shadow-[0_0_10px_#00FFFF]'
                        : 'bg-black/40 text-gray-400 hover:bg-cyan-400/20'
                      }`}
                  >
                    Buy
                  </button>
                  <button
                    onClick={() => setTradeMode('sell')}
                    className={`flex-1 py-2 px-3 rounded-lg font-semibold transition-all duration-300 ${tradeMode === 'sell'
                        ? 'bg-gradient-to-r from-red-400 to-pink-400 text-white shadow-[0_0_10px_#FF0080]'
                        : 'bg-black/40 text-gray-400 hover:bg-cyan-400/20'
                      }`}
                  >
                    Sell
                  </button>
                </div>

                {/* Slippage Settings */}
                <div className="mb-4">
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-sm text-gray-400">Slippage</label>
                    <button
                      onClick={() => setIsEditingSlippage(!isEditingSlippage)}
                      className={`transition-colors p-1 ${isEditingSlippage
                          ? 'text-white bg-cyan-400/20 rounded'
                          : 'text-cyan-400 hover:text-white'
                        }`}
                      title={isEditingSlippage ? "Exit edit mode" : "Edit slippage values"}
                    >
                      <Edit className="w-3 h-3" />
                    </button>
                  </div>
                  <div className="flex gap-1 mt-1">
                    {slippageOptions.map((value, index) => (
                      <div key={index} className="relative">
                        {isEditingSlippage && editingSlippageIndex === index ? (
                          <div className="flex items-center gap-1">
                            <input
                              type="number"
                              value={editingSlippageValue}
                              onChange={(e) => setEditingSlippageValue(e.target.value)}
                              onKeyDown={(e) => handleKeyPress(e, index)}
                              onBlur={() => handleSaveSlippage(index)}
                              className="w-12 px-2 py-1 text-xs bg-black/60 border border-cyan-400/50 rounded text-white focus:outline-none focus:border-cyan-400 filter-input-no-spinner"
                              placeholder={value.toString()}
                              min="0"
                              max="100"
                              step="0.01"
                              autoFocus
                            />
                            <span className="text-xs text-cyan-400">%</span>
                          </div>
                        ) : (
                          <button
                            onClick={() => {
                              if (isEditingSlippage) {
                                handleEditSlippage(index);
                              } else {
                                setSlippage(value);
                              }
                            }}
                            className={`px-2 py-1 text-xs rounded transition-all duration-300 ${slippage === value
                                ? 'bg-cyan-400 text-black shadow-[0_0_10px_#00FFFF]'
                                : 'bg-black/40 text-cyan-400 hover:bg-cyan-400/20'
                              } ${isEditingSlippage ? 'cursor-pointer hover:bg-cyan-400/30 border border-cyan-400/50' : ''}`}
                          >
                            {value}%
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>



                {/* Buy Section - Only show when tradeMode is 'buy' */}
                {tradeMode === 'buy' && (
                  <div>
                    <div className="h-1" />
                    <div className="space-y-3">
                      <div>
                        <label className="text-sm text-gray-400">Amount (SOL)</label>
                        <input
                          type="number"
                          value={buyAmount}
                          onChange={(e) => setBuyAmount(e.target.value)}
                          className="w-full bg-black/40 border border-cyan-400/30 rounded-lg px-3 py-2 text-white focus:border-cyan-400 focus:shadow-[0_0_10px_#00FFFF] transition-all duration-300 filter-input-no-spinner"
                          placeholder="0.0"
                        />
                        {/* Buy presets: buttons by default; editable after pencil */}
                        <div className="mt-2 flex items-center gap-1 flex-wrap">
                          {!isEditingBuyPresets && buyPresets.map((v, idx) => (
                            <button
                              key={idx}
                              onClick={() => setBuyAmount(String(v))}
                              className={`px-2 py-1 text-xs rounded transition-all border ${Number(buyAmount) === v ? 'bg-cyan-400 text-black border-cyan-400' : 'bg-black/40 text-cyan-400 border-cyan-400/40 hover:bg-cyan-400/20'}`}
                            >
                              {v}
                            </button>
                          ))}
                          {isEditingBuyPresets && buyPresets.map((v, idx) => (
                            <input
                              key={idx}
                              type="number"
                              value={v}
                              onChange={(e) => {
                                const next = [...buyPresets];
                                next[idx] = parseFloat(e.target.value) || 0;
                                setBuyPresets(next);
                              }}
                              className="w-12 px-2 py-1 text-xs rounded bg-black/40 text-cyan-400 border border-cyan-400/40 focus:border-cyan-400 focus:outline-none filter-input-no-spinner"
                            />
                          ))}
                          <button
                            title={isEditingBuyPresets ? 'Save presets' : 'Edit presets'}
                            onClick={() => {
                              if (isEditingBuyPresets) {
                                try { localStorage.setItem('buyPresets', JSON.stringify(buyPresets)); toast.success('Buy presets saved'); } catch { }
                                setIsEditingBuyPresets(false);
                              } else {
                                setIsEditingBuyPresets(true);
                              }
                            }}
                            className="ml-1 px-2 py-1 text-xs rounded bg-black/40 text-cyan-300 border border-cyan-400/30 hover:bg-cyan-400/20"
                          >
                            ✎
                          </button>
                        </div>
                      </div>
                      {/* Replaced 'You'll receive' with dynamic Buy button label */}
                      <button
                        className="w-full bg-gradient-to-r from-green-400 to-cyan-400 text-black py-2 rounded-lg font-semibold hover:from-green-500 hover:to-cyan-500 transition-all duration-300 hover:shadow-[0_0_15px_#00FFFF]"
                        onClick={!wallet ? connectWallet : () => buyToken(parseFloat(buyAmount), slippage, tokenInfo)}
                        disabled={isBuyingToken || (!wallet ? false : !buyAmount)}
                      >
                        {(() => {
                          if (!wallet) return 'Connect Wallet';
                          if (isBuyingToken) return 'Buying...';
                          const symbol = tokenInfo?.symbol || 'TOKEN';
                          const solAmount = parseFloat(buyAmount || '0');
                          if (!solAmount || !tokenInfo) return `Buy ${symbol}`;
                          // Show SOL amount instead of calculated token amount
                          return `Buy ${solAmount} ${symbol}`;
                        })()}
                      </button>
                    </div>
                  </div>
                )}

                {/* Sell Section - Only show when tradeMode is 'sell' */}
                {tradeMode === 'sell' && (
                  <div>
                    <div className="h-1" />
                    <div className="space-y-3">
                      <div>
                        <label className="text-sm text-gray-400">Amount ({tokenInfo?.symbol || 'TOKEN'})</label>
                        <input
                          type="number"
                          value={sellAmount}
                          onChange={(e) => setSellAmount(e.target.value)}
                          className="w-full bg-black/40 border border-cyan-400/30 rounded-lg px-3 py-2 text-white focus:border-cyan-400 focus:shadow-[0_0_10px_#00FFFF] transition-all duration-300"
                          placeholder="0"
                        />
                        {/* Sell presets (percentage of balance): buttons -> edit via pencil */}
                        <div className="mt-2 flex items-center gap-1 flex-wrap">
                          {!isEditingSellPresets && sellPresets.map((p, idx) => (
                            <button
                              key={idx}
                              onClick={() => {
                                const bal = userTokenBalance || tokenInfo?.walletTokenBalance || 0;
                                const amount = Math.floor((bal * p) / 100);
                                setSellAmount(String(amount));
                              }}
                              className={`px-2 py-1 text-xs rounded transition-all border ${Number(sellAmount) === Math.floor(((userTokenBalance || tokenInfo?.walletTokenBalance || 0) * p) / 100) ? 'bg-pink-400 text-black border-pink-400' : 'bg-black/40 text-pink-300 border-pink-400/40 hover:bg-pink-400/20'}`}
                            >
                              {p}%
                            </button>
                          ))}
                          {isEditingSellPresets && sellPresets.map((p, idx) => (
                            <input
                              key={idx}
                              type="number"
                              value={p}
                              onChange={(e) => {
                                const next = [...sellPresets];
                                next[idx] = Math.max(0, Math.min(100, parseFloat(e.target.value) || 0));
                                setSellPresets(next);
                              }}
                              className="w-12 px-2 py-1 text-xs rounded bg-black/40 text-pink-300 border border-pink-400/40 focus:border-pink-400 focus:outline-none"
                            />
                          ))}
                          <button
                            title={isEditingSellPresets ? 'Save presets' : 'Edit presets'}
                            onClick={() => {
                              if (isEditingSellPresets) {
                                try { localStorage.setItem('sellPresets', JSON.stringify(sellPresets)); toast.success('Sell presets saved'); } catch { }
                                setIsEditingSellPresets(false);
                              } else {
                                setIsEditingSellPresets(true);
                              }
                            }}
                            className="ml-1 px-2 py-1 text-xs rounded bg-black/40 text-pink-300 border border-pink-400/30 hover:bg-pink-400/20"
                          >
                            ✎
                          </button>
                        </div>
                      </div>
                      {/* Removed 'You'll receive' field for Sell */}
                      <button
                        className="w-full bg-gradient-to-r from-red-400 to-pink-400 text-white py-2 rounded-lg font-semibold hover:from-red-500 hover:to-pink-500 transition-all duration-300 hover:shadow-[0_0_15px_#FF0080]"
                        onClick={!wallet ? connectWallet : () => sellToken(parseFloat(sellAmount), slippage, tokenInfo)}
                        disabled={isSellingToken || (!wallet ? false : !sellAmount)}
                      >
                        {(() => {
                          if (!wallet) return 'Connect Wallet';
                          if (isSellingToken) return 'Selling...';
                          const symbol = tokenInfo?.symbol || 'TOKEN';
                          const tokenAmount = parseFloat(sellAmount || '0');
                          if (!tokenAmount || !tokenInfo) return `Sell ${symbol}`;
                          // Show compact token amount being sold
                          const n = tokenAmount;
                          let compact;
                          if (n >= 1_000_000_000) compact = `${(n / 1_000_000_000).toFixed(n % 1_000_000_000 === 0 ? 0 : 1)}B`;
                          else if (n >= 1_000_000) compact = `${(n / 1_000_000).toFixed(n % 1_000_000 === 0 ? 0 : 1)}M`;
                          else if (n >= 1_000) compact = `${(n / 1_000).toFixed(n % 1_000 === 0 ? 0 : 1)}K`;
                          else compact = `${Math.floor(n)}`;
                          return `Sell ${compact} ${symbol}`;
                        })()}
                      </button>
                    </div>
                  </div>
                )}


              </div>
            </div>
          </div>

          {/* Bottom Data Panels - Static layout on desktop */}
          <div className={`${isMobile ? '' : 'mt-4 sm:mt-8'}`}>

            {/* Mobile Tab Navigation */}
            {isMobile && (
              <div className="w-full mb-4 flex justify-center">
                <div className="flex space-x-1 bg-black/60 border border-[#232323] rounded-lg p-1 overflow-x-auto">
                  {TRADE_TABS.map(tab => (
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
            )}


            {/* Panels grid - static layout on desktop */}
            {!isMobile ? (
              <div className="grid grid-cols-1 lg:grid-cols-4 gap-4 sm:gap-6">
                {DEFAULT_PANEL_ORDER.map((key) => (
                  <div key={key}>
                    {key === 'trades' && (
                      <div className="bg-black/40 backdrop-blur-md border border-cyan-400/30 rounded-xl p-4 shadow-[0_0_30px_#00FFFF22] h-96 flex flex-col">
                        <div className="flex items-center justify-between mb-4 rounded-lg p-2 transition-colors">
                          <h3 className="text-lg font-bold text-white">Live Trades</h3>
                          <FaBrain className="w-5 h-5 text-cyan-400 animate-pulse" />
                        </div>
                        {tokenInfo.status === 'draft' ? (
                          <div className="text-center text-gray-400 py-8">No data</div>
                        ) : isLoadingTrades ? (
                          <div className="text-center text-gray-400 py-8">
                            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-cyan-400 mx-auto mb-2"></div>
                            Loading trades...
                          </div>
                        ) : liveTrades.length === 0 ? (
                          <div className="text-center text-gray-400 py-8">No recent trades</div>
                        ) : (
                          <div className={`space-y-2 overflow-y-auto ${isMobile ? 'max-h-64' : 'max-h-96'} scrollbar-hide`}>
                            {Array.isArray(liveTrades) ? liveTrades.map((trade, index) => (
                              <div key={trade.id || index} className="flex items-center justify-between p-2 bg-black/40 rounded-lg border border-cyan-400/20 hover:border-cyan-400/50 transition-all duration-300 hover:shadow-[0_0_5px_#00FFFF]">
                                <div className="flex items-center gap-2">
                                  <div className={`w-2 h-2 rounded-full ${trade.type === 'buy' ? 'bg-green-400' : 'bg-red-400'} animate-pulse`}></div>
                                  <span className={`text-sm ${trade.type === 'buy' ? 'text-green-400' : 'text-red-400'}`}>{trade.type === 'buy' ? 'Buy' : 'Sell'}</span>

                                </div>
                                <div className="text-right">
                                  <div className={`text-xs ${trade.type === 'buy' ? 'text-green-400' : 'text-red-400'}`}>${trade.formattedValue}</div>
                                  <div className="text-gray-500 text-xs">{trade.timeAgo}</div>
                                </div>
                              </div>
                            )) : (
                              <div className="text-center text-gray-400 py-8">Invalid trade data</div>
                            )}
                          </div>
                        )}
                      </div>
                    )}
                    {key === 'holders' && (
                      <div className="bg-black/40 backdrop-blur-md border border-cyan-400/30 rounded-xl p-4 shadow-[0_0_30px_#00FFFF22] h-96 flex flex-col">
                        <div className="flex items-center justify-between mb-4 rounded-lg p-2 transition-colors">
                          <h3 className="text-lg font-bold text-white">Holders</h3>
                          <FaMicrochip className="w-5 h-5 text-cyan-400 animate-spin" />
                        </div>
                        <div className="space-y-4">
                          <div className="mt-4">
                            <div className={`space-y-2 overflow-y-auto ${isMobile ? 'max-h-64' : 'max-h-96'} scrollbar-hide`}>
                              {tokenInfo.topHolders && tokenInfo.topHolders.map((holder, index) => (
                                <div key={index} className="flex items-center justify-between p-2 bg-black/40 rounded-lg border border-cyan-400/20 hover:border-cyan-400/50 transition-all duration-300">
                                  <div className="flex items-center gap-2">
                                    <div className="w-6 h-6 bg-cyan-400/20 rounded-full flex items-center justify-center text-xs text-cyan-400 font-bold">{index + 1}</div>
                                    <span className="text-xs text-white font-mono">{holder.address}</span>
                                  </div>
                                  <div className="text-right">
                                    <div className="text-xs text-cyan-400 font-semibold">{holder.percentage}%</div>
                                    <div className="text-xs text-gray-400">{holder.tokens.toLocaleString()}</div>
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>
                        </div>
                      </div>
                    )}
                    {key === 'comments' && (
                      <div className="bg-black/40 backdrop-blur-md border border-cyan-400/30 rounded-xl p-3 shadow-[0_0_30px_#00FFFF22] h-96 flex flex-col">
                        <div className="flex items-center justify-between mb-3 rounded-lg p-2 transition-colors">
                          <h3 className="text-lg font-bold text-white">Comments</h3>
                          <div className="flex items-center gap-2">
                            <FaComments className="w-5 h-5 text-cyan-400 animate-pulse" />
                            <select value={sortBy} onChange={(e) => setSortBy(e.target.value)} className="px-2 py-1 bg-black/40 border border-cyan-400/30 rounded text-xs text-cyan-400 focus:outline-none focus:border-cyan-400">
                              <option value="likeCount">Most Liked</option>
                              <option value="createdAt">Newest</option>
                            </select>
                          </div>
                        </div>
                        {/* Comment Input */}
                        <div className="mb-3">
                          <div className="flex flex-col gap-2">
                            <input type="text" value={newComment} onChange={(e) => setNewComment(e.target.value)} placeholder={wallet ? "Share your thoughts..." : "Connect wallet to comment"} className="w-full bg-black/40 border border-cyan-400/30 rounded-lg px-3 py-2 text-white placeholder-gray-400 focus:outline-none focus:border-cyan-400/60 transition-all duration-300" disabled={!wallet} />
                            <button onClick={submitComment} disabled={!wallet || !newComment.trim() || submittingComment} className="w-full px-3 py-2 bg-gradient-to-r from-cyan-400 to-blue-500 text-black font-semibold rounded-lg hover:from-cyan-500 hover:to-blue-600 transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed text-sm">{submittingComment ? 'Posting...' : 'Post'}</button>
                          </div>
                        </div>
                        {/* Comments List */}
                        <div className={`space-y-3 overflow-y-auto scrollbar-hide ${isMobile ? 'max-h-64' : 'max-h-96'}`}>
                          {loadingComments ? (
                            <div className="text-center text-gray-400 py-2"><LoadingSpinner size="sm" /></div>
                          ) : !Array.isArray(comments) || comments.length === 0 ? (
                            <div className="text-center text-gray-400 py-2"><FaComments className="w-6 h-6 mx-auto mb-1 opacity-50" /><p className="text-xs">No comments yet</p></div>
                          ) : (
                            (Array.isArray(comments) ? comments : []).map((comment) => (
                              <div key={comment._id} className="py-2 border-b border-cyan-400/10 last:border-b-0">
                                <div className="flex items-start gap-2">
                                  <div className="w-6 h-6 bg-cyan-400/20 rounded-full flex items-center justify-center text-xs flex-shrink-0">{comment.userDisplayName ? comment.userDisplayName.charAt(0).toUpperCase() : 'U'}</div>
                                  <div className="flex-1 min-w-0">
                                    <div className="flex items-center gap-2 mb-1">
                                      <span className="text-xs font-semibold text-white">{comment.userDisplayName || `${comment.userAddress.slice(0, 6)}...${comment.userAddress.slice(-4)}`}</span>
                                      <div className="flex items-center gap-1 text-xs text-gray-400"><FaClock className="w-2 h-2" /><span>{formatRelativeTime(comment.createdAt)}</span></div>
                                    </div>
                                    <p className="text-xs text-gray-300 leading-relaxed mb-2">{comment.content}</p>

                                    {/* Action Buttons */}
                                    <div className="flex items-center gap-4">
                                      {/* Like Button */}
                                      <button
                                        onClick={() => likeComment(comment._id)}
                                        className={`flex items-center gap-1 text-xs transition-colors ${comment.hasLiked
                                            ? 'text-red-400 hover:text-red-300'
                                            : 'text-gray-400 hover:text-red-400'
                                          }`}
                                      >
                                        <Heart
                                          size={12}
                                          className={comment.hasLiked ? 'fill-current' : ''}
                                        />
                                        <span>{comment.likeCount || 0}</span>
                                      </button>

                                      {/* Reply Button */}
                                      <button
                                        onClick={() => setReplyingTo(replyingTo === comment._id ? null : comment._id)}
                                        className="flex items-center gap-1 text-xs text-gray-400 hover:text-cyan-400 transition-colors"
                                      >
                                        <MessageCircle size={12} />
                                        <span>Reply</span>
                                      </button>

                                      {/* Delete Button */}
                                      {isCommentAuthor(comment) && (
                                        <button
                                          onClick={() => deleteComment(comment._id)}
                                          className="flex items-center gap-1 text-xs text-gray-400 hover:text-red-400 transition-colors"
                                        >
                                          <Trash2 size={12} />
                                          <span>Delete</span>
                                        </button>
                                      )}
                                    </div>

                                    {/* Reply Form */}
                                    {replyingTo === comment._id && (
                                      <div className="mt-2 space-y-2">
                                        <input
                                          type="text"
                                          value={replyContent}
                                          onChange={(e) => setReplyContent(e.target.value)}
                                          placeholder="Write a reply..."
                                          className="w-full px-2 py-1 bg-black/40 border border-cyan-400/30 rounded text-xs text-white placeholder-gray-400 focus:outline-none focus:border-cyan-400 resize-none"
                                        />
                                        <div className="flex items-center gap-2">
                                          <button
                                            onClick={() => submitReply(comment._id)}
                                            disabled={!replyContent.trim() || submittingReply}
                                            className="px-2 py-1 bg-gradient-to-r from-cyan-400 to-blue-500 text-black font-semibold rounded text-xs transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                                          >
                                            {submittingReply ? 'Posting...' : 'Reply'}
                                          </button>
                                          <button
                                            onClick={() => {
                                              setReplyingTo(null);
                                              setReplyContent('');
                                            }}
                                            className="px-2 py-1 text-gray-400 hover:text-white text-xs transition-colors"
                                          >
                                            Cancel
                                          </button>
                                        </div>
                                      </div>
                                    )}

                                    {/* Replies */}
                                    {Array.isArray(comment.replies) && comment.replies.length > 0 && (
                                      <div className="mt-2 space-y-2">
                                        {(Array.isArray(comment.replies) ? comment.replies : []).map((reply) => (
                                          <div key={reply._id} className="ml-4 py-1 border-l border-cyan-400/20 pl-2">
                                            <div className="flex items-start gap-2">
                                              <div className="w-4 h-4 bg-cyan-400/20 rounded-full flex items-center justify-center text-xs flex-shrink-0">
                                                {reply.userDisplayName ? reply.userDisplayName.charAt(0).toUpperCase() : 'U'}
                                              </div>
                                              <div className="flex-1 min-w-0">
                                                <div className="flex items-center gap-2 mb-1">
                                                  <span className="text-xs font-semibold text-white">{reply.userDisplayName || `${reply.userAddress.slice(0, 6)}...${reply.userAddress.slice(-4)}`}</span>
                                                  <div className="flex items-center gap-1 text-xs text-gray-400">
                                                    <FaClock className="w-2 h-2" />
                                                    <span>{formatRelativeTime(reply.createdAt)}</span>
                                                  </div>
                                                </div>
                                                <p className="text-xs text-gray-300 leading-relaxed">{reply.content}</p>
                                              </div>
                                            </div>
                                          </div>
                                        ))}
                                      </div>
                                    )}
                                  </div>
                                </div>
                              </div>
                            ))
                          )}
                        </div>
                      </div>
                    )}
                    {key === 'info' && (
                      <div className="bg-black/40 backdrop-blur-md border border-cyan-400/30 rounded-xl p-4 shadow-[0_0_30px_#00FFFF22] h-96 flex flex-col">
                        <div className="flex items-center justify-between mb-4 rounded-lg p-2 transition-colors">
                          <h3 className="text-lg font-bold text-white">Info</h3>
                          <FaSatellite className="w-5 h-5 text-cyan-400 animate-spin" />
                        </div>
                        <div className={`space-y-3 ${isMobile ? 'max-h-64' : 'max-h-96'} overflow-y-auto pr-2 scrollbar-hide`}>

                          <div className="flex items-center justify-between p-3 bg-black/40 rounded-lg border border-cyan-400/20">
                            <div className="flex items-center gap-2">
                              <div className="w-3 h-3 rounded-full bg-cyan-400 animate-pulse"></div>
                              <span className="text-white text-sm">Contract Address</span>
                            </div>
                            <div className="flex items-center gap-2">
                              <button
                                onClick={() => {
                                  const address = tokenInfo.status === 'draft' ? tokenInfo.placeholderTokenAddress : tokenInfo.address;
                                  if (address) {
                                    navigator.clipboard.writeText(address);
                                    toast.success('Token address copied!');
                                  }
                                }}
                                className="text-xs text-cyan-400 font-mono hover:text-white transition-colors cursor-pointer"
                                title="Click to copy full address"
                              >
                                {(() => {
                                  // For draft tokens, the address is stored in the 'address' field
                                  // placeholderTokenAddress is optional and might be empty
                                  const address = tokenInfo.status === 'draft' ? tokenInfo.address : tokenInfo.address;
                                  return address ? `${address.slice(0, 6)}...${address.slice(-6)}` : 'N/A';
                                })()}
                              </button>
                            </div>
                          </div>
                          <div className="flex items-center justify-between p-3 bg-black/40 rounded-lg border border-purple-400/20">
                            <div className="flex items-center gap-2">
                              <div className="w-3 h-3 rounded-full bg-purple-400 animate-pulse"></div>
                              <span className="text-white text-sm">Total Supply</span>
                            </div>
                            <span className="text-xs text-purple-400">{tokenInfo.totalSupply ? tokenInfo.totalSupply.toLocaleString() : '1,000,000,000'}</span>
                          </div>
                          <div className="flex items-center justify-between p-3 bg-black/40 rounded-lg border border-pink-400/20">
                            <div className="flex items-center gap-2">
                              <div className="w-3 h-3 rounded-full bg-pink-400 animate-pulse"></div>
                              <span className="text-white text-sm">Available for Sale</span>
                            </div>
                            <span className="text-xs text-pink-400">{tokenInfo.bondingCurveTokensRemaining ? Math.round(tokenInfo.bondingCurveTokensRemaining / 1_000_000).toLocaleString() : '800,000,000'}</span>
                          </div>

                          {tokenInfo.description && (
                            <div className="flex items-center justify-between p-3 bg-black/40 rounded-lg border border-blue-400/20">
                              <div className="flex items-center gap-2">
                                <div className="w-3 h-3 rounded-full bg-blue-400 animate-pulse"></div>
                                <span className="text-white text-sm">Description</span>
                              </div>
                              <span className="text-xs text-blue-400">"{tokenInfo.description}"</span>
                            </div>
                          )}
                          <div className="flex items-center justify-between p-3 bg-black/40 rounded-lg border border-yellow-400/20">
                            <div className="flex items-center gap-2">
                              <div className="w-3 h-3 rounded-full bg-yellow-400 animate-pulse"></div>
                              <span className="text-white text-sm">Creator</span>
                            </div>
                            <span className="text-xs text-yellow-400">{tokenInfo.creatorName || 'Anonymous'}</span>
                          </div>
                          <div className="flex items-center justify-between p-3 bg-black/40 rounded-lg border border-indigo-400/20">
                            <div className="flex items-center gap-2">
                              <div className="w-3 h-3 rounded-full bg-indigo-400 animate-pulse"></div>
                              <span className="text-white text-sm">Created</span>
                            </div>
                            <span className="text-xs text-indigo-400">{tokenInfo.createdAt ? new Date(tokenInfo.createdAt).toLocaleDateString() : 'N/A'}</span>
                          </div>


                          <div className="flex items-center justify-between p-3 bg-black/40 rounded-lg border border-cyan-400/20">
                            <div className="flex items-center gap-2">
                              <div className="w-3 h-3 rounded-full bg-cyan-400 animate-pulse"></div>
                              <span className="text-white text-sm">Dev Wallet</span>
                            </div>
                            <div className="flex items-center gap-2">
                              <span className="text-xs text-cyan-400 font-mono">{devWallet ? `${devWallet.slice(0, 6)}...${devWallet.slice(-6)}` : 'N/A'}</span>
                              <button className="text-xs text-cyan-400 hover:text-white transition-colors" onClick={() => { if (devWallet) { navigator.clipboard.writeText(devWallet) } }} title="Copy wallet address">
                                <FaCopy size={12} />
                              </button>
                            </div>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <>
                {/* Live Trades */}
                <div className={`bg-black/40 backdrop-blur-md border border-cyan-400/30 rounded-xl p-4 shadow-[0_0_30px_#00FFFF22] ${isMobile && activeTab !== 'trades' ? 'hidden' : ''} ${isMobile ? 'h-75' : 'h-96'} flex flex-col`}>
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-lg font-bold text-white">Live Trades</h3>
                    <FaBrain className="w-5 h-5 text-cyan-400 animate-pulse" />
                  </div>

                  {tokenInfo.status === 'draft' ? (
                    <div className="text-center text-gray-400 py-8">
                      No data
                    </div>
                  ) : isLoadingTrades ? (
                    <div className="text-center text-gray-400 py-8">
                      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-cyan-400 mx-auto mb-2"></div>
                      Loading trades...
                    </div>
                  ) : liveTrades.length === 0 ? (
                    <div className="text-center text-gray-400 py-8">
                      No recent trades
                    </div>
                  ) : (
                    <div className={`space-y-2 overflow-y-auto ${isMobile ? 'max-h-64' : 'max-h-96'} scrollbar-hide`}>
                      {Array.isArray(liveTrades) ? liveTrades.map((trade, index) => (
                        <div key={trade.id || index} className="flex items-center justify-between p-2 bg-black/40 rounded-lg border border-cyan-400/20 hover:border-cyan-400/50 transition-all duration-300 hover:shadow-[0_0_5px_#00FFFF]">
                          <div className="flex items-center gap-2">
                            <div className={`w-2 h-2 rounded-full ${trade.type === 'buy' ? 'bg-green-400' : 'bg-red-400'} animate-pulse`}></div>
                            <span className={`text-sm ${trade.type === 'buy' ? 'text-green-400' : 'text-red-400'}`}>
                              {trade.type === 'buy' ? 'Buy' : 'Sell'}
                            </span>

                          </div>
                          <div className="text-right">
                            <div className={`text-xs ${trade.type === 'buy' ? 'text-green-400' : 'text-red-400'}`}>
                              ${trade.formattedValue}
                            </div>
                            <div className="text-gray-500 text-xs">
                              {trade.timeAgo}
                            </div>
                          </div>
                        </div>
                      )) : (
                        <div className="text-center text-gray-400 py-8">
                          Invalid trade data
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* Holders - styled like Trade4 */}
                <div className={`bg-black/40 backdrop-blur-md border border-cyan-400/30 rounded-xl p-4 shadow-[0_0_30px_#00FFFF22] ${isMobile && activeTab !== 'holders' ? 'hidden' : ''} ${isMobile ? 'h-75' : 'h-96'} flex flex-col`}>
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-lg font-bold text-white">Holders</h3>
                    <FaMicrochip className="w-5 h-5 text-cyan-400 animate-spin" />
                  </div>
                  <div className="space-y-4">
                    {/* Holders list only */}
                    {/* Top 10 Holders List */}
                    <div className="mt-4">
                      <div className={`space-y-2 overflow-y-auto ${isMobile ? 'max-h-64' : 'max-h-96'} scrollbar-hide`}>
                        {tokenInfo.topHolders && tokenInfo.topHolders.map((holder, index) => (
                          <div key={index} className="flex items-center justify-between p-2 bg-black/40 rounded-lg border border-cyan-400/20 hover:border-cyan-400/50 transition-all duration-300">
                            <div className="flex items-center gap-2">
                              <div className="w-6 h-6 bg-cyan-400/20 rounded-full flex items-center justify-center text-xs text-cyan-400 font-bold">{index + 1}</div>
                              <span className="text-xs text-white font-mono">{holder.address}</span>
                            </div>
                            <div className="text-right">
                              <div className="text-xs text-cyan-400 font-semibold">{holder.percentage}%</div>
                              <div className="text-xs text-gray-400">{holder.tokens.toLocaleString()}</div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>



                {/* Comments - Mobile */}
                <div className={`bg-black/40 backdrop-blur-md border border-cyan-400/30 rounded-xl p-4 shadow-[0_0_30px_#00FFFF22] ${isMobile && activeTab !== 'comments' ? 'hidden' : ''} ${isMobile ? 'h-75' : 'h-96'} flex flex-col`}>
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-lg font-bold text-white">Comments</h3>
                    <div className="flex items-center gap-2">
                      <FaComments className="w-5 h-5 text-cyan-400 animate-pulse" />
                      <select value={sortBy} onChange={(e) => setSortBy(e.target.value)} className="px-2 py-1 bg-black/40 border border-cyan-400/30 rounded text-xs text-cyan-400 focus:outline-none focus:border-cyan-400">
                        <option value="likeCount">Most Liked</option>
                        <option value="createdAt">Newest</option>
                      </select>
                    </div>
                  </div>

                  {/* Comment Input */}
                  <div className="mb-3">
                    <div className="flex flex-col gap-2">
                      <input
                        type="text"
                        value={newComment}
                        onChange={(e) => setNewComment(e.target.value)}
                        placeholder={wallet ? "Share your thoughts..." : "Connect wallet to comment"}
                        className="w-full bg-black/40 border border-cyan-400/30 rounded-lg px-3 py-2 text-white placeholder-gray-400 focus:outline-none focus:border-cyan-400/60 transition-all duration-300"
                        disabled={!wallet}
                      />
                      <button
                        onClick={submitComment}
                        disabled={!wallet || !newComment.trim() || submittingComment}
                        className="w-full px-3 py-2 bg-gradient-to-r from-cyan-400 to-blue-500 text-black font-semibold rounded-lg hover:from-cyan-500 hover:to-blue-600 transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed text-sm"
                      >
                        {submittingComment ? 'Posting...' : 'Post'}
                      </button>
                    </div>
                  </div>

                  {/* Comments List */}
                  <div className={`space-y-3 overflow-y-auto scrollbar-hide ${isMobile ? 'max-h-64' : 'max-h-96'}`}>
                    {loadingComments ? (
                      <div className="text-center text-gray-400 py-2">
                        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-cyan-400 mx-auto mb-2"></div>
                        Loading comments...
                      </div>
                    ) : !Array.isArray(comments) || comments.length === 0 ? (
                      <div className="text-center text-gray-400 py-2">
                        <FaComments className="w-6 h-6 mx-auto mb-1 opacity-50" />
                        <p className="text-xs">No comments yet</p>
                      </div>
                    ) : (
                      (Array.isArray(comments) ? comments : []).map((comment) => (
                        <div key={comment._id} className="py-2 border-b border-cyan-400/10 last:border-b-0">
                          <div className="flex items-start gap-2">
                            <div className="w-6 h-6 bg-cyan-400/20 rounded-full flex items-center justify-center text-xs flex-shrink-0">
                              {comment.userDisplayName ? comment.userDisplayName.charAt(0).toUpperCase() : 'U'}
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2 mb-1">
                                <span className="text-xs font-semibold text-white">
                                  {comment.userDisplayName || `${comment.userAddress.slice(0, 6)}...${comment.userAddress.slice(-4)}`}
                                </span>
                                <div className="flex items-center gap-1 text-xs text-gray-400">
                                  <FaClock className="w-2 h-2" />
                                  <span>{formatRelativeTime(comment.createdAt)}</span>
                                </div>
                              </div>
                              <p className="text-xs text-gray-300 leading-relaxed mb-2">{comment.content}</p>

                              {/* Action Buttons */}
                              <div className="flex items-center gap-4">
                                {/* Like Button */}
                                <button
                                  onClick={() => likeComment(comment._id)}
                                  className="flex items-center gap-1 text-xs text-gray-400 hover:text-cyan-400 transition-colors"
                                >
                                  <Heart size={12} className={comment.hasLiked ? 'text-red-400 fill-current' : ''} />
                                  <span>{comment.likeCount || 0}</span>
                                </button>

                                {/* Reply Button */}
                                <button
                                  onClick={() => setReplyingTo(comment._id)}
                                  className="flex items-center gap-1 text-xs text-gray-400 hover:text-cyan-400 transition-colors"
                                >
                                  <MessageCircle size={12} />
                                  <span>Reply</span>
                                </button>
                              </div>

                              {/* Reply Form */}
                              {replyingTo === comment._id && (
                                <div className="mt-2 p-2 bg-black/20 rounded border border-cyan-400/20">
                                  <input
                                    type="text"
                                    value={replyContent}
                                    onChange={(e) => setReplyContent(e.target.value)}
                                    placeholder="Write a reply..."
                                    className="w-full px-2 py-1 bg-black/40 border border-cyan-400/30 rounded text-xs text-white placeholder-gray-400 focus:outline-none focus:border-cyan-400"
                                  />
                                  <div className="flex gap-2 mt-2">
                                    <button
                                      onClick={() => submitReply(comment._id)}
                                      disabled={!replyContent.trim() || submittingReply}
                                      className="px-3 py-1 bg-cyan-400 text-black text-xs rounded hover:bg-cyan-500 disabled:opacity-50"
                                    >
                                      {submittingReply ? 'Posting...' : 'Reply'}
                                    </button>
                                    <button
                                      onClick={() => {
                                        setReplyingTo(null);
                                        setReplyContent('');
                                      }}
                                      className="px-3 py-1 bg-gray-600 text-white text-xs rounded hover:bg-gray-700"
                                    >
                                      Cancel
                                    </button>
                                  </div>
                                </div>
                              )}

                              {/* Replies */}
                              {comment.replies && comment.replies.length > 0 && (
                                <div className="mt-2 space-y-2 pl-4 border-l border-cyan-400/20">
                                  {comment.replies.map((reply) => (
                                    <div key={reply._id} className="py-1">
                                      <div className="flex items-start gap-2">
                                        <div className="w-4 h-4 bg-cyan-400/20 rounded-full flex items-center justify-center text-xs flex-shrink-0">
                                          {reply.userDisplayName ? reply.userDisplayName.charAt(0).toUpperCase() : 'U'}
                                        </div>
                                        <div className="flex-1 min-w-0">
                                          <div className="flex items-center gap-2 mb-1">
                                            <span className="text-xs font-semibold text-white">
                                              {reply.userDisplayName || `${reply.userAddress.slice(0, 6)}...${reply.userAddress.slice(-4)}`}
                                            </span>
                                            <div className="flex items-center gap-1 text-xs text-gray-400">
                                              <FaClock className="w-2 h-2" />
                                              <span>{formatRelativeTime(reply.createdAt)}</span>
                                            </div>
                                          </div>
                                          <p className="text-xs text-gray-300 leading-relaxed">{reply.content}</p>
                                        </div>
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              )}
                            </div>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>

                {/* Info (includes compact Details on mobile) */}
                <div className={`bg-black/40 backdrop-blur-md border border-cyan-400/30 rounded-xl p-4 shadow-[0_0_30px_#00FFFF22] ${isMobile && activeTab !== 'info' ? 'hidden' : ''} ${isMobile ? 'h-75' : 'h-96'} flex flex-col`}>
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-lg font-bold text-white">Info</h3>
                    <FaSatellite className="w-5 h-5 text-cyan-400 animate-spin" />
                  </div>
                  {/* Compact Token Info card on mobile at top */}
                  {isMobile && (
                    <div className="mb-3">
                      {renderTokenInfoCard()}
                    </div>
                  )}
                  <div className={`space-y-3 ${isMobile ? 'max-h-64' : 'max-h-96'} overflow-y-auto pr-2 scrollbar-hide`}>
                    {/* Launch Details for Draft Tokens */}
                    {tokenInfo.status === 'draft' && (
                      <>
                        <div className="flex items-center justify-between p-3 bg-black/40 rounded-lg border border-cyan-400/20">
                          <div className="flex items-center gap-2">
                            <div className="w-3 h-3 rounded-full bg-cyan-400 animate-pulse"></div>
                            <span className="text-white text-sm">Contract Address</span>
                          </div>
                          <button
                            onClick={() => {
                              // For draft tokens, use the address field which contains the placeholder address
                              const address = tokenInfo.address;
                              if (address) {
                                navigator.clipboard.writeText(address);
                                toast.success('Token address copied!');
                              }
                            }}
                            className="text-xs text-cyan-400 font-mono hover:text-white transition-colors cursor-pointer"
                            title="Click to copy full address"
                          >
                            {tokenInfo.address ? `${tokenInfo.address.slice(0, 6)}...${tokenInfo.address.slice(-6)}` : 'N/A'}
                          </button>
                        </div>

                        <div className="flex items-center justify-between p-3 bg-black/40 rounded-lg border border-purple-400/20">
                          <div className="flex items-center gap-2">
                            <div className="w-3 h-3 rounded-full bg-purple-400 animate-pulse"></div>
                            <span className="text-white text-sm">Total Supply</span>
                          </div>
                          <span className="text-xs text-purple-400">{tokenInfo.totalSupply ? tokenInfo.totalSupply.toLocaleString() : '1,000,000,000'}</span>
                        </div>

                        <div className="flex items-center justify-between p-3 bg-black/40 rounded-lg border border-pink-400/20">
                          <div className="flex items-center gap-2">
                            <div className="w-3 h-3 rounded-full bg-pink-400 animate-pulse"></div>
                            <span className="text-white text-sm">Available for Sale</span>
                          </div>
                          <span className="text-xs text-pink-400">793,100,000</span>
                        </div>

                        {tokenInfo.description && (
                          <div className="flex items-center justify-between p-3 bg-black/40 rounded-lg border border-blue-400/20">
                            <div className="flex items-center gap-2">
                              <div className="w-3 h-3 rounded-full bg-blue-400 animate-pulse"></div>
                              <span className="text-white text-sm">Description</span>
                            </div>
                            <span className="text-xs text-blue-400">"{tokenInfo.description}"</span>
                          </div>
                        )}

                        <div className="flex items-center justify-between p-3 bg-black/40 rounded-lg border border-yellow-400/20">
                          <div className="flex items-center gap-2">
                            <div className="w-3 h-3 rounded-full bg-yellow-400 animate-pulse"></div>
                            <span className="text-white text-sm">Creator</span>
                          </div>
                          <span className="text-xs text-yellow-400">{tokenInfo.creatorName || 'Anonymous'}</span>
                        </div>

                        <div className="flex items-center justify-between p-3 bg-black/40 rounded-lg border border-indigo-400/20">
                          <div className="flex items-center gap-2">
                            <div className="w-3 h-3 rounded-full bg-indigo-400 animate-pulse"></div>
                            <span className="text-white text-sm">Created</span>
                          </div>
                          <span className="text-xs text-indigo-400">{tokenInfo.createdAt ? new Date(tokenInfo.createdAt).toLocaleDateString() : 'N/A'}</span>
                        </div>
                      </>
                    )}

                    {/* Regular Token Info */}
                    <div className="flex items-center justify-between p-3 bg-black/40 rounded-lg border border-cyan-400/20">
                      <div className="flex items-center gap-2">
                        <div className="w-3 h-3 rounded-full bg-cyan-400 animate-pulse"></div>
                        <span className="text-white text-sm">Contract Address</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => {
                            // For all tokens, use the address field
                            const address = tokenInfo.address;
                            if (address) {
                              navigator.clipboard.writeText(address);
                              toast.success('Token address copied!');
                            }
                          }}
                          className="text-xs text-cyan-400 font-mono hover:text-white transition-colors cursor-pointer"
                          title="Click to copy full address"
                        >
                          {tokenInfo.address ? `${tokenInfo.address.slice(0, 6)}...${tokenInfo.address.slice(-6)}` : 'N/A'}
                        </button>
                        {/* Contract row actions intentionally minimal on Info */}
                      </div>
                    </div>

                    <div className="flex items-center justify-between p-3 bg-black/40 rounded-lg border border-purple-400/20">
                      <div className="flex items-center gap-2">
                        <div className="w-3 h-3 rounded-full bg-purple-400 animate-pulse"></div>
                        <span className="text-white text-sm">Total Supply</span>
                      </div>
                      <span className="text-xs text-purple-400">{tokenInfo.totalSupply ? tokenInfo.totalSupply.toLocaleString() : '1,000,000,000'}</span>
                    </div>

                    <div className="flex items-center justify-between p-3 bg-black/40 rounded-lg border border-pink-400/20">
                      <div className="flex items-center gap-2">
                        <div className="w-3 h-3 rounded-full bg-pink-400 animate-pulse"></div>
                        <span className="text-white text-sm">Available for Sale</span>
                      </div>
                      <span className="text-xs text-pink-400">{tokenInfo.bondingCurveTokensRemaining ? Math.round(tokenInfo.bondingCurveTokensRemaining / 1_000_000).toLocaleString() : '800,000,000'}</span>
                    </div>



                    {tokenInfo.description && (
                      <div className="flex items-center justify-between p-3 bg-black/40 rounded-lg border border-blue-400/20">
                        <div className="flex items-center gap-2">
                          <div className="w-3 h-3 rounded-full bg-blue-400 animate-pulse"></div>
                          <span className="text-white text-sm">Description</span>
                        </div>
                        <span className="text-xs text-blue-400">"{tokenInfo.description}"</span>
                      </div>
                    )}

                    <div className="flex items-center justify-between p-3 bg-black/40 rounded-lg border border-yellow-400/20">
                      <div className="flex items-center gap-2">
                        <div className="w-3 h-3 rounded-full bg-yellow-400 animate-pulse"></div>
                        <span className="text-white text-sm">Creator</span>
                      </div>
                      <span className="text-xs text-yellow-400">{tokenInfo.creatorName || 'Anonymous'}</span>
                    </div>

                    <div className="flex items-center justify-between p-3 bg-black/40 rounded-lg border border-indigo-400/20">
                      <div className="flex items-center gap-2">
                        <div className="w-3 h-3 rounded-full bg-indigo-400 animate-pulse"></div>
                        <span className="text-white text-sm">Created</span>
                      </div>
                      <span className="text-xs text-indigo-400">{tokenInfo.createdAt ? new Date(tokenInfo.createdAt).toLocaleDateString() : 'N/A'}</span>
                    </div>











                    {/* Dev Wallet Address */}
                    <div className="flex items-center justify-between p-3 bg-black/40 rounded-lg border border-cyan-400/20">
                      <div className="flex items-center gap-2">
                        <div className="w-3 h-3 rounded-full bg-cyan-400 animate-pulse"></div>
                        <span className="text-white text-sm">Dev Wallet</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs text-cyan-400 font-mono">{devWallet ? `${devWallet.slice(0, 6)}...${devWallet.slice(-6)}` : 'N/A'}</span>
                        <button
                          className="text-xs text-cyan-400 hover:text-white transition-colors"
                          onClick={() => { if (devWallet) { navigator.clipboard.writeText(devWallet) } }}
                          title="Copy wallet address"
                        >
                          <FaCopy size={12} />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </>
            )}


            {/* Trade Box */}
            <div className={`bg-black/40 backdrop-blur-md border border-cyan-400/30 rounded-xl p-4 shadow-[0_0_30px_#00FFFF22] ${!isMobile ? 'hidden' : (activeTab !== 'tradebox' ? 'hidden' : '')}`}>
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <h3 className="text-lg font-bold text-white">Trade Box</h3>
                </div>
                <FaAtom className="w-5 h-5 text-cyan-400 animate-spin" />
              </div>

              {/* Buy/Sell Mode Selector */}
              <div className="flex gap-1 mb-4">
                <button
                  onClick={() => setTradeMode('buy')}
                  className={`flex-1 py-2 px-3 rounded-lg font-semibold transition-all duration-300 ${tradeMode === 'buy'
                      ? 'bg-gradient-to-r from-green-400 to-cyan-400 text-black shadow-[0_0_10px_#00FFFF]'
                      : 'bg-black/40 text-gray-400 hover:bg-cyan-400/20'
                    }`}
                >
                  Buy
                </button>
                <button
                  onClick={() => setTradeMode('sell')}
                  className={`flex-1 py-2 px-3 rounded-lg font-semibold transition-all duration-300 ${tradeMode === 'sell'
                      ? 'bg-gradient-to-r from-red-400 to-pink-400 text-white shadow-[0_0_10px_#FF0080]'
                      : 'bg-black/40 text-gray-400 hover:bg-cyan-400/20'
                    }`}
                >
                  Sell
                </button>
              </div>

              {/* Slippage Settings */}
              <div className="mb-4">
                <div className="flex items-center justify-between mb-1">
                  <label className="text-sm text-gray-400">Slippage</label>
                  <button
                    onClick={() => setIsEditingSlippage(!isEditingSlippage)}
                    className={`transition-colors p-1 ${isEditingSlippage
                        ? 'text-white bg-cyan-400/20 rounded'
                        : 'text-cyan-400 hover:text-white'
                      }`}
                    title={isEditingSlippage ? "Exit edit mode" : "Edit slippage values"}
                  >
                    <Edit className="w-3 h-3" />
                  </button>
                </div>
                <div className="flex gap-1 mt-1">
                  {slippageOptions.map((value, index) => (
                    <div key={index} className="relative">
                      {isEditingSlippage && editingSlippageIndex === index ? (
                        <div className="flex items-center gap-1">
                          <input
                            type="number"
                            value={editingSlippageValue}
                            onChange={(e) => setEditingSlippageValue(e.target.value)}
                            onKeyDown={(e) => handleKeyPress(e, index)}
                            onBlur={() => handleSaveSlippage(index)}
                            className="w-12 px-2 py-1 text-xs bg-black/60 border border-cyan-400/50 rounded text-white focus:outline-none focus:border-cyan-400 filter-input-no-spinner"
                            placeholder={value.toString()}
                            min="0"
                            max="100"
                            step="0.01"
                            autoFocus
                          />
                          <span className="text-xs text-cyan-400">%</span>
                        </div>
                      ) : (
                        <button
                          onClick={() => {
                            if (isEditingSlippage) {
                              handleEditSlippage(index);
                            } else {
                              setSlippage(value);
                            }
                          }}
                          className={`px-2 py-1 text-xs rounded transition-all duration-300 ${slippage === value
                              ? 'bg-cyan-400 text-black shadow-[0_0_10px_#00FFFF]'
                              : 'bg-black/40 text-cyan-400 hover:bg-cyan-400/20'
                            } ${isEditingSlippage ? 'cursor-pointer hover:bg-cyan-400/30 border border-cyan-400/50' : ''}`}
                        >
                          {value}%
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {/* Progress bar removed here; shown in compact Token Info */}


              {/* Buy Section - Only show when tradeMode is 'buy' */}
              {tradeMode === 'buy' && (
                <div>
                  <div className="h-1" />
                  <div className="space-y-3">
                    <div>
                      <label className="text-sm text-gray-400">Amount (SOL)</label>
                      <input
                        type="number"
                        value={buyAmount}
                        onChange={(e) => setBuyAmount(e.target.value)}
                        className="w-full bg-black/40 border border-cyan-400/30 rounded-lg px-3 py-2 text-white focus:border-cyan-400 focus:shadow-[0_0_10px_#00FFFF] transition-all duration-300 filter-input-no-spinner"
                        placeholder="0.0"
                      />
                      {/* Buy presets: buttons by default; editable after pencil */}
                      <div className="mt-2 flex items-center gap-1 flex-wrap">
                        {!isEditingBuyPresets && buyPresets.map((v, idx) => (
                          <button
                            key={idx}
                            onClick={() => setBuyAmount(String(v))}
                            className={`px-2 py-1 text-xs rounded transition-all border ${Number(buyAmount) === v ? 'bg-cyan-400 text-black border-cyan-400' : 'bg-black/40 text-cyan-400 border-cyan-400/40 hover:bg-cyan-400/20'}`}
                          >
                            {v}
                          </button>
                        ))}
                        {isEditingBuyPresets && buyPresets.map((v, idx) => (
                          <input
                            key={idx}
                            type="number"
                            value={v}
                            onChange={(e) => {
                              const next = [...buyPresets];
                              next[idx] = parseFloat(e.target.value) || 0;
                              setBuyPresets(next);
                            }}
                            className="w-12 px-2 py-1 text-xs rounded bg-black/40 text-cyan-400 border border-cyan-400/40 focus:border-cyan-400 focus:outline-none filter-input-no-spinner"
                          />
                        ))}
                        <button
                          title={isEditingBuyPresets ? 'Save presets' : 'Edit presets'}
                          onClick={() => {
                            if (isEditingBuyPresets) {
                              try { localStorage.setItem('buyPresets', JSON.stringify(buyPresets)); toast.success('Buy presets saved'); } catch { }
                              setIsEditingBuyPresets(false);
                            } else {
                              setIsEditingBuyPresets(true);
                            }
                          }}
                          className="ml-1 px-2 py-1 text-xs rounded bg-black/40 text-cyan-300 border border-cyan-400/30 hover:bg-cyan-400/20"
                        >
                          ✎
                        </button>
                      </div>
                    </div>
                    {/* Replaced with dynamic Buy button label */}
                    <button
                      className="w-full bg-gradient-to-r from-green-400 to-cyan-400 text-black py-2 rounded-lg font-semibold hover:from-green-500 hover:to-cyan-500 transition-all duration-300 hover:shadow-[0_0_15px_#00FFFF]"
                      onClick={!wallet ? connectWallet : () => buyToken(parseFloat(buyAmount), slippage, tokenInfo)}
                      disabled={isBuyingToken || (!wallet ? false : !buyAmount)}
                    >
                      {(() => {
                        if (!wallet) return 'Connect Wallet';
                        if (isBuyingToken) return 'Buying...';
                        const symbol = tokenInfo?.symbol || 'TOKEN';
                        const solAmount = parseFloat(buyAmount || '0');
                        if (!solAmount || !tokenInfo) return `Buy ${symbol}`;
                        // Show SOL amount instead of calculated token amount
                        return `Buy ${solAmount} ${symbol}`;
                      })()}
                    </button>
                  </div>
                </div>
              )}

              {/* Sell Section - Only show when tradeMode is 'sell' */}
              {tradeMode === 'sell' && (
                <div>
                  <div className="h-1" />
                  <div className="space-y-3">
                    <div>
                      <label className="text-sm text-gray-400">Amount ({tokenInfo?.symbol || 'TOKEN'})</label>
                      <input
                        type="number"
                        value={sellAmount}
                        onChange={(e) => setSellAmount(e.target.value)}
                        className="w-full bg-black/40 border border-cyan-400/30 rounded-lg px-3 py-2 text-white focus:border-cyan-400 focus:shadow-[0_0_10px_#00FFFF] transition-all duration-300 filter-input-no-spinner"
                        placeholder="0"
                      />
                      {/* Sell presets (percentage of balance): buttons -> edit via pencil */}
                      <div className="mt-2 flex items-center gap-1 flex-wrap">
                        {!isEditingSellPresets && sellPresets.map((p, idx) => (
                          <button
                            key={idx}
                            onClick={() => {
                              const bal = userTokenBalance || tokenInfo?.walletTokenBalance || 0;
                              const amount = Math.floor((bal * p) / 100);
                              setSellAmount(String(amount));
                            }}
                            className={`px-2 py-1 text-xs rounded transition-all border ${Number(sellAmount) === Math.floor(((userTokenBalance || tokenInfo?.walletTokenBalance || 0) * p) / 100) ? 'bg-pink-400 text-black border-pink-400' : 'bg-black/40 text-pink-300 border-pink-400/40 hover:bg-pink-400/20'}`}
                          >
                            {p}%
                          </button>
                        ))}
                        {isEditingSellPresets && sellPresets.map((p, idx) => (
                          <input
                            key={idx}
                            type="number"
                            value={p}
                            onChange={(e) => {
                              const next = [...sellPresets];
                              next[idx] = Math.max(0, Math.min(100, parseFloat(e.target.value) || 0));
                              setSellPresets(next);
                            }}
                            className="w-12 px-2 py-1 text-xs rounded bg-black/40 text-pink-300 border border-pink-400/40 focus:border-pink-400 focus:outline-none filter-input-no-spinner"
                          />
                        ))}
                        <button
                          title={isEditingSellPresets ? 'Save presets' : 'Edit presets'}
                          onClick={() => {
                            if (isEditingSellPresets) {
                              try { localStorage.setItem('sellPresets', JSON.stringify(sellPresets)); toast.success('Sell presets saved'); } catch { }
                              setIsEditingSellPresets(false);
                            } else {
                              setIsEditingSellPresets(true);
                            }
                          }}
                          className="ml-1 px-2 py-1 text-xs rounded bg-black/40 text-pink-300 border border-pink-400/30 hover:bg-pink-400/20"
                        >
                          ✎
                        </button>
                      </div>
                    </div>
                    {/* Removed 'You'll receive' field for Sell (mobile) */}
                    <button
                      className="w-full bg-gradient-to-r from-red-400 to-pink-400 text-white py-2 rounded-lg font-semibold hover:from-red-500 hover:to-pink-500 transition-all duration-300 hover:shadow-[0_0_15px_#FF0080]"
                      onClick={!wallet ? connectWallet : () => sellToken(parseFloat(sellAmount), slippage, tokenInfo)}
                      disabled={isSellingToken || (!wallet ? false : !sellAmount)}
                    >
                      {(() => {
                        if (!wallet) return 'Connect Wallet';
                        if (isSellingToken) return 'Selling...';
                        const symbol = tokenInfo?.symbol || 'TOKEN';
                        const tokenAmount = parseFloat(sellAmount || '0');
                        if (!tokenAmount || !tokenInfo) return `Sell ${symbol}`;
                        const n = tokenAmount;
                        let compact;
                        if (n >= 1_000_000_000) compact = `${(n / 1_000_000_000).toFixed(n % 1_000_000_000 === 0 ? 0 : 1)}B`;
                        else if (n >= 1_000_000) compact = `${(n / 1_000_000).toFixed(n % 1_000_000 === 0 ? 0 : 1)}M`;
                        else if (n >= 1_000) compact = `${(n / 1_000).toFixed(n % 1_000 === 0 ? 0 : 1)}K`;
                        else compact = `${Math.floor(n)}`;
                        return `Sell ${compact} ${symbol}`;
                      })()}
                    </button>
                  </div>
                </div>
              )}

            </div>
          </div>
        </div>
      </div>
    </div>
  );
} 
