"use client";

import React, { useEffect, useState, Suspense, useRef } from 'react';
import { useRouter } from 'next/navigation';
import LoadingSpinner from '../components/LoadingSpinner';
import { TrendingUp, TrendingDown, Users, DollarSign, BarChart3, Settings, Plus, Eye, Edit, Trash2, Share2, Download, Calendar, Target, Award, Zap, Star, Activity, Globe, Shield, Copy, RefreshCw, ExternalLink, User, Wallet, History, Package, Bell, Search, Filter, ChevronRight, ChevronLeft, MoreHorizontal, CheckCircle, XCircle, X } from 'lucide-react';
import QRCode from 'qrcode';
import apiClient from '../services/apiClient';
import api from '../services/api';
import { CONNECT_WALLET_BTN_CLASS } from '../components/WalletConnect';

import { getSolBalance } from '../services/blockchain/solana';
import toast from 'react-hot-toast';
import { useWebSocket } from '../hooks/useWebSocket';
import { useWalletStore, useUserStore, useLoadingStore, useErrorStore } from '../store';
import { lamportsToSol } from '../utils/formatters.js';
import pinataService from '../services/pinataService.js';
import fallbackAvatar from '../assets/avtar.PNG';
import { Canvas, useFrame } from '@react-three/fiber';
import { Stars, Sparkles } from '@react-three/drei';
import * as THREE from 'three';
import { useSolPrice } from '../contexts/solPriceContext';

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

function CreatorDashboardBg6Scene() {
  return (
    <>
      <color attach="background" args={[0x000000]} />
      <Stars radius={120} depth={60} count={5000} factor={3.8} saturation={0} fade speed={1} />
      <Sparkles count={100} scale={[16, 10, 16]} size={2} speed={0.25} color={'#86fff8'} />
      <OrbitSprite texture={TrustfunTex} radius={2.4} speed={0.35} size={1.1} />
      <OrbitSprite texture={birdTex} radius={3.1} speed={0.28} size={1.2} phase={1.2} />
      <ambientLight intensity={0.6} />
      <directionalLight position={[3, 5, 4]} intensity={0.8} />
    </>
  );
}

// L3 Theme Background
function CreatorDashboardBg6Background() {
  return (
    <div className="fixed inset-0 z-0 pointer-events-none bg-[#050505]" aria-hidden="true">
      <div className="absolute inset-0 bg-gradient-to-b from-[#050505] to-[#0a0a0a]" />
    </div>
  );
}

export default function CreatorDashboard({ wallet: walletProp, username: usernameProp, setUsername: setUsernameProp }) {
  const router = useRouter();
  const storeWallet = useWalletStore(state => state.wallet);
  const wallet = walletProp || storeWallet;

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
  const [pastedReferral, setPastedReferral] = useState('');
  const [earnings, setEarnings] = useState({ referral_earnings: 0, creator_earnings: 0, total_earnings: 0 });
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
      const store = useUserStore.getState();
      if (typeof store.getUserAvatar === 'function') return store.getUserAvatar();
      return store.user?.avatar || store.userProfile?.avatar || '';
    } catch (_) {
      return '';
    }
  })();
  const [avatarUrl, setAvatarUrl] = useState(initialAvatarFromStore);
  const MAX_AVATAR_SIZE = 5 * 1024 * 1024; // 5MB

  // Add state for currency selector
  const [selectedCurrency, setSelectedCurrency] = useState('SOL');
  const { solPrice: solUsdPrice } = useSolPrice();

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
  const [referralTab, setReferralTab] = useState('successful');

  // Custodial wallet UI state
  const [custodialPubkey, setCustodialPubkey] = useState('');
  const [custodialQr, setCustodialQr] = useState('');
  const [withdrawTo, setWithdrawTo] = useState('');
  const [withdrawAmount, setWithdrawAmount] = useState('');
  const [withdrawing, setWithdrawing] = useState(false);
  const [showDepositModal, setShowDepositModal] = useState(false);
  const [depositQr, setDepositQr] = useState('');

  // Remove dummyTokens and chartData
  // Fetch launched tokens for 'Your Launched Tokens' tab
  const [launchedTokens, setLaunchedTokens] = useState([]);
  const [launchedLoading, setLaunchedLoading] = useState(true);
  const [launchedError, setLaunchedError] = useState('');

  const [wsData, setWsData] = useState(null);
  const [wsConnected, setWsConnected] = useState(false);

  // Add state for referral analytics
  const [referralData, setReferralData] = useState({
    successfulReferrals: [],
    failedReferrals: [],
    analytics: {
      totalReferrals: 0,
      totalEarnings: 0,
      failedReferrals: 0,
      recentReferrals: 0,
      recentEarnings: 0,
      successRate: 0
    }
  });
  const [referralLoading, setReferralLoading] = useState(true);
  const [referralError, setReferralError] = useState('');
  const [referralCodeInput, setReferralCodeInput] = useState('');
  const [addingReferrer, setAddingReferrer] = useState(false);

  useEffect(() => {
    if (!wallet) return;
    setLaunchedError('');
    setLaunchedLoading(false);
    api.getCreatorDashboard(wallet)
      .then(res => {
        if (res && res.launchedTokens) setLaunchedTokens(res.launchedTokens);
        else setLaunchedTokens([]);
      })
      .catch(() => {
        setLaunchedTokens([]);
        setLaunchedError('Failed to fetch launched tokens');
      });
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

  const handlePasteReferral = () => {
    if (!pastedReferral.trim()) return;
    alert(`Referral code submitted: ${pastedReferral}`);
    setPastedReferral('');
  };

  const handleAddReferrer = async () => {
    if (!referralCodeInput.trim() || !wallet) return;

    setAddingReferrer(true);
    try {
      const result = await api.addReferrer(wallet, referralCodeInput.trim());

      if (result.success) {
        toast.success('Referrer added successfully!');
        setReferralCodeInput('');
        // Refresh referral data
        fetchReferralData();
      } else {
        toast.error(result.message || 'Failed to add referrer');
      }
    } catch (error) {
      console.error('Error adding referrer:', error);
      toast.error(error.response?.data?.message || 'Failed to add referrer');
    } finally {
      setAddingReferrer(false);
    }
  };

  // Fetch dashboard data
  useEffect(() => {
    if (!wallet) return;
    setError('');
    // Pre-seed from cache if available (instant render)
    try {
      const store = useUserStore.getState();
      const cached = store.getCreatorDashboardCache?.(wallet);
      if (cached?.data) {
        setData(cached.data);
        const cAvatar = cached.data?.user?.avatar || cached.data?.data?.user?.avatar;
        if (cAvatar && !avatarUrl) setAvatarUrl(cAvatar);
      }
    } catch { }
    // SWR: fetch in background and update cache + state
    api.getCreatorDashboard(wallet)
      .then(res => {
        if (res?.success) {
          setData(res);
          try { useUserStore.getState().setCreatorDashboardCache?.(wallet, res); } catch { }
          const apiAvatar = res?.user?.avatar || res?.data?.user?.avatar;
          if (apiAvatar) {
            setAvatarUrl(apiAvatar);
            try {
              const store = useUserStore.getState();
              const currentUser = store.user || { wallet };
              store.setUser({ ...currentUser, avatar: apiAvatar, avatarUpdatedAt: Date.now() });
            } catch { }
          }
        } else {
          setError('Failed to fetch dashboard data');
        }
      })
      .catch(() => setError('Failed to fetch dashboard data'));
  }, [wallet]);

  // Username prop is now used directly, no need for local state updates

  // Fetch earnings function
  const fetchEarnings = () => {
    if (!wallet) return;
    console.log('🔄 Fetching earnings for wallet:', wallet);
    api.getEarnings(wallet).then(res => {
      console.log('✅ Earnings response:', res);
      if (res && (res.referral_earnings !== undefined || res.creator_earnings !== undefined)) {
        const newEarnings = {
          referral_earnings: res.referral_earnings || 0,
          creator_earnings: res.creator_earnings || 0,
          total_earnings: (res.referral_earnings || 0) + (res.creator_earnings || 0)
        };
        console.log('💰 Setting earnings:', newEarnings);
        setEarnings(newEarnings);
      }
    }).catch(error => {
      console.error('❌ Error fetching earnings:', error);
    });
  };

  // Add polling for earnings
  useEffect(() => {
    if (!wallet) return;
    fetchEarnings();
    const interval = setInterval(fetchEarnings, 10000); // Poll every 10s
    return () => clearInterval(interval);
  }, [wallet]);

  // SOL price now comes from centralized React Query context



  // Fetch balances function
  const fetchBalances = async () => {
    if (!wallet) return;
    setTokenLoading(true);
    try {
      // Fetch SOL balance directly
      const solBalance = await getSolBalance(wallet);
      setTokenBalances([{
        name: 'Solana',
        symbol: 'SOL',
        mint: 'SOL',
        amount: solBalance,
        decimals: 9
      }]);
    } catch (e) {
      console.error('Error fetching SOL balance:', e);
      setTokenBalances([{
        name: 'Solana',
        symbol: 'SOL',
        mint: 'SOL',
        amount: 0,
        decimals: 9
      }]);
    }
    setTokenLoading(false);
  };

  // Silent refresh function that doesn't show loading state
  const refreshBalances = async () => {
    if (!wallet) return;
    try {
      // Fetch SOL balance directly without showing loading
      const solBalance = await getSolBalance(wallet);
      setTokenBalances(prev => {
        const updated = [...prev];
        const solIndex = updated.findIndex(t => t.mint === 'SOL');
        if (solIndex >= 0) {
          updated[solIndex] = { ...updated[solIndex], amount: solBalance };
        } else {
          updated.unshift({
            name: 'Solana',
            symbol: 'SOL',
            mint: 'SOL',
            amount: solBalance,
            decimals: 9
          });
        }
        return updated;
      });
    } catch (e) {
      console.error('Error refreshing SOL balance:', e);
      // Don't update on error to avoid showing 0
    }
  };

  // Silent refresh function that doesn't show loading state
  const refreshReferralData = async () => {
    try {
      console.log('🔄 Silently refreshing referral data for wallet:', wallet);
      const [successfulData, failedData, analyticsData] = await Promise.all([
        api.getSuccessfulReferrals(wallet),
        api.getFailedReferrals(wallet),
        api.getReferralAnalytics(wallet)
      ]);

      const newReferralData = {
        successfulReferrals: successfulData.success ? successfulData.data.referredWallets : [],
        failedReferrals: failedData.success ? failedData.data.failedReferrals : [],
        analytics: analyticsData.success ? analyticsData.data : {
          totalReferrals: 0,
          totalEarnings: 0,
          failedReferrals: 0,
          recentReferrals: 0,
          recentEarnings: 0,
          successRate: 0
        }
      };

      console.log('📊 Silently updating referral data:', newReferralData);
      setReferralData(newReferralData);
    } catch (error) {
      console.error('❌ Error silently refreshing referral data:', error);
      // Don't show error to avoid disrupting UI
    }
  };

  // Add state for refresh button spinning
  const [refreshingBalances, setRefreshingBalances] = useState(false);
  const [refreshingReferrals, setRefreshingReferrals] = useState(false);

  // Enhanced refresh functions with spinning state
  const handleRefreshBalances = async () => {
    setRefreshingBalances(true);
    await refreshBalances();
    setRefreshingBalances(false);
  };

  const handleRefreshReferrals = async () => {
    setRefreshingReferrals(true);
    await refreshReferralData();
    setRefreshingReferrals(false);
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
    // Handle real-time SOL balance updates
    if (wsData.type === 'solBalanceUpdate' && wsData.wallet === wallet) {
      setTokenBalances(prev => {
        const updated = [...prev];
        const solIndex = updated.findIndex(t => t.mint === 'SOL');
        if (solIndex >= 0) {
          updated[solIndex] = { ...updated[solIndex], amount: wsData.balance };
        } else {
          // Add SOL if it doesn't exist
          updated.unshift({
            name: 'Solana',
            symbol: 'SOL',
            mint: 'SOL',
            amount: wsData.balance,
            decimals: 9
          });
        }
        return updated;
      });
    }
    // Handle real-time analytics updates
    if (wsData.type === 'trending-analytics-updated') {
      console.log('📈 Received trending analytics update in Creator Dashboard:', wsData);
      // Update creator-specific trending data if needed
    }
    if (wsData.type === 'pulse-analytics-updated') {
      console.log('💓 Received pulse analytics update in Creator Dashboard:', wsData);
      // Update creator-specific pulse data if needed
    }
    if (wsData.type === 'market-analytics-updated') {
      console.log('📊 Received market analytics update in Creator Dashboard:', wsData);
      // Update creator-specific market data if needed
    }
  }, [wsData, wallet]);



  // REMOVED: handleWithdraw function - no more withdrawal logic

  // Username update handler
  const handleUsernameSave = async () => {
    setUsernameError("");
    setUsernameSuccess("");
    const usernameRegex = /^[a-zA-Z0-9]{3,20}$/;
    if (!usernameRegex.test(newUsername)) {
      setUsernameError('Username must be 3-20 alphanumeric characters');
      return;
    }
    setSavingUsername(true);
    try {
      const res = await api.setUsername(wallet, newUsername);

      if (res.success) {
        setUsernameSuccess('Username updated successfully!');
        setEditingUsername(false);
        // Update parent component's username state
        if (setUsernameProp) {
          setUsernameProp(newUsername);
        }
        // Update localStorage for referral links
        try {
          localStorage.setItem('Trustfun_username', newUsername);
          console.log('✅ Username updated in localStorage for referral links:', newUsername);
        } catch (error) {
          console.error('Error updating username in localStorage:', error);
        }
        // Clear the input field
        setNewUsername("");
        // Show success toast
        toast.success('Username updated successfully!');
      } else {
        // Handle specific error messages
        if (res.message === 'Username already taken') {
          setUsernameError('Username taken');
        } else {
          setUsernameError(res.message || 'Username not available');
        }
        toast.error(res.message || 'Username not available');
      }
    } catch (e) {
      console.error('Username update error:', e);
      // Handle APIError with specific error messages
      if (e.message === 'Username already taken') {
        setUsernameError('Username taken');
      } else if (e.message && e.message.includes('Username already taken')) {
        setUsernameError('Username taken');
      } else {
        setUsernameError('Failed to update username. Please try again.');
      }
      toast.error(e.message || 'Failed to update username. Please try again.');
      // Prevent the error from bubbling up to global handler
      return false;
    } finally {
      setSavingUsername(false);
    }
  };

  // Helper to format value based on currency
  function formatEarnings(value) {
    if (selectedCurrency === 'SOL') return `${value.toFixed(2)} SOL`;
    return solUsdPrice ? `$${(value * solUsdPrice).toFixed(2)} USD` : '—';
  }



  if (!wallet || typeof wallet !== 'string' || wallet.length < 20) {
    return (
      <div className="min-h-screen w-full flex items-center justify-center">
        <button
          className="px-6 py-3 rounded-xl bg-gradient-to-r from-cyan-500/20 to-purple-500/20 border border-cyan-400/40 text-white font-semibold hover:from-cyan-500/30 hover:to-purple-500/30 hover:shadow-[0_0_20px_rgba(34,211,238,0.35)] transition active:scale-95 flex items-center gap-2 animate-pulse"
          onClick={() => {
            try { window.dispatchEvent(new CustomEvent('tf-open-login-modal')); } catch { }
          }}
        >
          <svg className="w-5 h-5 text-cyan-300" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 11V7a4 4 0 1 1 8 0v4" /><rect x="4" y="11" width="16" height="9" rx="2" /></svg>
          <span>Login</span>
        </button>
      </div>
    );
  }
  // Username validation - allow any valid username (including auto-generated ones)
  if (!usernameProp || typeof usernameProp !== 'string' || usernameProp.trim() === '') {
    return (
      <div className="min-h-screen w-full bg-black flex items-center justify-center">
        <div className="text-cyan-400 text-xl">Loading your dashboard...</div>
      </div>
    );
  }





  const fetchReferralData = async () => {
    try {
      console.log('🔄 Fetching referral data for wallet:', wallet);
      const [successfulData, failedData, analyticsData] = await Promise.all([
        api.getSuccessfulReferrals(wallet),
        api.getFailedReferrals(wallet),
        api.getReferralAnalytics(wallet)
      ]);

      console.log('✅ Referral data responses:', { successfulData, failedData, analyticsData });

      const newReferralData = {
        successfulReferrals: successfulData.success ? successfulData.data.referredWallets : [],
        failedReferrals: failedData.success ? failedData.data.failedReferrals : [],
        analytics: analyticsData.success ? analyticsData.data : {
          totalReferrals: 0,
          totalEarnings: 0,
          failedReferrals: 0,
          recentReferrals: 0,
          recentEarnings: 0,
          successRate: 0
        }
      };

      console.log('📊 Setting referral data:', newReferralData);
      setReferralData(newReferralData);
      setReferralLoading(false);
    } catch (error) {
      console.error('❌ Error fetching referral data:', error);
      setReferralError('Failed to fetch referral data');
      setReferralLoading(false);
    }
  };

  useEffect(() => {
    if (!wallet) return;
    fetchReferralData();
    const interval = setInterval(fetchReferralData, 10000); // Poll every 10s
    return () => clearInterval(interval);
  }, [wallet]);

  // State synchronization for creator data
  const getCreatorState = () => ({
    earnings: earnings?.total_earnings || 0,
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

  // Show loading state only during initial page mount
  // Render immediately without artificial delay/spinner

  return (
    <div className="min-h-screen relative">
      <CreatorDashboardBg6Background />
      <div className="container mx-auto px-4 py-8 relative z-10">
        {/* Hero Section */}
        <div className="mb-8 md:mb-12">
          <div className="bg-[#0a0a0a] border border-white/10 rounded-2xl md:rounded-3xl p-4 md:p-8">
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
              <div className="flex-1">
                <h1 className="text-3xl md:text-4xl lg:text-5xl font-bold text-white mb-3 md:mb-4 font-orbitron">
                  Creator Dashboard
                </h1>
                <p className="text-lg md:text-xl text-gray-400 mb-4 md:mb-6">
                  Welcome back, <span className="text-[#fef08a] font-semibold">@{usernameProp}</span>
                </p>
                <div className="grid grid-cols-3 gap-3 md:gap-6">
                  <div className="text-center">
                    <div className="flex items-center justify-center gap-2">
                      <div className="text-xl md:text-2xl lg:text-3xl font-bold text-white">{formatEarnings(earnings.total_earnings)}</div>
                      <div className="text-xs md:text-sm">
                        <span
                          onClick={() => setSelectedCurrency('USD')}
                          className={`cursor-pointer ${selectedCurrency === 'USD' ? 'text-[#fef08a] font-semibold' : 'text-gray-500 hover:text-white'}`}
                        >USD</span>
                        <span className="text-cyan-400/40 mx-1">/</span>
                        <span
                          onClick={() => setSelectedCurrency('SOL')}
                          className={`cursor-pointer ${selectedCurrency === 'SOL' ? 'text-[#fef08a] font-semibold' : 'text-gray-500 hover:text-white'}`}
                        >SOL</span>
                      </div>
                    </div>
                    <div className="text-gray-500 text-xs md:text-sm">Total Earnings</div>
                  </div>
                  <div className="text-center">
                    <div className="text-xl md:text-2xl lg:text-3xl font-bold text-white">{launchedTokens.length}</div>
                    <div className="text-gray-500 text-xs md:text-sm">Active Tokens</div>
                  </div>
                  <div className="text-center">
                    <div className="text-xl md:text-2xl lg:text-3xl font-bold text-white">{referralData.analytics.totalReferrals}</div>
                    <div className="text-gray-500 text-xs md:text-sm">Total Referrals</div>
                  </div>
                </div>
              </div>
              <div className="flex flex-col items-center gap-3 md:gap-4">
                {/* Compact avatar with edit action below */}
                <div className="flex flex-col items-center">
                  <div className="w-[60px] h-[60px] rounded-full overflow-hidden ring-2 ring-white/10">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={avatarUrl || (data?.data?.user?.avatar) || (data?.user?.avatar) || fallbackAvatar}
                      alt="avatar"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="mt-1">
                    <input
                      id="avatar-upload-input"
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        if (file.size > MAX_AVATAR_SIZE) {
                          toast.error('Max avatar size is 5MB');
                          e.target.value = '';
                          return;
                        }
                        try {
                          setAvatarUploading(true);
                          const result = await pinataService.uploadImage(file, `avatar-${wallet}`);
                          if (result?.gatewayUrl) {
                            setAvatarUrl(result.gatewayUrl);
                            await api.setAvatar(wallet, result.gatewayUrl);
                            // Update persisted store immediately so refresh shows new avatar without flicker
                            try {
                              const store = useUserStore.getState();
                              const currentUser = store.user || { wallet };
                              store.setUser({ ...currentUser, avatar: result.gatewayUrl, avatarUpdatedAt: Date.now() });
                            } catch (_) { }
                            toast.success('Avatar updated');
                          }
                        } catch (err) {
                          console.error('Avatar upload failed:', err);
                          toast.error('Failed to upload avatar');
                        } finally {
                          setAvatarUploading(false);
                          e.target.value = '';
                        }
                      }}
                    />
                    <label htmlFor="avatar-upload-input" className="flex items-center gap-1 text-xs text-gray-400 hover:text-white cursor-pointer">
                      <Edit className="w-3 h-3" />
                      <span>{avatarUploading ? 'Uploading…' : 'Edit avatar (max 5MB)'}</span>
                    </label>
                  </div>
                </div>

                {/* Launch Token button moved below avatar */}
                <button
                  onClick={() => navigate('/launch-token')}
                  className="w-full sm:w-auto px-4 md:px-6 py-2 md:py-3 bg-white text-black rounded-lg hover:bg-gray-200 transition-all duration-200 flex items-center justify-center gap-2 text-sm md:text-base border border-white/20"
                >
                  <Plus className="w-4 h-4 md:w-5 md:h-5" />
                  Launch Token
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex space-x-1 bg-black/60 border border-[#232323] rounded-lg p-1 mb-6 md:mb-8 overflow-x-auto">
          {[
            { key: 'overview', label: 'Overview', icon: BarChart3 },
            { key: 'tokens', label: 'Tokens', icon: Package },
            { key: 'referrals', label: 'Referrals', icon: Users },
            { key: 'trading', label: 'Trading History', icon: History }
          ].map((tab) => (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={`flex items-center gap-1 md:gap-2 px-3 md:px-6 py-2 md:py-3 rounded-lg font-semibold transition-all duration-200 whitespace-nowrap ${activeTab === tab.key
                ? 'bg-cyan-400 text-black'
                : 'text-cyan-400/60 hover:text-cyan-400 hover:bg-cyan-400/10'
                }`}
            >
              <tab.icon className="w-3 h-3 md:w-4 md:h-4" />
              <span className="hidden sm:inline">{tab.label}</span>
              <span className="sm:hidden">{tab.label.split(' ')[0]}</span>
            </button>
          ))}
        </div>

        {/* Content */}
        {activeTab === 'overview' && (
          <div className="space-y-8">
            {/* Stats Grid */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-6">
              <div className="bg-gradient-to-br from-cyan-500/20 to-transparent border border-cyan-500/30 rounded-xl md:rounded-2xl p-4 md:p-6">
                <div className="flex items-center justify-between mb-3 md:mb-4">
                  <DollarSign className="w-6 h-6 md:w-8 md:h-8 text-cyan-400" />
                  <TrendingUp className="w-4 h-4 md:w-5 md:h-5 text-cyan-400" />
                </div>
                <h3 className="text-xl md:text-2xl lg:text-3xl font-bold text-white mb-1">{formatEarnings(earnings.total_earnings)}</h3>
                <p className="text-cyan-400/80 text-xs md:text-sm">Total Earnings</p>
              </div>

              <div className="bg-gradient-to-br from-blue-500/20 to-transparent border border-blue-500/30 rounded-xl md:rounded-2xl p-4 md:p-6">
                <div className="flex items-center justify-between mb-3 md:mb-4">
                  <Users className="w-6 h-6 md:w-8 md:h-8 text-blue-400" />
                  <TrendingUp className="w-4 h-4 md:w-5 md:h-5 text-blue-400" />
                </div>
                <h3 className="text-xl md:text-2xl lg:text-3xl font-bold text-white mb-1">{formatEarnings(earnings.referral_earnings)}</h3>
                <p className="text-blue-400/80 text-xs md:text-sm">Referral Earnings</p>
              </div>

              <div className="bg-gradient-to-br from-purple-500/20 to-transparent border border-purple-500/30 rounded-xl md:rounded-2xl p-4 md:p-6">
                <div className="flex items-center justify-between mb-3 md:mb-4">
                  <Award className="w-6 h-6 md:w-8 md:h-8 text-purple-400" />
                  <TrendingUp className="w-4 h-4 md:w-5 md:h-5 text-purple-400" />
                </div>
                <h3 className="text-xl md:text-2xl lg:text-3xl font-bold text-white mb-1">{formatEarnings(earnings.creator_earnings)}</h3>
                <p className="text-purple-400/80 text-xs md:text-sm">Creator Earnings</p>
              </div>

              <div className="bg-gradient-to-br from-orange-500/20 to-transparent border border-orange-500/30 rounded-xl md:rounded-2xl p-4 md:p-6">
                <div className="flex items-center justify-between mb-3 md:mb-4">
                  <Package className="w-6 h-6 md:w-8 md:h-8 text-orange-400" />
                  <TrendingUp className="w-4 h-4 md:w-5 md:h-5 text-orange-400" />
                </div>
                <h3 className="text-xl md:text-2xl lg:text-3xl font-bold text-white mb-1">{launchedTokens.length}</h3>
                <p className="text-orange-400/80 text-xs md:text-sm">Launched Tokens</p>
              </div>
            </div>

            {showDepositModal && (
              <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80">
                <div className="bg-black/90 border border-[#232323] rounded-2xl p-5 w-full max-w-md relative">
                  <button
                    aria-label="Close"
                    className="absolute top-3 right-3 text-cyan-400/70 hover:text-cyan-400"
                    onClick={() => setShowDepositModal(false)}
                  >
                    <X className="w-5 h-5" />
                  </button>
                  <h3 className="text-white text-lg font-bold mb-1">Deposit SOL</h3>
                  <p className="text-cyan-400/70 text-xs mb-4">Scan or copy your wallet address</p>
                  <div className="flex flex-col items-center gap-3">
                    <div className="bg-black border border-cyan-400/20 p-3 rounded-xl">
                      {depositQr ? (
                        <img src={depositQr} alt="Deposit QR" className="w-56 h-56" />
                      ) : (
                        <div className="w-56 h-56 flex items-center justify-center text-cyan-400/60">QR</div>
                      )}
                    </div>
                    <div className="w-full">
                      <div className="text-cyan-400/60 text-xs mb-1">Address</div>
                      <div className="flex items-center gap-2">
                        <input
                          className="flex-1 bg-black/40 border border-[#232323] rounded-lg px-3 py-2 text-white text-sm"
                          value={custodialPubkey}
                          readOnly
                        />
                        <button
                          onClick={() => { navigator.clipboard.writeText(custodialPubkey); toast.success('Address copied'); }}
                          className="px-3 py-2 bg-cyan-400/20 border border-cyan-400 text-cyan-400 rounded-lg hover:bg-cyan-400/30 text-xs"
                        >
                          Copy
                        </button>
                      </div>
                    </div>
                    {/* Deep link actions removed by request */}
                  </div>
                </div>
              </div>
            )}

            {/* Main Content Grid */}
            {/* Referral Program */}
            <div className="border border-[#232323] rounded-xl md:rounded-2xl p-4 md:p-8">
              <div className="flex items-center justify-between mb-4 md:mb-6">
                <h3 className="text-xl md:text-2xl font-bold text-white">Referral Program</h3>
                <div className="flex items-center gap-2">
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 md:gap-8">
                {/* Left Column - Referral Code & Link */}
                <div>
                  <div className="flex flex-col sm:flex-row items-center gap-2 md:gap-4 mb-4">
                    <input
                      className="w-full sm:flex-1 bg-black/40 border border-[#232323] rounded-lg px-3 md:px-4 py-2 md:py-3 text-white font-semibold focus:outline-none focus:border-accent text-sm md:text-base"
                      value={usernameProp}
                      disabled
                    />
                    <button
                      onClick={() => setEditingUsername(true)}
                      className="w-full sm:w-auto px-3 md:px-4 py-2 md:py-3 bg-cyan-400/20 border border-cyan-400 text-cyan-400 rounded-lg hover:bg-cyan-400/30 transition-all duration-200 flex items-center justify-center gap-2"
                    >
                      <Edit className="w-3 h-3 md:w-4 md:h-4" />
                      <span className="text-xs md:text-sm">Edit</span>
                    </button>
                  </div>

                  <div className="flex flex-col sm:flex-row items-center gap-2 md:gap-4 mb-4">
                    <input
                      className="w-full sm:flex-1 bg-black/40 border border-[#232323] rounded-lg px-3 md:px-4 py-2 md:py-3 text-white font-semibold focus:outline-none focus:border-accent text-sm md:text-base"
                      value={`https://Trustfun.xyz/?ref=${usernameProp}`}
                      disabled
                    />
                    <button
                      onClick={() => {
                        navigator.clipboard.writeText(`https://Trustfun.xyz/?ref=${usernameProp}`);
                        toast.success('Referral link copied to clipboard!');
                      }}
                      className="w-full sm:w-auto px-3 md:px-4 py-2 md:py-3 bg-cyan-400/20 border border-cyan-400 text-cyan-400 rounded-lg hover:bg-cyan-400/30 transition-all duration-200 flex items-center justify-center gap-2"
                    >
                      <Copy className="w-3 h-3 md:w-4 md:h-4" />
                      <span className="text-xs md:text-sm">Copy</span>
                    </button>
                  </div>

                  <p className="text-cyan-400/80 text-xs md:text-sm">Invite friends and get 20% of their trade fees for life!</p>
                </div>

                {/* Right Column - Add Referrer Section */}
                <div className="p-4 border border-[#232323] rounded-lg">
                  <h4 className="text-white font-semibold mb-3">Add a Referrer</h4>

                  {/* Add Referrer Form (only show if no referrer) */}
                  {!data?.user?.referredBy && (
                    <div className="space-y-3">
                      <div className="text-cyan-400/80 text-xs">Enter a referral code to add a referrer:</div>
                      <div className="flex flex-col sm:flex-row items-center gap-2 md:gap-4">
                        <input
                          className="w-full sm:flex-1 bg-black/40 border border-[#232323] rounded-lg px-3 md:px-4 py-2 md:py-3 text-white font-semibold focus:outline-none focus:border-cyan-400 text-sm md:text-base"
                          placeholder="Enter referral code"
                          value={referralCodeInput}
                          onChange={(e) => setReferralCodeInput(e.target.value)}
                        />
                        <button
                          onClick={handleAddReferrer}
                          disabled={!referralCodeInput.trim() || addingReferrer}
                          className="w-full sm:w-auto px-3 md:px-4 py-2 md:py-3 bg-cyan-400/20 border border-cyan-400 text-cyan-400 rounded-lg hover:bg-cyan-400/30 transition-all duration-200 flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          {addingReferrer ? (
                            <LoadingSpinner size="sm" />
                          ) : (
                            <>
                              <span className="text-xs md:text-sm">Add Referrer</span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Custodial Wallet Panel */}
            <div className="border border-[#232323] rounded-xl md:rounded-2xl p-4 md:p-6">
              <div className="flex items-center justify-between mb-4 md:mb-6">
                <h3 className="text-lg md:text-xl font-bold text-white">Your Solana Wallet</h3>
                {/* Deposit button removed; use footer deposit control */}
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="md:col-span-2 space-y-3">
                  <div className="flex items-center gap-2">
                    <span className="text-cyan-400/60 text-xs">Address</span>
                    <button
                      onClick={() => { if (custodialPubkey) { navigator.clipboard.writeText(custodialPubkey); toast.success('Address copied'); } }}
                      className="text-cyan-400/80 hover:text-cyan-300 text-xs"
                    >
                      <Copy className="inline w-3 h-3 mr-1" /> Copy
                    </button>
                  </div>
                  <div className="font-mono text-sm text-white break-all bg-black/40 border border-[#232323] rounded-lg p-3">
                    {custodialPubkey || '—'}
                  </div>
                  <div className="text-cyan-400/60 text-xs">Deposit: Send SOL to this address</div>
                  {/* Balance preview */}
                  <div className="flex items-center gap-3 mt-2">
                    <div className="text-cyan-400/60 text-xs">Available SOL:</div>
                    <div className="text-white text-sm font-semibold">
                      {(() => {
                        const sol = tokenBalances.find(t => t.mint === 'SOL');
                        const amt = sol?.amount ?? 0;
                        return `${amt.toFixed(6)} SOL`;
                      })()}
                    </div>
                    {solUsdPrice && (
                      <div className="text-cyan-400/50 text-xs">(≈ ${(() => {
                        const sol = tokenBalances.find(t => t.mint === 'SOL');
                        const amt = sol?.amount ?? 0;
                        return (amt * solUsdPrice).toFixed(2);
                      })()} USD)</div>
                    )}
                  </div>
                </div>
                <div className="flex items-center justify-center">
                  {custodialQr ? (
                    <img src={custodialQr} alt="Wallet QR" className="w-40 h-40 bg-black rounded-lg border border-cyan-400/20 p-2" />
                  ) : (
                    <div className="w-40 h-40 flex items-center justify-center text-cyan-400/60 border border-[#232323] rounded-lg">QR</div>
                  )}
                </div>
              </div>
              <div className="mt-6">
                <h4 className="text-white font-semibold mb-2">Withdraw to your wallet</h4>
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    className="flex-1 bg-black/40 border border-[#232323] rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-cyan-400"
                    placeholder="Enter your Solana address"
                    value={withdrawTo}
                    onChange={(e) => setWithdrawTo(e.target.value)}
                  />
                  <div className="flex items-center gap-2">
                    <input
                      className="w-40 bg-black/40 border border-[#232323] rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-cyan-400"
                      placeholder="Amount (SOL)"
                      inputMode="decimal"
                      value={withdrawAmount}
                      onChange={(e) => {
                        const v = e.target.value.replace(/[^0-9.]/g, '');
                        setWithdrawAmount(v);
                      }}
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const sol = tokenBalances.find(t => t.mint === 'SOL');
                        const available = sol?.amount ?? 0;
                        const fee = 0.000005; // est. one signature fee
                        const max = Math.max(available - fee, 0);
                        setWithdrawAmount(max > 0 ? max.toFixed(6) : '');
                      }}
                      className="px-2 py-2 text-xs bg-black/40 border border-cyan-400 text-cyan-400 rounded-lg hover:bg-cyan-400/10"
                    >
                      Max
                    </button>
                  </div>
                  <button
                    disabled={!withdrawTo || !withdrawAmount || Number(withdrawAmount) <= 0 || withdrawing}
                    onClick={async () => {
                      if (!withdrawTo) return;
                      const amountNum = Number(withdrawAmount);
                      if (!Number.isFinite(amountNum) || amountNum <= 0) {
                        toast.error('Enter a valid amount');
                        return;
                      }
                      const sol = tokenBalances.find(t => t.mint === 'SOL');
                      const available = sol?.amount ?? 0;
                      const fee = 0.000005; // est.
                      if (amountNum + fee > available + 1e-9) {
                        toast.error('Amount exceeds available balance');
                        return;
                      }
                      setWithdrawing(true);
                      try {
                        const response = await apiClient.post('/wallet/withdraw', { destination: withdrawTo, amountSol: amountNum });
                        if (response?.data?.success || response.status === 200) {
                          toast.success('Withdrawal submitted');
                          setWithdrawTo('');
                          setWithdrawAmount('');
                          try { await refreshBalances(); } catch { }
                        } else {
                          toast.error(response?.data?.error || 'Withdrawal failed');
                        }
                      } catch (e) {
                        toast.error('Withdrawal failed');
                      } finally {
                        setWithdrawing(false);
                      }
                    }}
                    className="px-4 py-2 bg-cyan-400 text-black rounded-lg disabled:opacity-50"
                  >
                    {withdrawing ? 'Processing…' : 'Withdraw'}
                  </button>
                </div>
                <div className="text-xs text-cyan-400/60 mt-2">
                  Estimated network fee ~0.000005 SOL. {withdrawAmount && solUsdPrice ? `≈ $${(Number(withdrawAmount) * solUsdPrice).toFixed(2)} USD` : ''}
                </div>
              </div>
            </div>


          </div>
        )}

        {activeTab === 'tokens' && (
          <div className="space-y-8">
            {/* Token Tabs */}
            <div className="flex space-x-1 bg-black/60 border border-[#232323] rounded-lg p-1">
              {[
                { key: 'balance', label: 'Token Balance' },
                { key: 'launched', label: 'Your Launched Tokens' }
              ].map((tab) => (
                <button
                  key={tab.key}
                  onClick={() => setTokenTab(tab.key)}
                  className={`px-6 py-3 rounded-lg font-semibold transition-all duration-200 ${tokenTab === tab.key
                    ? 'bg-cyan-400 text-black'
                    : 'text-cyan-400/60 hover:text-cyan-400 hover:bg-cyan-400/10'
                    }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {tokenTab === 'balance' ? (
              tokenLoading ? (
                <div className="text-cyan-400/60">Loading token balances...</div>
              ) : (
                <div className="bg-black/60 border border-[#232323] rounded-xl md:rounded-2xl p-4 md:p-6">
                  <div className="flex items-center justify-between mb-4 md:mb-6">
                    <h3 className="text-lg md:text-xl font-bold text-white">Token Balance</h3>
                    <button
                      onClick={handleRefreshBalances}
                      className="p-2 text-cyan-400/60 hover:text-cyan-400 transition-colors"
                    >
                      <RefreshCw className={`w-4 h-4 ${refreshingBalances ? 'animate-spin' : ''}`} />
                    </button>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-xs md:text-sm">
                      <thead className="bg-black/10">
                        <tr>
                          <th className="px-2 md:px-4 py-2 md:py-3 text-left">Token</th>
                          <th className="px-2 md:px-4 py-2 md:py-3 text-left">Amount</th>
                          <th className="px-2 md:px-4 py-2 md:py-3 text-left">Value</th>
                        </tr>
                      </thead>
                      <tbody>
                        {tokenBalances.map((token, index) => (
                          <tr key={index} className="border-t border-[#232323] hover:bg-cyan-400/5 transition-all">
                            <td className="px-2 md:px-4 py-2 md:py-3 flex items-center gap-2 md:gap-3">
                              <div className="w-6 h-6 md:w-8 md:h-8 bg-cyan-400/20 rounded-lg flex items-center justify-center">
                                <span className="text-cyan-400 font-bold text-xs md:text-sm">{token.symbol.charAt(0)}</span>
                              </div>
                              <span className="text-xs md:text-sm">{token.name}</span>
                            </td>
                            <td className="px-2 md:px-4 py-2 md:py-3 font-semibold text-white text-xs md:text-sm">
                              {selectedCurrency === 'SOL' ? `${token.amount.toFixed(2)} ${token.symbol}` : `${token.amount.toFixed(2)} ${token.symbol}`}
                            </td>
                            <td className="px-2 md:px-4 py-2 md:py-3 font-semibold text-white text-xs md:text-sm">
                              {selectedCurrency === 'SOL'
                                ? `${token.amount} ${token.symbol}`
                                : (() => {
                                  if (token.symbol === 'SOL' && !solUsdPrice) {
                                    return <LoadingSpinner size="sm" />;
                                  }
                                  const usdValue = token.amount * (token.symbol === 'SOL' ? solUsdPrice : (token.price || 0));
                                  console.log('💰 USD Conversion:', {
                                    tokenAmount: token.amount,
                                    tokenSymbol: token.symbol,
                                    solUsdPrice: solUsdPrice,
                                    tokenPrice: token.price,
                                    usdValue: usdValue
                                  });
                                  return `$${usdValue.toFixed(2)} USD`;
                                })()
                              }
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )
            ) : (
              <div className="bg-black/60 border border-[#232323] rounded-xl md:rounded-2xl p-4 md:p-6">
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 mb-4 md:mb-6">
                  <h3 className="text-lg md:text-xl font-bold text-white">Your Launched Tokens</h3>
                  <button
                    onClick={() => navigate('/launch-token')}
                    className="w-full sm:w-auto px-3 md:px-4 py-2 bg-cyan-400 text-black rounded-lg hover:bg-cyan-400/90 transition-all duration-200 flex items-center justify-center gap-2 text-sm md:text-base"
                  >
                    <Plus className="w-4 h-4" />
                    Launch Token
                  </button>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs md:text-sm">
                    <thead className="bg-black/10">
                      <tr>
                        <th className="px-2 md:px-4 py-2 md:py-3 text-left">Token</th>
                        <th className="px-2 md:px-4 py-2 md:py-3 text-left">Symbol</th>
                        <th className="px-2 md:px-4 py-2 md:py-3 text-left">Earnings</th>
                        <th className="hidden md:table-cell px-2 md:px-4 py-2 md:py-3 text-left">Launch Date</th>
                      </tr>
                    </thead>
                    <tbody>
                      {launchedTokens.map((token, index) => (
                        <tr key={index} className="border-t border-[#232323] hover:bg-cyan-400/5 transition-all">
                          <td className="px-2 md:px-4 py-2 md:py-3 flex items-center gap-2 md:gap-3">
                            {token.image ? (
                              <img
                                src={token.image}
                                alt={token.name}
                                className="w-6 h-6 md:w-8 md:h-8 rounded-lg object-cover"
                                onError={(e) => {
                                  e.target.style.display = 'none';
                                  e.target.nextSibling.style.display = 'flex';
                                }}
                              />
                            ) : null}
                            <div className={`w-6 h-6 md:w-8 md:h-8 bg-cyan-400/20 rounded-lg flex items-center justify-center ${token.image ? 'hidden' : ''}`}>
                              <span className="text-cyan-400 font-bold text-xs md:text-sm">{token.symbol.charAt(0)}</span>
                            </div>
                            <span className="text-xs md:text-sm">{token.name}</span>
                          </td>
                          <td className="px-2 md:px-4 py-2 md:py-3 font-semibold text-white text-xs md:text-sm">{token.symbol}</td>
                          <td className="px-2 md:px-4 py-2 md:py-3 font-bold text-cyan-400 text-xs md:text-sm">{formatEarnings(token.earnings)}</td>
                          <td className="hidden md:table-cell px-2 md:px-4 py-2 md:py-3 text-white text-xs md:text-sm">{new Date(token.launchDate).toLocaleDateString()}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}

        {activeTab === 'referrals' && (
          <div>
            {/* Referral Sub-tabs */}
            <div className="flex space-x-1 bg-black/60 border border-[#232323] rounded-lg p-1 mb-6 md:mb-8 overflow-x-auto">
              {[
                { key: 'successful', label: 'Successful Referrals', icon: CheckCircle },
                { key: 'failed', label: 'Failed Referrals', icon: XCircle }
              ].map((tab) => (
                <button
                  key={tab.key}
                  onClick={() => setReferralTab(tab.key)}
                  className={`flex items-center gap-1 md:gap-2 px-3 md:px-6 py-2 md:py-3 rounded-lg font-semibold transition-all duration-200 whitespace-nowrap ${referralTab === tab.key
                    ? 'bg-cyan-400 text-black'
                    : 'text-cyan-400/60 hover:text-cyan-400 hover:bg-cyan-400/10'
                    }`}
                >
                  <tab.icon className="w-3 h-3 md:w-4 md:h-4" />
                  <span className="hidden sm:inline">{tab.label}</span>
                  <span className="sm:hidden">{tab.label.split(' ')[0]}</span>
                </button>
              ))}
            </div>

            {/* Referral Content */}
            {referralTab === 'successful' ? (
              <div className="bg-black/60 border border-[#232323] rounded-xl md:rounded-2xl p-4 md:p-6">
                <div className="flex items-center justify-between mb-4 md:mb-6">
                  <h3 className="text-lg md:text-xl font-bold text-white">Successful Referrals</h3>
                  <button
                    onClick={handleRefreshReferrals}
                    className="p-2 text-cyan-400/60 hover:text-cyan-400 transition-colors"
                  >
                    <RefreshCw className={`w-4 h-4 ${refreshingReferrals ? 'animate-spin' : ''}`} />
                  </button>
                </div>
                <div className="mb-4 p-3 md:p-4 bg-black/40 rounded-lg">
                  <div className="grid grid-cols-2 gap-3 md:gap-4 text-xs md:text-sm">
                    <div>
                      <span className="text-cyan-400/60">Total Earnings:</span>
                      <div className="text-cyan-400 font-bold">{formatEarnings(referralData.analytics.totalEarnings)}</div>
                    </div>
                    <div>
                      <span className="text-cyan-400/60">Total Referrals:</span>
                      <div className="text-cyan-400 font-bold">{referralData.analytics.totalReferrals}</div>
                    </div>
                  </div>
                </div>
                <div className="space-y-2 md:space-y-3 max-h-48 md:max-h-64 overflow-y-auto">
                  {referralData.successfulReferrals.map((referral, index) => (
                    <div key={index} className="flex items-center justify-between p-2 md:p-3 bg-black/40 rounded-lg border border-[#232323]">
                      <div>
                        <p className="text-white font-semibold font-mono text-xs md:text-sm">
                          {referral.wallet.slice(0, 6)}...{referral.wallet.slice(-4)}
                        </p>
                        <p className="text-cyan-400/60 text-xs">
                          Joined {new Date(referral.joinedAt).toLocaleDateString()}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-cyan-400 font-bold text-xs md:text-sm">{formatEarnings(referral.totalEarnings)}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="bg-black/60 border border-[#232323] rounded-xl md:rounded-2xl p-4 md:p-6">
                <div className="flex items-center justify-between mb-4 md:mb-6">
                  <h3 className="text-lg md:text-xl font-bold text-white">Failed Referrals</h3>
                  <button
                    onClick={handleRefreshReferrals}
                    className="p-2 text-cyan-400/60 hover:text-cyan-400 transition-colors"
                  >
                    <RefreshCw className={`w-4 h-4 ${refreshingReferrals ? 'animate-spin' : ''}`} />
                  </button>
                </div>
                <div className="mb-4 p-3 md:p-4 bg-black/40 rounded-lg">
                  <div className="grid grid-cols-2 gap-3 md:gap-4 text-xs md:text-sm">
                    <div>
                      <span className="text-cyan-400/60">Total Failed:</span>
                      <div className="text-red-400 font-bold">{referralData.analytics.failedReferrals}</div>
                    </div>
                  </div>
                </div>
                <div className="space-y-2 md:space-y-3 max-h-48 md:max-h-64 overflow-y-auto">
                  {referralData.failedReferrals.map((failed, index) => (
                    <div key={index} className="flex items-center justify-between p-2 md:p-3 bg-black/40 rounded-lg border border-[#232323]">
                      <div>
                        <p className="text-white font-semibold font-mono text-xs md:text-sm">
                          {failed.attemptedReferralWallet.slice(0, 6)}...{failed.attemptedReferralWallet.slice(-4)}
                        </p>
                        <p className="text-red-400 text-xs">
                          {failed.failureReason.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-cyan-400/60 text-xs">
                          {new Date(failed.createdAt).toLocaleDateString()}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {activeTab === 'trading' && (
          <div className="bg-black/60 border border-[#232323] rounded-xl md:rounded-2xl p-4 md:p-6">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 mb-4 md:mb-6">
              <h3 className="text-lg md:text-xl font-bold text-white">Trading History</h3>
              <button className="w-full sm:w-auto px-3 md:px-4 py-2 bg-cyan-400/20 border border-cyan-400 text-cyan-400 rounded-lg hover:bg-cyan-400/30 transition-all duration-200 flex items-center justify-center gap-2 text-sm md:text-base">
                <Download className="w-4 h-4" />
                Export
              </button>
            </div>
            <UserTradingHistory wallet={wallet} selectedCurrency={selectedCurrency} solUsdPrice={solUsdPrice} />
          </div>
        )}



        {/* Username Edit Modal */}
        {editingUsername && (
          <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4">
            <div className="bg-black/90 border border-[#232323] rounded-xl md:rounded-2xl p-4 md:p-8 max-w-md w-full mx-4">
              <h3 className="text-xl md:text-2xl font-bold text-white mb-4 md:mb-6">Edit Username</h3>

              <div className="space-y-4">
                <div>
                  <label className="block text-cyan-400/80 text-sm mb-2">New Username</label>
                  <input
                    type="text"
                    value={newUsername}
                    onChange={(e) => setNewUsername(e.target.value)}
                    placeholder="Enter new username"
                    className="w-full bg-black/40 border border-[#232323] rounded-lg px-3 md:px-4 py-2 md:py-3 text-white focus:outline-none focus:border-accent text-sm md:text-base"
                    maxLength={20}
                  />
                </div>

                {usernameError && (
                  <div className="text-red-400 text-xs md:text-sm">{usernameError}</div>
                )}

                {usernameSuccess && (
                  <div className="text-cyan-400 text-xs md:text-sm">{usernameSuccess}</div>
                )}

                <div className="flex flex-col sm:flex-row gap-2 md:gap-3">
                  <button
                    onClick={handleUsernameSave}
                    disabled={savingUsername || !newUsername.trim()}
                    className="flex-1 px-3 md:px-4 py-2 md:py-3 bg-accent text-black rounded-lg hover:bg-accent/90 transition-all duration-200 disabled:opacity-50 text-sm md:text-base"
                  >
                    {savingUsername ? 'Saving...' : 'Save Username'}
                  </button>
                  <button
                    onClick={() => {
                      setEditingUsername(false);
                      setNewUsername("");
                      setUsernameError("");
                      setUsernameSuccess("");
                    }}
                    className="flex-1 px-3 md:px-4 py-2 md:py-3 bg-black/40 border border-[#232323] text-white rounded-lg hover:bg-black/60 transition-all duration-200 text-sm md:text-base"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function UserTradingHistory({ wallet, selectedCurrency, solUsdPrice }) {
  const [trades, setTrades] = React.useState([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState("");
  const [page, setPage] = React.useState(1);
  const pageSize = 5;

  React.useEffect(() => {
    if (!wallet) return;
    setLoading(true);
    setError("");
    const backendUrl = process.env.NEXT_PUBLIC_BACKEND_URL || 'https://api.Trustfun.xyz';
    fetch(`${backendUrl}/api/solscan/transactions?address=${wallet}&limit=50`)
      .then(res => res.json())
      .then(data => {
        let trades = Array.isArray(data) ? data : [];
        setTrades(trades);
        setLoading(false);
      })
      .catch(() => {
        setError("Failed to fetch trading history.");
        setLoading(false);
      });
  }, [wallet]);

  // PnL calculation: Sell - Buy, display as '+X SOL' or '-X SOL'
  function calcPnL(trade) {
    if (trade.type === 'Buy') return '-';
    if (trade.type === 'Sell' && trade.buyPrice && trade.price) {
      const pnl = (trade.price - trade.buyPrice) * trade.amount;
      if (selectedCurrency === 'USD') {
        const usdPnl = pnl * solUsdPrice;
        return usdPnl > 0 ? `+$${usdPnl.toFixed(2)}` : `$${usdPnl.toFixed(2)}`;
      }
      return pnl > 0 ? `+${pnl.toFixed(3)} SOL` : `${pnl.toFixed(3)} SOL`;
    }
    return '-';
  }

  // Pagination logic
  const totalPages = Math.ceil(trades.length / pageSize);
  const paginatedTrades = trades.slice((page - 1) * pageSize, page * pageSize);
  const handlePageChange = (newPage) => {
    if (newPage >= 1 && newPage <= totalPages) setPage(newPage);
  };

  return (
    <div className="overflow-x-auto">
      {loading ? (
        <div className="text-cyan-400/60">Loading trading history...</div>
      ) : error ? (
        <div className="text-red-500">{error}</div>
      ) : trades.length === 0 ? (
        <div className="text-cyan-400/60">No trades found.</div>
      ) : (
        <>
          <table className="min-w-full text-sm border border-border rounded-2xl overflow-hidden shadow-lg">
            <thead className="bg-black/10">
              <tr>
                <th className="px-4 py-3 text-left">Token</th>
                <th className="px-4 py-3 text-left">Type</th>
                <th className="px-4 py-3 text-left">Value</th>
                <th className="px-4 py-3 text-left">Time</th>
                <th className="px-4 py-3 text-left">Tx</th>
                <th className="px-4 py-3 text-left">PnL</th>
              </tr>
            </thead>
            <tbody>
              {paginatedTrades.map((trade, i) => {
                const pnl = calcPnL(trade);
                const isProfit = typeof pnl === 'string' && pnl.startsWith('+');
                const isLoss = typeof pnl === 'string' && pnl.startsWith('-');
                return (
                  <tr key={trade.signature || i} className="border-t border-border hover:bg-[#66FF99]/10 transition-all">
                    <td className="px-4 py-3">{trade.token || '-'}</td>
                    <td className={`px-4 py-3 font-bold ${trade.type === 'Buy' ? 'text-cyan-400' : trade.type === 'Sell' ? 'text-red-400' : ''}`}>{trade.type || '-'}</td>
                    <td className="px-4 py-3">
                      {trade.amount && trade.price
                        ? selectedCurrency === 'SOL'
                          ? `${Number(trade.amount * trade.price).toFixed(2)} SOL`
                          : `$${Number((trade.amount * trade.price) * solUsdPrice).toFixed(2)} USD`
                        : '-'}
                    </td>
                    <td className="px-4 py-3">{trade.time ? new Date(trade.time).toLocaleString() : '-'}</td>
                    <td className="px-4 py-3">
                      {trade.signature ? (
                        <a href={`https://solscan.io/tx/${trade.signature}`} target="_blank" rel="noopener noreferrer" className="text-cyan-400 underline">{trade.signature.slice(0, 6)}...{trade.signature.slice(-4)}</a>
                      ) : '-'}
                    </td>
                    <td className={`px-4 py-3 font-bold ${isProfit ? 'text-cyan-400' : isLoss ? 'text-red-400' : ''}`}>{pnl}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {/* Pagination Controls */}
          {totalPages > 1 && (
            <div className="flex justify-center items-center gap-2 mt-4">
              <button onClick={() => handlePageChange(page - 1)} disabled={page === 1} className="px-2 py-1 rounded bg-black border border-cyan-400 text-cyan-400 disabled:opacity-40">{'<'}</button>
              {Array.from({ length: totalPages }, (_, idx) => (
                <button
                  key={idx + 1}
                  onClick={() => handlePageChange(idx + 1)}
                  className={`px-3 py-1 rounded ${page === idx + 1 ? 'bg-cyan-400 text-black font-bold' : 'bg-black border border-cyan-400 text-cyan-400'}`}
                >
                  {idx + 1}
                </button>
              ))}
              <button onClick={() => handlePageChange(page + 1)} disabled={page === totalPages} className="px-2 py-1 rounded bg-black border border-cyan-400 text-cyan-400 disabled:opacity-40">{'>'}</button>
            </div>
          )}
        </>
      )}
    </div>
  );
}

