"use client";

import React, { useState, useEffect, useRef, useMemo } from 'react';
import { useRouter, useParams } from 'next/navigation';
import * as THREE from 'three';
import { ArrowLeft, Info, Users, Calendar, Shield, AlertTriangle, CheckCircle, Plus, Minus, BarChart3, Heart, MessageCircle, Trash2, Edit, Target, ChefHat, Crown } from 'lucide-react';
import EnhancedTradingViewChart from '../components/EnhancedTradingViewChart';
// Raydium trading UI removed for now

import ScoreBadge, { LockWithGreenCircle } from '../components/ScoreBadge';



import { FaAtom, FaRocket, FaMicrochip, FaBrain, FaSatellite, FaRobot, FaUsers, FaCoins, FaComments, FaUser, FaClock, FaCopy } from 'react-icons/fa';

import { useWalletStore, useTokenStore, useChartStore, useLoadingStore, useErrorStore, useUserStore } from '../store';
import * as api from '../services/api';
import { TokenService } from '../services/apiService';
import apiClient from '../services/apiClient';
import LoadingSpinner from '../components/LoadingSpinner';
import { FaRegCopy } from 'react-icons/fa';
import { FaShareAlt } from 'react-icons/fa';
const telegramIcon = '/icons8-telegram-logo.svg';
const xIcon = '/x-social-media-white-icon.svg';
const globeIcon = '/globe.svg';

import { connectSolanaWallet, getTokenBalance } from '../services/blockchain/solana.js';
import { handleImageError, getBestImageSource } from '../utils/imageUtils';
import HologramShare from '../components/HologramShare';
import { fetchPulseMetrics, fetchTokenPulseMetrics } from '../services/pulseMetrics.js';
import { safeConsoleLog, safeConsoleError } from '../utils/safeErrorDisplay';
import { formatPrice } from '../utils/formatters.js';
import { calculateTokensForSol, calculateSolForTokens } from '../utils/bondingCurve.js';

import { useTradeComments } from '../hooks/trade/useTradeComments';
import { useTradeData } from '../hooks/trade/useTradeData';
import { useTradeTransactions } from '../hooks/trade/useTradeTransactions';
import { useTradeUI } from '../hooks/trade/useTradeUI';
import { useTradePosition } from '../hooks/trade/useTradePosition';
import { useLiveTrades } from '../hooks/trade/useLiveTrades';
import { useRealTimeMetrics } from '../hooks/useRealTimeMetrics';

import toast from 'react-hot-toast';
// Drag functionality removed

const INFO_TOOLTIPS = {
  slippage: 'Maximum price movement you\'ll tolerate for this trade. Higher slippage increases the chance of execution but may result in a worse price.',
  mev: 'Protects your transaction from being exploited by bots or validators for profit.'
};

// Import SniperIcon component
import SniperIcon from '../components/SniperIcon';



// L3 Theme Background
function TradeBackground() {
  return (
    <div className="fixed inset-0 z-0 pointer-events-none bg-[#050505]" aria-hidden="true">
      <div className="absolute inset-0 bg-gradient-to-b from-[#050505] to-[#0a0a0a]" />
    </div>
  );
}

export default function Trade() {
  const router = useRouter();

  // Simple approach like pump.fun - no complex initialization
  const [isInitialized] = useState(true);

  // Use new stores with defensive checks
  const wallet = useWalletStore(state => state?.wallet) || null;
  const chain = useWalletStore(state => state?.chain) || null;
  const connectWalletStore = useWalletStore(state => state?.connectWallet) || (() => { });
  const disconnectWallet = useWalletStore(state => state?.disconnectWallet) || (() => { });

  // User authentication state for custodial wallet detection
  const { user, isAuthenticated } = useUserStore() || { user: null, isAuthenticated: false };


  const getTokenById = useTokenStore(state => state?.getTokenById) || (() => { });
  const setTokens = useTokenStore(state => state?.setTokens) || (() => { });
  const isFreshByAddress = useTokenStore(state => state?.isFreshByAddress) || (() => false);
  const tokenStore = useTokenStore.getState() || {};
  const updateToken = useTokenStore(state => state?.updateToken) || (() => { });

  const startLoading = useLoadingStore(state => state?.startLoading) || (() => { });
  const stopLoading = useLoadingStore(state => state?.stopLoading) || (() => { });
  const getLoadingState = useLoadingStore(state => state?.getLoadingState) || (() => null);
  const setError = useErrorStore(state => state?.setError) || (() => { });
  const clearError = useErrorStore(state => state?.clearError) || (() => { });
  const setLoadingState = useLoadingStore(state => state?.setLoadingState) || (() => { });
  const clearLoading = useLoadingStore(state => state?.clearLoading) || (() => { });



  // Get address from URL params
  const { address } = useParams();

  // Data state - using custom hook
  const {
    tokenInfo,
    setTokenInfo,
    analytics,
    setAnalytics,
    livePrice,
    setLivePrice,
    solPrice,
    setSolPrice,
    otherDevTokens,
    loadingOtherTokens,
    devWallet
  } = useTradeData(address);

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
    mevProtection,
    setMevProtection,
    showPnlModal,
    setShowPnlModal,
    isHoloAnimating,
    setIsHoloAnimating,
    pnlPreviewUrl,
    setPnlPreviewUrl,
    pnlShareUrl,
    setPnlShareUrl,
    DEFAULT_PANEL_ORDER
  } = useTradeUI(wallet, tokenInfo);

  // Simple approach like pump.fun - no complex WebSocket cycling
  const [isConnected] = useState(false);

  // Position tracking - using custom hook
  const {
    positionData,
    formattedPosition,
    tradeHistory,
    isLoadingPosition,
    lastUpdate,
    refreshPosition
  } = useTradePosition(wallet, tokenInfo, userTokenBalance);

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

  // Pump.fun-style prefetching for instant navigation - MUST be called before early return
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
    if (!tokenInfo) return null;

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
      <div className="mb-4 bg-[#0a0a0a] border border-white/10 rounded-xl p-3 shadow-lg">
        <div className="flex items-center gap-3">
          <img
            src={getBestImageSource(tokenInfo)}
            alt={tokenInfo.symbol}
            className={`w-12 h-12 sm:w-16 sm:h-16 lg:w-20 lg:h-20 rounded-lg object-cover ring-2 ring-white/10 ${tokenInfo.nsfw ? 'blur-lg' : ''} cursor-pointer`}
            onError={(e) => handleImageError(e, tokenInfo)}
            onClick={handleGenerateCard}
            title="Generate promo card"
          />
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="text-white font-bold truncate">{tokenInfo.name}</span>
              <span className="text-[#fef08a] font-mono font-serif">${tokenInfo.symbol}</span>
              {/* Sniper Detection Icon */}
              {tokenInfo.sniperPercentage > 0 && (
                <SniperIcon
                  size={16}
                  sniperPercentage={tokenInfo.sniperPercentage}
                  showTooltip={true}
                />
              )}
              {tokenInfo.locked && <LockWithGreenCircle size={14} />}
              {tokenInfo.status === 'draft' && (
                <span className="bg-orange-500/20 text-orange-400 px-2 py-0.5 rounded-md text-[10px] font-semibold border border-orange-500/30">
                  Offchain
                </span>
              )}
            </div>
            <div className="flex items-center gap-2 text-xs text-gray-300 mt-0.5">
              <span className="font-mono">{truncated}</span>
              {addressToShow && (
                <button
                  className="p-1 rounded-md bg-white/5 text-gray-300 hover:bg-white/10 border border-white/10"
                  onClick={() => handleCopy(addressToShow, 'Token address')}
                  title="Copy token address"
                >
                  <FaCopy size={12} />
                </button>
              )}
              <button
                className="p-1 rounded-md bg-white/5 text-gray-300 hover:bg-white/10 border border-white/10"
                onClick={handleShareToken}
                title="Share on X"
              >
                <FaShareAlt size={12} />
              </button>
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
                const contractId = tokenInfo.address || tokenInfo.contractAddress || tokenInfo.placeholderTokenAddress || tokenInfo._id || tokenInfo.id;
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
            <span className="font-semibold text-white">{priceUsd != null ? `$${priceUsd.toFixed(8)}` : 'N/A'}</span>
          </div>
          <div>
            <span className="block text-gray-400">Market Cap</span>
            <span className="font-semibold text-white">{typeof tokenInfo.marketCap === 'number' ? `$${tokenInfo.marketCap.toLocaleString()}` : 'N/A'}</span>
          </div>
          <div>
            <span className="block text-white text-[11px]">24h Volume</span>
            <span className="text-[#fef08a]">{typeof tokenInfo.volume24h === 'number' ? `$${tokenInfo.volume24h.toLocaleString()}` : 'N/A'}</span>
          </div>
        </div>

        {/* Progress */}
        <div className="mt-3">
          <div className="flex justify-between items-center mb-1">
            <span className="text-gray-400 text-sm font-medium">Progress</span>
            <span className="text-sm font-bold" style={{ color: '#fef08a' }}>{Math.round(tokenInfo?.bondingCurvePercent || 0)}%</span>
          </div>
          <div className="h-2 bg-black/40 rounded-lg overflow-hidden relative">
            <div
              className="h-2 rounded-lg transition-all duration-300"
              style={{
                width: `${Math.min(tokenInfo?.bondingCurvePercent || 0, 100)}%`,
                background: 'linear-gradient(90deg, #ca8a04 0%, #fef08a 100%)',
                boxShadow: '0 0 8px #ca8a0466, 0 0 16px #fef08a44'
              }}
            />
          </div>
        </div>

        {/* Compact analytics & metrics row under progress */}
        <div className="flex items-center justify-between mt-3 text-[12px] text-[#fef08a]">
          {/* Holders */}
          <div className="flex items-center gap-1 min-w-0">
            <span className="font-semibold text-white/90">{analytics?.holderCount ?? 0}</span>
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

  // Prepare card data and request backend to generate token card, returning its URL
  const generateTokenCardUrl = async () => {
    // Prepare token data
    const cardData = {
      tokenName: tokenInfo.symbol || 'TOKEN',
      tokenAddress: tokenInfo.status === 'draft' ? (tokenInfo.placeholderTokenAddress || tokenInfo.address || 'Draft Token') : tokenInfo.address,
      marketCap: tokenInfo.status === 'draft' ? '$4.7k' : `$${typeof tokenInfo.marketCap === 'number' ? tokenInfo.marketCap.toLocaleString() : 'N/A'}`,
      volume: tokenInfo.status === 'draft' ? '$10k' : `$${typeof tokenInfo.volume24h === 'number' ? tokenInfo.volume24h.toLocaleString() : 'N/A'}`,
      holders: tokenInfo.status === 'draft' ? '58' : `${typeof tokenInfo.totalHolders === 'number' ? tokenInfo.totalHolders : 'N/A'}`
    };

    const backendUrl = process.env.NEXT_PUBLIC_BACKEND_URL || 'https://api.Trustfun.xyz';
    const response = await fetch(`${backendUrl}/api/generate-token-card`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(cardData)
    });

    if (!response.ok) {
      throw new Error('Failed to generate card');
    }

    const result = await response.json();
    // Ensure absolute URL for sharing/downloading
    const apiBase = process.env.NEXT_PUBLIC_API_BASE_URL || 'https://api.Trustfun.xyz/api';
    const backendOrigin = apiBase.replace(/\/?api$/, '');
    const absoluteCardUrl = result.cardUrl.startsWith('http')
      ? result.cardUrl
      : `${backendOrigin}${result.cardUrl}`;
    return {
      cardUrl: absoluteCardUrl,
      fileName: `${(cardData.tokenName || 'token').toLowerCase()}-card.png`
    };
  };

  // Generate promotional card and open X share (same behaviour as PnL share)
  const handleGenerateCard = async () => {
    try {
      const toastId = toast.loading('Preparing promo card share...');
      const { cardUrl } = await generateTokenCardUrl();
      // Use promo share page for preview in the composer
      const sharePageUrl = cardUrl.replace(/\/api\/cards\//, '/api/share/promo/');
      const text = `My Promo Card on Trustfun $${tokenInfo?.symbol || ''}`;
      const xUrl = `https://x.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(sharePageUrl)}`;
      window.open(xUrl, '_blank', 'noopener');
      toast.dismiss(toastId);
    } catch (error) {
      console.error('Error generating card:', error);
      toast.error('Failed to generate card');
    }
  };

  // Share on X (x.com) with generated token card and current page URL
  const handleShareToken = async (e) => {
    try {
      if (e) e.preventDefault();
      const toastId = toast.loading('Preparing X post...');
      const { cardUrl } = await generateTokenCardUrl();
      const currentUrl = window.location.href;

      // Create a better formatted post with the card URL prominently displayed
      const text = `🚀 Check out ${tokenInfo.name || 'this token'} $${tokenInfo.symbol || ''} on Trustfun!

📊 Token Card: ${cardUrl}
🔗 Trade: ${currentUrl}

#Trustfun #Solana #Memecoin`;

      const xUrl = `https://x.com/intent/post?text=${encodeURIComponent(text)}`;
      window.open(xUrl, '_blank', 'noopener');
      toast.dismiss(toastId);
      toast.success('Opening X... Card URL copied to post!');

      // Also copy the card URL to clipboard as backup
      navigator.clipboard.writeText(cardUrl);
    } catch (error) {
      console.error('Error preparing X post:', error);
      toast.error('Failed to prepare X post');
    }
  };

  // Generate PnL card for current token using wallet trading stats
  const handleGeneratePnlCard = async () => {
    try {
      // Ensure modal shows immediately; keep toast persistent until we dismiss
      setShowPnlModal(true);
      setIsHoloAnimating(true);
      const toastId = toast.loading('Preparing PnL preview...', { duration: 40000 });
      const apiBase = process.env.NEXT_PUBLIC_API_BASE_URL || 'https://api.Trustfun.xyz/api';
      // Best-effort wallet from store/local
      let currentWallet = (window?.Trustfun?.wallet) || '';
      try {
        const snap = (await import('../store')).useWalletStore?.getState?.();
        currentWallet = snap?.wallet || currentWallet;
      } catch { }
      // Fetch basic simulated stats for display
      let stats = { totalProfit: 0, successfulTrades: 0, winRate: 0, totalVolume: 0 };
      if (currentWallet) {
        try {
          const res = await fetch(`${apiBase}/wallets/${currentWallet}/trading-stats`);
          if (res.ok) stats = await res.json();
        } catch { }
      }
      // Use token card generator in PnL mode with Trustfun theme
      const tokenImageUrl = getBestImageSource(tokenInfo);
      const cardData = {
        tokenName: tokenInfo.name || tokenInfo.symbol || 'TOKEN',
        tokenAddress: tokenInfo.address || tokenInfo.placeholderTokenAddress || 'N/A',
        tokenSymbol: tokenInfo.symbol || '',
        mode: 'pnl',
        pnl: {
          title: 'Greed',
          pnlValue: `${Number(stats.totalProfit || 0) >= 0 ? '+' : ''}$${Math.round(Math.abs(stats.totalProfit || 0))}`,
          change: `${Number(stats.winRate || 0).toFixed(0)}%`,
          tokenImage: tokenImageUrl,
          entry: `$${Number(stats.totalVolume || 0).toLocaleString()}`,
          sold: `$${Math.round((Number(stats.totalVolume || 0) * 0.6)).toLocaleString()}`,
          holding: `$${Math.max(0, Number(stats.totalVolume || 0) - Math.round((Number(stats.totalVolume || 0) * 0.6))).toLocaleString()}`
        },
        // legacy fields ignored in pnl mode but kept for API compatibility
        marketCap: '',
        volume: '',
        holders: ''
      };
      const resp = await fetch(`${backendUrl}/api/generate-pnl-card`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(cardData)
      });
      if (!resp.ok) throw new Error('Failed to generate PnL card');
      const result = await resp.json();
      const backendOrigin = (process.env.NEXT_PUBLIC_API_BASE_URL || 'https://api.Trustfun.xyz/api').replace(/\/?api$/, '');
      // Ensure absolute URL and add cache-bust for immediate visibility
      let previewUrl = result.cardUrl.startsWith('http') ? result.cardUrl : `${backendOrigin}${result.cardUrl}`;
      const ts = Date.now();
      previewUrl = previewUrl + (previewUrl.includes('?') ? `&t=${ts}` : `?t=${ts}`);
      setPnlShareUrl(previewUrl);
      // Preload as blob for guaranteed inline preview
      let blobUrl = '';
      try {
        const imgRes = await fetch(previewUrl, { cache: 'no-store', mode: 'cors' });
        if (imgRes.ok) {
          const blob = await imgRes.blob();
          blobUrl = URL.createObjectURL(blob);
        }
      } catch { }
      toast.dismiss(toastId);
      setPnlPreviewUrl(blobUrl || previewUrl);
      setTimeout(() => setIsHoloAnimating(false), 1200);
      setShowPnlModal(true);
    } catch (e) {
      console.error(e);
      toast.error('PnL card failed');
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
      `}</style>



        {/* Main Trading Interface */}
        <div className="max-w-7xl mx-auto px-2 sm:px-4 py-6 pb-8 flex flex-col">
          <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 items-start">

            {/* Chart Section - Takes 3/4 of the width (Pump.fun style) */}
            <div className="lg:col-span-3 bg-black/40 backdrop-blur-md border border-cyan-400/30 rounded-xl p-2 shadow-[0_0_30px_#00FFFF22]" style={{ height: isMobile ? '420px' : '85vh', overflow: 'visible', position: 'relative', zIndex: 10 }}>
              {/* Enhanced TradingView Chart with SOL/USD and Price/MCap selectors */}
              <div className="w-full h-full rounded-xl overflow-hidden">
                <EnhancedTradingViewChart
                  token={tokenInfo}
                  height={isMobile ? 420 : Math.floor(window.innerHeight * 0.85)}
                  width={undefined}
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
                    {/* Trading Mode Indicator - Only show for authenticated users */}
                    {user && isAuthenticated && (
                      <span className="text-xs px-2 py-1 rounded-full bg-purple-500/20 text-purple-300 border border-purple-500/30">
                        ⚡ Instant
                      </span>
                    )}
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
                              className="w-12 px-2 py-1 text-xs bg-black/60 border border-cyan-400/50 rounded text-white focus:outline-none focus:border-cyan-400"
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

                {/* MEV Protection Settings */}
                <div className="mb-4">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <Shield className="w-4 h-4 text-cyan-400" />
                      <label className="text-sm text-gray-400">MEV Protection</label>
                    </div>
                    <button
                      onClick={() => setMevProtection(!mevProtection)}
                      className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-cyan-400 focus:ring-offset-2 focus:ring-offset-black ${mevProtection ? 'bg-cyan-500' : 'bg-gray-600'
                        }`}
                    >
                      <span
                        className={`inline-block h-4 w-4 transform rounded-full bg-white shadow-lg transition-transform ${mevProtection ? 'translate-x-4' : 'translate-x-0.5'
                          }`}
                      />
                    </button>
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
                          className="w-full bg-black/40 border border-cyan-400/30 rounded-lg px-3 py-2 text-white focus:border-cyan-400 focus:shadow-[0_0_10px_#00FFFF] transition-all duration-300"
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
                              className="w-12 px-2 py-1 text-xs rounded bg-black/40 text-cyan-400 border border-cyan-400/40 focus:border-cyan-400 focus:outline-none"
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
                        onClick={!wallet ? connectWallet : () => buyToken(parseFloat(buyAmount), slippage, tokenInfo, mevProtection)}
                        disabled={isBuyingToken || (!wallet ? false : !buyAmount)}
                      >
                        {(() => {
                          if (!wallet) return 'Connect Wallet';
                          if (isBuyingToken) return 'Buying...';
                          const symbol = tokenInfo?.symbol || 'TOKEN';
                          const solAmount = parseFloat(buyAmount || '0');
                          if (!solAmount || !tokenInfo) return `Buy ${symbol}`;
                          try {
                            const currentSolInvested = tokenInfo.currentSolInvested || 0;
                            const tokensReceived = calculateTokensForSol(solAmount, currentSolInvested);
                            // calculateTokensForSol returns integer token units with 6 decimals
                            const tokensNumber = Number(tokensReceived) / 1_000_000;
                            // Compact formatting: 350000 -> 350K, 1200000 -> 1.2M
                            const n = tokensNumber;
                            let compact;
                            if (n >= 1_000_000_000) compact = `${(n / 1_000_000_000).toFixed(n % 1_000_000_000 === 0 ? 0 : 1)}B`;
                            else if (n >= 1_000_000) compact = `${(n / 1_000_000).toFixed(n % 1_000_000 === 0 ? 0 : 1)}M`;
                            else if (n >= 1_000) compact = `${(n / 1_000).toFixed(n % 1_000 === 0 ? 0 : 1)}K`;
                            else compact = `${Math.floor(n)}`;
                            return `Buy ${compact} ${symbol}`;
                          } catch (e) {
                            return `Buy ${symbol}`;
                          }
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
                        onClick={!wallet ? connectWallet : () => sellToken(parseFloat(sellAmount), slippage, tokenInfo, mevProtection)}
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

                {/* Stats row INSIDE desktop Trade Box bottom */}
                <div className="mt-4 grid grid-cols-4 gap-2 text-center border-t border-gray-700/40 pt-3">
                  {/* Bought */}
                  <div className="bg-black/40 rounded-lg border border-gray-700/30 py-3">
                    <div className="text-sm text-gray-300">Bought</div>
                    <div className="mt-1 text-base font-semibold text-emerald-400">
                      {isLoadingPosition ? (
                        <div className="animate-pulse bg-emerald-400/20 h-4 rounded"></div>
                      ) : (
                        formattedPosition.bought.amount
                      )}
                    </div>
                  </div>

                  {/* Sold */}
                  <div className="bg-black/40 rounded-lg border border-gray-700/30 py-3">
                    <div className="text-sm text-gray-300">Sold</div>
                    <div className="mt-1 text-base font-semibold text-red-400">
                      {isLoadingPosition ? (
                        <div className="animate-pulse bg-red-400/20 h-4 rounded"></div>
                      ) : (
                        formattedPosition.sold.amount
                      )}
                    </div>
                  </div>

                  {/* Holding */}
                  <div className="bg-black/40 rounded-lg border border-gray-700/30 py-3">
                    <div className="text-sm text-gray-300">Holding</div>
                    <div className="mt-1 text-base font-semibold text-white">
                      {isLoadingPosition ? (
                        <div className="animate-pulse bg-white/20 h-4 rounded"></div>
                      ) : (
                        formattedPosition.holding.amount
                      )}
                    </div>
                  </div>

                  {/* PnL with share icon */}
                  <div className="bg-black/40 rounded-lg border border-gray-700/30 py-3">
                    <div className="flex items-center justify-center gap-1 text-sm text-gray-300">
                      <span>PnL</span>
                      <button
                        type="button"
                        onClick={handleGeneratePnlCard}
                        title="Share PnL card"
                        className="p-0.5 rounded hover:bg-white/10 focus:outline-none"
                      >
                        {/* iOS-style share icon */}
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-gray-300 hover:text-white">
                          <path d="M12 16V3" />
                          <path d="M5 10l7-7 7 7" />
                          <path d="M19 21H5a2 2 0 0 1-2-2v-5" />
                        </svg>
                      </button>
                    </div>
                    <div className={`mt-1 text-base font-semibold ${isLoadingPosition ? 'text-white' :
                      formattedPosition.pnl.isPositive ? 'text-emerald-400' : 'text-red-400'
                      }`}>
                      {isLoadingPosition ? (
                        <div className="animate-pulse bg-white/20 h-4 rounded"></div>
                      ) : (
                        formattedPosition.pnl.percentage
                      )}
                    </div>
                  </div>
                </div>

                {/* Position Details (collapsible) */}
                {wallet && (
                  <div className="mt-3 border-t border-gray-700/40 pt-3">
                    <button
                      onClick={() => refreshPosition()}
                      className="w-full text-xs text-gray-400 hover:text-white transition-colors"
                      title="Refresh position data"
                    >
                      Last updated: {lastUpdate ? new Date(lastUpdate).toLocaleTimeString() : 'Never'}
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Bottom Data Panels - Static layout on desktop */}
          <div className={`${isMobile ? '' : 'mt-4 sm:mt-8'}`}>
            {/* Layout customize toggle (desktop only) */}
            {/* layout customization removed */}
            {/* PnL Share Modal */}
            {showPnlModal && (
              <div className="fixed inset-0 z-[999997] flex items-center justify-center bg-black/70 backdrop-blur-sm">
                <div className="bg-black/90 border border-cyan-400/20 rounded-xl shadow-2xl w-[90%] max-w-md p-4">
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="text-white font-semibold">Share PnL</h3>
                    <button className="text-gray-400 hover:text-white" onClick={() => setShowPnlModal(false)}>✕</button>
                  </div>
                  <div className="relative bg-white/5 rounded-lg overflow-hidden border border-white/10">
                    {/* Hologram animated layer behind the image */}
                    {(pnlPreviewUrl || isHoloAnimating) && (
                      <div className="absolute inset-0" style={{ opacity: isHoloAnimating ? 1 : 0.35 }}>
                        <HologramShare />
                      </div>
                    )}
                    {pnlPreviewUrl ? (
                      // eslint-disable-next-line jsx-a11y/alt-text
                      <img src={pnlPreviewUrl} onError={(e) => { e.currentTarget.src = pnlPreviewUrl + (pnlPreviewUrl.includes('?') ? '&r=1' : '?r=1'); }} className={`relative w-full h-auto block transition-transform duration-700 ${isHoloAnimating ? 'scale-95 rotate-1' : 'scale-100 rotate-0'}`} />
                    ) : (
                      <div className="p-6 text-center text-gray-400">Generating preview…</div>
                    )}
                  </div>
                  <div className="mt-4 grid grid-cols-2 gap-2">
                    {(() => {
                      const shareReady = Boolean(pnlPreviewUrl || pnlShareUrl);
                      const sharePageUrl = shareReady ? (pnlShareUrl || pnlPreviewUrl).replace(/\/api\/cards\//, '/api/share/pnl/') : '';
                      const intentUrl = shareReady ? `https://twitter.com/intent/tweet?text=${encodeURIComponent(`My PnL on Trustfun $${tokenInfo?.symbol || ''}`)}&url=${encodeURIComponent(sharePageUrl)}` : '#';
                      return (
                        <>
                          <button
                            disabled={!shareReady}
                            onClick={() => { if (!shareReady) return; window.open(intentUrl, '_blank', 'noopener'); }}
                            className="px-3 py-2 rounded-lg bg-cyan-500 text-black font-semibold text-center hover:bg-cyan-400 disabled:opacity-50 disabled:cursor-not-allowed"
                          >
                            Share to X
                          </button>
                          <button
                            disabled={!shareReady}
                            className="px-3 py-2 rounded-lg bg-white/10 text-white border border-white/20 hover:bg-white/20 disabled:opacity-50 disabled:cursor-not-allowed"
                            onClick={async () => {
                              if (!shareReady) return;
                              try { await navigator.clipboard.writeText(sharePageUrl); toast.success('Link copied'); } catch { toast.error('Copy failed'); }
                            }}
                          >
                            Copy link
                          </button>
                        </>
                      );
                    })()}
                  </div>
                </div>
              </div>
            )}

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

            {/* Details removed: merged into Info for mobile */}

            {/* Panels grid - static layout on desktop */}
            {!isMobile ? (
              <div className="grid grid-cols-1 lg:grid-cols-4 gap-4 sm:gap-6">
                {DEFAULT_PANEL_ORDER.map((key) => (
                  <div key={key}>
                    {key === 'trades' && (
                      <div className="bg-black/40 backdrop-blur-md border border-cyan-400/30 rounded-xl p-4 shadow-[0_0_30px_#00FFFF22] min-h-[360px] flex flex-col">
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
                          <div className="space-y-2 overflow-y-auto flex-1 min-h-0">
                            {Array.isArray(liveTrades) ? liveTrades.map((trade, index) => (
                              <div key={trade.id || index} className="flex items-center justify-between p-2 bg-black/40 rounded-lg border border-cyan-400/20 hover:border-cyan-400/50 transition-all duration-300 hover:shadow-[0_0_5px_#00FFFF]">
                                <div className="flex items-center gap-2">
                                  <div className={`w-2 h-2 rounded-full ${trade.type === 'buy' ? 'bg-green-400' : 'bg-red-400'} animate-pulse`}></div>
                                  <span className="text-white text-sm">{trade.type === 'buy' ? 'Buy' : 'Sell'}</span>
                                  <span className="text-gray-400 text-xs font-mono">{trade.userShort}</span>
                                </div>
                                <div className="text-right">
                                  <div className="text-white text-sm font-mono">{trade.formattedAmount} {trade.tokenSymbol}</div>
                                  <div className="text-gray-400 text-xs">${trade.formattedPrice}</div>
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
                      <div className="bg-black/40 backdrop-blur-md border border-cyan-400/30 rounded-xl p-4 shadow-[0_0_30px_#00FFFF22] min-h-[360px] flex flex-col">
                        <div className="flex items-center justify-between mb-4 rounded-lg p-2 transition-colors">
                          <h3 className="text-lg font-bold text-white">Holders</h3>
                          <FaMicrochip className="w-5 h-5 text-cyan-400 animate-spin" />
                        </div>
                        <div className="space-y-4">
                          <div className="mt-4">
                            <div className="space-y-2 overflow-y-auto flex-1 min-h-0">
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
                      <div className="bg-black/40 backdrop-blur-md border border-cyan-400/30 rounded-xl p-3 shadow-[0_0_30px_#00FFFF22] min-h-[360px] flex flex-col">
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
                        <div className="space-y-3 overflow-y-auto scrollbar-hide flex-1 min-h-0">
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
                                      {wallet === comment.userAddress && (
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
                      <div className="bg-black/40 backdrop-blur-md border border-cyan-400/30 rounded-xl p-4 shadow-[0_0_30px_#00FFFF22]">
                        <div className="flex items-center justify-between mb-4 rounded-lg p-2 transition-colors">
                          <h3 className="text-lg font-bold text-white">Info</h3>
                          <FaSatellite className="w-5 h-5 text-cyan-400 animate-spin" />
                        </div>
                        <div className="space-y-3 max-h-80 overflow-y-auto pr-2 scrollbar-hide">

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
                            <span className="text-xs text-pink-400">{tokenInfo.bondingCurveTokensRemaining ? tokenInfo.bondingCurveTokensRemaining.toLocaleString() : '800,000,000'}</span>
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
                          <div className="flex items-center gap-2 mt-4 mb-2">
                            <div className="w-3 h-3 rounded-full bg-purple-400 animate-pulse"></div>
                            <span className="text-white text-sm font-semibold">Dev Tokens</span>
                          </div>
                          {tokenInfo.locked && (
                            <div className="flex items-center justify-between p-3 bg-black/40 rounded-lg border border-green-400/20">
                              <div className="flex items-center gap-2">
                                <div className="w-3 h-3 rounded-full bg-green-400 animate-pulse"></div>
                                <span className="text-white text-sm">LP Locked</span>
                              </div>
                              <span className="text-xs text-green-400">🔒 Secure</span>
                            </div>
                          )}
                          {tokenInfo.ownershipRenounced && (
                            <div className="flex items-center justify-between p-3 bg-black/40 rounded-lg border border-purple-400/20">
                              <div className="flex items-center gap-2">
                                <div className="w-3 h-3 rounded-full bg-purple-400 animate-pulse"></div>
                                <span className="text-white text-sm">Ownership Renounced</span>
                              </div>
                              <span className="text-xs text-purple-400">🛡️ Protected</span>
                            </div>
                          )}
                          {loadingOtherTokens ? (
                            <div className="flex items-center justify-between p-3 bg-black/40 rounded-lg border border-cyan-400/20">
                              <div className="flex items-center gap-2">
                                <div className="w-3 h-3 rounded-full bg-cyan-400 animate-pulse"></div>
                                <span className="text-white text-sm">Loading Dev Tokens</span>
                              </div>
                              <span className="text-xs text-cyan-400">Fetching...</span>
                            </div>
                          ) : Array.isArray(otherDevTokens) && otherDevTokens.length > 0 ? (
                            <div className="max-h-48 overflow-y-auto space-y-2 pr-2">
                              {otherDevTokens.slice(0, 8).map((t, index) => (
                                <div key={t.address} className="flex items-center justify-between p-3 bg-black/40 rounded-lg border border-purple-400/20">
                                  <div className="flex items-center gap-2">
                                    <div className="w-3 h-3 rounded-full bg-purple-400 animate-pulse"></div>
                                    <a href={`/trade/${t.address}`} className="text-white text-sm hover:text-purple-400 transition-colors cursor-pointer">{t.name}</a>
                                  </div>
                                  <div className="flex items-center gap-2">
                                    <span className="text-xs text-purple-400">MCap: ${t.mcap.toLocaleString()}</span>
                                  </div>
                                </div>
                              ))}
                            </div>
                          ) : (
                            <div className="flex items-center justify-between p-3 bg-black/40 rounded-lg border border-gray-400/20">
                              <div className="flex items-center gap-2">
                                <div className="w-3 h-3 rounded-full bg-gray-400 animate-pulse"></div>
                                <span className="text-white text-sm">Other Dev Tokens</span>
                              </div>
                              <span className="text-xs text-gray-400">No other tokens found</span>
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <>
                {/* Live Trades */}
                <div className={`bg-black/40 backdrop-blur-md border border-cyan-400/30 rounded-xl p-4 shadow-[0_0_30px_#00FFFF22] ${isMobile && activeTab !== 'trades' ? 'hidden' : ''} min-h-[360px] flex flex-col`}>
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
                    <div className="space-y-2 overflow-y-auto flex-1 min-h-0">
                      {Array.isArray(liveTrades) ? liveTrades.map((trade, index) => (
                        <div key={trade.id || index} className="flex items-center justify-between p-2 bg-black/40 rounded-lg border border-cyan-400/20 hover:border-cyan-400/50 transition-all duration-300 hover:shadow-[0_0_5px_#00FFFF]">
                          <div className="flex items-center gap-2">
                            <div className={`w-2 h-2 rounded-full ${trade.type === 'buy' ? 'bg-green-400' : 'bg-red-400'} animate-pulse`}></div>
                            <span className="text-white text-sm">
                              {trade.type === 'buy' ? 'Buy' : 'Sell'}
                            </span>
                            <span className="text-gray-400 text-xs font-mono">
                              {trade.userShort}
                            </span>
                          </div>
                          <div className="text-right">
                            <div className="text-white text-sm font-mono">
                              {trade.formattedAmount} {trade.tokenSymbol}
                            </div>
                            <div className="text-gray-400 text-xs">
                              ${trade.formattedPrice}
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
                <div className={`bg-black/40 backdrop-blur-md border border-cyan-400/30 rounded-xl p-4 shadow-[0_0_30px_#00FFFF22] ${isMobile && activeTab !== 'holders' ? 'hidden' : ''} min-h-[360px] flex flex-col`}>
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-lg font-bold text-white">Holders</h3>
                    <FaMicrochip className="w-5 h-5 text-cyan-400 animate-spin" />
                  </div>
                  <div className="space-y-4">
                    {/* Holders list only */}
                    {/* Top 10 Holders List */}
                    <div className="mt-4">
                      <div className="space-y-2 overflow-y-auto flex-1 min-h-0">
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



                {/* Info (includes compact Details on mobile) */}
                <div className={`bg-black/40 backdrop-blur-md border border-cyan-400/30 rounded-xl p-4 shadow-[0_0_30px_#00FFFF22] ${isMobile && activeTab !== 'info' ? 'hidden' : ''}`}>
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
                  <div className="space-y-3 max-h-80 overflow-y-auto pr-2 scrollbar-hide">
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
                      <span className="text-xs text-pink-400">{tokenInfo.bondingCurveTokensRemaining ? tokenInfo.bondingCurveTokensRemaining.toLocaleString() : '800,000,000'}</span>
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

                    {/* Dev Tokens Header */}
                    <div className="flex items-center gap-2 mt-4 mb-2">
                      <div className="w-3 h-3 rounded-full bg-purple-400 animate-pulse"></div>
                      <span className="text-white text-sm font-semibold">Dev Tokens</span>
                    </div>

                    {/* Security Badges */}
                    {tokenInfo.locked && (
                      <div className="flex items-center justify-between p-3 bg-black/40 rounded-lg border border-green-400/20">
                        <div className="flex items-center gap-2">
                          <div className="w-3 h-3 rounded-full bg-green-400 animate-pulse"></div>
                          <span className="text-white text-sm">LP Locked</span>
                        </div>
                        <span className="text-xs text-green-400">🔒 Secure</span>
                      </div>
                    )}
                    {tokenInfo.ownershipRenounced && (
                      <div className="flex items-center justify-between p-3 bg-black/40 rounded-lg border border-purple-400/20">
                        <div className="flex items-center gap-2">
                          <div className="w-3 h-3 rounded-full bg-purple-400 animate-pulse"></div>
                          <span className="text-white text-sm">Ownership Renounced</span>
                        </div>
                        <span className="text-xs text-purple-400">🛡️ Protected</span>
                      </div>
                    )}
                    {loadingOtherTokens ? (
                      <div className="flex items-center justify-between p-3 bg-black/40 rounded-lg border border-cyan-400/20">
                        <div className="flex items-center gap-2">
                          <div className="w-3 h-3 rounded-full bg-cyan-400 animate-pulse"></div>
                          <span className="text-white text-sm">Loading Dev Tokens</span>
                        </div>
                        <span className="text-xs text-cyan-400">Fetching...</span>
                      </div>
                    ) : Array.isArray(otherDevTokens) && otherDevTokens.length > 0 ? (
                      <div className="max-h-80 overflow-y-auto space-y-2 pr-2">
                        {otherDevTokens.slice(0, 8).map((t, index) => (
                          <div key={t.address} className="flex items-center justify-between p-3 bg-black/40 rounded-lg border border-purple-400/20">
                            <div className="flex items-center gap-2">
                              <div className="w-3 h-3 rounded-full bg-purple-400 animate-pulse"></div>
                              <a href={`/trade/${t.address}`} className="text-white text-sm hover:text-purple-400 transition-colors cursor-pointer">{t.name}</a>
                            </div>
                            <div className="flex items-center gap-2">
                              <span className="text-xs text-purple-400">MCap: ${t.mcap.toLocaleString()}</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="flex items-center justify-between p-3 bg-black/40 rounded-lg border border-gray-400/20">
                        <div className="flex items-center gap-2">
                          <div className="w-3 h-3 rounded-full bg-gray-400 animate-pulse"></div>
                          <span className="text-white text-sm">Other Dev Tokens</span>
                        </div>
                        <span className="text-xs text-gray-400">No other tokens found</span>
                      </div>
                    )}
                  </div>
                </div>
              </>
            )}

            {/* Compact token info above Trade Box on mobile - removed (merged into Info tab) */}

            {/* Trade Box */}
            <div className={`bg-black/40 backdrop-blur-md border border-cyan-400/30 rounded-xl p-4 shadow-[0_0_30px_#00FFFF22] ${!isMobile ? 'hidden' : (activeTab !== 'tradebox' ? 'hidden' : '')}`}>
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <h3 className="text-lg font-bold text-white">Trade Box</h3>
                  {/* Trading Mode Indicator - Only show for authenticated users */}
                  {user && isAuthenticated && (
                    <span className="text-xs px-2 py-1 rounded-full bg-purple-500/20 text-purple-300 border border-purple-500/30">
                      ⚡ Instant
                    </span>
                  )}
                </div>
                <FaAtom className="w-5 h-5 text-cyan-400 animate-spin" />
              </div>

              {/* Graduated trading removed: always show bonding curve UI */}
              {/* <> */}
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
                            className="w-12 px-2 py-1 text-xs bg-black/60 border border-cyan-400/50 rounded text-white focus:outline-none focus:border-cyan-400"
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

              {/* MEV Protection Settings */}
              <div className="mb-4">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <Shield className="w-4 h-4 text-cyan-400" />
                    <label className="text-sm text-gray-400">MEV Protection</label>
                  </div>
                  <button
                    onClick={() => setMevProtection(!mevProtection)}
                    className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-cyan-400 focus:ring-offset-2 focus:ring-offset-black ${mevProtection ? 'bg-cyan-500' : 'bg-gray-600'
                      }`}
                  >
                    <span
                      className={`inline-block h-4 w-4 transform rounded-full bg-white shadow-lg transition-transform ${mevProtection ? 'translate-x-4' : 'translate-x-0.5'
                        }`}
                    />
                  </button>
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
                        className="w-full bg-black/40 border border-cyan-400/30 rounded-lg px-3 py-2 text-white focus:border-cyan-400 focus:shadow-[0_0_10px_#00FFFF] transition-all duration-300"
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
                            className="w-12 px-2 py-1 text-xs rounded bg-black/40 text-cyan-400 border border-cyan-400/40 focus:border-cyan-400 focus:outline-none"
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
                      onClick={!wallet ? connectWallet : () => buyToken(parseFloat(buyAmount), slippage, tokenInfo, mevProtection)}
                      disabled={isBuyingToken || (!wallet ? false : !buyAmount)}
                    >
                      {(() => {
                        if (!wallet) return 'Connect Wallet';
                        if (isBuyingToken) return 'Buying...';
                        const symbol = tokenInfo?.symbol || 'TOKEN';
                        const solAmount = parseFloat(buyAmount || '0');
                        if (!solAmount || !tokenInfo) return `Buy ${symbol}`;
                        try {
                          const currentSolInvested = tokenInfo.currentSolInvested || 0;
                          const tokensReceived = calculateTokensForSol(solAmount, currentSolInvested);
                          const tokensNumber = Number(tokensReceived) / 1_000_000;
                          const n = tokensNumber;
                          let compact;
                          if (n >= 1_000_000_000) compact = `${(n / 1_000_000_000).toFixed(n % 1_000_000_000 === 0 ? 0 : 1)}B`;
                          else if (n >= 1_000_000) compact = `${(n / 1_000_000).toFixed(n % 1_000_000 === 0 ? 0 : 1)}M`;
                          else if (n >= 1_000) compact = `${(n / 1_000).toFixed(n % 1_000 === 0 ? 0 : 1)}K`;
                          else compact = `${Math.floor(n)}`;
                          return `Buy ${compact} ${symbol}`;
                        } catch (e) {
                          return `Buy ${symbol}`;
                        }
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
                    {/* Removed 'You'll receive' field for Sell (mobile) */}
                    <button
                      className="w-full bg-gradient-to-r from-red-400 to-pink-400 text-white py-2 rounded-lg font-semibold hover:from-red-500 hover:to-pink-500 transition-all duration-300 hover:shadow-[0_0_15px_#FF0080]"
                      onClick={!wallet ? connectWallet : () => sellToken(parseFloat(sellAmount), slippage, tokenInfo, mevProtection)}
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

              {/* Stats row INSIDE mobile Trade Box bottom (parity with desktop) */}
              <div className="mt-4 grid grid-cols-2 gap-2 text-center border-t border-gray-700/40 pt-3">
                {/* Bought */}
                <div className="bg-black/40 rounded-lg border border-gray-700/30 py-2">
                  <div className="text-xs text-gray-300">Bought</div>
                  <div className="mt-1 text-sm font-semibold text-emerald-400">-</div>
                </div>
                {/* Sold */}
                <div className="bg-black/40 rounded-lg border border-gray-700/30 py-2">
                  <div className="text-xs text-gray-300">Sold</div>
                  <div className="mt-1 text-sm font-semibold text-red-400">-</div>
                </div>
                {/* Holding */}
                <div className="bg-black/40 rounded-lg border border-gray-700/30 py-2">
                  <div className="text-xs text-gray-300">Holding</div>
                  <div className="mt-1 text-sm font-semibold text-white">-</div>
                </div>
                {/* PnL with share icon */}
                <div className="bg-black/40 rounded-lg border border-gray-700/30 py-2">
                  <div className="flex items-center justify-center gap-1 text-xs text-gray-300">
                    <span>PnL</span>
                    <button
                      type="button"
                      onClick={handleGeneratePnlCard}
                      title="Share PnL card"
                      className="p-0.5 rounded hover:bg-white/10 focus:outline-none"
                    >
                      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-gray-300 hover:text-white">
                        <path d="M12 16V3" />
                        <path d="M5 10l7-7 7 7" />
                        <path d="M19 21H5a2 2 0 0 1-2-2v-5" />
                      </svg>
                    </button>
                  </div>
                  <div className="mt-1 text-sm font-semibold text-white">-</div>
                </div>
              </div>
            </div>
          </div>
          {/* </> */}
          {/* TrustScan */}
        </div>
      </div>
    </div>
  );
} 