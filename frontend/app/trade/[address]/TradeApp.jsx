"use client";

import React, { useState, useEffect, useRef, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { useRouter, useParams, useSearchParams } from 'next/navigation';
import confetti from 'canvas-confetti';
import toast from 'react-hot-toast'; // Replaced custom toast with react-hot-toast
import Link from 'next/link';
import * as THREE from 'three';
import { ArrowLeft, Info, Users, Calendar, Shield, AlertTriangle, CheckCircle, Plus, Minus, BarChart3, Heart, MessageCircle, Trash2, Edit, Droplet, Hash, Coins, User, Clock, Copy, TrendingUp, Activity, ChevronDown, Share2, Share, Search, Tags, X } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import EnhancedTradingViewChart from '../../../src/components/EnhancedTradingViewChart';
import api from '../../../src/services/api';
import ShareTokenModal from '../../../src/components/ShareTokenModal';
import { copyToClipboard, copyAddress } from '../../../src/utils/copyToClipboard';

import ElasticSlider from '../../../src/components/ElasticSlider';

// Styled toast helpers for consistent theming
const toastStyles = {
  success: {
    style: {
      background: 'rgba(0, 0, 0, 0.9)',
      backdropFilter: 'blur(20px)',
      color: '#22c55e',
      border: '1px solid rgba(34, 197, 94, 0.2)',
      borderRadius: '12px',
      fontSize: '14px',
      fontWeight: '600',
      padding: '12px 16px',
      boxShadow: '0 4px 16px rgba(34, 197, 94, 0.15)',
    },
    iconTheme: {
      primary: '#22c55e',
      secondary: '#000',
    },
  },
  error: {
    style: {
      background: 'rgba(0, 0, 0, 0.9)',
      backdropFilter: 'blur(20px)',
      color: '#ef4444',
      border: '1px solid rgba(239, 68, 68, 0.2)',
      borderRadius: '12px',
      fontSize: '14px',
      fontWeight: '600',
      padding: '12px 16px',
      boxShadow: '0 4px 16px rgba(239, 68, 68, 0.15)',
    },
    iconTheme: {
      primary: '#ef4444',
      secondary: '#000',
    },
  },
};

const showSuccessToast = (message) => toast.success(message, toastStyles.success);
const showErrorToast = (message) => toast.error(message, toastStyles.error);



import { FaAtom, FaRocket, FaMicrochip, FaBrain, FaSatellite, FaRobot, FaUsers, FaCoins, FaUser, FaClock, FaCopy, FaExternalLinkAlt, FaComments } from 'react-icons/fa';

import { useMainContext } from '../../../src/contexts/MainContext';
import { useWalletModal } from '@solana/wallet-adapter-react-ui';
import { useHoldersContext } from '../../../src/contexts/HoldersContext';
import { useTradingContext } from '../../../src/contexts/TradingContext';
import { useHolders } from '../../../src/hooks/useHolders';
import { deriveSpecialAddresses } from '../../../src/utils/addressDerivation';

import LoadingSpinner from '../../../src/components/LoadingSpinner';
import { FaRegCopy } from 'react-icons/fa';
const telegramIcon = '/icons8-telegram-logo.svg';
const xIcon = '/x-social-media-white-icon.svg';
const globeIcon = '/globe.svg';

import { connectSolanaWallet, getTokenBalance } from '../../../src/services/blockchain/solana.js';
import { handleImageError, getBestImageSource } from '../../../src/utils/imageUtils';
import HologramShare from '../../../src/components/HologramShare';
import { formatPrice, formatLargeNumber, formatPriceDecimal, formatLargeNumberINR } from '../../../src/utils/formatters.js';
import { calculatePrice, calculateBondingCurveProgressFromTokens } from '../../../src/utils/bondingCurve.js';


import { useTradeTransactions } from '../../../src/hooks/trade/useTradeTransactions';
import useTxStatusHook from '../../../src/hooks/toast/useTxStatus';
import { useTradeUI } from '../../../src/hooks/trade/useTradeUI';
import { useTokenStore } from '../../../src/store/useTokenStore';
// Raydium data adapter - replaces legacy useTradeData, useLiveTrades, and useBlockchainTrades
import { useRaydiumTradeAdapter } from '../../../src/hooks/raydium/useRaydiumTradeAdapter';
import { useSolPrice } from '../../../src/contexts/solPriceContext';
// Removed: useRealTimeMetrics - data comes from useRaydiumTradeAdapter now
import { useRealTimeVolume } from '../../../src/hooks/useRealTimeVolume';
import { useRealTimePriceFeed } from '../../../src/hooks/useRealTimePriceFeed';
import socketService from '../../../src/services/socketService';

import { useRecentTokens } from '../../../src/hooks/useRecentTokens';
import { useSolanaConnection } from '../../../src/contexts/SolanaConnectionContext';
import { Connection, PublicKey, LAMPORTS_PER_SOL } from '@solana/web3.js';
import { getAssociatedTokenAddress } from '@solana/spl-token';
import { Buffer } from 'buffer';

import { Trustfun_PROGRAM_ID } from '../../../src/services/blockchain/solana.js';
import { decodeBondingCurveAccount } from '../../../src/utils/solana/decodeBondingCurveAccount.js';
import Decimal from 'decimal.js';
import { calculateTokensForSol, calculateSolForTokens } from '../../../src/utils/raydiumCalculations';

// Custom Tooltip Component for instant appearance (same as TokenCard)
const InstantTooltip = ({ children, content }) => {
  const [isVisible, setIsVisible] = useState(false);
  const [position, setPosition] = useState({ top: 0, left: 0 });
  const triggerRef = useRef(null);

  const updatePosition = () => {
    if (triggerRef.current) {
      const rect = triggerRef.current.getBoundingClientRect();
      setPosition({
        top: rect.top - 35, // Position above the input field with more space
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
          className="fixed px-3 py-2 bg-black/90 backdrop-blur-md text-yellow-400 text-xs rounded-lg border border-yellow-400/60 whitespace-nowrap z-[2147483647] pointer-events-none shadow-lg"
          style={{
            top: position.top,
            left: position.left,
            transform: 'translateX(-50%)'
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

const INFO_TOOLTIPS = {
  slippage: 'Maximum price movement you\'ll tolerate for this trade. Higher slippage increases the chance of execution but may result in a worse price.',
  mev: 'Protects your transaction from being exploited by bots or validators for profit.'
};




// Unified Analytics Panel Component - Pump.fun Style (Desktop Only)
function UnifiedAnalyticsPanel({
  // Trades props
  liveTrades,
  isLoadingTrades,
  tokenInfo,
  refreshTrades,
  // Holders props
  realTimeHolders,
  holdersLoading,
  holdersError,
  specialAddresses,
  formatLargeNumber,
  solPrice,
  FaClock,
  FaExternalLinkAlt,
  FaUser,
  LoadingSpinner,
  // Currency pair info
  isUSD1Pair
}) {
  const [activeTab, setActiveTab] = useState('trades');
  const { usdToInr } = useMainContext();

  // Helper to format SOL amount
  const formatSOL = (solAmount) => {
    if (!solAmount || solAmount === 0) return '0';
    if (solAmount < 0.001) return solAmount.toFixed(4);
    if (solAmount < 1) return solAmount.toFixed(3);
    return solAmount.toFixed(2);
  };

  // Helper to format token amount
  const formatTokenAmount = (amount) => {
    if (!amount || amount === 0) return '0';
    return formatLargeNumber(amount, { showCurrency: false, decimals: 1 });
  };

  // Helper to shorten transaction hash
  const shortenHash = (hash) => {
    if (!hash) return '';
    return hash.length > 8 ? `${hash.slice(0, 4)}...${hash.slice(-4)}` : hash;
  };

  // Helper to shorten wallet address
  const shortenAddress = (address) => {
    if (!address) return '';
    return address.length > 8 ? `${address.slice(0, 4)}...${address.slice(-4)}` : address;
  };

  return (
    <div className="mt-6 bg-zinc-900/30 backdrop-blur-lg border border-white/5 rounded-2xl overflow-hidden shadow-lg">
      {/* Tab Header */}
      <div className="flex items-center gap-2 border-b border-white/5 px-4 py-2 bg-black/40">
        <button
          onClick={() => setActiveTab('trades')}
          className={`px-4 py-3 text-base font-bold transition-all duration-200 relative ${activeTab === 'trades'
            ? 'text-white'
            : 'text-gray-400 hover:text-gray-300'
            }`}
        >
          Trades
          {activeTab === 'trades' && (
            <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-gradient-to-r from-yellow-400 to-amber-500"></div>
          )}
        </button>
        <button
          onClick={() => setActiveTab('holders')}
          className={`px-4 py-3 text-base font-bold transition-all duration-200 relative ${activeTab === 'holders'
            ? 'text-white'
            : 'text-gray-400 hover:text-gray-300'
            }`}
        >
          Holders
          {activeTab === 'holders' && (
            <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-gradient-to-r from-yellow-400 to-amber-500"></div>
          )}
        </button>

      </div>

      {/* Tab Content */}
      <div className="h-[32rem] flex flex-col overflow-hidden">
        {/* Trades Tab */}
        {activeTab === 'trades' && (
          <div className="flex-1 flex flex-col overflow-hidden">
            {tokenInfo?.status === 'draft' ? (
              <div className="flex-1 flex items-center justify-center text-gray-400">
                No data
              </div>
            ) : isLoadingTrades ? (
              <div className="flex-1 flex items-center justify-center">
                <LoadingSpinner size="md" />
              </div>
            ) : (Array.isArray(liveTrades) && liveTrades.length === 0) ? (
              <div className="flex-1 flex items-center justify-center text-gray-400">
                No recent trades
              </div>
            ) : (
              <>
                {/* Table Header */}
                <div className="grid grid-cols-6 gap-4 px-4 py-3 border-b border-yellow-400/30 bg-black/10 text-xs font-medium text-gray-400">
                  <div>Age</div>
                  <div>Type</div>
                  <div>Value</div>
                  <div>Amount</div>
                  <div>Transaction</div>
                  <div>Wallet</div>
                </div>
                {/* Table Body */}
                <div className="flex-1 overflow-y-auto scrollbar-hide">
                  {Array.isArray(liveTrades) ? liveTrades.map((trade, index) => (
                    <div
                      key={trade.id || trade.signature || index}
                      className="grid grid-cols-6 gap-4 px-4 py-3 border-b border-yellow-400/20 hover:bg-yellow-400/10 hover:border-yellow-400/40 transition-all duration-200 group"
                    >
                      <div className="text-xs text-gray-300 flex items-center">
                        {trade.timeAgo || 'now'}
                      </div>
                      <div className="flex items-center">
                        <span className={`text-xs font-medium ${trade.type === 'buy'
                          ? 'text-green-400'
                          : 'text-red-400'
                          }`}>
                          {trade.type === 'buy' ? 'Buy' : 'Sell'}
                        </span>
                      </div>
                      <div className={`text-xs font-mono ${trade.type === 'buy'
                        ? 'text-green-400'
                        : 'text-red-400'
                        }`}>
                        {isUSD1Pair
                          ? (usdToInr ? `₹${((trade.solAmount || 0) * usdToInr).toLocaleString('en-IN', { maximumFractionDigits: 2 })}` : `$${(trade.solAmount || 0).toFixed(2)}`)
                          : (solPrice && usdToInr
                            ? `₹${((trade.solAmount || 0) * solPrice * usdToInr).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`
                            : (solPrice
                              ? `$${((trade.solAmount || 0) * solPrice).toFixed(2)}`
                              : formatSOL(trade.solAmount)
                            )
                          )
                        }
                      </div>
                      <div className="text-xs text-gray-300 font-mono">
                        {trade.formattedAmount || formatTokenAmount(trade.amount)}
                      </div>
                      <div className="flex items-center">
                        {trade.signature ? (
                          <a
                            href={`https://www.orbmarkets.io/tx/${trade.signature}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-xs text-yellow-400 hover:text-yellow-200 font-mono flex items-center gap-1 transition-colors group-hover:text-yellow-200"
                          >
                            {shortenHash(trade.signature)}
                            <FaExternalLinkAlt className="w-3 h-3 opacity-0 group-hover:opacity-100 transition-opacity" />
                          </a>
                        ) : (
                          <span className="text-xs text-gray-500">-</span>
                        )}
                      </div>
                      <div className="flex items-center">
                        {trade.user ? (
                          <a
                            href={`https://www.orbmarkets.io/address/${trade.user}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-xs text-yellow-400 hover:text-yellow-200 font-mono flex items-center gap-1 transition-colors group-hover:text-yellow-200"
                          >
                            {trade.userShort || shortenAddress(trade.user)}
                            <FaExternalLinkAlt className="w-3 h-3 opacity-0 group-hover:opacity-100 transition-opacity" />
                          </a>
                        ) : (
                          <span className="text-xs text-gray-500">-</span>
                        )}
                      </div>
                    </div>
                  )) : (
                    <div className="flex items-center justify-center py-8 text-gray-400">
                      Invalid trade data
                    </div>
                  )}
                </div>
                {/* Load More */}
                {Array.isArray(liveTrades) && liveTrades.length > 0 && refreshTrades?.loadMore && (
                  <div className="border-t border-yellow-400/30 px-4 py-3 bg-black/10">
                    <button
                      onClick={refreshTrades.loadMore}
                      disabled={refreshTrades.isLoadingMore || !refreshTrades.hasMore}
                      className="w-full px-4 py-2 bg-white/5 hover:bg-yellow-400/20 disabled:bg-white/5 disabled:cursor-not-allowed text-white disabled:text-gray-500 text-sm rounded border border-yellow-400/30 disabled:border-white/5 transition-all duration-200 flex items-center justify-center gap-2"
                    >
                      {refreshTrades.isLoadingMore ? (
                        <>
                          <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                          Loading...
                        </>
                      ) : refreshTrades.hasMore ? (
                        'Load More Trades'
                      ) : (
                        'No More Trades'
                      )}
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        )}

        {/* Holders Tab */}
        {activeTab === 'holders' && (
          <div className="flex-1 flex flex-col overflow-hidden">
            {holdersLoading ? (
              <div className="flex-1 flex items-center justify-center">
                <LoadingSpinner size="md" />
              </div>
            ) : holdersError ? (
              <div className="flex-1 flex items-center justify-center text-red-400">
                Failed to load holders data
              </div>
            ) : realTimeHolders && realTimeHolders.length > 0 ? (
              <>
                {/* Table Header */}
                <div className="grid grid-cols-6 gap-4 px-4 py-3 border-b border-yellow-400/30 bg-black/10 text-xs font-medium text-gray-400">
                  <div>#</div>
                  <div>Wallet</div>
                  <div>Value</div>
                  <div>Amount</div>
                  <div>% Held</div>
                  <div></div>
                </div>
                {/* Table Body */}
                <div className="flex-1 overflow-y-auto scrollbar-hide">
                  {realTimeHolders
                    .filter(holder => holder.percentage > 0) // Exclude 0.0% holders
                    .map((holder, index) => {
                      const isOwnerAta = holder.address === specialAddresses.ownerAta;
                      const poolVaults = specialAddresses.poolVaults || [];

                      // Specific pool identification for Raydium 2-phase tokens
                      let isRaydiumPool = false;
                      const isGraduated = tokenInfo?.migrateAmmId || tokenInfo?.graduated;

                      if (!isGraduated) {
                        // Curve Phase: Check if this is vaultA (holds unsold tokens)
                        const poolVaultA = tokenInfo?.poolVaultA;
                        if (poolVaultA && holder.address === poolVaultA) {
                          isRaydiumPool = true;
                        }
                      } else {
                        // Pool Phase: Check AMM vault addresses (baseVault and quoteVault)
                        // First try poolKeys from poolInfo
                        const poolKeys = tokenInfo?.poolKeys || tokenInfo?.poolInfo?.poolKeys;
                        if (poolKeys) {
                          const baseVault = poolKeys.baseVault?.toBase58?.() || poolKeys.baseVault;
                          const quoteVault = poolKeys.quoteVault?.toBase58?.() || poolKeys.quoteVault;
                          if (holder.address === baseVault || holder.address === quoteVault) {
                            isRaydiumPool = true;
                          }
                        }

                        // Fallback: Check direct poolVaultA/B from tokenInfo
                        if (!isRaydiumPool) {
                          if (holder.address === tokenInfo?.poolVaultA || holder.address === tokenInfo?.poolVaultB) {
                            isRaydiumPool = true;
                          }
                        }
                      }

                      const isPoolVault = poolVaults.includes(holder.address) ||
                        holder.address === specialAddresses.poolVault ||
                        isRaydiumPool;
                      const isMintVault = holder.address === specialAddresses.mintVault;
                      const isLiquidityPool = isPoolVault || isMintVault;

                      return (
                        <div
                          key={holder.address}
                          className={`grid grid-cols-6 gap-4 px-4 py-3 border-b border-yellow-400/20 hover:bg-yellow-400/10 hover:border-yellow-400/40 transition-all duration-200 group ${isLiquidityPool ? 'bg-gradient-to-r from-purple-500/10 to-amber-500/10' : ''
                            }`}
                        >
                          <div className="text-xs text-gray-300 flex items-center font-medium">
                            {holder.rank || index + 1}
                          </div>
                          <div className="flex items-center gap-2 min-w-0">
                            <span className={`text-xs font-mono whitespace-nowrap flex items-center gap-1 ${isOwnerAta
                              ? 'bg-gradient-to-r from-amber-400 via-yellow-400 to-emerald-400 bg-clip-text text-transparent font-bold'
                              : 'text-white'
                              }`}>
                              {isLiquidityPool ? (
                                <>
                                  <span className="hidden md:inline">Liquidity Pool</span>
                                  <span className="md:hidden">Pool</span>
                                  <Droplet className="w-3 h-3 text-yellow-400 flex-shrink-0" />
                                </>
                              ) : (
                                shortenAddress(holder.address)
                              )}
                            </span>
                            <a
                              href={`https://www.orbmarkets.io/address/${holder.address}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-yellow-400 hover:text-yellow-300 transition-colors opacity-0 group-hover:opacity-100"
                            >
                              <FaExternalLinkAlt className="w-3 h-3" />
                            </a>
                            {isOwnerAta && (
                              <div className="w-4 h-4 bg-purple-500/20 rounded-full flex items-center justify-center" title="Token Creator">
                                <FaUser className="w-2 h-2 text-white" />
                              </div>
                            )}
                          </div>
                          <div className="text-xs text-white font-mono flex items-center">
                            {holder.usdValue && usdToInr ? formatLargeNumberINR(holder.usdValue * usdToInr, { showCurrency: true, decimals: 2 }) : (holder.usdValue ? `$${formatLargeNumber(holder.usdValue, { showCurrency: false, decimals: 1 })}` : '-')}
                          </div>
                          <div className="text-xs text-gray-300 font-mono">
                            {formatTokenAmount(holder.amount)}
                          </div>
                          <div className="flex items-center gap-2">
                            <div className="flex-1 bg-white/5 rounded-full h-1.5 overflow-hidden">
                              <div
                                className="h-full bg-gradient-to-r from-yellow-400 to-yellow-600 transition-all duration-300"
                                style={{ width: `${Math.min(holder.percentage || 0, 100)}%` }}
                              ></div>
                            </div>
                            <span className="text-xs text-gray-300 font-medium min-w-[3rem] text-right">
                              {holder.percentage?.toFixed(2) || '0.00'}%
                            </span>
                          </div>
                          <div></div>
                        </div>
                      );
                    })}
                </div>
              </>
            ) : (
              <div className="flex-1 flex items-center justify-center text-gray-400">
                No holders found
              </div>
            )}
          </div>
        )}


      </div>
    </div>
  );
}

export default function Trade() {
  const router = useRouter();

  // Simple approach like Trustfun - no complex initialization
  const [isInitialized] = useState(true);
  const [isShareModalOpen, setIsShareModalOpen] = useState(false);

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
  const { usdToInr } = mainContext;
  // const { showToast } = useToast(); // Removed custom toast

  // Get wallet modal control
  const { setVisible } = useWalletModal();

  const wallet = mainContext.wallet || null;
  const chain = mainContext.chain || null;
  const isConnected = mainContext.isConnected || false;

  // Create connection object for USD1 balance fetching (matches LaunchTokenApp)
  const [connection] = useState(() => new Connection('https://mainnet.helius-rpc.com/?api-key=27c7be83-a1d6-4853-aea0-84780643f593', 'confirmed'));

  // Convert wallet string to PublicKey for balance fetching (matches LaunchTokenApp)
  const walletPublicKey = wallet ? new PublicKey(wallet) : null;

  const connectWalletStore = mainContext.connectWallet || (() => { });
  const disconnectWallet = mainContext.disconnectWallet || (() => { });

  // User authentication state for custodial wallet detection
  const { user, isAuthenticated } = mainContext || { user: null, isAuthenticated: false };


  // Check for newly created token and trigger confetti
  const confettiTriggered = useRef(false);
  useEffect(() => {
    const searchParams = new URLSearchParams(window.location.search);
    const isNewlyCreated = searchParams.get('created') === 'true';

    if (isNewlyCreated && typeof window !== 'undefined' && !confettiTriggered.current) {
      confettiTriggered.current = true;

      // Clean URL by removing the created parameter
      const newUrl = window.location.pathname;
      window.history.replaceState({}, '', newUrl);

      // Trigger confetti celebration
      setTimeout(() => {
        confetti({
          particleCount: 200,
          spread: 70,
          origin: { y: 0.6 },
          colors: ['#66FF99', '#00FFC6', '#4ECDC4', '#FFD93D', '#FF6B6B'],
          gravity: 0.8,
          drift: 0.1
        });

        // Additional burst after a short delay
        setTimeout(() => {
          confetti({
            particleCount: 100,
            spread: 100,
            origin: { y: 0.4 },
            colors: ['#66FF99', '#00FFC6', '#4ECDC4', '#FFD93D'],
            gravity: 0.6,
            drift: 0.2
          });
        }, 500);
      }, 1000); // Small delay to let page load
    }
  }, []);

  // Real-time updates now handled by Raydium APIs + Solana RPC (no NATS needed)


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

  // Data state - using Raydium adapter (replaces useTradeData)
  const {
    tokenInfo: raydiumTokenInfo,
    isLoading: tokenLoading,
    isError,
    refetch: refetchToken,
    liveTrades,
    isLoadingTrades,
    refreshTrades,
    realTimeHolders: raydiumHolders,
    holdersLoading: raydiumHoldersLoading,
    holdersError: raydiumHoldersError
  } = useRaydiumTradeAdapter(address);

  // State setters for backward compatibility
  const [tokenInfo, setTokenInfo] = useState(null);
  const [analytics, setAnalytics] = useState(null);
  const [isImagePreviewOpen, setIsImagePreviewOpen] = useState(false);

  // Update tokenInfo when Raydium data changes
  useEffect(() => {
    if (raydiumTokenInfo) {
      setTokenInfo(raydiumTokenInfo);
      setAnalytics({
        marketCapUSD: raydiumTokenInfo.market_cap,
        volume24h: raydiumTokenInfo.volume24h,
        holders: raydiumHolders?.length || 0
      });
    }
  }, [raydiumTokenInfo, raydiumHolders]);

  // Memoize mintInfo and mintBInfo to prevent unnecessary chart re-renders
  const memoizedMintInfo = useMemo(() => {
    if (!tokenInfo) return null;
    return {
      mint: tokenInfo.address,
      symbol: tokenInfo.symbol,
      name: tokenInfo.name,
      decimals: tokenInfo.decimals,
      supply: tokenInfo.totalSupply
    };
  }, [tokenInfo?.address, tokenInfo?.symbol, tokenInfo?.name, tokenInfo?.decimals, tokenInfo?.totalSupply]);

  const memoizedMintBInfo = useMemo(() => ({
    address: 'So11111111111111111111111111111111111111112',
    symbol: 'SOL',
    decimals: 9
  }), []);

  // SOL price from context (keep existing)
  const { price: solPrice, setPrice: setSolPrice } = useSolPrice();

  // Input Currency Logic for USD1 pairs
  const [inputToken, setInputToken] = useState('SOL');
  const [showCurrencyDropdown, setShowCurrencyDropdown] = useState(false);

  // Memoize isUSD1Pair check
  const isUSD1Pair = useMemo(() => {
    const USD1_MINT = 'USD1ttGY1N17NEEHLmELoaybftRBUSErhqYiQzvEmuB';
    return (
      (tokenInfo?.bondingCurve === USD1_MINT) ||
      (tokenInfo?.mintB === USD1_MINT) ||
      (tokenInfo?.mintB?.address === USD1_MINT) ||
      (tokenInfo?.quoteMint === USD1_MINT) ||
      (tokenInfo?.configInfo?.mintB === USD1_MINT) ||
      (tokenInfo?.poolInfo?.quoteMint === USD1_MINT)
    );
  }, [tokenInfo]);

  //  Auto-set default input token
  useEffect(() => {
    if (isUSD1Pair) {
      setInputToken('USD1');
    } else {
      setInputToken('SOL');
    }
  }, [isUSD1Pair]);


  // USD1 Balance for Auto-Swap warning
  const [usd1Balance, setUsd1Balance] = useState(0);
  useEffect(() => {
    if (!walletPublicKey || !connection) return;
    const fetchUsd1Balance = async () => {
      try {
        const usd1Mint = new PublicKey('USD1ttGY1N17NEEHLmELoaybftRBUSErhqYiQzvEmuB');
        const ata = await getAssociatedTokenAddress(usd1Mint, walletPublicKey);
        const acc = await connection.getTokenAccountBalance(ata);
        setUsd1Balance(acc.value.uiAmount || 0);
      } catch (e) { setUsd1Balance(0); }
    };
    fetchUsd1Balance();
    const i = setInterval(fetchUsd1Balance, 5000);
    return () => clearInterval(i);
  }, [walletPublicKey, connection]);

  // Other dev tokens - will need backend fallback for this
  const otherDevTokens = [];
  const loadingOtherTokens = false;
  const devWallet = tokenInfo?.creatorWallet;

  // Debug logging removed - issue identified and fixed

  // Derive priceUSD for holder calculations
  let priceUsd = null;

  // Method 1: Use currentPrice in SOL from pool info if available
  if (typeof tokenInfo?.currentPrice === 'number' && tokenInfo.currentPrice > 0 && typeof solPrice === 'number' && solPrice > 0 && tokenInfo?.status !== 'draft') {
    // tokenInfo.currentPrice is the price in SOL (from raydiumPoolInfo.price)
    // Convert to USD: price_in_sol * sol_price_usd
    priceUsd = tokenInfo.currentPrice * solPrice;
  }
  // Method 2: Calculate from marketCap and supply (Raydium API data)
  else if (tokenInfo?.marketCap > 0 && tokenInfo?.totalSupply > 0) {
    // Raydium API returns marketCap in USD and supply as total tokens
    // price_per_token = marketCap_USD / total_supply
    priceUsd = tokenInfo.marketCap / tokenInfo.totalSupply;
  }
  // Method 3: For draft tokens, use analytics
  else if (tokenInfo?.status === 'draft') {
    const circulating = 1_000_000_000; // approximate total tokens
    const mcap = analytics?.marketCapUSD;
    if (typeof mcap === 'number' && mcap > 0 && circulating > 0) {
      priceUsd = mcap / circulating;
    }
  }

  // Real-time holders data now comes from useRaydiumTradeAdapter above
  // Using raydiumHolders, raydiumHoldersLoading, raydiumHoldersError
  // Enrich holders with USD value calculation
  const realTimeHolders = useMemo(() => {
    if (!Array.isArray(raydiumHolders)) return [];

    // If we don't have a price, return holders without usdValue
    if (!priceUsd || priceUsd <= 0) {
      return raydiumHolders;
    }

    // Calculate USD value for each holder
    const enriched = raydiumHolders.map(holder => ({
      ...holder,
      usdValue: (holder.amount || 0) * priceUsd
    }));

    return enriched;
  }, [raydiumHolders, priceUsd]);

  const holdersLoading = raydiumHoldersLoading;
  const holdersError = raydiumHoldersError;

  // Derive special addresses in parent component (Raydium-style)
  const [specialAddresses, setSpecialAddresses] = useState({
    ownerAta: null,
    poolVault: null,
    poolVaults: [],
    mintVault: null
  });

  useEffect(() => {
    if (!address || !tokenInfo?.creatorWallet) return;


    // For Raydium tokens, use Raydium SDK to derive addresses like official frontend
    const deriveRaydiumAddresses = async () => {
      try {
        const { getPdaLaunchpadVaultId, getATAAddress, DEV_LAUNCHPAD_PROGRAM, TOKEN_PROGRAM_ID } = await import('@raydium-io/raydium-sdk-v2');

        const mintPk = new PublicKey(address);
        const creatorPk = new PublicKey(tokenInfo.creatorWallet);
        const poolId = tokenInfo.poolId;

        // Derive creator's ATA (ownerAta)
        const { publicKey: ownerAta } = getATAAddress(creatorPk, mintPk, TOKEN_PROGRAM_ID);

        let mintVault = null;
        let poolVault = null;
        let poolVaults = [];

        if (poolId) {
          try {
            const poolPk = new PublicKey(poolId);
            // Correct Mainnet Launchpad Program ID derived from on-chain analysis
            const LAUNCHPAD_PROGRAM_ID = new PublicKey('LanMV9sAd7wArD4vJFi2qDdfnVhFxYSUg6eADduJ3uj');

            // Derive launchpad vault using the correct program ID
            const { publicKey: launchpadVault } = getPdaLaunchpadVaultId(LAUNCHPAD_PROGRAM_ID, poolPk, mintPk);
            mintVault = launchpadVault.toBase58();

            // For launchpad tokens, the mintVault holds the tokens during bonding curve
            poolVaults.push(mintVault);
          } catch (error) {
            console.warn('Could not derive launchpad vault:', error);
          }
        }

        // Check for AMM pool vault (for graduated tokens)
        if (tokenInfo?.poolVaultA) {
          poolVault = tokenInfo.poolVaultA;
          poolVaults.push(tokenInfo.poolVaultA);
          if (tokenInfo.poolVaultB) {
            poolVaults.push(tokenInfo.poolVaultB);
          }
        }

        const addresses = {
          ownerAta: ownerAta.toBase58(),
          poolVault,
          poolVaults,
          mintVault
        };

        return addresses;
      } catch (error) {
        return null;
      }
    };

    // Always try Raydium derivation first for Raydium tokens
    deriveRaydiumAddresses().then(raydiumAddresses => {
      if (raydiumAddresses) {
        setSpecialAddresses(raydiumAddresses);
      } else {
        // Fall back to Trustfun derivation for backward compatibility
        deriveSpecialAddresses(address, tokenInfo.creatorWallet, tokenInfo)
          .then(setSpecialAddresses)
          .catch(() => { });
      }
    });
  }, [address, tokenInfo?.creatorWallet, tokenInfo?.poolId, tokenInfo?.poolVaultA, tokenInfo?.poolVaultB]);

  // Only use Solana connection for non-draft tokens
  const { status: solanaConnectionStatus, subscribeToAccount, getAccountInfo } = useSolanaConnection();

  // For draft tokens, provide dummy functions to avoid errors (memoized to prevent re-renders)
  const effectiveSolanaConnectionStatus = useMemo(() =>
    tokenInfo?.status === 'draft' ? 'disconnected' : solanaConnectionStatus,
    [tokenInfo?.status, solanaConnectionStatus]
  );

  const effectiveSubscribeToAccount = useMemo(() =>
    tokenInfo?.status === 'draft' ? (() => Promise.resolve(() => { })) : subscribeToAccount,
    [tokenInfo?.status, subscribeToAccount]
  );

  const effectiveGetAccountInfo = useMemo(() =>
    tokenInfo?.status === 'draft' ? (() => Promise.resolve(null)) : getAccountInfo,
    [tokenInfo?.status, getAccountInfo]
  );

  // Blockchain trades now come from useRaydiumTradeAdapter above
  // Already have: liveTrades, isLoadingTrades, refreshTrades
  // Add aliases for backward compatibility
  const tradesError = null;
  const tradesLastUpdate = Date.now();
  const fetchTrades = refreshTrades;


  // Real-time volume tracking
  const {
    volumeData,
    isSubscribed: volumeSubscribed,
    getVWAP,
    getVolumeMetrics
  } = useRealTimeVolume(address, tokenInfo?.status);

  // Real-time price feed for live price display in token card
  const {
    priceFeed,
    currentPrice: livePrice,
    isSubscribed: priceSubscribed
  } = useRealTimePriceFeed(address, tokenInfo?.status);

  // Calculate live market cap USD from real-time price feed
  const liveMarketCapUSD = priceFeed?.marketCapInSOL && solPrice
    ? priceFeed.marketCapInSOL * solPrice
    : null;

  // Raydium-style pool state: derive directly from tokenInfo (no useEffect needed)
  // 0 = Funding/Normal, 1 = Ready to Migrate, 2 = Migrated
  const poolState = useMemo(() => {
    if (!tokenInfo) return 0;
    const finishingRate = tokenInfo.finishingRate || 0;
    const hasMigrateAmmId = !!tokenInfo.migrateAmmId;

    if (hasMigrateAmmId) return 2; // migrated
    if (finishingRate >= 100) return 1; // ready to migrate
    return 0; // funding/normal
  }, [tokenInfo?.finishingRate, tokenInfo?.migrateAmmId]);

  const isMigrating = poolState === 1;
  const isLanded = poolState === 2;

  // Creator username (just use wallet address, no backend fetch)
  const creatorUsername = tokenInfo?.creatorWallet
    ? tokenInfo.creatorWallet.slice(0, 6)
    : 'Anonymous';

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
    sellPresets, // Fixed sell presets
    isEditingBuyPresets,
    setIsEditingBuyPresets,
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
  } = useTradeUI(wallet, tokenInfo, isUSD1Pair);

  // Load correct presets when inputToken changes (must be after useTradeUI)
  useEffect(() => {
    if (typeof window === 'undefined' || typeof localStorage === 'undefined') return;

    const buyPresetsKey = inputToken === 'USD1' ? 'buyPresetsUSD1' : 'buyPresets';
    const defaultPresets = inputToken === 'USD1' ? [10, 50, 100, 200] : [0.01, 0.1, 1, 10];

    try {
      const saved = localStorage.getItem(buyPresetsKey);
      if (saved) {
        setBuyPresets(JSON.parse(saved));
      } else {
        setBuyPresets(defaultPresets);
      }
    } catch (error) {
      console.error('Failed to load presets:', error);
      setBuyPresets(defaultPresets);
    }
  }, [inputToken, setBuyPresets]);


  // Use balance from Raydium adapter (already fetched correctly)
  const sellTokenBalance = useMemo(() => {
    const balance = tokenInfo?.walletTokenBalance;

    if (!balance || balance === 0 || balance === '0') {
      return new Decimal(0);
    }

    return new Decimal(balance);
  }, [tokenInfo?.walletTokenBalance]);

  // Simple approach like Trustfun - no complex WebSocket cycling
  const [isWebSocketConnected] = useState(false);

  // Dynamic browser tab title with market cap and trend
  useEffect(() => {
    if (!tokenInfo) return;

    const symbol = tokenInfo.symbol || 'TOKEN';
    const marketCap = tokenInfo.marketCap || tokenInfo.market_cap || 0;
    const priceChange24h = tokenInfo.priceChange24h || tokenInfo.price_change_24h || 0;

    // Format market cap
    let mcFormatted;
    if (marketCap >= 1_000_000) {
      mcFormatted = `$${(marketCap / 1_000_000).toFixed(2)}M`;
    } else if (marketCap >= 1_000) {
      mcFormatted = `$${(marketCap / 1_000).toFixed(2)}K`;
    } else {
      mcFormatted = `$${marketCap.toFixed(2)}`;
    }

    // Determine trend arrow
    const arrow = priceChange24h >= 0 ? '↑' : '↓';

    // Update title: "SYMBOL ↑ $4.06K | Trustfun"
    document.title = `${symbol} ${arrow} ${mcFormatted} | Trustfun`;

    // Cleanup: reset to default on unmount
    return () => {
      document.title = 'Trustfun';
    };
  }, [tokenInfo?.symbol, tokenInfo?.marketCap, tokenInfo?.market_cap, tokenInfo?.priceChange24h, tokenInfo?.price_change_24h]);



  const mintPublicKey = useMemo(() => {
    // Skip Solana connections for draft tokens
    if (tokenInfo?.status === 'draft') {
      return null;
    }

    const candidate = tokenInfo?.mint || tokenInfo?.address || address;
    if (!candidate) return null;
    try {
      return new PublicKey(candidate);
    } catch (mintError) {
      return null;
    }
  }, [tokenInfo?.mint, tokenInfo?.address, tokenInfo?.status, address]);

  const bondingCurvePublicKey = useMemo(() => {
    // Skip Solana connections for draft tokens
    if (tokenInfo?.status === 'draft') {
      return null;
    }

    if (tokenInfo?.bondingCurveAddress) {
      try {
        return new PublicKey(tokenInfo.bondingCurveAddress);
      } catch (addressError) {
        // Invalid bonding curve address handled silently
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
      return null;
    }
  }, [tokenInfo?.bondingCurveAddress, mintPublicKey]);

  useEffect(() => {
    // Skip Solana subscriptions for draft tokens
    if (tokenInfo?.status === 'draft') {
      return undefined;
    }

    if (!bondingCurvePublicKey || effectiveSolanaConnectionStatus !== 'connected') {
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

          // Recalculate market cap when price changes (price in lamports * totalSupply / 1e9 * solPrice)
          if (typeof solPrice === 'number' && solPrice > 0) {
            const totalSupply = previous?.totalSupply || 1_000_000_000;
            const priceInSOL = derivedPrice / 1_000_000_000; // Convert lamports to SOL
            const calculatedMarketCap = priceInSOL * solPrice * totalSupply;
            if (calculatedMarketCap > 0) {
              nextFields.marketCap = calculatedMarketCap;
            }
          }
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
        const info = await effectiveGetAccountInfo(bondingCurvePublicKey);
        if (info) {
          applyAccountUpdate(info);
        }
      } catch (initialError) {
        // Initial account state load failed silently
      }
    };

    fetchInitialAccount();

    (async () => {
      try {
        const removeListener = await effectiveSubscribeToAccount(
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
        // Subscription failed silently
      }
    })();

    return () => {
      cancelled = true;
      if (unsubscribe) {
        Promise.resolve(unsubscribe()).catch((cleanupError) => {
          // Cleanup error handled silently
        });
      }
    };
  }, [
    bondingCurvePublicKey,
    effectiveGetAccountInfo,
    effectiveSolanaConnectionStatus,
    effectiveSubscribeToAccount,
    setTokenInfo,
    tokenInfo?.status,
    solPrice, // Add solPrice to recalculate market cap when SOL price changes
  ]);


  // Transaction handling - using custom hook
  const {
    isBuyingToken,
    isSellingToken,
    connectWallet,
    buyToken,
    sellToken
  } = useTradeTransactions();
  const { currentTx } = useTxStatusHook(); // Enable transaction status toasts



  // All data now comes from useRaydiumTradeAdapter - no backend dependencies

  // Optimized state monitoring (reduced logging) - MUST be called before early return
  useEffect(() => {
    if (!Array.isArray(liveTrades)) {
      // liveTrades validation removed
    }
  }, [liveTrades]);

  // ✅ ALL REAL-TIME UPDATES NOW HANDLED BY RAYDIUM APIs + SOLANA RPC:
  // 
  // 📊 Token Data: useRaydiumTradeAdapter → Raydium API (30s refresh)
  // 👥 Holders: useRaydiumHolders → Solana RPC (5s refresh)
  // 📈 Trades: useRaydiumTradeHistory → Raydium API (30s refresh)
  // 💰 Price: useRealTimePriceFeed → Solana account listeners (real-time)
  // 📉 Chart: TradingView datafeed → Raydium/Birdeye APIs + Solana listeners
  // 
  // 🎯 NO BACKEND, NATS, OR DATABASE REQUIRED!
  // 
  // 💬 Comments system below is the ONLY custom Trustfun feature that uses backend API.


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
    { key: 'tradebox', label: 'Swap' },
    { key: 'trades', label: 'Trades' },
    { key: 'holders', label: 'Holders' },
    { key: 'info', label: 'Info' }
  ];

  const formatDate = (iso) => {
    return new Date(iso).toLocaleString();
  };



  const handleCopy = async (text, field) => {
    await copyToClipboard(text, `${field} copied!`);
  };

  // Helper function to format relative time (e.g. "2 hours ago")
  const formatRelativeTime = (dateString) => {
    if (!dateString) return '';
    const date = new Date(dateString);
    const now = new Date();
    const seconds = Math.floor((now - date) / 1000);

    let interval = seconds / 31536000;
    if (interval > 1) return Math.floor(interval) + "y ago";
    interval = seconds / 2592000;
    if (interval > 1) return Math.floor(interval) + "mo ago";
    interval = seconds / 86400;
    if (interval > 1) return Math.floor(interval) + "d ago";
    interval = seconds / 3600;
    if (interval > 1) return Math.floor(interval) + "h ago";
    interval = seconds / 60;
    if (interval > 1) return Math.floor(interval) + "m ago";
    return Math.floor(seconds) + "s ago";
  };

  // Renders a compact token information card similar to the reference preview
  const renderTokenInfoCard = () => {
    if (!tokenInfo) {
      return null;
    }

    const addressToShow = tokenInfo.address;
    const truncated = addressToShow ? `${addressToShow.slice(0, 4)}...${addressToShow.slice(-4)}` : 'N/A';
    // Token address for display
    const tokenMintAddress = address;

    // Derive priceUSD if we have marketCap and a circulating supply approximation
    let priceUsd = null;
    if (typeof tokenInfo.currentPrice === 'number' && typeof solPrice === 'number' && tokenInfo.status !== 'draft') {
      priceUsd = (tokenInfo.currentPrice / 1_000_000_000) * solPrice;
    } else if (tokenInfo.status === 'draft') {
      const circulating = 1_000_000_000; // approximate total tokens
      const mcap = tokenInfo?.marketCap; // From Raydium adapter
      if (typeof mcap === 'number' && mcap > 0 && circulating > 0) {
        priceUsd = mcap / circulating;
      }
    }

    return (
      <div className="mb-6 bg-zinc-900/80 backdrop-blur-2xl border border-yellow-500/20 rounded-2xl p-5 shadow-2xl relative overflow-hidden group">
        <div className="flex items-center gap-4 relative z-10">
          {/* Token Image with Zoom on Hover */}
          {/* Left: Token Image */}
          <div
            onClick={() => setIsImagePreviewOpen(true)}
            className="w-20 h-20 rounded-xl shadow-lg border border-yellow-500/30 flex-shrink-0 relative group/image z-20 peer hover:z-50 cursor-pointer"
          >
            <img
              src={getBestImageSource(tokenInfo)}
              alt={tokenInfo.symbol}
              className={`w-full h-full object-cover transition-transform duration-500 group-hover/image:scale-110 rounded-xl ${tokenInfo.nsfw ? 'blur-lg' : ''}`}
              onError={(e) => handleImageError(e, tokenInfo)}
            />

          </div>
          {/* Marquee Style Injection */}
          <style jsx>{`
            @keyframes marquee {
              0% { transform: translateX(0); }
              100% { transform: translateX(-50%); }
            }
            .animate-marquee {
              animation: marquee 10s linear infinite;
            }
          `}</style>

          {/* Right: Info & Actions */}
          <div className="flex-1 min-w-0 flex flex-col justify-between py-0.5 overflow-hidden">
            <div>
              <div className="flex items-center justify-between mb-1 w-full overflow-hidden h-7">
                {/* Name: Truncate Default, Marquee on Hover */}
                <div className="relative w-full mr-2 group h-full">
                  {/* Default: Truncated */}
                  <h2 className="text-xl font-extrabold text-white truncate absolute inset-0 z-10 group-hover:opacity-0 transition-opacity duration-300">
                    {tokenInfo.name}
                  </h2>

                  {/* Hover: Marquee */}
                  <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-center w-[200%]">
                    <div className="whitespace-nowrap animate-marquee flex">
                      <span className="text-xl font-extrabold text-white mr-8">{tokenInfo.name}</span>
                      <span className="text-xl font-extrabold text-white mr-8">{tokenInfo.name}</span>
                      <span className="text-xl font-extrabold text-white mr-8">{tokenInfo.name}</span>
                      <span className="text-xl font-extrabold text-white mr-8">{tokenInfo.name}</span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 mb-1">
                <span className="font-bold text-yellow-400 text-sm">{tokenInfo.symbol}</span>
                {(() => {
                  const mintB = tokenInfo?.configInfo?.mintB;
                  const mintBAddress = mintB?.toBase58 ? mintB.toBase58() : (typeof mintB === 'string' ? mintB : mintB?.address);
                  const isUSD1Pair = mintBAddress === 'USD1ttGY1N17NEEHLmELoaybftRBUSErhqYiQzvEmuB' ||
                    tokenInfo?.mintB?.symbol === 'USD1' ||
                    tokenInfo?.mintB?.address === 'USD1ttGY1N17NEEHLmELoaybftRBUSErhqYiQzvEmuB';
                  return isUSD1Pair && (
                    <div className="flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-gradient-to-r from-yellow-300 to-yellow-500 border border-yellow-200/50 shadow-[0_0_10px_rgba(234,179,8,0.4)] ml-1 cursor-default" title="Paired with USD1">
                      <img src="/USD1ttGY1N17NEEHLmELoaybftRBUSErhqYiQzvEmuB.webp" className="w-3 h-3 object-contain" alt="USD1" onError={(e) => e.target.style.display = 'none'} />
                      <span className="text-[9px] font-extrabold text-black tracking-wide">USD1</span>
                    </div>
                  );
                })()}
              </div>
            </div>

            <div className="flex items-center gap-2 text-xs text-zinc-500 font-mono mt-0.5">
              <span>{tokenInfo.address?.slice(0, 4)}...{tokenInfo.address?.slice(-4)}</span>
              <button onClick={() => copyToClipboard(tokenInfo.address)} className="hover:text-yellow-400 transition-colors">
                <Copy size={12} />
              </button>
            </div>

            {tokenInfo.creatorWallet && (
              <div className="flex items-center gap-1 text-xs text-zinc-500 font-mono mt-1">
                <span className="text-zinc-600">@</span>
                <Link
                  href={`/profile?address=${tokenInfo.creatorWallet}`}
                  className="text-yellow-400 hover:text-yellow-300 transition-colors flex items-center gap-1"
                >
                  {tokenInfo.creatorWallet.slice(0, 6)}
                </Link>
              </div>
            )}

            {/* Social Icons (Unboxed) + Share (Boxed) - Tightly grouped */}
            <div className="flex items-center gap-2 mt-2">
              {[
                { link: tokenInfo.website, icon: <img src={globeIcon} alt="Web" className="w-4 h-4 opacity-80" /> },
                { link: tokenInfo.twitter, icon: <img src={xIcon} alt="X" className="w-4 h-4 opacity-80" /> },
                { link: tokenInfo.telegram, icon: <img src={telegramIcon} alt="TG" className="w-4 h-4 opacity-80" /> },
              ].map((social, idx) => (
                social.link && (
                  <a
                    key={idx}
                    href={social.link}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="p-1.5 hover:bg-white/10 rounded-lg transition-all opacity-70 hover:opacity-100"
                  >
                    {social.icon}
                  </a>
                )
              ))}

              {/* Share Button - Boxed, no spacer */}
              <button
                onClick={(e) => { e.stopPropagation(); setIsShareModalOpen(true); }}
                className="p-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 border border-white/5 hover:border-white/10 transition-all text-gray-400 hover:text-white flex items-center justify-center w-8 h-8"
                title="Share"
              >
                <Share2 size={14} />
              </button>
            </div>
          </div>

        </div>


        {/* Metrics Grid */}
        < div className="grid grid-cols-2 gap-4 mt-5 pt-4 border-t border-white/5" >
          <div>
            <div className="text-[10px] uppercase tracking-wider text-zinc-500 font-semibold mb-0.5">Market Cap</div>
            <div className="text-lg font-bold text-white">
              {(() => {
                const mcap = tokenInfo?.marketCap || tokenInfo?.market_cap || tokenInfo?.usd_market_cap;
                if (!mcap || mcap <= 0) return 'N/A';
                if (!usdToInr) return '...';
                return formatLargeNumberINR(mcap * usdToInr, { showCurrency: true, decimals: 2 });
              })()}
            </div>
          </div>
          <div>
            <div className="text-[10px] uppercase tracking-wider text-zinc-500 font-semibold mb-0.5">Price</div>
            <div className="text-lg font-bold text-yellow-400">
              {(() => {
                const mcap = tokenInfo?.marketCap || 0;
                const supply = tokenInfo?.supply || 1000000000;
                if (mcap && supply && usdToInr) {
                  const pUsd = mcap / supply;
                  const pInr = pUsd * usdToInr;
                  if (pInr >= 1) return `₹${pInr.toFixed(2)}`;
                  if (pInr >= 0.01) return `₹${pInr.toFixed(4)}`;
                  return `₹${pInr.toFixed(9).replace(/\.?0+$/, '')}`;
                }
                return 'N/A';
              })()}
            </div>
          </div>
          <div>
            <div className="text-[10px] uppercase tracking-wider text-zinc-500 font-semibold mb-0.5">Volume</div>
            <div className="text-sm font-medium text-zinc-300">
              {tokenInfo?.volumeU && usdToInr ? formatLargeNumberINR(tokenInfo.volumeU * usdToInr, { showCurrency: true, decimals: 2 }) : 'N/A'}
            </div>
          </div>
          <div>
            <div className="text-[10px] uppercase tracking-wider text-zinc-500 font-semibold mb-0.5">Created</div>
            <div className="text-sm font-medium text-zinc-300">
              {tokenInfo?.createdAt ? formatRelativeTime(tokenInfo.createdAt) : 'N/A'}
            </div>
          </div>
        </div >

        {/* Bonding Curve */}
        < div className="mt-5" >
          <div className="flex justify-between items-center mb-1.5">
            <span className="text-[10px] uppercase tracking-wider text-zinc-500 font-semibold">Bonding Curve Progress</span>
            <span className="text-xs font-bold text-yellow-400">
              {(() => {
                if (tokenInfo?.migrateAmmId || tokenInfo?.status === 'graduated') return '100%';
                const progress = tokenInfo?.progress || tokenInfo?.finishingRate || 0;
                return `${Math.round(progress)}%`;
              })()}
            </span>
          </div>
          <div className="h-2 bg-zinc-800 rounded-full overflow-hidden relative">
            <div
              className={`${(() => {
                const isGraduated = tokenInfo?.migrateAmmId || tokenInfo?.status === 'graduated';
                const p = tokenInfo?.progress || tokenInfo?.finishingRate || 0;
                return (isGraduated || p >= 100)
                  ? 'h-full rounded-full transition-all duration-300 animated-gradient gradient-gold'
                  : 'h-full rounded-full transition-all duration-300 bg-gradient-to-r from-green-300/0 to-green-300';
              })()}`}
              style={{
                width: `${(() => {
                  const isGraduated = tokenInfo?.migrateAmmId || tokenInfo?.status === 'graduated';
                  const p = tokenInfo?.progress || tokenInfo?.finishingRate || 0;
                  return isGraduated ? 100 : Math.min(p, 100);
                })()}%`
              }}
            />
          </div>
          {
            (() => {
              const isGraduated = tokenInfo?.migrateAmmId || tokenInfo?.status === 'graduated';
              const p = tokenInfo?.progress || tokenInfo?.finishingRate || 0;
              if (isGraduated || p >= 100) {
                return (
                  <div className="mt-2 text-center">
                    <span className="text-xs font-bold text-green-400 uppercase tracking-wide">Coin has graduated!</span>
                  </div>
                );
              }
              return null;
            })()
          }
        </div >


        {/* Full Card Image Overlay (Flip Effect) - Connected via Peer */}
        <div className="absolute inset-0 z-50 pointer-events-none opacity-0 peer-hover:opacity-100 peer-hover:pointer-events-auto transition-all duration-500 ease-out bg-zinc-950 flex flex-col">
          {/* Background Blurred */}
          <div className="absolute inset-0 opacity-30">
            <img
              src={getBestImageSource(tokenInfo)}
              className="w-full h-full object-cover blur-xl scale-110"
              alt=""
            />
          </div>

          {/* Main Image */}
          <div className="relative z-10 w-full h-full p-4 flex flex-col">
            <div className="flex-1 relative rounded-xl overflow-hidden shadow-2xl ring-1 ring-white/10 bg-black/50">
              <img
                src={getBestImageSource(tokenInfo)}
                alt={tokenInfo.symbol}
                className="w-full h-full object-contain"
              />
            </div>
            <div className="mt-4">
              <h2 className="text-2xl font-extrabold text-white leading-tight">{tokenInfo.name}</h2>
              <span className="text-yellow-400 font-bold">${tokenInfo.symbol}</span>
            </div>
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
      showErrorToast('Please enter a valid slippage value between 0.1% and 100%');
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
    showSuccessToast('Slippage value saved!');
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

  return (
    <div className="min-h-screen font-inter overflow-x-hidden relative bg-[#0f0f0f] selection:bg-yellow-500/30 selection:text-yellow-200">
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
        <div className="max-w-[1920px] mx-auto px-4 py-8 flex flex-col relative z-20">
          <div className="grid grid-cols-1 lg:grid-cols-4 gap-8 items-start">

            {/* Chart and Analytics Section - Takes 3/4 of the width, stacked vertically */}
            <div className="lg:col-span-3 flex flex-col gap-6">
              {/* Chart Section */}
              <div className="bg-zinc-900/50 backdrop-blur-xl border border-white/10 rounded-3xl p-1 shadow-2xl ring-1 ring-white/5" style={{ minHeight: isMobile ? '420px' : '500px', overflow: 'visible', position: 'relative', zIndex: 10 }}>
                {/* Enhanced TradingView Chart with SOL/USD and Price/MCap selectors */}
                <div className="w-full rounded-xl overflow-hidden" style={{ height: isMobile ? '420px' : '500px' }}>
                  {(() => {
                    const birdeye = tokenInfo?.migrateAmmId || tokenInfo?.graduated || tokenInfo?.complete;
                    const poolId = birdeye
                      ? `${tokenInfo?.address}_So11111111111111111111111111111111111111112`
                      : (tokenInfo?.poolId || tokenInfo?.address || tokenInfo?.placeholderTokenAddress);

                    return (
                      <EnhancedTradingViewChart
                        poolId={poolId}
                        height={isMobile ? "420px" : "500px"}
                        birdeye={birdeye}
                        mintInfo={memoizedMintInfo || {}}
                        mintBInfo={memoizedMintBInfo}
                        curveType={0}
                        needRefresh={false}
                      />
                    );
                  })()}
                </div>
              </div>

              {/* Unified Analytics Panel - Directly below chart */}
              {!isMobile && (
                <UnifiedAnalyticsPanel
                  // Trades props
                  liveTrades={liveTrades}
                  isLoadingTrades={isLoadingTrades}
                  tokenInfo={tokenInfo}
                  refreshTrades={refreshTrades}
                  // Holders props
                  realTimeHolders={realTimeHolders}
                  holdersLoading={holdersLoading}
                  holdersError={holdersError}
                  specialAddresses={specialAddresses}
                  formatLargeNumber={formatLargeNumber}
                  solPrice={solPrice}
                  FaExternalLinkAlt={FaExternalLinkAlt}
                  FaUser={FaUser}
                  LoadingSpinner={LoadingSpinner}
                  // Currency pair info
                  isUSD1Pair={isUSD1Pair}
                />
              )}
            </div>

            {/* Trading Panel - Takes 1/4 of the width */}
            <div className={`lg:col-span-1 ${isMobile ? 'hidden' : ''} flex flex-col gap-4`}>
              {renderTokenInfoCard()}
              <div className="sticky top-24 bg-zinc-900/80 backdrop-blur-2xl border border-yellow-500/20 rounded-2xl p-6 shadow-2xl shadow-yellow-900/10">


                {/* Buy/Sell Mode Selector */}
                <div className="flex gap-1 mb-4">
                  <button
                    onClick={() => setTradeMode('buy')}
                    className={`flex-1 py-2 px-3 rounded-lg font-semibold transition-all duration-300 ${tradeMode === 'buy'
                      ? 'bg-gradient-to-r from-green-400 to-emerald-400 text-black'
                      : 'bg-black/40 text-gray-400 hover:bg-yellow-400/20'
                      }`}
                  >
                    Buy
                  </button>
                  <button
                    onClick={() => setTradeMode('sell')}
                    className={`flex-1 py-2 px-3 rounded-lg font-semibold transition-all duration-300 ${tradeMode === 'sell'
                      ? 'bg-gradient-to-r from-red-400 to-pink-400 text-white'
                      : 'bg-black/40 text-gray-400 hover:bg-yellow-400/20'
                      }`}
                  >
                    Sell
                  </button>
                </div>

                {/* Slippage Settings */}
                <div className="mb-4">
                  <div className="flex items-center justify-between mb-2">
                    <label className="text-sm text-gray-400">Slippage:
                      {isEditingSlippage ? (
                        <input
                          type="number"
                          value={slippage}
                          onChange={(e) => {
                            const value = parseFloat(e.target.value);
                            if (!isNaN(value) && value >= 0 && value <= 100) {
                              setSlippage(value);
                            }
                          }}
                          onBlur={() => setIsEditingSlippage(false)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === 'Escape') {
                              setIsEditingSlippage(false);
                            }
                          }}
                          className="ml-2 w-16 bg-black/40 border border-yellow-400/30 rounded px-2 py-0.5 text-yellow-400 font-semibold text-sm focus:border-yellow-400 focus:outline-none outline-none focus:ring-0 ring-0"
                          autoFocus
                          min="0"
                          max="100"
                          step="0.1"
                        />
                      ) : (
                        <InstantTooltip content="Click to edit slippage">
                          <span
                            className="ml-2 text-yellow-400 font-semibold cursor-pointer hover:text-yellow-300 transition-colors"
                            onClick={() => setIsEditingSlippage(true)}
                          >
                            {slippage}%
                          </span>
                        </InstantTooltip>
                      )}
                    </label>
                  </div>
                  <div className="px-2">
                    <ElasticSlider
                      value={slippage}
                      maxValue={100}
                      startingValue={0.1}
                      stepSize={0.1}
                      className="slippage-slider"
                      onChange={(value) => {
                        const roundedValue = Math.round(value * 10) / 10;
                        // Only update if value actually changed to prevent unnecessary re-renders
                        if (roundedValue !== slippage) {
                          // Store as percentage (17 = 17%)
                          setSlippage(roundedValue);
                        }
                      }}
                      leftIcon={<Minus className="w-4 h-4 text-red-400" />}
                      rightIcon={<Plus className="w-4 h-4 text-green-400" />}
                    />
                  </div>
                </div>



                {/* Buy Section - Only show when tradeMode is 'buy' */}
                {tradeMode === 'buy' && (
                  <div>
                    <div className="space-y-3">
                      <div>
                        <label className="text-sm text-gray-400">
                          Amount ({inputToken})
                        </label>
                        <div className="relative">
                          <input
                            type="number"
                            value={buyAmount}
                            onChange={(e) => setBuyAmount(e.target.value)}
                            className="w-full bg-black/40 border border-yellow-400/30 rounded-lg pl-3 pr-24 py-2 text-white font-bold focus:border-orange-300 focus:shadow-[0_0_10px_#fdba74] transition-all duration-300 focus:outline-none outline-none focus:ring-0 ring-0 filter-input-no-spinner"
                            placeholder="0.0"
                          />
                          <div className="absolute right-2 top-1/2 transform -translate-y-1/2 z-10">
                            <div
                              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-yellow-400/20 bg-white/5 backdrop-blur-sm transition-all duration-200 ${isUSD1Pair ? 'cursor-pointer hover:bg-white/10 hover:border-yellow-400/40 hover:shadow-[0_0_15px_rgba(250,204,21,0.15)] group' : ''}`}
                              onClick={() => isUSD1Pair && setShowCurrencyDropdown(!showCurrencyDropdown)}
                            >
                              <img src={inputToken === 'USD1' ? '/USD1ttGY1N17NEEHLmELoaybftRBUSErhqYiQzvEmuB.webp' : '/solana-sol-logo.svg'} className="w-4 h-4 rounded-full shadow-sm" alt={inputToken} />
                              <span className={`text-xs font-bold transition-colors ${isUSD1Pair ? 'text-yellow-100 group-hover:text-yellow-400' : 'text-gray-300'}`}>{inputToken}</span>
                              {isUSD1Pair && <ChevronDown className="w-3 h-3 text-gray-400 group-hover:text-yellow-400 transition-colors" />}
                            </div>

                            {showCurrencyDropdown && isUSD1Pair && (
                              <div className="absolute right-0 top-full mt-2 w-32 bg-[#0F0F0F]/95 backdrop-blur-xl border border-yellow-400/20 rounded-xl shadow-[0_8px_32px_rgba(0,0,0,0.5)] z-50 overflow-hidden ring-1 ring-white/5 animate-in fade-in zoom-in-95 duration-100">
                                <div className="p-1.5 space-y-0.5">
                                  <div
                                    className="flex items-center gap-2 px-3 py-2 hover:bg-yellow-400/10 hover:text-yellow-400 rounded-lg cursor-pointer transition-all duration-200 group"
                                    onClick={() => { setInputToken('USD1'); setShowCurrencyDropdown(false); }}
                                  >
                                    <img src="/USD1ttGY1N17NEEHLmELoaybftRBUSErhqYiQzvEmuB.webp" className="w-4 h-4 rounded-full shadow-sm" />
                                    <span className="text-sm font-medium text-gray-200 group-hover:text-yellow-400 transition-colors">USD1</span>
                                  </div>
                                  <div
                                    className="flex items-center gap-2 px-3 py-2 hover:bg-yellow-400/10 hover:text-yellow-400 rounded-lg cursor-pointer transition-all duration-200 group"
                                    onClick={() => { setInputToken('SOL'); setShowCurrencyDropdown(false); }}
                                  >
                                    <img src="/solana-sol-logo.svg" className="w-4 h-4 rounded-full shadow-sm" />
                                    <span className="text-sm font-medium text-gray-200 group-hover:text-yellow-400 transition-colors">SOL</span>
                                  </div>
                                </div>
                              </div>
                            )}
                          </div>
                        </div>
                        {/* Buy presets: buttons by default; editable after pencil */}
                        <div className="mt-2 flex items-center gap-1 flex-wrap">
                          {!isEditingBuyPresets && buyPresets.map((v, idx) => (
                            <button
                              key={idx}
                              onClick={() => setBuyAmount(String(v))}
                              className={`px-2 py-1 text-xs rounded transition-all border ${Number(buyAmount) === v ? 'bg-yellow-400 text-black border-yellow-400' : 'bg-black/40 text-yellow-400 border-yellow-400/40 hover:bg-yellow-400/20'}`}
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
                              className="w-12 px-2 py-1 text-xs rounded bg-black/40 text-yellow-400 border border-yellow-400/40 focus:border-yellow-400 focus:outline-none outline-none focus:ring-0 ring-0 filter-input-no-spinner"
                            />
                          ))}
                          <button
                            title={isEditingBuyPresets ? 'Save presets' : 'Edit presets'}
                            onClick={() => {
                              if (isEditingBuyPresets) {
                                const buyPresetsKey = inputToken === 'USD1' ? 'buyPresetsUSD1' : 'buyPresets';
                                try { localStorage.setItem(buyPresetsKey, JSON.stringify(buyPresets)); showSuccessToast('Buy presets saved'); } catch { }
                                setIsEditingBuyPresets(false);
                              } else {
                                setIsEditingBuyPresets(true);
                              }
                            }}
                            className="ml-1 px-2 py-1 text-xs rounded bg-black/40 text-yellow-300 border border-yellow-400/30 hover:bg-yellow-400/20"
                          >
                            ✎
                          </button>
                        </div>
                      </div>




                      {inputToken === 'USD1' && parseFloat(buyAmount || '0') > usd1Balance && (
                        <div className="mt-2 mb-2 p-2 bg-amber-500/10 border border-amber-500/20 rounded text-xs text-amber-200/90 font-medium">
                          💡 You don't have enough USD1. We will automatically create a swap transaction to make up the difference.
                        </div>
                      )}

                      {/* Replaced 'You'll receive' with dynamic Buy button label */}
                      <button
                        className="w-full bg-gradient-to-r from-green-400 to-emerald-400 text-black py-2 rounded-lg font-semibold hover:from-green-500 hover:to-emerald-500 transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed"
                        onClick={async () => {
                          if (!isConnected) {
                            // Use wallet adapter modal
                            try {
                              setVisible(true);
                            } catch (error) {
                              console.error('Failed to open wallet modal:', error);
                              // Fallback to custom event
                              window.dispatchEvent(new CustomEvent('tf-open-login-modal'));
                            }
                          } else {
                            try {
                              let finalAmount = parseFloat(buyAmount);
                              if (inputToken === 'SOL' && isUSD1Pair && solPrice) {
                                finalAmount = finalAmount * solPrice;
                              }
                              await buyToken(finalAmount, slippage, tokenInfo, {
                                onSent: () => { },
                                onConfirmed: () => { },
                                onError: () => { },
                                onFinally: () => { }
                              });
                            } catch (error) {
                              // Error will be shown via txStatusSubject toast system
                            }
                          }
                        }}
                        disabled={isBuyingToken || (!wallet ? false : !buyAmount) || isMigrating}
                      >
                        {isMigrating ? 'Migrating..' : !wallet ? 'Connect Wallet' : isBuyingToken ? 'Buying...' : (() => {
                          const symbol = tokenInfo?.symbol || 'TOKEN';
                          const solAmount = parseFloat(buyAmount || '0');
                          if (!solAmount || !tokenInfo) return `Buy ${symbol}`;

                          const quoteLogo = inputToken === 'USD1' ? "/USD1ttGY1N17NEEHLmELoaybftRBUSErhqYiQzvEmuB.webp" : "/solana-sol-logo.svg";
                          const quoteAlt = inputToken;

                          try {
                            const expectedTokens = calculateTokensForSol(tokenInfo, solAmount);
                            const tokensNum = parseFloat(expectedTokens);
                            let tokensFormatted;
                            if (tokensNum >= 1_000_000_000) tokensFormatted = `${(tokensNum / 1_000_000_000).toFixed(2)}B`;
                            else if (tokensNum >= 1_000_000) tokensFormatted = `${(tokensNum / 1_000_000).toFixed(2)}M`;
                            else if (tokensNum >= 1_000) tokensFormatted = `${(tokensNum / 1_000).toFixed(2)}K`;
                            else tokensFormatted = tokensNum.toFixed(2);
                            return (
                              <span className="flex items-center justify-center gap-1.5">
                                Buy {solAmount} <img src={quoteLogo} alt={quoteAlt} className={`w-3.5 h-3.5 inline ${inputToken === 'USD1' ? '' : 'brightness-0'}`} /> {tokensFormatted} {symbol}
                              </span>
                            );
                          } catch {
                            return (
                              <span className="flex items-center justify-center gap-1.5">
                                Buy {solAmount} <img src={quoteLogo} alt={quoteAlt} className={`w-3.5 h-3.5 inline ${inputToken === 'USD1' ? '' : 'brightness-0'}`} />
                              </span>
                            );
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
                          className="w-full bg-black/40 border border-red-500/30 rounded-lg px-3 py-2 text-white font-bold focus:border-red-400 focus:shadow-[0_0_10px_rgba(248,113,113,0.4)] transition-all duration-300 focus:outline-none outline-none focus:ring-0 ring-0"
                          placeholder="0"
                        />
                        {/* Sell presets (percentage of balance): buttons -> edit via pencil */}
                        <div className="mt-2 flex items-center gap-1 flex-wrap">
                          {sellPresets.map((p, idx) => (
                            <button
                              key={idx}
                              onClick={() => {
                                // Calculate percentage of balance safely
                                if (sellTokenBalance && sellTokenBalance.gt(0)) {
                                  const amount = sellTokenBalance.mul(p).div(100);
                                  setSellAmount(amount.toFixed(tokenInfo?.decimals || 6));
                                }
                              }}
                              className={`px-2 py-1 text-xs rounded transition-all border ${sellTokenBalance && sellTokenBalance.gt(0) && Number(sellAmount) === sellTokenBalance.mul(p).div(100).toNumber()
                                ? 'bg-gradient-to-r from-red-400 to-pink-400 text-white border-transparent shadow-lg shadow-red-500/20'
                                : 'bg-black/40 text-red-400 border-red-500/30 hover:bg-red-500/10 hover:text-white'
                                }`}
                              disabled={!sellTokenBalance || sellTokenBalance.lte(0)}
                            >
                              {p}%
                            </button>
                          ))}
                        </div>
                      </div>
                      {/* Removed 'You'll receive' field for Sell */}
                      <button
                        className="w-full bg-gradient-to-r from-red-400 to-pink-400 text-white py-2 rounded-lg font-semibold hover:from-red-500 hover:to-pink-500 transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed"
                        onClick={async () => {
                          if (!isConnected) {
                            // Use wallet adapter modal
                            try {
                              setVisible(true);
                            } catch (error) {
                              console.error('Failed to open wallet modal:', error);
                              // Fallback to custom event
                              window.dispatchEvent(new CustomEvent('tf-open-login-modal'));
                            }
                          } else {
                            try {
                              await sellToken(parseFloat(sellAmount), slippage, tokenInfo, {
                                onSent: () => { },
                                onConfirmed: () => { },
                                onError: () => { },
                                onFinally: () => { }
                              });
                            } catch (error) {
                              // Error will be shown via txStatusSubject toast system
                            }
                          }
                        }}
                        disabled={isSellingToken || (!wallet ? false : !sellAmount) || isMigrating}
                      >
                        {isMigrating ? 'Migrating..' : !wallet ? 'Connect Wallet' : isSellingToken ? 'Selling...' : (() => {
                          const symbol = tokenInfo?.symbol || 'TOKEN';
                          const tokenAmount = parseFloat(sellAmount || '0');
                          if (!tokenAmount || !tokenInfo) return `Sell ${symbol}`;
                          const n = tokenAmount;
                          let compact;
                          if (n >= 1_000_000_000) compact = `${(n / 1_000_000_000).toFixed(n % 1_000_000_000 === 0 ? 0 : 1)}B`;
                          else if (n >= 1_000_000) compact = `${(n / 1_000_000).toFixed(n % 1_000_000 === 0 ? 0 : 1)}M`;
                          else if (n >= 1_000) compact = `${(n / 1_000).toFixed(n % 1_000 === 0 ? 0 : 1)}K`;
                          else compact = `${Math.floor(n)}`;

                          try {
                            const expectedSol = calculateSolForTokens(tokenInfo, tokenAmount);
                            const solNum = parseFloat(expectedSol);
                            const solFormatted = solNum.toFixed(solNum < 0.01 ? 4 : 2);
                            return (
                              <span className="flex items-center justify-center gap-1.5">
                                Sell {compact} {symbol} {solFormatted} <img src={isUSD1Pair ? '/USD1ttGY1N17NEEHLmELoaybftRBUSErhqYiQzvEmuB.webp' : '/solana-sol-logo.svg'} alt={isUSD1Pair ? 'USD1' : 'SOL'} className={`w-3.5 h-3.5 inline ${isUSD1Pair ? '' : 'brightness-0'}`} />
                              </span>
                            );
                          } catch {
                            return `Sell ${compact} ${symbol}`;
                          }
                        })()}
                      </button>
                    </div>
                  </div>
                )}

              </div>

              {/* Info Panel - Separate from Trade Box */}
              <div className="bg-[#0b0b0b]/90 backdrop-blur-xl border border-white/10 rounded-2xl shadow-2xl overflow-hidden h-96 flex flex-col">
                <div className="px-5 py-4 border-b border-white/5 bg-white/[0.02] flex items-center justify-between">
                  <h3 className="font-bold text-gray-200 tracking-wider flex items-center gap-2 text-xs uppercase">
                    <Info size={16} strokeWidth={2.5} className="text-yellow-400" /> Token Information
                  </h3>
                </div>
                <div className={`flex-1 overflow-y-auto ${isMobile ? 'max-h-64' : ''} scrollbar-thin scrollbar-thumb-white/10 scrollbar-track-transparent custom-scrollbar`}>

                  {/* Mobile Only: Name and Symbol */}
                  <div className="md:hidden px-6 py-4 hover:bg-white/[0.02] transition-colors flex items-center justify-between group border-b border-white/5">
                    <div className="flex items-center gap-3 text-zinc-500">
                      <Tags size={14} strokeWidth={2.5} />
                      <span className="text-[10px] font-bold uppercase tracking-[0.15em]">Token</span>
                    </div>
                    <div className="text-right">
                      <div className="text-sm font-bold text-white">{tokenInfo.name}</div>
                      <div className="text-xs font-mono text-yellow-400">${tokenInfo.symbol}</div>
                    </div>
                  </div>

                  {/* Contract Address */}
                  <div className="px-6 py-4 hover:bg-white/[0.02] transition-colors flex items-center justify-between group">
                    <div className="flex items-center gap-3 text-zinc-500 group-hover:text-zinc-400 transition-colors">
                      <Hash size={14} strokeWidth={2.5} />
                      <span className="text-[10px] font-bold uppercase tracking-[0.15em]">Contract</span>
                    </div>
                    <button
                      onClick={() => {
                        const address = tokenInfo.status === 'draft' ? tokenInfo.placeholderTokenAddress : tokenInfo.address;
                        if (address) {
                          navigator.clipboard.writeText(address);
                          showSuccessToast('Contract address copied');
                        }
                      }}
                      className="flex items-center gap-2 text-sm font-mono font-medium text-zinc-300 group-hover:text-yellow-400 transition-colors"
                      title="Copy Contract Address"
                    >
                      {(() => {
                        const address = tokenInfo.status === 'draft' ? tokenInfo.address : tokenInfo.address;
                        return address ? `${address.slice(0, 6)}...${address.slice(-6)}` : 'N/A';
                      })()}
                      <Copy size={12} className="opacity-0 group-hover:opacity-100 transition-opacity" />
                    </button>
                  </div>

                  {/* Creator */}
                  <div className="px-6 py-4 hover:bg-white/[0.02] transition-colors flex items-center justify-between group">
                    <div className="flex items-center gap-3 text-zinc-500 group-hover:text-zinc-400 transition-colors">
                      <User size={14} strokeWidth={2.5} />
                      <span className="text-[10px] font-bold uppercase tracking-[0.15em]">Creator</span>
                    </div>
                    <button
                      onClick={async () => { if (tokenInfo?.creatorWallet) { await copyAddress(tokenInfo.creatorWallet); } }}
                      className="flex items-center gap-2 text-sm font-mono font-semibold text-zinc-200 group-hover:text-yellow-400 transition-colors"
                    >
                      {creatorUsername}
                      <Copy size={12} className="opacity-0 group-hover:opacity-100 transition-opacity" />
                    </button>
                  </div>

                  {/* Created At */}
                  <div className="px-6 py-4 hover:bg-white/[0.02] transition-colors flex items-center justify-between group">
                    <div className="flex items-center gap-3 text-zinc-500 group-hover:text-zinc-400 transition-colors">
                      <Calendar size={14} strokeWidth={2.5} />
                      <span className="text-[10px] font-bold uppercase tracking-[0.15em]">Created</span>
                    </div>
                    <span className="text-sm font-medium text-zinc-300 group-hover:text-white transition-colors font-mono">
                      {tokenInfo.createdAt ? new Date(tokenInfo.createdAt).toLocaleDateString() : 'N/A'}
                    </span>
                  </div>

                  {/* Total Supply */}
                  <div className="px-6 py-4 hover:bg-white/[0.02] transition-colors flex items-center justify-between group">
                    <div className="flex items-center gap-3 text-zinc-500 group-hover:text-zinc-400 transition-colors">
                      <Coins size={14} strokeWidth={2.5} />
                      <span className="text-[10px] font-bold uppercase tracking-[0.15em]">Total Supply</span>
                    </div>
                    <span className="text-sm font-semibold text-zinc-200 group-hover:text-white transition-colors font-mono">
                      {tokenInfo.totalSupply ? tokenInfo.totalSupply.toLocaleString() : '1,000,000,000'}
                    </span>
                  </div>

                  {/* Available */}
                  <div className="px-6 py-4 hover:bg-white/[0.02] transition-colors flex items-center justify-between group">
                    <div className="flex items-center gap-3 text-zinc-500 group-hover:text-zinc-400 transition-colors">
                      <BarChart3 size={14} strokeWidth={2.5} />
                      <span className="text-[10px] font-bold uppercase tracking-[0.15em]">Available</span>
                    </div>
                    <span className="text-sm font-semibold text-zinc-200 group-hover:text-white transition-colors font-mono">
                      {tokenInfo.bondingCurveTokensRemaining ? Math.round(tokenInfo.bondingCurveTokensRemaining / 1_000_000).toLocaleString() + 'M' : '800M'}
                    </span>
                  </div>

                  {/* Description */}
                  {tokenInfo.description && (
                    <div className="px-6 py-4 hover:bg-white/[0.02] transition-colors group">
                      <div className="flex items-center gap-3 text-zinc-500 group-hover:text-zinc-400 transition-colors mb-2">
                        <Info size={14} strokeWidth={2.5} />
                        <span className="text-[10px] font-bold uppercase tracking-[0.15em]">Description</span>
                      </div>
                      <p className="text-sm text-zinc-300 group-hover:text-white transition-colors leading-relaxed">
                        {tokenInfo.description}
                      </p>
                    </div>
                  )}

                </div>
              </div>
            </div>
          </div>

          {/* Bottom Data Panels - Static layout on desktop */}
          <div className={`${isMobile ? '' : ''}`}>

            {/* Mobile Tab Navigation */}
            {isMobile && (
              <div className="w-full mb-4 flex justify-center items-center gap-2">
                <div className="flex space-x-1 bg-black/60 border border-[#232323] rounded-lg p-1 overflow-x-auto">
                  {TRADE_TABS.map(tab => (
                    <button
                      key={tab.key}
                      onClick={() => setActiveTab(tab.key)}
                      className={`flex items-center gap-1 px-3 py-2 rounded-lg font-semibold transition-all duration-200 whitespace-nowrap ${activeTab === tab.key
                        ? 'bg-yellow-400 text-black'
                        : 'text-yellow-400/60 hover:text-yellow-400 hover:bg-yellow-400/10'
                        }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
                {/* Share Button - Mobile */}
                <button
                  className="p-2.5 rounded-lg bg-yellow-400/10 text-yellow-300 hover:bg-yellow-400/20 border border-yellow-400/30 transition-all duration-75 shrink-0"
                  onClick={(e) => {
                    e.stopPropagation();
                    setIsShareModalOpen(true);
                  }}
                  title="Share Token"
                >
                  <Share size={18} />
                </button>
              </div>
            )}



            {/* Mobile views only - show analytics here */}
            {false && !isMobile && (
              <div className="grid grid-cols-1 lg:grid-cols-4 gap-4 sm:gap-6">
                {/* Unified Analytics Panel - Takes 3 columns (same width as chart) */}
                <div className="lg:col-span-3">
                  <UnifiedAnalyticsPanel
                    // Trades props
                    liveTrades={liveTrades}
                    isLoadingTrades={isLoadingTrades}
                    tokenInfo={tokenInfo}
                    refreshTrades={refreshTrades}
                    // Holders props
                    realTimeHolders={realTimeHolders}
                    holdersLoading={holdersLoading}
                    holdersError={holdersError}
                    specialAddresses={specialAddresses}
                    formatLargeNumber={formatLargeNumber}
                    solPrice={solPrice}
                    FaExternalLinkAlt={FaExternalLinkAlt}
                    FaUser={FaUser}
                    // Currency pair info
                    isUSD1Pair={isUSD1Pair}
                  />
                </div>
              </div>
            )}

            {/* Mobile panels */}
            {isMobile && (
              <>
                {/* Helper function for mobile */}
                {(() => {
                  const formatSOL = (solAmount) => {
                    if (!solAmount || solAmount === 0) return '0';
                    if (solAmount < 0.001) return solAmount.toFixed(4);
                    if (solAmount < 1) return solAmount.toFixed(3);
                    return solAmount.toFixed(2);
                  };

                  const formatTokenAmount = (amount) => {
                    if (!amount || amount === 0) return '0';
                    return formatLargeNumber(amount, { showCurrency: false, decimals: 1 });
                  };

                  const shortenHash = (hash) => {
                    if (!hash) return '';
                    return hash.length > 8 ? `${hash.slice(0, 4)}...${hash.slice(-4)}` : hash;
                  };

                  const shortenAddress = (address) => {
                    if (!address) return '';
                    return address.length > 8 ? `${address.slice(0, 4)}...${address.slice(-4)}` : address;
                  };

                  return (
                    <>
                      {/* Trades */}
                      <div className={`bg-black/40 backdrop-blur-md border border-yellow-400/30 rounded-xl p-4 shadow-[0_0_30px_#EAB30822] ${isMobile && activeTab !== 'trades' ? 'hidden' : ''} ${isMobile ? 'h-[75vh]' : 'h-96'} flex flex-col`}>
                        <div className="flex items-center justify-between mb-4">
                          <h3 className="font-extrabold uppercase tracking-wide">Trades</h3>
                          <FaBrain className="w-5 h-5 text-yellow-400 animate-pulse" />
                        </div>

                        {tokenInfo.status === 'draft' ? (
                          <div className="text-center text-gray-400 py-8">
                            No data
                          </div>
                        ) : isLoadingTrades ? (
                          <div className="flex items-center justify-center py-8">
                            <LoadingSpinner size="md" />
                          </div>
                        ) : (Array.isArray(liveTrades) && liveTrades.length === 0) ? (
                          <div className="text-center text-gray-400 py-8">
                            No recent trades
                          </div>
                        ) : (
                          <div className="flex-1 flex flex-col overflow-hidden">
                            {/* Table Container with Sticky Header */}
                            <div className="flex-1 overflow-x-auto overflow-y-auto scrollbar-hide">
                              <div className="min-w-[600px]">
                                {/* Sticky Table Header */}
                                <div className="sticky top-0 z-10 grid grid-cols-6 gap-4 px-4 py-3 border-b border-yellow-400/30 bg-black/60 backdrop-blur-md text-xs font-medium text-gray-400">
                                  <div className="min-w-[60px]">Age</div>
                                  <div className="min-w-[50px]">Type</div>
                                  <div className="min-w-[60px]">Value</div>
                                  <div className="min-w-[80px]">Amount</div>
                                  <div className="min-w-[100px]">Transaction</div>
                                  <div className="min-w-[100px]">Wallet</div>
                                </div>
                                {Array.isArray(liveTrades) ? liveTrades.map((trade, index) => (
                                  <div
                                    key={trade.id || trade.signature || index}
                                    className="grid grid-cols-6 gap-4 px-4 py-3 border-b border-yellow-400/20 hover:bg-yellow-400/10 hover:border-yellow-400/40 transition-all duration-200 group"
                                  >
                                    <div className="text-xs text-gray-300 flex items-center">
                                      {trade.timeAgo || 'now'}
                                    </div>
                                    <div className="flex items-center">
                                      <span className={`text-xs font-medium ${trade.type === 'buy'
                                        ? 'text-green-400'
                                        : 'text-red-400'
                                        }`}>
                                        {trade.type === 'buy' ? 'Buy' : 'Sell'}
                                      </span>
                                    </div>
                                    <div className={`text-xs font-mono ${trade.type === 'buy'
                                      ? 'text-green-400'
                                      : 'text-red-400'
                                      }`}>
                                      {isUSD1Pair
                                        ? (usdToInr ? `₹${((trade.solAmount || 0) * usdToInr).toLocaleString('en-IN', { maximumFractionDigits: 2 })}` : `$${(trade.solAmount || 0).toFixed(2)}`)
                                        : (solPrice && usdToInr
                                          ? `₹${((trade.solAmount || 0) * solPrice * usdToInr).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`
                                          : (solPrice
                                            ? `$${((trade.solAmount || 0) * solPrice).toFixed(2)}`
                                            : formatSOL(trade.solAmount)
                                          )
                                        )
                                      }
                                    </div>
                                    <div className="text-xs text-gray-300 font-mono">
                                      {trade.formattedAmount || formatTokenAmount(trade.amount)}
                                    </div>
                                    <div className="flex items-center">
                                      {trade.signature ? (
                                        <a
                                          href={`https://www.orbmarkets.io/tx/${trade.signature}`}
                                          target="_blank"
                                          rel="noopener noreferrer"
                                          className="text-xs text-yellow-400 hover:text-yellow-200 font-mono flex items-center gap-1 transition-colors group-hover:text-yellow-200"
                                        >
                                          {shortenHash(trade.signature)}
                                          <FaExternalLinkAlt className="w-3 h-3 opacity-0 group-hover:opacity-100 transition-opacity" />
                                        </a>
                                      ) : (
                                        <span className="text-xs text-gray-500">-</span>
                                      )}
                                    </div>
                                    <div className="flex items-center">
                                      {trade.user ? (
                                        <a
                                          href={`https://www.orbmarkets.io/address/${trade.user}`}
                                          target="_blank"
                                          rel="noopener noreferrer"
                                          className="text-xs text-yellow-400 hover:text-yellow-200 font-mono flex items-center gap-1 transition-colors group-hover:text-yellow-200"
                                        >
                                          {trade.userShort || shortenAddress(trade.user)}
                                          <FaExternalLinkAlt className="w-3 h-3 opacity-0 group-hover:opacity-100 transition-opacity" />
                                        </a>
                                      ) : (
                                        <span className="text-xs text-gray-500">-</span>
                                      )}
                                    </div>
                                  </div>
                                )) : (
                                  <div className="flex items-center justify-center py-8 text-gray-400">
                                    Invalid trade data
                                  </div>
                                )}

                                {/* Load More Button - Inside scrollable area */}
                                {Array.isArray(liveTrades) && liveTrades.length > 0 && refreshTrades?.loadMore && (
                                  <div className="border-t border-yellow-400/30 px-4 py-3 bg-black/10 mt-4">
                                    <button
                                      onClick={refreshTrades.loadMore}
                                      disabled={refreshTrades.isLoadingMore || !refreshTrades.hasMore}
                                      className="w-full px-4 py-2 bg-white/5 hover:bg-yellow-400/20 disabled:bg-white/5 disabled:cursor-not-allowed text-white disabled:text-gray-500 text-sm rounded border border-yellow-400/30 disabled:border-white/5 transition-all duration-200 flex items-center justify-center gap-2"
                                    >
                                      {refreshTrades.isLoadingMore ? (
                                        <>
                                          <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                                          Loading...
                                        </>
                                      ) : refreshTrades.hasMore ? (
                                        'Load More Trades'
                                      ) : (
                                        'No More Trades'
                                      )}
                                    </button>
                                  </div>
                                )}
                              </div>
                            </div>
                          </div>
                        )}
                      </div>

                      {/* Holders - styled like Trade4 */}
                      <div className={`bg-black/40 backdrop-blur-md border border-yellow-400/30 rounded-xl p-4 shadow-[0_0_30px_#EAB30822] ${isMobile && activeTab !== 'holders' ? 'hidden' : ''} ${isMobile ? 'h-[75vh]' : 'h-96'} flex flex-col`}>
                        <div className="flex items-center justify-between mb-4">
                          <h3 className="font-extrabold uppercase tracking-wide">Holders</h3>
                          <FaUsers className="w-5 h-5 text-yellow-400" />
                        </div>
                        <div className="space-y-4">
                          {/* Holders list only */}
                          {/* Top 10 Holders List */}
                          <div className="mt-4 flex-1 flex flex-col overflow-hidden">
                            {/* Table Container with Sticky Header */}
                            <div className="flex-1 overflow-x-auto overflow-y-auto scrollbar-hide">
                              <div className="min-w-[700px]">
                                {/* Sticky Table Header */}
                                <div className="sticky top-0 z-10 grid grid-cols-6 gap-4 px-4 py-3 border-b border-yellow-400/30 bg-black/60 backdrop-blur-md text-xs font-medium text-gray-400">
                                  <div className="min-w-[40px]">#</div>
                                  <div className="min-w-[120px]">Wallet</div>
                                  <div className="min-w-[80px]">Value</div>
                                  <div className="min-w-[100px]">Amount</div>
                                  <div className="min-w-[60px]">% Held</div>
                                  <div className="min-w-[40px]"></div>
                                </div>
                                {holdersLoading ? (
                                  <div className="flex items-center justify-center py-8">
                                    <LoadingSpinner size="md" />
                                  </div>
                                ) : holdersError ? (
                                  <div className="flex items-center justify-center py-8">
                                    <div className="text-red-400">Failed to load holders data</div>
                                  </div>
                                ) : realTimeHolders && realTimeHolders.length > 0 ? (
                                  realTimeHolders
                                    .filter(holder => holder.percentage > 0) // Exclude 0.0% holders
                                    .map((holder, index) => {
                                      // Special address detection in component (Raydium-style)
                                      const isOwnerAta = holder.address === specialAddresses.ownerAta;
                                      const poolVaults = specialAddresses.poolVaults || [];

                                      // Specific pool identification for Raydium 2-phase tokens
                                      let isRaydiumPool = false;
                                      const isGraduated = tokenInfo?.migrateAmmId || tokenInfo?.graduated;

                                      if (!isGraduated) {
                                        // Curve Phase: Check if this is vaultA (holds unsold tokens)
                                        const poolVaultA = tokenInfo?.poolVaultA;
                                        if (poolVaultA && holder.address === poolVaultA) {
                                          isRaydiumPool = true;
                                        }
                                      } else {
                                        // Pool Phase: Check AMM vault addresses (baseVault and quoteVault)
                                        // First try poolKeys from poolInfo
                                        const poolKeys = tokenInfo?.poolKeys || tokenInfo?.poolInfo?.poolKeys;
                                        if (poolKeys) {
                                          const baseVault = poolKeys.baseVault?.toBase58?.() || poolKeys.baseVault;
                                          const quoteVault = poolKeys.quoteVault?.toBase58?.() || poolKeys.quoteVault;
                                          if (holder.address === baseVault || holder.address === quoteVault) {
                                            isRaydiumPool = true;
                                          }
                                        }

                                        // Fallback: Check direct poolVaultA/B from tokenInfo
                                        if (!isRaydiumPool) {
                                          if (holder.address === tokenInfo?.poolVaultA || holder.address === tokenInfo?.poolVaultB) {
                                            isRaydiumPool = true;
                                          }
                                        }
                                      }

                                      const isPoolVault = poolVaults.includes(holder.address) ||
                                        holder.address === specialAddresses.poolVault ||
                                        isRaydiumPool;
                                      const isMintVault = holder.address === specialAddresses.mintVault;
                                      const isLiquidityPool = isPoolVault || isMintVault;

                                      return (
                                        <div
                                          key={holder.address}
                                          className={`grid grid-cols-6 gap-4 px-4 py-3 border-b border-yellow-400/20 hover:bg-yellow-400/10 hover:border-yellow-400/40 transition-all duration-200 group ${isLiquidityPool ? 'bg-gradient-to-r from-purple-500/10 to-amber-500/10' : ''
                                            }`}
                                        >
                                          <div className="text-xs text-gray-300 flex items-center font-medium">
                                            {holder.rank || index + 1}
                                          </div>
                                          <div className="flex items-center gap-1 min-w-0 overflow-hidden">
                                            <span className={`text-xs font-mono truncate flex items-center gap-1 ${isOwnerAta
                                              ? 'bg-gradient-to-r from-amber-400 via-yellow-400 to-emerald-400 bg-clip-text text-transparent font-bold'
                                              : 'text-white'
                                              }`}>
                                              {isLiquidityPool ? (
                                                <>
                                                  <span className="truncate">LIQUIDITY POOL</span>
                                                  <Droplet className="w-3 h-3 text-yellow-400 flex-shrink-0" />
                                                </>
                                              ) : (
                                                <span className="truncate">{shortenAddress(holder.address)}</span>
                                              )}
                                            </span>
                                            <a
                                              href={`https://www.orbmarkets.io/address/${holder.address}`}
                                              target="_blank"
                                              rel="noopener noreferrer"
                                              className="text-yellow-400 hover:text-yellow-300 transition-colors opacity-0 group-hover:opacity-100 flex-shrink-0"
                                            >
                                              <FaExternalLinkAlt className="w-3 h-3" />
                                            </a>
                                            {isOwnerAta && (
                                              <div className="w-4 h-4 bg-purple-500/20 rounded-full flex items-center justify-center flex-shrink-0" title="Token Creator">
                                                <FaUser className="w-2 h-2 text-white" />
                                              </div>
                                            )}
                                          </div>
                                          <div className="text-xs text-white font-mono flex items-center truncate">
                                            {holder.usdValue && usdToInr ? formatLargeNumberINR(holder.usdValue * usdToInr, { showCurrency: true, decimals: 2 }) : (holder.usdValue ? `$${formatLargeNumber(holder.usdValue, { showCurrency: false, decimals: 1 })}` : '-')}
                                          </div>
                                          <div className="text-xs text-gray-300 font-mono truncate">
                                            {formatTokenAmount(holder.amount)}
                                          </div>
                                          <div className="flex items-center gap-2">
                                            <div className="flex-1 bg-white/5 rounded-full h-1.5 overflow-hidden">
                                              <div
                                                className="h-full bg-gradient-to-r from-yellow-400 to-yellow-600 transition-all duration-300"
                                                style={{ width: `${Math.min(holder.percentage || 0, 100)}%` }}
                                              ></div>
                                            </div>
                                            <span className="text-xs text-gray-300 font-medium min-w-[3rem] text-right">
                                              {holder.percentage?.toFixed(2) || '0.00'}%
                                            </span>
                                          </div>
                                          <div></div>
                                        </div>
                                      );
                                    })
                                ) : (
                                  <div className="flex items-center justify-center py-8">
                                    <div className="text-gray-400">No holders found</div>
                                  </div>
                                )}
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>





                      {/* Info (includes compact Details on mobile) */}
                      <div className={`bg-[#0b0b0b]/90 backdrop-blur-xl border border-white/10 rounded-2xl shadow-2xl overflow-hidden ${isMobile && activeTab !== 'info' ? 'hidden' : ''} ${isMobile ? 'h-[75vh]' : 'h-96'} flex flex-col`}>
                        <div className="px-5 py-4 border-b border-white/5 bg-white/[0.02] flex items-center justify-between">
                          <h3 className="font-bold text-gray-200 tracking-wider flex items-center gap-2 text-xs uppercase">
                            <Info size={16} strokeWidth={2.5} className="text-yellow-400" /> Token Information
                          </h3>
                        </div>
                        <div className={`flex-1 overflow-y-auto ${isMobile ? 'max-h-[65vh]' : ''} scrollbar-thin scrollbar-thumb-white/10 scrollbar-track-transparent custom-scrollbar`}>

                          {/* USD1 Badge - Mobile Info Row */}
                          {isUSD1Pair && (
                            <div className="px-6 py-4 hover:bg-white/[0.02] transition-colors flex items-center justify-between group">
                              <div className="flex items-center gap-3 text-zinc-500 group-hover:text-zinc-400 transition-colors">
                                <div className="w-3.5 h-3.5 rounded-full bg-yellow-500/20 flex items-center justify-center">
                                  <div className="w-1.5 h-1.5 rounded-full bg-yellow-500" />
                                </div>
                                <span className="text-[10px] font-bold uppercase tracking-[0.15em] text-yellow-500/80">Pair</span>
                              </div>
                              <div className="flex items-center gap-1.5 px-2 py-1 rounded-full bg-gradient-to-r from-yellow-300 to-yellow-500 border border-yellow-200/50 shadow-[0_0_10px_rgba(234,179,8,0.3)]">
                                <img src="/USD1ttGY1N17NEEHLmELoaybftRBUSErhqYiQzvEmuB.webp" className="w-3.5 h-3.5 object-contain" alt="USD1" />
                                <span className="text-[10px] font-extrabold text-black tracking-wide">USD1</span>
                              </div>
                            </div>
                          )}

                          {/* Token Image with Progress Frame - Mobile Only */}
                          {isMobile && (() => {
                            // Calculate progress same way as desktop compact card
                            const isGraduated = tokenInfo?.migrateAmmId || tokenInfo?.status === 'graduated';
                            const progress = isGraduated ? 100 : (tokenInfo?.progress || tokenInfo?.finishingRate || tokenInfo?.bondingCurvePercent || 0);

                            return (
                              <div className={`px-6 flex justify-center ${isUSD1Pair ? 'py-6' : 'pt-20 pb-6'}`}>
                                <div className="relative group cursor-help">
                                  {/* Square Frame with Progress Border */}
                                  <div
                                    className="relative border-2 border-transparent overflow-hidden p-[2px] rounded-2xl"
                                    style={{ width: '128px', height: '128px', minWidth: '128px', minHeight: '128px' }}
                                  >
                                    {/* Token Image */}
                                    <img
                                      src={getBestImageSource(tokenInfo)}
                                      alt={tokenInfo.symbol}
                                      className="rounded-2xl w-full h-full object-cover relative z-10"
                                      style={{
                                        objectFit: 'cover',
                                        objectPosition: 'center'
                                      }}
                                      onError={(e) => handleImageError(e, tokenInfo)}
                                    />

                                    {/* Progress Border Overlay (SVG) */}
                                    {progress < 100 && (
                                      <svg
                                        className="absolute inset-0 w-full h-full z-20 pointer-events-none"
                                        viewBox="0 0 100 100"
                                        preserveAspectRatio="none"
                                      >
                                        {/* Base (unfilled) rounded-rect */}
                                        <rect x="2" y="2" width="96" height="96" rx="10" ry="10" fill="none" stroke="rgba(251, 191, 36, 0.25)" strokeWidth="3" />
                                        {/* Filled progress rounded-rect - path starts from top-middle */}
                                        <path
                                          d="M 50 2 L 90 2 A 10 10 0 0 1 98 12 L 98 90 A 10 10 0 0 1 90 98 L 12 98 A 10 10 0 0 1 2 90 L 2 12 A 10 10 0 0 1 12 2 L 50 2"
                                          fill="none"
                                          stroke="#fbbf24"
                                          strokeWidth="3"
                                          strokeLinecap="round"
                                          pathLength="100"
                                          strokeDasharray="100"
                                          strokeDashoffset={100 - Math.min(progress, 100)}
                                        />
                                      </svg>
                                    )}
                                  </div>

                                  {/* Tooltip - Shows Progress Percentage */}
                                  <div className="absolute left-1/2 -translate-x-1/2 -top-16 px-3 py-2 bg-black/95 border border-yellow-400/30 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity duration-200 pointer-events-none z-50 shadow-xl">
                                    <p className="text-sm font-bold text-yellow-400 text-center whitespace-nowrap">
                                      {progress.toFixed(2)}%
                                    </p>
                                    {/* Arrow */}
                                    <div className="absolute left-1/2 -translate-x-1/2 -bottom-1 w-2 h-2 bg-black/95 border-r border-b border-yellow-400/30 transform rotate-45"></div>
                                  </div>
                                </div>
                              </div>
                            );
                          })()}

                          {/* Name and Symbol - Mobile Below Image */}
                          <div className="flex flex-col items-center justify-center -mt-2 mb-6">
                            <h2 className="text-2xl font-extrabold text-white text-center leading-tight px-4">{tokenInfo.name}</h2>
                            <div className="flex items-center gap-2 mt-1">
                              <span className="text-yellow-400 font-bold font-mono text-lg">{tokenInfo.symbol}</span>
                            </div>
                          </div>

                          {/* Market Cap */}
                          {/* Market Cap */}
                          <div className="px-6 py-4 hover:bg-white/[0.02] transition-colors flex items-center justify-between group">
                            <div className="flex items-center gap-3 text-zinc-500 group-hover:text-zinc-400 transition-colors">
                              <TrendingUp size={14} strokeWidth={2.5} />
                              <span className="text-[10px] font-bold uppercase tracking-[0.15em]">Market Cap</span>
                            </div>
                            <span className="text-sm font-semibold text-zinc-200 group-hover:text-white transition-colors font-mono">
                              {tokenInfo.marketCap && usdToInr ? formatLargeNumberINR(tokenInfo.marketCap * usdToInr) : (tokenInfo.marketCap ? `$${formatLargeNumber(tokenInfo.marketCap)}` : 'N/A')}
                            </span>
                          </div>

                          {/* Volume (24h) */}
                          <div className="px-6 py-4 hover:bg-white/[0.02] transition-colors flex items-center justify-between group">
                            <div className="flex items-center gap-3 text-zinc-500 group-hover:text-zinc-400 transition-colors">
                              <Activity size={14} strokeWidth={2.5} />
                              <span className="text-[10px] font-bold uppercase tracking-[0.15em]">Volume (24h)</span>
                            </div>
                            <span className="text-sm font-semibold text-zinc-200 group-hover:text-white transition-colors font-mono">
                              {tokenInfo.volumeU && usdToInr ? formatLargeNumberINR(tokenInfo.volumeU * usdToInr) : (tokenInfo.volumeU ? `$${formatLargeNumber(tokenInfo.volumeU)}` : '$0')}
                            </span>
                          </div>

                          {/* Contract Address */}
                          <div className="px-6 py-4 hover:bg-white/[0.02] transition-colors flex items-center justify-between group">
                            <div className="flex items-center gap-3 text-zinc-500 group-hover:text-zinc-400 transition-colors">
                              <Hash size={14} strokeWidth={2.5} />
                              <span className="text-[10px] font-bold uppercase tracking-[0.15em]">Contract</span>
                            </div>
                            <button
                              onClick={() => {
                                const address = tokenInfo.status === 'draft' ? tokenInfo.placeholderTokenAddress : tokenInfo.address;
                                if (address) {
                                  navigator.clipboard.writeText(address);
                                  showSuccessToast('Contract address copied');
                                }
                              }}
                              className="flex items-center gap-2 text-sm font-mono font-medium text-zinc-300 group-hover:text-yellow-400 transition-colors"
                              title="Copy Contract Address"
                            >
                              {(() => {
                                const address = tokenInfo.status === 'draft' ? tokenInfo.address : tokenInfo.address;
                                return address ? `${address.slice(0, 6)}...${address.slice(-6)}` : 'N/A';
                              })()}
                              <Copy size={12} className="opacity-0 group-hover:opacity-100 transition-opacity" />
                            </button>
                          </div>

                          {/* Social Links - Mobile Info Row */}
                          {(tokenInfo.website || tokenInfo.twitter || tokenInfo.telegram) && (
                            <div className="px-6 py-4 hover:bg-white/[0.02] transition-colors flex items-center justify-between group">
                              <div className="flex items-center gap-3 text-zinc-500 group-hover:text-zinc-400 transition-colors">
                                <Share2 size={14} strokeWidth={2.5} />
                                <span className="text-[10px] font-bold uppercase tracking-[0.15em]">Socials</span>
                              </div>
                              <div className="flex items-center gap-2">
                                {tokenInfo.website && (
                                  <a
                                    href={tokenInfo.website.startsWith('http') ? tokenInfo.website : `https://${tokenInfo.website}`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="p-1.5 rounded-lg bg-white/5 hover:bg-yellow-400/10 border border-white/5 hover:border-yellow-400/30 transition-all group/icon"
                                  >
                                    <img src={globeIcon} alt="Website" className="w-4 h-4 opacity-70 group-hover/icon:opacity-100 transition-opacity" />
                                  </a>
                                )}
                                {tokenInfo.twitter && (
                                  <a
                                    href={tokenInfo.twitter.startsWith('http') ? tokenInfo.twitter : `https://${tokenInfo.twitter}`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="p-1.5 rounded-lg bg-white/5 hover:bg-yellow-400/10 border border-white/5 hover:border-yellow-400/30 transition-all group/icon"
                                  >
                                    <img src={xIcon} alt="X" className="w-4 h-4 opacity-70 group-hover/icon:opacity-100 transition-opacity" />
                                  </a>
                                )}
                                {tokenInfo.telegram && (
                                  <a
                                    href={tokenInfo.telegram.startsWith('http') ? tokenInfo.telegram : `https://${tokenInfo.telegram}`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="p-1.5 rounded-lg bg-white/5 hover:bg-yellow-400/10 border border-white/5 hover:border-yellow-400/30 transition-all group/icon"
                                  >
                                    <img src={telegramIcon} alt="Telegram" className="w-4 h-4 opacity-70 group-hover/icon:opacity-100 transition-opacity" />
                                  </a>
                                )}
                              </div>
                            </div>
                          )}

                          {/* Creator */}
                          <div className="px-6 py-4 hover:bg-white/[0.02] transition-colors flex items-center justify-between group">
                            <div className="flex items-center gap-3 text-zinc-500 group-hover:text-zinc-400 transition-colors">
                              <User size={14} strokeWidth={2.5} />
                              <span className="text-[10px] font-bold uppercase tracking-[0.15em]">Creator</span>
                            </div>
                            <button
                              onClick={async () => { if (tokenInfo?.creatorWallet) { await copyAddress(tokenInfo.creatorWallet); } }}
                              className="flex items-center gap-2 text-sm font-mono font-semibold text-zinc-200 group-hover:text-yellow-400 transition-colors"
                            >
                              {creatorUsername || 'Anonymous'}
                              <Copy size={12} className="opacity-0 group-hover:opacity-100 transition-opacity" />
                            </button>
                          </div>

                          {/* Created At */}
                          <div className="px-6 py-4 hover:bg-white/[0.02] transition-colors flex items-center justify-between group">
                            <div className="flex items-center gap-3 text-zinc-500 group-hover:text-zinc-400 transition-colors">
                              <Calendar size={14} strokeWidth={2.5} />
                              <span className="text-[10px] font-bold uppercase tracking-[0.15em]">Created</span>
                            </div>
                            <span className="text-sm font-medium text-zinc-300 group-hover:text-white transition-colors font-mono">
                              {tokenInfo.createdAt ? new Date(tokenInfo.createdAt).toLocaleDateString() : 'N/A'}
                            </span>
                          </div>

                          {/* Total Supply */}
                          <div className="px-6 py-4 hover:bg-white/[0.02] transition-colors flex items-center justify-between group">
                            <div className="flex items-center gap-3 text-zinc-500 group-hover:text-zinc-400 transition-colors">
                              <Coins size={14} strokeWidth={2.5} />
                              <span className="text-[10px] font-bold uppercase tracking-[0.15em]">Total Supply</span>
                            </div>
                            <span className="text-sm font-semibold text-zinc-200 group-hover:text-white transition-colors font-mono">
                              {tokenInfo.totalSupply ? tokenInfo.totalSupply.toLocaleString() : '1,000,000,000'}
                            </span>
                          </div>

                          {/* Available */}
                          <div className="px-6 py-4 hover:bg-white/[0.02] transition-colors flex items-center justify-between group">
                            <div className="flex items-center gap-3 text-zinc-500 group-hover:text-zinc-400 transition-colors">
                              <BarChart3 size={14} strokeWidth={2.5} />
                              <span className="text-[10px] font-bold uppercase tracking-[0.15em]">Available</span>
                            </div>
                            <span className="text-sm font-semibold text-zinc-200 group-hover:text-white transition-colors font-mono">
                              {tokenInfo.bondingCurveTokensRemaining ? Math.round(tokenInfo.bondingCurveTokensRemaining / 1_000_000).toLocaleString() + 'M' : '800M'}
                            </span>
                          </div>

                          {/* Description */}
                          {tokenInfo.description && (
                            <div className="px-6 py-4 hover:bg-white/[0.02] transition-colors group">
                              <div className="flex items-center gap-3 text-zinc-500 group-hover:text-zinc-400 transition-colors mb-2">
                                <Info size={14} strokeWidth={2.5} />
                                <span className="text-[10px] font-bold uppercase tracking-[0.15em]">Description</span>
                              </div>
                              <p className="text-sm text-zinc-300 group-hover:text-white transition-colors leading-relaxed">
                                {tokenInfo.description}
                              </p>
                            </div>
                          )}


                        </div>
                      </div>

                    </>
                  );
                })()}
              </>
            )}


            {/* Trade Box - Desktop */}
            <div className={`bg-black/40 backdrop-blur-md border border-yellow-400/30 rounded-xl p-4 shadow-[0_0_30px_#EAB30822] ${!isMobile ? 'hidden' : (activeTab !== 'tradebox' ? 'hidden' : '')}`}>


              {/* Buy/Sell Mode Selector */}
              <div className="flex gap-1 mb-4">
                <button
                  onClick={() => setTradeMode('buy')}
                  className={`flex-1 py-2 px-3 rounded-lg font-semibold transition-all duration-300 ${tradeMode === 'buy'
                    ? 'bg-gradient-to-r from-green-400 to-emerald-400 text-black'
                    : 'bg-black/40 text-gray-400 hover:bg-yellow-400/20'
                    }`}
                >
                  Buy
                </button>
                <button
                  onClick={() => setTradeMode('sell')}
                  className={`flex-1 py-2 px-3 rounded-lg font-semibold transition-all duration-300 ${tradeMode === 'sell'
                    ? 'bg-gradient-to-r from-red-400 to-pink-400 text-white'
                    : 'bg-black/40 text-gray-400 hover:bg-yellow-400/20'
                    }`}
                >
                  Sell
                </button>
              </div>

              {/* Slippage Settings */}
              <div className="mb-4">
                <div className="flex items-center justify-between mb-2">
                  <label className="text-sm text-gray-400">Slippage:
                    {isEditingSlippage ? (
                      <input
                        type="number"
                        value={slippage}
                        onChange={(e) => {
                          const value = parseFloat(e.target.value);
                          if (!isNaN(value) && value >= 0 && value <= 50) {
                            setSlippage(value);
                          }
                        }}
                        onBlur={() => setIsEditingSlippage(false)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === 'Escape') {
                            setIsEditingSlippage(false);
                          }
                        }}
                        className="ml-2 w-16 bg-black/40 border border-yellow-400/30 rounded px-2 py-0.5 text-yellow-400 font-semibold text-sm focus:border-yellow-400 focus:outline-none outline-none focus:ring-0 ring-0"
                        autoFocus
                        min="0"
                        max="50"
                        step="0.1"
                      />
                    ) : (
                      <InstantTooltip content="Click to edit slippage">
                        <span
                          className="ml-2 text-yellow-400 font-semibold cursor-pointer hover:text-yellow-300 transition-colors"
                          onClick={() => setIsEditingSlippage(true)}
                        >
                          {slippage}%
                        </span>
                      </InstantTooltip>
                    )}
                  </label>
                </div>
                <div className="px-2">
                  <ElasticSlider
                    value={slippage}

                    maxValue={100}
                    startingValue={0.1}
                    stepSize={0.1}
                    className="slippage-slider"
                    onChange={(value) => {
                      const roundedValue = Math.round(value * 10) / 10;
                      // Only update if value actually changed to prevent unnecessary re-renders
                      if (roundedValue !== slippage) {
                        setSlippage(roundedValue);
                      }
                    }}
                    leftIcon={<Minus className="w-4 h-4 text-red-400" />}
                    rightIcon={<Plus className="w-4 h-4 text-green-400" />}
                  />
                </div>
              </div>

              {/* Progress bar removed here; shown in compact Token Info */}


              {/* Buy Section - Only show when tradeMode is 'buy' */}
              {tradeMode === 'buy' && (
                <div>
                  <div className="space-y-3">
                    <div>
                      <label className="text-sm text-gray-400">
                        Amount ({inputToken})
                      </label>
                      <div className="relative">
                        <input
                          type="number"
                          value={buyAmount}
                          onChange={(e) => setBuyAmount(e.target.value)}
                          className="w-full bg-black/40 border border-yellow-400/30 rounded-lg pl-3 pr-24 py-2 text-white font-bold focus:border-orange-300 focus:shadow-[0_0_10px_#fdba74] transition-all duration-300 focus:outline-none outline-none focus:ring-0 ring-0 filter-input-no-spinner"
                          placeholder="0.0"
                        />
                        <div className="absolute right-2 top-1/2 transform -translate-y-1/2 z-10">

                          <div
                            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-yellow-400/20 bg-white/5 backdrop-blur-sm transition-all duration-200 ${isUSD1Pair ? 'cursor-pointer hover:bg-white/10 hover:border-yellow-400/40 hover:shadow-[0_0_15px_rgba(250,204,21,0.15)] group' : ''}`}
                            onClick={() => isUSD1Pair && setShowCurrencyDropdown(!showCurrencyDropdown)}
                          >
                            <img src={inputToken === 'USD1' ? '/USD1ttGY1N17NEEHLmELoaybftRBUSErhqYiQzvEmuB.webp' : '/solana-sol-logo.svg'} className="w-4 h-4 rounded-full shadow-sm" alt={inputToken} />
                            <span className={`text-xs font-bold transition-colors ${isUSD1Pair ? 'text-yellow-100 group-hover:text-yellow-400' : 'text-gray-300'}`}>{inputToken}</span>
                            {isUSD1Pair && <ChevronDown className="w-3 h-3 text-gray-400 group-hover:text-yellow-400 transition-colors" />}
                          </div>

                          {showCurrencyDropdown && isUSD1Pair && (
                            <div className="absolute right-0 top-full mt-2 w-32 bg-[#0F0F0F]/95 backdrop-blur-xl border border-yellow-400/20 rounded-xl shadow-[0_8px_32px_rgba(0,0,0,0.5)] z-50 overflow-hidden ring-1 ring-white/5 animate-in fade-in zoom-in-95 duration-100">
                              <div className="p-1.5 space-y-0.5">
                                <div
                                  className="flex items-center gap-2 px-3 py-2 hover:bg-yellow-400/10 hover:text-yellow-400 rounded-lg cursor-pointer transition-all duration-200 group"
                                  onClick={() => { setInputToken('USD1'); setShowCurrencyDropdown(false); }}
                                >
                                  <img src="/USD1ttGY1N17NEEHLmELoaybftRBUSErhqYiQzvEmuB.webp" className="w-4 h-4 rounded-full shadow-sm" />
                                  <span className="text-sm font-medium text-gray-200 group-hover:text-yellow-400 transition-colors">USD1</span>
                                </div>
                                <div
                                  className="flex items-center gap-2 px-3 py-2 hover:bg-yellow-400/10 hover:text-yellow-400 rounded-lg cursor-pointer transition-all duration-200 group"
                                  onClick={() => { setInputToken('SOL'); setShowCurrencyDropdown(false); }}
                                >
                                  <img src="/solana-sol-logo.svg" className="w-4 h-4 rounded-full shadow-sm" />
                                  <span className="text-sm font-medium text-gray-200 group-hover:text-yellow-400 transition-colors">SOL</span>
                                </div>
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                      {/* Buy presets: buttons by default; editable after pencil */}
                      <div className="mt-2 flex items-center gap-1 flex-wrap">
                        {!isEditingBuyPresets && buyPresets.map((v, idx) => (
                          <button
                            key={idx}
                            onClick={() => setBuyAmount(String(v))}
                            className={`px-2 py-1 text-xs rounded transition-all border ${Number(buyAmount) === v ? 'bg-yellow-400 text-black border-yellow-400' : 'bg-black/40 text-yellow-400 border-yellow-400/40 hover:bg-yellow-400/20'}`}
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
                            className="w-12 px-2 py-1 text-xs rounded bg-black/40 text-yellow-400 border border-yellow-400/40 focus:border-yellow-400 focus:outline-none outline-none focus:ring-0 ring-0 filter-input-no-spinner"
                          />
                        ))}
                        <button
                          title={isEditingBuyPresets ? 'Save presets' : 'Edit presets'}
                          onClick={() => {
                            if (isEditingBuyPresets) {
                              const buyPresetsKey = inputToken === 'USD1' ? 'buyPresetsUSD1' : 'buyPresets';
                              try { localStorage.setItem(buyPresetsKey, JSON.stringify(buyPresets)); showSuccessToast('Buy presets saved'); } catch { }
                              setIsEditingBuyPresets(false);
                            } else {
                              setIsEditingBuyPresets(true);
                            }
                          }}
                          className="ml-1 px-2 py-1 text-xs rounded bg-black/40 text-yellow-300 border border-yellow-400/30 hover:bg-yellow-400/20"
                        >
                          ✎
                        </button>
                      </div>
                    </div>
                    {/* Replaced with dynamic Buy button label */}
                    {inputToken === 'USD1' && parseFloat(buyAmount || '0') > usd1Balance && (
                      <div className="mt-2 mb-2 p-2 bg-amber-500/10 border border-amber-500/20 rounded text-xs text-amber-200/90 font-medium">
                        💡 You don't have enough USD1. We will automatically create a swap transaction to make up the difference.
                      </div>
                    )}
                    <button
                      className="w-full bg-gradient-to-r from-green-400 to-emerald-400 text-black py-2 rounded-lg font-semibold hover:from-green-500 hover:to-emerald-500 transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed"
                      onClick={async () => {
                        if (!isConnected) {
                          // Use wallet adapter modal
                          try {
                            setVisible(true);
                          } catch (error) {
                            console.error('Failed to open wallet modal:', error);
                            // Fallback to custom event
                            window.dispatchEvent(new CustomEvent('tf-open-login-modal'));
                          }
                        } else {
                          try {
                            let finalAmount = parseFloat(buyAmount);
                            if (inputToken === 'SOL' && isUSD1Pair && solPrice) {
                              finalAmount = finalAmount * solPrice;
                            }
                            await buyToken(finalAmount, slippage, tokenInfo, {
                              onSent: () => { },
                              onConfirmed: () => { },
                              onError: () => { },
                              onFinally: () => { }
                            });
                          } catch (error) {
                            // Error will be shown via txStatusSubject toast system
                          }
                        }
                      }}
                      disabled={isBuyingToken || (!wallet ? false : !buyAmount) || isMigrating}
                    >
                      {isMigrating ? 'Migrating..' : !wallet ? 'Connect Wallet' : isBuyingToken ? 'Buying...' : (() => {
                        const symbol = tokenInfo?.symbol || 'TOKEN';
                        const solAmount = parseFloat(buyAmount || '0');
                        if (!solAmount || !tokenInfo) return `Buy ${symbol}`;

                        const quoteLogo = inputToken === 'USD1' ? "/USD1ttGY1N17NEEHLmELoaybftRBUSErhqYiQzvEmuB.webp" : "/solana-sol-logo.svg";
                        const quoteAlt = inputToken;

                        try {
                          const expectedTokens = calculateTokensForSol(tokenInfo, solAmount);
                          const tokensNum = parseFloat(expectedTokens);
                          let tokensFormatted;
                          if (tokensNum >= 1_000_000_000) tokensFormatted = `${(tokensNum / 1_000_000_000).toFixed(2)}B`;
                          else if (tokensNum >= 1_000_000) tokensFormatted = `${(tokensNum / 1_000_000).toFixed(2)}M`;
                          else if (tokensNum >= 1_000) tokensFormatted = `${(tokensNum / 1_000).toFixed(2)}K`;
                          else tokensFormatted = tokensNum.toFixed(2);
                          return (
                            <span className="flex items-center justify-center gap-1.5">
                              Buy {solAmount} <img src={quoteLogo} alt={quoteAlt} className={`w-3.5 h-3.5 inline ${inputToken === 'USD1' ? '' : 'brightness-0'}`} /> {tokensFormatted} {symbol}
                            </span>
                          );
                        } catch {
                          return (
                            <span className="flex items-center justify-center gap-1.5">
                              Buy {solAmount} <img src={quoteLogo} alt={quoteAlt} className={`w-3.5 h-3.5 inline ${inputToken === 'USD1' ? '' : 'brightness-0'}`} />
                            </span>
                          );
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
                        className="w-full bg-black/40 border border-red-500/30 rounded-lg px-3 py-2 text-white font-bold focus:border-red-400 focus:shadow-[0_0_10px_rgba(248,113,113,0.4)] transition-all duration-300 focus:outline-none outline-none focus:ring-0 ring-0 filter-input-no-spinner"
                        placeholder="0"
                      />
                      {/* Sell presets (percentage of balance): fixed buttons */}
                      <div className="mt-2 flex items-center gap-1 flex-wrap">
                        {sellPresets.map((p, idx) => (
                          <button
                            key={idx}
                            onClick={() => {
                              // Calculate percentage of balance safely
                              if (sellTokenBalance && sellTokenBalance.gt(0)) {
                                const amount = sellTokenBalance.mul(p).div(100);
                                setSellAmount(amount.toFixed(tokenInfo?.decimals || 6));
                              }
                            }}
                            className={`px-2 py-1 text-xs rounded transition-all border ${sellTokenBalance && sellTokenBalance.gt(0) && Number(sellAmount) === sellTokenBalance.mul(p).div(100).toNumber()
                              ? 'bg-gradient-to-r from-red-400 to-pink-400 text-white border-transparent shadow-lg shadow-red-500/20'
                              : 'bg-black/40 text-red-400 border-red-500/30 hover:bg-red-500/10 hover:text-white'
                              }`}
                            disabled={!sellTokenBalance || sellTokenBalance.lte(0)}
                          >
                            {p}%
                          </button>
                        ))}
                      </div>
                    </div>
                    {/* Removed 'You'll receive' field for Sell (mobile) */}
                    <button
                      className="w-full bg-gradient-to-r from-red-400 to-pink-400 text-white py-2 rounded-lg font-semibold hover:from-red-500 hover:to-pink-500 transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed"
                      onClick={async () => {
                        if (!isConnected) {
                          // Use wallet adapter modal
                          try {
                            setVisible(true);
                          } catch (error) {
                            console.error('Failed to open wallet modal:', error);
                            // Fallback to custom event
                            window.dispatchEvent(new CustomEvent('tf-open-login-modal'));
                          }
                        } else {
                          try {
                            await sellToken(parseFloat(sellAmount), slippage, tokenInfo, {
                              onSent: () => { },
                              onConfirmed: () => { },
                              onError: () => { },
                              onFinally: () => { }
                            });
                          } catch (error) {
                            // Error will be shown via txStatusSubject toast system
                          }
                        }
                      }}
                      disabled={isSellingToken || (!wallet ? false : !sellAmount) || isMigrating}
                    >
                      {isMigrating ? 'Migrating..' : !wallet ? 'Connect Wallet' : isSellingToken ? 'Selling...' : (() => {
                        const symbol = tokenInfo?.symbol || 'TOKEN';
                        const tokenAmount = parseFloat(sellAmount || '0');
                        if (!tokenAmount || !tokenInfo) return `Sell ${symbol}`;
                        const n = tokenAmount;
                        let compact;
                        if (n >= 1_000_000_000) compact = `${(n / 1_000_000_000).toFixed(n % 1_000_000_000 === 0 ? 0 : 1)}B`;
                        else if (n >= 1_000_000) compact = `${(n / 1_000_000).toFixed(n % 1_000_000 === 0 ? 0 : 1)}M`;
                        else if (n >= 1_000) compact = `${(n / 1_000).toFixed(n % 1_000 === 0 ? 0 : 1)}K`;
                        else compact = `${Math.floor(n)}`;

                        try {
                          const expectedSol = calculateSolForTokens(tokenInfo, tokenAmount);
                          const solNum = parseFloat(expectedSol);
                          const solFormatted = solNum.toFixed(solNum < 0.01 ? 4 : 2);
                          return (
                            <span className="flex items-center justify-center gap-1.5">
                              Sell {compact} {symbol} {solFormatted} <img src={isUSD1Pair ? '/USD1ttGY1N17NEEHLmELoaybftRBUSErhqYiQzvEmuB.webp' : '/solana-sol-logo.svg'} alt={isUSD1Pair ? 'USD1' : 'SOL'} className={`w-3.5 h-3.5 inline ${isUSD1Pair ? '' : 'brightness-0'}`} />
                            </span>
                          );
                        } catch {
                          return `Sell ${compact} ${symbol}`;
                        }
                      })()}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
      <ShareTokenModal
        isOpen={isShareModalOpen}
        onClose={() => setIsShareModalOpen(false)}
        tokenAddress={address}
        tokenSymbol={tokenInfo?.symbol || 'TOKEN'}
      />

      {/* Image Preview Modal */}
      {typeof window !== 'undefined' && createPortal(
        <AnimatePresence>
          {isImagePreviewOpen && tokenInfo && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-[2147483647] flex items-center justify-center bg-black/95 backdrop-blur-md p-2 md:p-6 cursor-zoom-out"
              onClick={() => setIsImagePreviewOpen(false)}
            >
              <motion.div
                initial={{ scale: 0.95, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.95, opacity: 0 }}
                className="relative w-full h-full max-w-[1200px] max-h-[90vh] bg-[#121212] rounded-xl shadow-2xl flex flex-col cursor-default border border-white/5 overflow-hidden ring-1 ring-white/5"
                onClick={(e) => e.stopPropagation()}
              >
                {/* Header */}
                <div className="flex items-center justify-between px-6 py-4 border-b border-white/5 bg-[#18181b]">
                  <div className="flex flex-col">
                    <h2 className="text-xl font-bold text-white tracking-tight">{tokenInfo.name}</h2>
                    <p className="text-yellow-500 font-mono text-sm tracking-wide mt-0.5">${tokenInfo.symbol}</p>
                  </div>
                  <button
                    onClick={() => setIsImagePreviewOpen(false)}
                    className="p-2 -mr-2 text-zinc-400 hover:text-white hover:bg-white/5 rounded-full transition-all duration-200"
                  >
                    <X size={24} />
                  </button>
                </div>

                {/* Image Container */}
                <div className="flex-1 w-full h-full p-4 md:p-8 flex items-center justify-center bg-[#09090b] relative">
                  {/* Subtle background pattern/gradient */}
                  <div className="absolute inset-0 bg-gradient-to-br from-white/[0.02] to-transparent pointer-events-none" />

                  <img
                    src={getBestImageSource(tokenInfo)}
                    alt={tokenInfo.name}
                    className="max-w-full max-h-full w-auto h-auto object-contain rounded-lg drop-shadow-2xl"
                  />
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>,
        document.body
      )}
    </div>
  );
}

