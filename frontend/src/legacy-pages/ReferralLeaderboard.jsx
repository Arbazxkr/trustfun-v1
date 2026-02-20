import React, { useState, useEffect, useRef, Suspense } from 'react';
import { Canvas } from '@react-three/fiber';
import { Sparkles } from '@react-three/drei';
import * as THREE from 'three';
import gsap from 'gsap';
import { FaCrown, FaMedal, FaStar, FaGamepad } from 'react-icons/fa';
import { FiSearch } from 'react-icons/fi';
import { motion, AnimatePresence } from 'framer-motion';
import toast from 'react-hot-toast';
import apiClient from '../services/apiClient.js';
import api from '../services/api.js';
import { useSolPrice } from '../contexts/solPriceContext';

// Inline Bg3-like background (preserves Bg3 visuals without importing the component)
function ReferralBg3Background() {
  const logoGif = '/logo.gif';

  function ImgOverlay() {
    const ref = useRef(null);
    const [hovered, setHovered] = useState(false);
    const pop = () => {
      const el = ref.current;
      if (!el) return;
      gsap.timeline()
        .to(el, { scale: 1.08, duration: 0.12, ease: 'power2.out' })
        .to(el, { rotation: '+=2', yoyo: true, repeat: 3, duration: 0.06, ease: 'sine.inOut' }, '<')
        .to(el, { scale: hovered ? 1.04 : 1, duration: 0.12, ease: 'power2.inOut' });
    };
    return (
      <img
        ref={ref}
        src={logoGif}
        alt="Trustfun Mascot"
        style={{ position: 'fixed', top: '50%', left: '50%', transform: 'translate(-50%, -50%)', width: 'min(38vmin, 360px)', height: 'auto', zIndex: 1, pointerEvents: 'auto', userSelect: 'none', opacity: 0.4 }}
        onMouseEnter={() => { setHovered(true); gsap.to(ref.current, { scale: 1.04, duration: 0.2 }); }}
        onMouseLeave={() => { setHovered(false); gsap.to(ref.current, { scale: 1, duration: 0.2 }); }}
        onClick={pop}
      />
    );
  }

  function Scene() {
    return (
      <>
        <color attach="background" args={[0x000000]} />
        <ambientLight intensity={0.6} />
        <directionalLight position={[3, 5, 3]} intensity={0.6} />
        <Sparkles count={90} scale={[12, 8, 12]} size={1.4} speed={0.35} color={'#86fff8'} />
      </>
    );
  }

  return (
    <div className="fixed inset-0 z-0 pointer-events-none" aria-hidden="true" style={{ cursor: 'default' }}>
      <Canvas dpr={[1, 2]} camera={{ position: [0, 0, 6], fov: 55 }}>
        <Suspense fallback={null}>
          <Scene />
        </Suspense>
      </Canvas>
      <ImgOverlay />
    </div>
  );
}

// (All previous mock data removed)

const ReferralLeaderboard = () => {
  const [timeframe, setTimeframe] = useState('all');
  const [sortBy, setSortBy] = useState('earnings');
  const [leaderboardType, setLeaderboardType] = useState('creators'); // 'creators' | 'game'
  const [leaderboardData, setLeaderboardData] = useState([]);
  const [globalStats, setGlobalStats] = useState({});
  const [loading, setLoading] = useState(false);
  const [selectedWallet, setSelectedWallet] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [usernameCache, setUsernameCache] = useState({});
  const [isDemo, setIsDemo] = useState(false);
  const [solUsd, setSolUsd] = useState(0);

  // Use centralized SOL price store
  const { price: solPrice } = useSolPrice();

  // Fetch data from backend
  useEffect(() => {
    let isMounted = true;
    const fetchData = async () => {
      try {
        setLoading(true);

        // Use SOL price from centralized store
        const solUsd = solPrice || 0;

        // Leaderboard (creators or game)
        let lbData = [];
        if (leaderboardType === 'creators') {
          // creators leaderboard (total creator earnings)
          console.log('🔍 Fetching creators leaderboard...');
          const resp = await apiClient.get(`/referral/top-creators?timeframe=${timeframe}`);
          console.log('🔍 Creators leaderboard response:', resp);
          lbData = resp?.data?.data || [];
          console.log('🔍 Creators leaderboard data:', lbData);
        } else if (leaderboardType === 'game') {
          console.log('🔍 Fetching game leaderboard...');
          const resp = await apiClient.get('/game/leaderboard');
          console.log('🔍 Game leaderboard response:', resp);
          const arr = resp?.data?.top || [];
          lbData = arr.map((e, idx) => ({
            rank: e.rank ?? idx + 1,
            wallet: e.userId,
            username: e.username || 'player',
            score: Number(e.score || 0),
            updatedAt: e.updatedAt || e.lastUpdated || e.timestamp || null,
            avatar: e.avatar || `https://api.dicebear.com/7.x/identicon/svg?seed=${encodeURIComponent(e.username || 'player')}`
          }));
          console.log('🔍 Game leaderboard data:', lbData);
        }
        if (isMounted && Array.isArray(lbData)) {
          // Map server fields to UI fields (works for both referrals and creators payloads)
          const mapped = lbData.map((e, idx) => {
            const wallet = e?.referrerWallet || e?.creatorWallet || e?.wallet || null;
            return {
              rank: e.rank ?? idx + 1,
              // normalize wallets for both modes
              referrerWallet: e.referrerWallet || null,
              creatorWallet: e.creatorWallet || null,
              wallet,
              username: e.username,
              // earnings
              totalEarnings: Number(e.totalEarnings || 0),
              totalCreatorEarnings: Number(e.totalCreatorEarnings || 0),
              totalVolume: Number(e.totalVolume || 0),
              totalReferrals: Number(e.totalReferrals || 0),
              uniqueReferredUsers: Number(e.uniqueReferredUsers || 0),
              tokenCount: Number(e.tokenCount || 0),
              score: Number(e.score || 0),
              lastReferral: e.lastReferral || e.lastEarning || e.timestamp || new Date().toISOString(),
              avatar: e.avatar || `https://api.dicebear.com/7.x/identicon/svg?seed=${encodeURIComponent(wallet || 'user')}`
            };
          });
          console.log('🔍 Final mapped leaderboard data:', mapped);
          if (mapped.length === 0) {
            console.log('🔍 No data found, setting empty state');
            setLeaderboardData([]);
            setIsDemo(false);
          } else {
            console.log('🔍 Setting leaderboard data with', mapped.length, 'entries');
            setLeaderboardData(mapped);
            setIsDemo(false);
          }
        }

        // Global stats
        const gsRes = await apiClient.get(`/referral/stats/global?timeframe=${timeframe}`);
        const gs = gsRes?.data?.data || {};
        if (isMounted) setGlobalStats(gs);
      } catch (err) {
        console.error('Failed to load leaderboard:', err);
        toast.error('Failed to load leaderboard');
        // On error, keep empty state (no demo)
      } finally {
        if (isMounted) setLoading(false);
      }
    };
    fetchData();
    return () => { isMounted = false; };
  }, [timeframe, leaderboardType, solPrice]);
  const getRankIcon = (rank) => {
    switch (rank) {
      case 1: return <FaCrown className="text-cyan-400 text-lg sm:text-xl" />;
      case 2: return <FaMedal className="text-cyan-300 text-lg sm:text-xl" />;
      case 3: return <FaMedal className="text-cyan-200 text-lg sm:text-xl" />;
      default: return <span className="text-gray-400 font-bold text-sm sm:text-base">{rank}</span>;
    }
  };

  const getRankColor = (rank) => {
    switch (rank) {
      case 1: return 'bg-gradient-to-r from-cyan-500/20 to-cyan-600/20 border border-cyan-500/30';
      case 2: return 'bg-gradient-to-r from-cyan-400/20 to-cyan-500/20 border border-cyan-400/30';
      case 3: return 'bg-gradient-to-r from-cyan-300/20 to-cyan-400/20 border border-cyan-300/30';
      default: return 'bg-container';
    }
  };

  const formatWallet = (wallet) => {
    if (!wallet) return '—';
    try {
      const w = String(wallet);
      if (w.length <= 10) return w;
      // Use regex to avoid direct slice calls on possibly non-strings
      return w.replace(/^(.{4}).*(.{4})$/, '$1...$2');
    } catch {
      return '—';
    }
  };

  const formatSOL = (amount) => {
    return `${amount.toFixed(4)} SOL`;
  };

  const formatNumber = (num) => {
    return num.toLocaleString();
  };

  const formatDate = (dateString) => {
    if (!dateString) return '—';
    const d = new Date(dateString);
    if (Number.isNaN(d.getTime())) return '—';
    return d.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  return (
    <div className="min-h-screen text-white relative">
      <ReferralBg3Background />
      <div className="relative z-10">
        {/* Header */}
        <div className="relative overflow-hidden">
          <div className="relative z-10 container mx-auto px-4 py-8">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6 }}
              className="text-center"
            >
              <h1 className="text-5xl font-bold mb-4 bg-gradient-to-r from-cyan-400 via-cyan-300 to-cyan-500 bg-clip-text text-transparent">
                {leaderboardType === 'creators' ? 'Creator Rewards' : 'Game Leaderboard'}
              </h1>
              <p className="text-xl text-gray-300 mb-8">
                {leaderboardType === 'creators'
                  ? 'Tokens that have rewarded their creators the most'
                  : 'Top Trustfun Flappy scores (weekly reset)'}
              </p>
            </motion.div>
          </div>
        </div>

        {/* Global Stats removed per request */}
        {/* Filters */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.4 }}
          className="container mx-auto px-4 mb-8"
        >
          <div className="flex flex-col md:flex-row gap-3 md:gap-4 justify-center items-center">
            {/* Search */}
            <div className="flex items-center gap-2 bg-black/60 border border-[#232323] rounded-lg px-3 py-2 w-full max-w-md">
              <FiSearch className="text-cyan-400/80" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search wallet or username"
                className="bg-transparent outline-none flex-1 text-sm placeholder:text-gray-500"
              />
            </div>
            {/* Timeframe chips (hidden for Game leaderboard as backend doesn't support timeframe filtering) */}
            {leaderboardType !== 'game' && (
              <div className="flex bg-black/60 border border-[#232323] rounded-lg p-1">
                {['all', '24h', '7d', '30d'].map(tf => (
                  <button
                    key={tf}
                    onClick={() => setTimeframe(tf)}
                    className={`px-3 py-2 rounded-md text-xs font-medium transition-all duration-200 ${timeframe === tf ? 'bg-cyan-400 text-black' : 'text-cyan-400/70 hover:text-cyan-400 hover:bg-cyan-400/10'}`}
                  >
                    {tf.toUpperCase()}
                  </button>
                ))}
              </div>
            )}
            {/* Leaderboard Type Filter */}
            <div className="flex bg-gray-800 rounded-lg p-1 w-full max-w-xs">
              <button
                onClick={() => setLeaderboardType('creators')}
                className={`flex items-center justify-center gap-1 sm:gap-2 px-2 sm:px-4 py-2 rounded-md transition-all duration-200 flex-1 ${leaderboardType === 'creators'
                    ? 'bg-purple-500 text-white'
                    : 'text-gray-400 hover:text-white hover:bg-gray-700'
                  }`}
              >
                <FaStar className="text-xs sm:text-sm" />
                <span className="text-xs sm:text-sm font-medium">Creators</span>
              </button>
              <button
                onClick={() => setLeaderboardType('game')}
                className={`flex items-center justify-center gap-1 sm:gap-2 px-2 sm:px-4 py-2 rounded-md transition-all duration-200 flex-1 ${leaderboardType === 'game'
                    ? 'bg-emerald-500 text-white'
                    : 'text-gray-400 hover:text-white hover:bg-gray-700'
                  }`}
              >
                <FaGamepad className="text-xs sm:text-sm" />
                <span className="text-xs sm:text-sm font-medium">Game</span>
              </button>
            </div>
          </div>
        </motion.div>

        {/* Podium removed per request (top 3 will appear in table) */}

        {/* Leaderboard */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.6 }}
          className="container mx-auto px-4 pb-8"
        >
          <div className="bg-container border border-border rounded-2xl overflow-hidden">
            {/* Header */}
            <div className="px-3 sm:px-6 py-3 sm:py-4 border-b border-cyan-400/20 bg-gradient-to-r from-black/60 to-cyan-500/10 backdrop-blur">
              <div className="grid grid-cols-12 gap-2 sm:gap-4 text-xs sm:text-sm font-semibold">
                <div className="col-span-2 text-cyan-300 tracking-wider">Rank</div>
                <div className="col-span-8 text-cyan-300 tracking-wider">{
                  leaderboardType === 'creators' ? 'Token' : 'Player'
                }</div>
                <div className="col-span-2 text-right text-cyan-300 tracking-wider">{
                  leaderboardType === 'creators' ? 'Creator Earnings' : 'Score'
                }</div>
              </div>
            </div>

            {/* Leaderboard Items */}
            <div className="divide-y divide-border">
              {loading && (
                <div className="p-6 text-center text-gray-400">Loading...</div>
              )}
              {!loading && leaderboardData.length === 0 && (
                <div className="p-6 text-center text-gray-400">
                  No data available for {leaderboardType} leaderboard
                  <br />
                  <small className="text-xs text-gray-500">Debug: {leaderboardData.length} items</small>
                </div>
              )}
              <AnimatePresence>
                {leaderboardData
                  .filter((item) => {
                    if (!searchQuery) return true;
                    const q = searchQuery.toLowerCase();
                    const wallet = (item.creatorWallet || item.wallet || '')?.toString()?.toLowerCase?.() || '';
                    const uname = (usernameCache[item.wallet] || '')?.toString()?.toLowerCase?.() || '';
                    return wallet.includes(q) || uname.includes(q);
                  })
                  .map((item, index) => (
                    <motion.div
                      key={`${item.rank}-${index}`}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ duration: 0.15, delay: index * 0.05 }}
                      whileHover={{ scale: 1.01 }}
                      className={`px-3 sm:px-6 py-3 sm:py-4 transition-all duration-150 bg-black/40 hover:bg-black/60 border-b border-cyan-400/10`}
                    >
                      <div className="grid grid-cols-12 gap-2 sm:gap-4 items-center">
                        {/* Rank */}
                        <div className="col-span-2 flex items-center justify-center">
                          <div className="flex items-center gap-2">
                            {getRankIcon(item.rank)}
                            <span className="hidden sm:inline text-xs text-cyan-400/70">#{item.rank}</span>
                          </div>
                        </div>

                        {/* Token/Player */}
                        <div className="col-span-8 flex items-center gap-2 sm:gap-3">
                          <img
                            src={item.avatar || `https://api.dicebear.com/7.x/identicon/svg?seed=${encodeURIComponent(item.username || item.wallet || 'user')}`}
                            alt="Avatar"
                            className="w-8 h-8 sm:w-10 sm:h-10 rounded-full ring-2 ring-cyan-400/20"
                            onError={(e) => { e.currentTarget.src = `https://api.dicebear.com/7.x/identicon/svg?seed=${encodeURIComponent(item.username || item.wallet || 'user')}`; }}
                          />
                          <div className="min-w-0 flex-1">
                            {leaderboardType === 'creators' ? (
                              <>
                                <p className="font-medium text-white text-xs sm:text-sm truncate">{formatWallet(item.creatorWallet || item.wallet)}</p>
                                {item.tokenCount ? (
                                  <p className="text-xs text-gray-400 truncate">{item.tokenCount} tokens</p>
                                ) : null}
                              </>
                            ) : (
                              <>
                                <p className="font-medium text-white text-xs sm:text-sm truncate">{item.username || 'player'}</p>
                              </>
                            )}
                          </div>
                        </div>

                        {/* Earnings/Score */}
                        <div className="col-span-2 flex items-center justify-end gap-2">
                          {leaderboardType !== 'game' ? (
                            <p className="font-bold text-green-400 text-xs sm:text-sm mr-1 tabular-nums">
                              {(() => {
                                const sol = Number(item.totalCreatorEarnings) || 0;
                                if (solUsd > 0) {
                                  const usd = sol * solUsd;
                                  return `$${usd.toFixed(2)}`;
                                }
                                return `${sol.toFixed(2)} SOL`;
                              })()}
                            </p>
                          ) : (
                            <p className="font-bold text-emerald-400 text-xs sm:text-sm mr-1 tabular-nums">{item.score}</p>
                          )}
                        </div>
                      </div>
                    </motion.div>
                  ))}
              </AnimatePresence>
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
};

export default ReferralLeaderboard; 