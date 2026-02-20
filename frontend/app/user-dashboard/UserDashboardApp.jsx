"use client";

import React, { useEffect, useState, Suspense, useRef } from 'react';
import { useRouter } from 'next/navigation';
import LoadingSpinner from '../../src/components/LoadingSpinner';
import { TrendingUp, TrendingDown, Users, DollarSign, BarChart3, Settings, Plus, Eye, Edit, Trash2, Share2, Download, Calendar, Target, Award, Zap, Star, Activity, Globe, Shield, Copy, RefreshCw, ExternalLink, User, Wallet, History, Package, Bell, Search, Filter, ChevronRight, ChevronLeft, MoreHorizontal, CheckCircle, XCircle, X, Gift, Lock } from 'lucide-react';
import QRCode from 'qrcode';
import apiClient from '../../src/services/apiClient';
import api from '../../src/services/api';
import { CONNECT_WALLET_BTN_CLASS } from '../../src/components/WalletConnect';

import { getSolBalance } from '../../src/services/blockchain/solana';
import toast from 'react-hot-toast';
import { useToast } from '../../src/components/ui/toast-1';
import { useWebSocket } from '../../src/hooks/useWebSocket';
import { useMainContext } from '../../src/contexts/MainContext';
import { useHoldersContext } from '../../src/contexts/HoldersContext';
import { useNatsContext } from '../../src/contexts/NatsContext';
import { useWalletAdapter } from '../../src/hooks/useWalletAdapter';
import natsManager from '../../src/services/natsManager';
import { lamportsToSol } from '../../src/utils/formatters.js';
import imageService from '../../src/services/image-service.js';
// defaultAvatar import removed - using public path
import { Canvas, useFrame } from '@react-three/fiber';
import { Stars, Sparkles } from '@react-three/drei';
import * as THREE from 'three';
import { useSolPrice } from '../../src/contexts/solPriceContext';
import raydiumTokenService from '../../src/services/raydiumTokenService';
import raydiumCreatorFeeService from '../../src/services/raydiumCreatorFeeService';
import raydiumCpmmCreatorFeeService from '../../src/services/raydiumCpmmCreatorFeeService';
import raydiumLpFeeService from '../../src/services/raydiumLpFeeService';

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

// Error boundary component for user dashboard
class UserDashboardErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error('UserDashboard Error Boundary caught error:', error);
    console.error('Error Info:', errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex items-center justify-center min-h-screen bg-[#0f0f0f]">
          <div className="text-center">
            <div className="text-red-400 text-6xl mb-4">⚠️</div>
            <div className="text-white text-xl mb-2">Dashboard Error</div>
            <div className="text-gray-400 text-sm mb-4">Something went wrong with the user dashboard.</div>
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

// Inline Bg6-like background for CreatorDashboard
const TrustfunTex = '/Trustfunxyz.PNG';
const birdTex = '/dynamite_bird.PNG';

function BlackHole() {
  const ref = useRef();
  const uniforms = React.useMemo(() => ({ u_time: { value: 0 } }), []);
  useFrame((_, dt) => {
    uniforms.u_time.value += dt;
    if (ref.current) ref.current.rotation.z += dt * 0.03;
  });
  const vertex = /* glsl */`
    varying vec2 vUv;
    void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }
  `;
  const fragment = /* glsl */`
    varying vec2 vUv; uniform float u_time;
    void main(){
      vec2 uv = vUv - 0.5;
      float r = length(uv);
      float a = atan(uv.y, uv.x);
      // Accretion ring
      float ring = exp(-pow((r-0.28),2.0)/0.002);
      ring *= 0.8 + 0.2*sin(10.0*a + u_time*1.4);
      vec3 ringCol = mix(vec3(0.2,0.9,1.0), vec3(0.8,0.4,1.0), 0.5+0.5*sin(a*2.0));
      // Inner disk
      float inner = smoothstep(0.26, 0.24, r);
      // Outer glow
      float glow = smoothstep(0.35, 0.25, r) * 0.6;
      vec3 col = vec3(0.0);
      col += ringCol*ring*1.4;
      col += vec3(0.1,0.3,0.6)*glow;
      float alpha = smoothstep(0.6,0.35,r);
      // Black core
      if(r<0.18) { col *= 0.0; alpha = 1.0; }
      gl_FragColor = vec4(col, alpha);
    }
 `;
  return (
    <mesh ref={ref} position={[0, 0, -0.6]}>
      <circleGeometry args={[4.6, 128]} />
      <shaderMaterial uniforms={uniforms} vertexShader={vertex} fragmentShader={fragment} blending={THREE.AdditiveBlending} transparent depthWrite={false} />
    </mesh>
  );
}

function OrbitSprite({ texture, radius = 2.3, speed = 0.25, size = 0.9, phase = 0 }) {
  const mat = React.useMemo(() => new THREE.MeshBasicMaterial({
    transparent: true,
    depthWrite: false,
    map: new THREE.TextureLoader().load(texture),
  }), [texture]);
  const ref = useRef();
  useFrame(({ clock, camera }) => {
    const t = clock.getElapsedTime() * speed + phase;
    const x = Math.cos(t) * radius;
    const y = Math.sin(t * 0.8) * radius * 0.4;
    if (ref.current) {
      ref.current.position.set(x, y, -1.1);
      ref.current.lookAt(camera.position);
    }
  });
  return (
    <mesh ref={ref}>
      <planeGeometry args={[size, size]} />
      <primitive object={mat} attach="material" />
    </mesh>
  );
}



function CreatorDashboard({ wallet: walletProp, username: usernameProp, setUsername: setUsernameProp }) {
  const router = useRouter();
  const navigate = router.push;
  const mainContext = useMainContext();
  const holdersContext = useHoldersContext();
  const { showToast } = useToast();

  // Use proper wallet adapter
  const { publicKey, walletAdapter: rawWalletAdapter } = useWalletAdapter();

  const storeWallet = mainContext.wallet;
  const wallet = walletProp || storeWallet;
  // Resolve username from props or user store
  const storeUsername = mainContext.user?.username || mainContext.user?.displayName || mainContext.userProfile?.displayName;
  const resolvedUsername = (typeof usernameProp === 'string' && usernameProp.trim() !== '')
    ? usernameProp
    : (typeof storeUsername === 'string' ? storeUsername : '');

  // REMOVED: Withdrawal-related loading states from Zustand store
  // const {
  //   isWithdrawing,
  //   isProcessingWithdrawal,
  //   setIsWithdrawing,
  //   setIsProcessingWithdrawal
  // } = useStore();

  // Dummy tokens data (move to top before any return)
  const [tokensPage, setTokensPage] = React.useState(1);
  const tokensPerPage = 10;
  // Update dummyTokens to include earnings
  // const dummyTokens = Array.from({ length: 27 }).map((_, i) => ({
  //   name: `Token${i + 1}`,
  //   symbol: `TKN${i + 1}`,
  //   balance: (Math.random() * 1000).toFixed(2),
  //   earnings: Number((Math.random() * 10 + 1).toFixed(2)), // 1-11 SOL for demo
  //   launchDate: new Date(Date.now() - i * 86400000).toLocaleDateString(),
  // }));
  // const totalTokenPages = Math.ceil(dummyTokens.length / tokensPerPage);
  // const paginatedTokens = dummyTokens.slice((tokensPage - 1) * tokensPerPage, tokensPage * tokensPerPage);

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);
  const [earnings, setEarnings] = useState({ creator_earnings: 0 });
  const [pendingFees, setPendingFees] = useState({ totalSol: 0, totalUsd1: 0, totalUsdValue: 0 }); // Launchpad creator fees
  const [pendingCpmmFees, setPendingCpmmFees] = useState({ totalPendingSol: 0, totalPendingUsd1: 0, totalPendingUsd: 0 }); // CPMM pool trading fees
  const [pendingLpFees, setPendingLpFees] = useState(0); // Locked LP fees (post-graduation)
  const [lockedLpPositions, setLockedLpPositions] = useState([]); // Locked LP positions with pending fees
  const [cpmmPools, setCpmmPools] = useState([]); // CPMM pools with pending fees
  const [claimingFees, setClaimingFees] = useState(false);
  const [claimingCpmmFees, setClaimingCpmmFees] = useState(false);
  const [claimingLpFees, setClaimingLpFees] = useState(false);
  const [editingUsername, setEditingUsername] = useState(false);
  // Use username from props instead of local state
  const [newUsername, setNewUsername] = useState("");
  const [usernameError, setUsernameError] = useState("");
  const [usernameSuccess, setUsernameSuccess] = useState("");
  const [savingUsername, setSavingUsername] = useState(false);
  const [avatarUploading, setAvatarUploading] = useState(false);
  // Seed avatar from persisted user store to avoid initial fallback flicker
  const initialAvatarFromStore = (() => {
    try {
      const store = mainContext;
      if (typeof store.getUserAvatar === 'function') return store.getUserAvatar();
      return store.user?.avatar || store.userProfile?.avatar || '';
    } catch (_) {
      return '';
    }
  })();
  const [avatarUrl, setAvatarUrl] = useState(initialAvatarFromStore);
  const MAX_AVATAR_SIZE = 5 * 1024 * 1024; // 5MB

  // Add state for currency selector - default to USD
  // Removed selectedCurrency - everything is now in USD
  const { price: solUsdPrice } = useSolPrice(); // Use 'price' not 'solPrice'

  // Mock chart data for demonstration
  // const [chartData, setChartData] = useState({
  //   earningsHistory: [
  //     { month: 'Jan', referral: 0.2, creator: 0.1 },
  //     { month: 'Feb', referral: 0.3, creator: 0.2 },
  //     { month: 'Mar', referral: 0.1, creator: 0.4 },
  //     { month: 'Apr', referral: 0.5, creator: 0.3 },
  //     { month: 'May', referral: 0.2, creator: 0.6 },
  //     { month: 'Jun', referral: 0.4, creator: 0.2 },
  //   ],
  //   tokenPerformance: [
  //     { token: 'TOKEN1', earnings: 0.8, volume: 12000 },
  //     { token: 'TOKEN2', earnings: 0.5, volume: 8000 },
  //     { token: 'TOKEN3', earnings: 0.3, volume: 5000 },
  //     { token: 'TOKEN4', earnings: 0.2, volume: 3000 },
  //   ],
  // });



  // Add Token Balance state
  const [tokenBalances, setTokenBalances] = useState([]);
  const [tokenLoading, setTokenLoading] = useState(true);

  // Add state for tab selection
  const [tokenTab, setTokenTab] = useState('balance');
  const [activeTab, setActiveTab] = useState('overview');

  // Custodial wallet UI state
  const [custodialPubkey, setCustodialPubkey] = useState('');
  const [custodialQr, setCustodialQr] = useState('');
  const [showDepositModal, setShowDepositModal] = useState(false);
  const [depositQr, setDepositQr] = useState('');

  // Remove dummyTokens and chartData
  // Fetch launched tokens for 'Your Launched Tokens' tab
  const [launchedTokens, setLaunchedTokens] = useState([]);
  const [launchedLoading, setLaunchedLoading] = useState(true);
  const [launchedError, setLaunchedError] = useState('');

  const [wsData, setWsData] = useState(null);
  const [wsConnected, setWsConnected] = useState(false);

  // Fetch launched tokens using Raydium SDK (backend is inactive)
  useEffect(() => {
    if (!wallet) return;

    const fetchLaunchedTokensFromRaydium = async () => {
      setLaunchedError('');
      setLaunchedLoading(true);

      try {
        // Fetch launched tokens from Raydium SDK only
        const tokens = await raydiumTokenService.fetchLaunchedTokens(wallet);
        setLaunchedTokens(tokens || []);

        if (tokens.length === 0) {
          setLaunchedError('No launched tokens found');
        }
      } catch (error) {
        console.error('Error fetching launched tokens from Raydium:', error);
        setLaunchedTokens([]);
        setLaunchedError('Failed to fetch launched tokens');
      } finally {
        setLaunchedLoading(false);
      }
    };

    fetchLaunchedTokensFromRaydium();
  }, [wallet]);

  // Load custodial wallet metadata and QR
  useEffect(() => {
    (async () => {
      try {
        // Our connected wallet is already the custodial public key for custodial users
        if (wallet && wallet.length > 20) {
          setCustodialPubkey(wallet);
          const qr = await QRCode.toDataURL(wallet, { margin: 0, scale: 6, color: { dark: '#ffffff', light: '#000000' } });
          setCustodialQr(qr);
        }
      } catch { }
    })();
  }, [wallet]);

  // Build deposit QR (uses solana:<address> URI) when modal opens or pubkey changes
  useEffect(() => {
    (async () => {
      if (!showDepositModal || !custodialPubkey) return;
      try {
        const uri = `solana:${custodialPubkey}`;
        const qr = await QRCode.toDataURL(uri, { margin: 0, scale: 8, color: { dark: '#ffffff', light: '#000000' } });
        setDepositQr(qr);
      } catch { }
    })();
  }, [showDepositModal, custodialPubkey]);

  // Pagination for launched tokens
  const totalLaunchedPages = Math.ceil(launchedTokens.length / tokensPerPage);
  const paginatedLaunchedTokens = launchedTokens.slice((tokensPage - 1) * tokensPerPage, tokensPage * tokensPerPage);


  // Dashboard data is now fetched from Raydium SDK only (backend is inactive)
  // Avatar and user data come from MainContext
  useEffect(() => {
    if (!wallet) return;
    setError('');

    // Use avatar from MainContext if available
    if (mainContext.user?.avatar) {
      setAvatarUrl(mainContext.user.avatar);
    }
  }, [wallet, mainContext.user?.avatar]);

  // Username prop is now used directly, no need for local state updates

  // Fetch pending fees using Raydium SDK (backend is inactive)
  const fetchEarnings = async () => {
    if (!wallet) return;

    try {
      // Fetch pending launchpad creator fees (pre-graduation)
      if (launchedTokens.length > 0) {
        const pending = await raydiumCreatorFeeService.getTotalPendingFees(wallet, launchedTokens, solUsdPrice);
        // pending now contains: { totalSol, totalUsd1, totalUsdValue, total }
        setPendingFees(pending); // Store full object
      } else {
        console.warn('⚠️ No launched tokens found, skipping launchpad fees fetch.');
        setPendingFees({ totalSol: 0, totalUsd1: 0, totalUsdValue: 0 });
      }

      // Fetch pending CPMM pool trading fees (post-graduation)
      const cpmmFeesData = await raydiumCpmmCreatorFeeService.fetchPendingCpmmCreatorFees(wallet, launchedTokens);
      setPendingCpmmFees(cpmmFeesData); // Store full object
      setCpmmPools(cpmmFeesData.pools);

      // Fetch pending locked LP fees (post-graduation)
      const lpFeesData = await raydiumLpFeeService.fetchPendingLpFees(wallet, launchedTokens);
      setPendingLpFees(lpFeesData.totalPendingUsd);
      setLockedLpPositions(lpFeesData.positions);
    } catch (error) {
      console.error('❌ Error fetching earnings:', error);
    }
  };


  // NATS connection for real-time balance updates
  const {
    isConnected: natsConnected,
  } = useNatsContext(); // Use global NATS context like pump.fun

  // EVENT-DRIVEN: Replace polling with real-time updates via NATS/WebSocket
  useEffect(() => {
    if (!wallet) return;

    // Only fetch if we have wallet and tokens are loaded (or still loading)
    // This prevents fetching when launchedTokens is reset to []
    if (launchedLoading) {
      return;
    }

    // Initial fetch only
    fetchEarnings();

    // Note: NO POLLING - using event-driven updates via NATS/WebSocket
    // Real-time updates will be handled by NATS subscriptions for balance changes

    return () => {
      // Cleanup any real-time subscriptions if needed
    };
  }, [wallet, launchedTokens, launchedLoading]); // Added launchedTokens and launchedLoading dependencies

  // Real-time balance updates via NATS
  useEffect(() => {
    if (!natsConnected || !wallet) return;

    // Use global subscription system like pump.fun
    const balanceSubscriptionId = natsManager.subscribe('CORE', `Trustfun.user.${wallet}.balance`, (data) => {
      if (data.wallet === wallet && data.balance !== undefined) {
        setSolBalance(data.balance);
      }
    });

    // Subscribe to user action events for activity tracking
    const actionSubscriptionId = natsManager.subscribe('CORE', `Trustfun.user.${wallet}.action`, (data) => {
      if (data.wallet === wallet) {
        // Handle user actions (trades, interactions, etc.)
        // Could trigger notifications or update activity feed
      }
    });

    // Subscribe to portfolio updates
    const portfolioSubscriptionId = natsManager.subscribe('CORE', `Trustfun.user.${wallet}.portfolio`, (data) => {
      if (data.wallet === wallet) {
        // Handle portfolio updates
        // Could update portfolio metrics or trigger refresh
      }
    });

    return () => {
      if (balanceSubscriptionId) natsManager.unsubscribe('CORE', balanceSubscriptionId);
      if (actionSubscriptionId) natsManager.unsubscribe('CORE', actionSubscriptionId);
      if (portfolioSubscriptionId) natsManager.unsubscribe('CORE', portfolioSubscriptionId);
    };
  }, [natsConnected, wallet]);

  // SOL price now comes from centralized React Query context



  // Fetch balances function using Raydium SDK
  const fetchBalances = async () => {
    if (!wallet) return;
    setTokenLoading(true);
    try {

      // Fetch all token balances using Raydium SDK approach (includes SOL + USD1 + platform tokens)
      const balances = await raydiumTokenService.fetchWalletTokenBalances(wallet);

      // Filter out zero balances and format for display
      const nonZeroBalances = balances.filter(b => b.amount > 0);

      if (nonZeroBalances.length === 0) {
        // If no tokens, at least show SOL with 0 balance
        setTokenBalances([{
          name: 'Solana',
          symbol: 'SOL',
          mint: 'SOL',
          amount: 0,
          decimals: 9,
          image: '/solana-sol-logo.svg'
        }]);
      } else {
        setTokenBalances(nonZeroBalances);
      }
    } catch (e) {
      console.error('Error fetching token balances from Raydium:', e);
      // Fallback: show SOL with 0 balance
      setTokenBalances([{
        name: 'Solana',
        symbol: 'SOL',
        mint: 'SOL',
        amount: 0,
        decimals: 9,
        image: '/solana-sol-logo.svg'
      }]);
      showErrorToast('Failed to fetch token balances');
    }
    setTokenLoading(false);
  };

  // Silent refresh function that doesn't show loading state
  const refreshBalances = async () => {
    if (!wallet) return;
    try {

      // Fetch all token balances using Raydium SDK
      const balances = await raydiumTokenService.fetchWalletTokenBalances(wallet);

      // Filter out zero balances
      const nonZeroBalances = balances.filter(b => b.amount > 0);

      if (nonZeroBalances.length > 0) {
        setTokenBalances(nonZeroBalances);
      }
    } catch (e) {
      console.error('Error refreshing token balances:', e);
      // Don't update on error to avoid showing 0
    }
  };


  // Add state for refresh button spinning
  const [refreshingBalances, setRefreshingBalances] = useState(false);

  // Enhanced refresh functions with spinning state
  const handleRefreshBalances = async () => {
    setRefreshingBalances(true);
    await refreshBalances();
    setRefreshingBalances(false);
  };


  // Simple SOL balance fetch - just like it was working before
  useEffect(() => {
    if (!wallet) return;
    fetchBalances();
  }, [wallet]);

  // Listen for WebSocket events
  useEffect(() => {
    if (!wsData) return;
    if (wsData.type === 'tokenBalanceUpdate' && Array.isArray(wsData.balances)) {
      setTokenBalances(wsData.balances);
      setTokenLoading(false);
    }
    // Handle real-time SOL balance updates - refresh from Raydium
    if (wsData.type === 'solBalanceUpdate' && wsData.wallet === wallet) {
      refreshBalances(); // Fetch latest balances from Raydium
    }
    // Handle real-time analytics updates
    if (wsData.type === 'trending-analytics-updated') {
      // Update creator-specific trending data if needed
    }
    if (wsData.type === 'pulse-analytics-updated') {
      // Update creator-specific pulse data if needed
    }
    if (wsData.type === 'market-analytics-updated') {
      // Update creator-specific market data if needed
    }
  }, [wsData, wallet]);



  // REMOVED: handleWithdraw function - no more withdrawal logic

  // Username update handler
  const handleUsernameSave = async () => {
    // If username is empty or unchanged, just cancel editing
    if (!newUsername.trim() || newUsername === resolvedUsername) {
      setEditingUsername(false);
      setNewUsername('');
      return;
    }

    const usernameRegex = /^[a-zA-Z0-9_-]{3,20}$/;
    if (!usernameRegex.test(newUsername)) {
      showErrorToast('Username must be 3-20 characters (letters, numbers, _ or -)');
      setEditingUsername(false);
      setNewUsername('');
      return;
    }

    setSavingUsername(true);
    try {
      const res = await api.setUsername(wallet, newUsername);

      if (res.success) {
        setEditingUsername(false);
        // Update parent component's username state
        if (setUsernameProp) {
          setUsernameProp(newUsername);
        }
        // Update main context user data
        if (mainContext.fetchUserData) {
          await mainContext.fetchUserData(wallet);
        }
        // Clear the input field
        setNewUsername("");
        // Show success toast
        showSuccessToast('Username updated! ✨');
      } else {
        // Handle specific error messages
        if (res.message === 'Username already taken') {
          showErrorToast('Username already taken');
        } else {
          showErrorToast(res.message || 'Username not available');
        }
        setEditingUsername(false);
        setNewUsername('');
      }
    } catch (e) {
      console.error('Username update error:', e);
      // Handle APIError with specific error messages
      if (e.message === 'Username already taken') {
        showErrorToast('Username already taken');
      } else if (e.message && e.message.includes('Username already taken')) {
        showErrorToast('Username already taken');
      } else {
        showErrorToast(e.message || 'Failed to update username. Please try again.');
      }
      setEditingUsername(false);
      setNewUsername('');
      // Prevent the error from bubbling up to global handler
      return false;
    } finally {
      setSavingUsername(false);
    }
  };

  // Helper to format value in USD (everything is USD now)
  function formatEarnings(value, isAlreadyUsd = false) {
    if (isAlreadyUsd) {
      // Value is already in USD (like launchpad fees with SOL+USD1)
      return `$${value.toFixed(2)}`;
    }

    // Value is in SOL, convert to USD
    const usdValue = solUsdPrice ? (value * solUsdPrice).toFixed(2) : '0.00';
    return `$${usdValue}`;
  }

  // Helper to format market cap in K/M/B format
  function formatMarketCap(value) {
    if (!value || value === 0) return '$0.00';

    const absValue = Math.abs(value);

    if (absValue >= 1e9) {
      return `$${(value / 1e9).toFixed(2)}B`;
    } else if (absValue >= 1e6) {
      return `$${(value / 1e6).toFixed(2)}M`;
    } else if (absValue >= 1e3) {
      return `$${(value / 1e3).toFixed(2)}K`;
    } else {
      return `$${value.toFixed(2)}`;
    }
  }

  // Do not block rendering on missing username; fall back gracefully






  // State synchronization for creator data
  const getCreatorState = () => ({
    earnings: earnings?.creator_earnings || 0,
    balanceCount: tokenBalances.length,
    totalBalance: tokenBalances.reduce((sum, token) => sum + (token.amount || 0), 0),
    lastUpdated: earnings?.lastUpdated || null
  });

  const setCreatorState = (backendState) => {
    // Refresh creator data if backend state differs
    fetchEarnings();
    fetchBalances();
  };

  const handleManualRefresh = () => {
    fetchEarnings();
    fetchBalances();
  };

  // Claim LP fees from locked positions (post-graduation)
  // Claim CPMM pool trading fees (post-graduation)
  const handleClaimCpmmFees = async (currencyType = null) => {
    if (!wallet || claimingCpmmFees || cpmmPools.length === 0) return;

    setClaimingCpmmFees(true);

    try {

      // Use proper wallet adapter
      if (!publicKey || !rawWalletAdapter?.signAllTransactions) {
        showErrorToast('Wallet not connected. Please connect your wallet.');
        return;
      }

      const walletAdapter = {
        publicKey: publicKey,
        signAllTransactions: rawWalletAdapter.signAllTransactions
      };

      // Filter pools if currency type specified
      let poolsToClaim = cpmmPools;
      if (currencyType) {
        poolsToClaim = cpmmPools.filter(p => p.quoteMint === currencyType);
      }

      if (poolsToClaim.length === 0) {
        showErrorToast(`No ${currencyType} pools with pending fees found.`);
        setClaimingCpmmFees(false);
        return;
      }

      // Claim CPMM creator fees
      const result = await raydiumCpmmCreatorFeeService.claimAllCpmmCreatorFees(
        wallet,
        walletAdapter,
        poolsToClaim
      );

      if (result.success) {
        showSuccessToast('Fees claimed successfully! 🎉');

        // Refresh earnings and balances
        await fetchEarnings();
        await refreshBalances();
      } else {
        showErrorToast('Failed to claim fees. Please try again.');
      }
    } catch (error) {
      console.error('Error claiming CPMM creator fees:', error);
      showErrorToast(`Failed to claim fees: ${error.message || 'Unknown error'}`);
    } finally {
      setClaimingCpmmFees(false);
    }
  };

  // Claim launchpad creator fees (pre-graduation)
  const handleClaimCreatorFees = async (currencyType = null) => {
    if (!wallet || claimingFees) return;

    setClaimingFees(true);
    try {


      // Use proper wallet adapter
      if (!publicKey || !rawWalletAdapter?.signAllTransactions) {
        showErrorToast('Wallet not connected. Please connect your wallet.');
        setClaimingFees(false);
        return;
      }

      const walletAdapter = {
        publicKey: publicKey,
        signAllTransactions: rawWalletAdapter.signAllTransactions
      };

      if (!walletAdapter.signAllTransactions && !walletAdapter.signTransaction) {
        showErrorToast('Wallet does not support transaction signing. Please use Phantom wallet.');
        setClaimingFees(false);
        return;
      }

      // Claim all creator fees
      const result = await raydiumCreatorFeeService.claimAllCreatorFees(
        wallet,
        walletAdapter,
        launchedTokens,
        currencyType
      );

      if (result.success) {
        showSuccessToast('Creator fees claimed successfully! 🎉');

        // Refresh earnings and balances
        await fetchEarnings();
        await fetchBalances();
      }
    } catch (error) {
      console.error('❌ Error claiming creator fees:', error);
      showErrorToast(`Failed to claim fees: ${error.message || 'Unknown error'}`);
    } finally {
      setClaimingFees(false);
    }
  };

  // Claim locked LP fees from graduated pools (post-graduation)
  const handleClaimLpFees = async () => {
    if (!wallet || claimingLpFees || lockedLpPositions.length === 0) return;

    setClaimingLpFees(true);

    try {

      // Use proper wallet adapter
      if (!publicKey || !rawWalletAdapter?.signAllTransactions) {
        showErrorToast('Wallet not connected. Please connect your wallet.');
        return;
      }

      const walletAdapter = {
        publicKey: publicKey,
        signAllTransactions: rawWalletAdapter.signAllTransactions
      };

      // Claim all locked LP fees
      const result = await raydiumLpFeeService.claimAllLpFees(
        wallet,
        walletAdapter,
        lockedLpPositions
      );

      if (result.success) {
        showSuccessToast('Fees claimed successfully! 🎉');

        // Refresh earnings and balances
        await fetchEarnings();
        await refreshBalances();
      } else {
        showErrorToast('Failed to claim fees. Please try again.');
      }
    } catch (error) {
      console.error('Error claiming locked LP fees:', error);
      showErrorToast(`Failed to claim fees: ${error.message || 'Unknown error'}`);
    } finally {
      setClaimingLpFees(false);
    }
  };

  // Fetch user data (including username and avatar) when wallet is available
  useEffect(() => {
    if (wallet && !mainContext.user) {
      mainContext.fetchUserData(wallet).then(user => {
        if (user?.avatar) {
          setAvatarUrl(user.avatar);
        }
      }).catch(err => {
        console.warn('Failed to fetch user data:', err);
      });
    }
  }, [wallet, mainContext.user, mainContext.fetchUserData]);

  // Sync avatar when mainContext.user updates
  useEffect(() => {
    if (mainContext.user?.avatar && mainContext.user.avatar !== avatarUrl) {
      setAvatarUrl(mainContext.user.avatar);
    }
  }, [mainContext.user?.avatar]);

  // Show loading state only during initial page mount
  // Render immediately without artificial delay/spinner

  // Early return for invalid wallet - after all hooks have been called
  if (!wallet || typeof wallet !== 'string' || wallet.length < 20) {
    return (
      <div className="min-h-screen w-full flex items-center justify-center">
        <button
          className="px-6 py-3 rounded-xl bg-gradient-to-r from-yellow-500/20 to-purple-500/20 border border-yellow-400/40 text-white font-semibold hover:from-yellow-500/30 hover:to-purple-500/30 hover:shadow-[0_0_20px_rgba(234,179,8,0.35)] transition active:scale-95 flex items-center gap-2 animate-pulse"
          onClick={() => {
            try { window.dispatchEvent(new CustomEvent('tf-open-login-modal')); } catch { }
          }}
        >
          <svg className="w-5 h-5 text-yellow-300" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 11V7a4 4 0 1 1 8 0v4" /><rect x="4" y="11" width="16" height="9" rx="2" /></svg>
          <span>Login</span>
        </button>
      </div>
    );
  }

  return (
    <div className="min-h-screen relative bg-[#0f0f0f] text-white font-sans selection:bg-yellow-500/30">
      <div className="container mx-auto px-4 py-8 relative z-10">
        {/* Hero Section */}
        {/* Hero Section */}
        <div className="mb-12 animate-fade-in">
          <div className="bg-[#111] border border-white/5 rounded-3xl p-8 backdrop-blur-md relative overflow-hidden group">
            <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-yellow-500/5 rounded-full blur-[100px] -mr-64 -mt-64 pointer-events-none"></div>

            <div className="relative z-10 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-8">
              {/* Left Content */}
              <div className="space-y-3 flex-1">
                <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold text-white tracking-tight font-space-grotesk">
                  User Dashboard
                </h1>

                {/* Welcome greeting removed */}

                <div className="pt-4 flex items-center gap-6">
                  <div className="flex items-center gap-3 px-5 py-3 rounded-2xl bg-zinc-900/50 border border-white/5 backdrop-blur-sm">
                    <span className="text-3xl font-bold text-white font-space-grotesk">{launchedTokens.length}</span>
                    <span className="text-xs text-zinc-500 uppercase tracking-wider font-medium">Active Tokens</span>
                  </div>
                </div>
              </div>

              {/* Right Content */}
              <div className="flex flex-col sm:flex-row items-center gap-6 w-full lg:w-auto">
                {/* Avatar - Read Only */}
                <div className="relative group/avatar">
                  <div className="w-24 h-24 rounded-3xl overflow-hidden border-2 border-white/5 shadow-2xl relative bg-zinc-900">
                    <img
                      src="/avtar.PNG"
                      alt="Avatar"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  {/* Removed Edit Overlay & Input */}
                </div>
              </div>

              {/* Premium Launch Button */}
              <button
                onClick={() => navigate('/launch-token')}
                className="w-full sm:w-auto h-16 px-8 rounded-2xl bg-yellow-500 hover:bg-yellow-400 text-black font-bold shadow-[0_0_30px_-5px_rgba(234,179,8,0.4)] transition-all hover:scale-[1.02] active:scale-[0.98] flex items-center justify-center gap-3 group/btn"
              >
                <div className="w-8 h-8 rounded-full bg-black/10 flex items-center justify-center group-hover/btn:rotate-90 transition-transform duration-500">
                  <Plus className="w-5 h-5 text-black" />
                </div>
                <div className="flex flex-col items-start">
                  <span className="text-xs uppercase tracking-wide opacity-60 font-semibold">Ready to ship?</span>
                  <span className="text-lg leading-none">Launch Token</span>
                </div>
              </button>
            </div>
          </div>
        </div>


        {/* Premium Navigation Tabs */}
        <div className="flex justify-start md:justify-center mb-8 overflow-x-auto py-2">
          <div className="inline-flex p-1.5 space-x-2 bg-[#141414]/80 border border-white/5 rounded-2xl backdrop-blur-xl shadow-2xl relative">
            {[
              { key: 'overview', label: 'Overview', icon: BarChart3 },
              { key: 'tokens', label: 'Tokens', icon: Package }
            ].map((tab) => (
              <button
                key={tab.key}
                onClick={() => setActiveTab(tab.key)}
                className={`flex items-center gap-2 px-6 py-2.5 rounded-xl font-medium transition-all duration-300 relative overflow-hidden ${activeTab === tab.key
                  ? 'bg-yellow-500 text-black shadow-[0_0_20px_-5px_rgba(234,179,8,0.5)]'
                  : 'text-zinc-400 hover:text-white hover:bg-white/5'
                  }`}
              >
                <tab.icon className={`w-4 h-4 ${activeTab === tab.key ? 'scale-110' : ''} transition-transform`} />
                <span>{tab.label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Content */}
        {
          activeTab === 'overview' && (
            <div className="space-y-8">
              {/* Premium Stats Grid - Claimable Fees */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">

                {/* 1. SOL Curve (Yellow) */}
                <div className="group relative overflow-hidden rounded-3xl bg-[#111] border border-white/5 p-6 hover:border-yellow-500/30 transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_10px_30px_-10px_rgba(234,179,8,0.15)]">
                  <div className="absolute top-0 right-0 w-32 h-32 bg-yellow-500/5 rounded-full blur-3xl -mr-16 -mt-16 transition-opacity group-hover:opacity-100 opacity-50"></div>

                  <div className="flex items-center justify-between mb-6 relative">
                    <div className="w-12 h-12 rounded-2xl bg-yellow-500/10 border border-yellow-500/20 flex items-center justify-center group-hover:bg-yellow-500/20 transition-colors">
                      <DollarSign className="w-6 h-6 text-yellow-400" />
                    </div>
                    <div className="px-3 py-1 rounded-full bg-yellow-500/10 border border-yellow-500/20 text-yellow-400 text-[10px] font-bold uppercase tracking-wider">
                      SOL Curve
                    </div>
                  </div>

                  <div className="relative">
                    <p className="text-zinc-500 text-xs font-medium mb-1 uppercase tracking-wide">Curve Trading Fee</p>
                    <div className="flex items-top justify-between">
                      <h3 className="text-3xl font-bold text-white tracking-tight">{formatEarnings(pendingFees.totalSol || 0, false)}</h3>
                      {pendingFees.totalSol > 0 && (
                        <button
                          onClick={() => handleClaimCreatorFees('SOL')}
                          disabled={claimingFees}
                          className="h-9 px-4 rounded-xl bg-yellow-500 hover:bg-yellow-400 text-black text-xs font-bold transition-all shadow-lg shadow-yellow-500/20 flex items-center gap-2 group/btn"
                        >
                          {claimingFees ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Gift className="w-3.5 h-3.5" />}
                          <span className="group-hover/btn:translate-x-0.5 transition-transform">Claim</span>
                        </button>
                      )}
                    </div>


                  </div>
                </div>

                {/* 2. USD1 Curve (Emerald/Green) */}
                <div className="group relative overflow-hidden rounded-3xl bg-[#111] border border-white/5 p-6 hover:border-yellow-500/30 transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_10px_30px_-10px_rgba(234,179,8,0.15)]">
                  <div className="absolute top-0 right-0 w-32 h-32 bg-yellow-500/5 rounded-full blur-3xl -mr-16 -mt-16 transition-opacity group-hover:opacity-100 opacity-50"></div>

                  <div className="flex items-center justify-between mb-6 relative">
                    <div className="w-12 h-12 rounded-2xl bg-yellow-500/10 border border-yellow-500/20 flex items-center justify-center group-hover:bg-yellow-500/20 transition-colors">
                      <img src="/USD1ttGY1N17NEEHLmELoaybftRBUSErhqYiQzvEmuB.webp" alt="USD1" className="w-7 h-7 rounded-full object-contain drop-shadow" />
                    </div>
                    <div className="px-3 py-1 rounded-full bg-yellow-500/10 border border-yellow-500/20 text-yellow-400 text-[10px] font-bold uppercase tracking-wider">
                      USD1 Curve
                    </div>
                  </div>

                  <div className="relative">
                    <p className="text-zinc-500 text-xs font-medium mb-1 uppercase tracking-wide">Curve Trading Fee</p>
                    <div className="flex items-top justify-between">
                      <h3 className="text-3xl font-bold text-white tracking-tight">{formatEarnings(pendingFees.totalUsd1 || 0, true)}</h3>
                      {pendingFees.totalUsd1 > 0 && (
                        <button
                          onClick={() => handleClaimCreatorFees('USD1')}
                          disabled={claimingFees}
                          className="h-9 px-4 rounded-xl bg-yellow-500 hover:bg-yellow-400 text-black text-xs font-bold transition-all shadow-lg shadow-yellow-500/20 flex items-center gap-2 group/btn"
                        >
                          {claimingFees ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Gift className="w-3.5 h-3.5" />}
                          <span className="group-hover/btn:translate-x-0.5 transition-transform">Claim</span>
                        </button>
                      )}
                    </div>


                  </div>
                </div>

                {/* 3. SOL Pool (Amber) */}
                <div className="group relative overflow-hidden rounded-3xl bg-[#111] border border-white/5 p-6 hover:border-yellow-500/30 transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_10px_30px_-10px_rgba(234,179,8,0.15)]">
                  <div className="absolute top-0 right-0 w-32 h-32 bg-yellow-500/5 rounded-full blur-3xl -mr-16 -mt-16 transition-opacity group-hover:opacity-100 opacity-50"></div>

                  <div className="flex items-center justify-between mb-6 relative">
                    <div className="w-12 h-12 rounded-2xl bg-yellow-500/10 border border-yellow-500/20 flex items-center justify-center group-hover:bg-yellow-500/20 transition-colors">
                      <Activity className="w-6 h-6 text-yellow-400" />
                    </div>
                    <div className="px-3 py-1 rounded-full bg-yellow-500/10 border border-yellow-500/20 text-yellow-400 text-[10px] font-bold uppercase tracking-wider">
                      SOL Pool
                    </div>
                  </div>

                  <div className="relative">
                    <p className="text-zinc-500 text-xs font-medium mb-1 uppercase tracking-wide">Pool Trading Fee</p>
                    <div className="flex items-top justify-between">
                      <h3 className="text-3xl font-bold text-white tracking-tight">{formatEarnings(pendingCpmmFees.totalPendingSol || 0, false)}</h3>
                      {pendingCpmmFees.totalPendingSol > 0 && (
                        <button
                          onClick={() => handleClaimCpmmFees('SOL')}
                          disabled={claimingCpmmFees}
                          className="h-9 px-4 rounded-xl bg-yellow-500 hover:bg-yellow-400 text-black text-xs font-bold transition-all shadow-lg shadow-yellow-500/20 flex items-center gap-2 group/btn"
                        >
                          {claimingCpmmFees ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <CheckCircle className="w-3.5 h-3.5" />}
                          <span className="group-hover/btn:translate-x-0.5 transition-transform">Claim</span>
                        </button>
                      )}
                    </div>


                  </div>
                </div>

                {/* 4. USD1 Pool (Blue) */}
                <div className="group relative overflow-hidden rounded-3xl bg-[#111] border border-white/5 p-6 hover:border-yellow-500/30 transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_10px_30px_-10px_rgba(234,179,8,0.15)]">
                  <div className="absolute top-0 right-0 w-32 h-32 bg-yellow-500/5 rounded-full blur-3xl -mr-16 -mt-16 transition-opacity group-hover:opacity-100 opacity-50"></div>

                  <div className="flex items-center justify-between mb-6 relative">
                    <div className="w-12 h-12 rounded-2xl bg-yellow-500/10 border border-yellow-500/20 flex items-center justify-center group-hover:bg-yellow-500/20 transition-colors">
                      <img src="/USD1ttGY1N17NEEHLmELoaybftRBUSErhqYiQzvEmuB.webp" alt="USD1" className="w-7 h-7 rounded-full object-contain drop-shadow" />
                    </div>
                    <div className="px-3 py-1 rounded-full bg-yellow-500/10 border border-yellow-500/20 text-yellow-400 text-[10px] font-bold uppercase tracking-wider">
                      USD1 Pool
                    </div>
                  </div>

                  <div className="relative">
                    <p className="text-zinc-500 text-xs font-medium mb-1 uppercase tracking-wide">Pool Trading Fee</p>
                    <div className="flex items-top justify-between">
                      <h3 className="text-3xl font-bold text-white tracking-tight">{formatEarnings(pendingCpmmFees.totalPendingUsd1 || 0, true)}</h3>
                      {pendingCpmmFees.totalPendingUsd1 > 0 && (
                        <button
                          onClick={() => handleClaimCpmmFees('USD1')}
                          disabled={claimingCpmmFees}
                          className="h-9 px-4 rounded-xl bg-yellow-500 hover:bg-yellow-400 text-black text-xs font-bold transition-all shadow-lg shadow-yellow-500/20 flex items-center gap-2 group/btn"
                        >
                          {claimingCpmmFees ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <CheckCircle className="w-3.5 h-3.5" />}
                          <span className="group-hover/btn:translate-x-0.5 transition-transform">Claim</span>
                        </button>
                      )}
                    </div>


                  </div>
                </div>

                {/* 5. Locked LP Fees (Orange) */}
                <div className="group relative overflow-hidden rounded-3xl bg-[#111] border border-white/5 p-6 hover:border-yellow-500/30 transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_10px_30px_-10px_rgba(234,179,8,0.15)]">
                  <div className="absolute top-0 right-0 w-32 h-32 bg-yellow-500/5 rounded-full blur-3xl -mr-16 -mt-16 transition-opacity group-hover:opacity-100 opacity-50"></div>

                  <div className="flex items-center justify-between mb-6 relative">
                    <div className="w-12 h-12 rounded-2xl bg-yellow-500/10 border border-yellow-500/20 flex items-center justify-center group-hover:bg-yellow-500/20 transition-colors">
                      <Lock className="w-6 h-6 text-yellow-400" />
                    </div>
                    <div className="px-3 py-1 rounded-full bg-yellow-500/10 border border-yellow-500/20 text-yellow-400 text-[10px] font-bold uppercase tracking-wider">
                      LP Fees
                    </div>
                  </div>

                  <div className="relative">
                    <div className="flex justify-between items-end mb-1">
                      <p className="text-zinc-500 text-xs font-medium uppercase tracking-wide">Locked LP Fees</p>
                      {lockedLpPositions.length > 0 && (
                        <p className="text-yellow-500/60 text-[10px] font-mono">{lockedLpPositions.length} POS</p>
                      )}
                    </div>
                    <div className="flex items-top justify-between">
                      <h3 className="text-3xl font-bold text-white tracking-tight">{`$${pendingLpFees.toFixed(2)}`}</h3>
                      {pendingLpFees > 0 && (
                        <button
                          onClick={handleClaimLpFees}
                          disabled={claimingLpFees}
                          className="h-9 px-4 rounded-xl bg-yellow-500 hover:bg-yellow-400 text-black text-xs font-bold transition-all shadow-lg shadow-yellow-500/20 flex items-center gap-2 group/btn"
                        >
                          {claimingLpFees ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Lock className="w-3.5 h-3.5" />}
                          <span className="group-hover/btn:translate-x-0.5 transition-transform">Claim</span>
                        </button>
                      )}
                    </div>


                  </div>
                </div>
              </div>

              {showDepositModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in">
                  <div className="bg-[#111] border border-white/10 rounded-3xl p-6 w-full max-w-md relative shadow-2xl overflow-hidden">
                    <div className="absolute top-0 right-0 w-32 h-32 bg-yellow-500/5 rounded-full blur-3xl -mr-16 -mt-16 pointer-events-none"></div>

                    <button
                      aria-label="Close"
                      className="absolute top-4 right-4 p-1 rounded-lg hover:bg-white/5 text-zinc-400 hover:text-white transition-colors"
                      onClick={() => setShowDepositModal(false)}
                    >
                      <X className="w-5 h-5" />
                    </button>

                    <div className="text-center mb-6">
                      <h3 className="text-xl font-bold text-white mb-2">Deposit</h3>
                      <p className="text-zinc-400 text-sm">Scan or copy your wallet address</p>
                    </div>

                    <div className="flex flex-col items-center gap-6">
                      <div className="bg-white p-3 rounded-2xl shadow-lg">
                        {depositQr ? (
                          <img src={depositQr} alt="Deposit QR" className="w-48 h-48" />
                        ) : (
                          <div className="w-48 h-48 flex items-center justify-center text-zinc-400 bg-zinc-100/50 rounded-xl border border-dashed border-zinc-300">
                            QR Code
                          </div>
                        )}
                      </div>

                      <div className="w-full space-y-2">
                        <div className="text-xs font-semibold text-zinc-500 uppercase tracking-wider text-center">Wallet Address</div>
                        <div className="flex items-center gap-2 bg-zinc-900/50 border border-white/5 p-1 rounded-xl">
                          <input
                            className="flex-1 bg-transparent border-none px-3 py-2 text-zinc-300 text-sm font-mono outline-none w-full"
                            value={custodialPubkey}
                            readOnly
                          />
                          <button
                            onClick={() => {
                              navigator.clipboard.writeText(custodialPubkey);
                              showSuccessToast('Address copied');
                            }}
                            className="px-4 py-2 bg-yellow-500 hover:bg-yellow-400 text-black rounded-lg text-xs font-bold transition-colors"
                          >
                            Copy
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Main Content Grid */}

              {/* Premium Custodial Wallet Panel */}
              <div className="bg-[#111] border border-white/5 rounded-3xl p-8 backdrop-blur-md relative overflow-hidden group">
                <div className="absolute top-0 right-0 w-64 h-64 bg-zinc-800/5 rounded-full blur-3xl -mr-32 -mt-32 pointer-events-none"></div>

                <div className="relative z-10">
                  <div className="flex flex-col md:flex-row gap-8 items-start">
                    <div className="flex-1 space-y-4">
                      <div className="flex items-center gap-2">
                        <h3 className="text-xl font-bold text-white tracking-tight">Your Solana Wallet</h3>
                      </div>

                      <div className="space-y-4">
                        <div className="space-y-1">
                          <p className="text-zinc-500 text-xs uppercase tracking-wide font-medium">Wallet Address</p>
                          <div className="flex items-center gap-3">
                            <div className="font-mono text-sm text-zinc-300 break-all bg-black/50 border border-white/5 rounded-xl px-4 py-3 flex-1 selection:bg-yellow-500/30">
                              {custodialPubkey || '—'}
                            </div>
                            <button
                              onClick={() => {
                                if (custodialPubkey) {
                                  navigator.clipboard.writeText(custodialPubkey);
                                  showSuccessToast('Address copied');
                                }
                              }}
                              className="h-[46px] w-[46px] flex items-center justify-center rounded-xl bg-white/5 border border-white/5 hover:bg-white/10 hover:border-white/10 transition-all group/copy"
                            >
                              <Copy className="w-4 h-4 text-zinc-400 group-hover/copy:text-white transition-colors" />
                            </button>
                          </div>
                        </div>

                        <p className="flex items-center gap-2 text-zinc-500 text-xs">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                          Deposit to this address to fund your account
                        </p>
                      </div>
                    </div>

                    <div className="relative group/qr">
                      <div className="absolute -inset-1 bg-gradient-to-br from-yellow-500/20 to-purple-500/20 rounded-2xl blur-lg opacity-0 group-hover/qr:opacity-100 transition-opacity duration-500"></div>
                      <div className="relative bg-black p-3 rounded-xl border border-white/10">
                        {custodialQr ? (
                          <img src={custodialQr} alt="Wallet QR" className="w-32 h-32 rounded-lg bg-white" />
                        ) : (
                          <div className="w-32 h-32 flex items-center justify-center text-zinc-700 font-mono text-xs border border-dashed border-zinc-800 rounded-lg">
                            QR Code
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </div>


            </div>
          )
        }

        {
          activeTab === 'tokens' && (
            <div className="space-y-8">
              {/* Premium Token Tabs */}
              <div className="flex justify-start mb-6">
                <div className="inline-flex p-1 space-x-1 bg-[#111]/50 border border-white/5 rounded-2xl backdrop-blur-lg">
                  {[
                    { key: 'balance', label: 'Token Balance' },
                    { key: 'launched', label: 'Your Launched Tokens' }
                  ].map((tab) => (
                    <button
                      key={tab.key}
                      onClick={() => setTokenTab(tab.key)}
                      className={`px-8 py-2.5 rounded-xl font-medium transition-all duration-300 border border-transparent ${tokenTab === tab.key
                        ? 'bg-zinc-800 text-white border-white/5 shadow-xl'
                        : 'text-zinc-500 hover:text-white hover:bg-white/5'
                        }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
              </div>

              {tokenTab === 'balance' ? (
                tokenLoading ? (
                  <div className="text-yellow-400/60 p-4">Loading token balances...</div>
                ) : (
                  <div className="bg-[#111] border border-white/5 rounded-3xl p-6 backdrop-blur-md overflow-hidden">
                    <div className="flex items-center justify-between mb-6">
                      <h3 className="text-xl font-bold text-white">Token Balance</h3>
                      <button
                        onClick={handleRefreshBalances}
                        className="p-2 rounded-lg bg-white/5 hover:bg-white/10 text-zinc-400 hover:text-white transition-all"
                      >
                        <RefreshCw className={`w-4 h-4 ${refreshingBalances ? 'animate-spin' : ''}`} />
                      </button>
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full text-sm">
                        <thead>
                          <tr className="border-b border-white/5">
                            <th className="px-6 py-4 text-left text-xs font-medium text-zinc-500 uppercase tracking-wider">Token</th>
                            <th className="px-6 py-4 text-left text-xs font-medium text-zinc-500 uppercase tracking-wider">Amount</th>
                            <th className="px-6 py-4 text-left text-xs font-medium text-zinc-500 uppercase tracking-wider">Value (USD)</th>
                          </tr>
                        </thead>
                        <tbody>
                          {tokenBalances.map((token, index) => (
                            <tr key={index} className="group border-b border-white/5 hover:bg-white/5 transition-colors">
                              <td className="px-6 py-4">
                                <div className="flex items-center gap-3">
                                  <div className="w-10 h-10 rounded-xl bg-zinc-800/50 border border-white/5 flex items-center justify-center overflow-hidden">
                                    {token.image ? (
                                      <img src={token.image} alt={token.symbol} className="w-full h-full object-contain" />
                                    ) : (
                                      <span className="text-zinc-400 font-bold text-xs">{token.symbol?.charAt(0) || '?'}</span>
                                    )}
                                  </div>
                                  <div className="flex flex-col">
                                    <span className="font-semibold text-white group-hover:text-yellow-400 transition-colors">{token.name || token.symbol}</span>
                                    <span className="text-xs text-zinc-500">{token.symbol}</span>
                                  </div>
                                </div>
                              </td>
                              <td className="px-6 py-4 text-zinc-300 font-medium">
                                {token.amount.toLocaleString()}
                              </td>
                              <td className="px-6 py-4 text-white font-semibold">
                                {(() => {
                                  if (token.symbol === 'SOL' || token.isNative) {
                                    if (solUsdPrice) {
                                      const usdValue = token.amount * solUsdPrice;
                                      return `$${usdValue.toFixed(2)}`;
                                    }
                                    return '—';
                                  }
                                  if (token.symbol === 'USD1') {
                                    // USD1 is a stablecoin, 1 USD1 = $1
                                    return `$${token.amount.toFixed(2)}`;
                                  }
                                  if (token.price) {
                                    const usdValue = token.amount * token.price;
                                    return `$${usdValue.toFixed(2)}`;
                                  }
                                  return '—';
                                })()}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )
              ) : (
                <div className="bg-[#111] border border-white/5 rounded-3xl p-6 backdrop-blur-md overflow-hidden relative group">
                  <div className="absolute top-0 right-0 w-64 h-64 bg-zinc-800/5 rounded-full blur-3xl -mr-32 -mt-32 pointer-events-none"></div>

                  <div className="relative z-10">
                    <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 mb-6">
                      <h3 className="text-xl font-bold text-white">Your Launched Tokens</h3>
                      <button
                        onClick={() => navigate('/launch-token')}
                        className="px-6 py-2.5 rounded-xl bg-yellow-500 hover:bg-yellow-400 text-black text-sm font-bold shadow-lg shadow-yellow-500/20 transition-all flex items-center gap-2 group/btn"
                      >
                        <Plus className="w-4 h-4" />
                        <span className="group-hover/btn:translate-x-0.5 transition-transform">Launch Token</span>
                      </button>
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full text-sm">
                        <thead>
                          <tr className="border-b border-white/5">
                            <th className="px-6 py-4 text-left text-xs font-medium text-zinc-500 uppercase tracking-wider">Token</th>
                            <th className="px-6 py-4 text-left text-xs font-medium text-zinc-500 uppercase tracking-wider">Symbol</th>
                            <th className="px-6 py-4 text-left text-xs font-medium text-zinc-500 uppercase tracking-wider">Market Cap</th>
                          </tr>
                        </thead>
                        <tbody>
                          {launchedTokens.map((token, index) => (
                            <tr
                              key={index}
                              className="group border-b border-white/5 hover:bg-white/5 transition-colors cursor-pointer"
                              onClick={() => router.push(`/trade/${token.mint || token.address}`)}
                            >
                              <td className="px-6 py-4">
                                <div className="flex items-center gap-3">
                                  <div className="w-10 h-10 rounded-xl bg-zinc-800/50 border border-white/5 flex items-center justify-center overflow-hidden">
                                    {token.image ? (
                                      <img src={token.image} alt={token.name} className="w-full h-full object-contain" />
                                    ) : (
                                      <span className="text-zinc-400 font-bold text-xs">{token.symbol?.charAt(0) || '?'}</span>
                                    )}
                                  </div>
                                  <div className="flex flex-col">
                                    <span className="font-semibold text-white group-hover:text-yellow-400 transition-colors">{token.name}</span>
                                  </div>
                                </div>
                              </td>
                              <td className="px-6 py-4 text-zinc-400 font-medium">{token.symbol}</td>
                              <td className="px-6 py-4 text-yellow-400 font-bold">
                                {formatMarketCap(token.marketCap)}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
      </div>
    </div>
  );
}

// Wrap the component with error boundary
export default function WrappedCreatorDashboard(props) {
  return (
    <UserDashboardErrorBoundary>
      <CreatorDashboard {...props} />
    </UserDashboardErrorBoundary>
  );
}
