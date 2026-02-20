"use client";

import React, { useState, useEffect, useRef, Suspense } from 'react';
import { Canvas } from '@react-three/fiber';
import { Sparkles } from '@react-three/drei';
import * as THREE from 'three';
import gsap from 'gsap';
import { FaCrown, FaMedal } from 'react-icons/fa';
import { motion, AnimatePresence } from 'framer-motion';
import toast from 'react-hot-toast';
import apiClient from '../../src/services/apiClient.js';
import ClickSpark from '../../src/components/ClickSpark';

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

// Utility function to shorten wallet addresses
function shortenAddress(address) {
  if (!address) return '';
  return `${address.slice(0, 4)}...${address.slice(-4)}`;
}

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
      {/* LUXURY THEME BACKGROUND */}
      <div className="fixed inset-0 bg-[#050505] -z-10" />
      <div className="fixed inset-0 bg-[url('/grid.svg')] bg-center [mask-image:linear-gradient(180deg,white,rgba(255,255,255,0))] opacity-20 pointer-events-none -z-10" />
      <ImgOverlay />
    </div>
  );
}

// (All previous mock data removed)

const ReferralLeaderboard = () => {
  const [leaderboardData, setLeaderboardData] = useState([]);
  const [loading, setLoading] = useState(false);
  const [isDemo, setIsDemo] = useState(false);

  // SOL price not needed for game leaderboard

  // Fetch data from backend
  useEffect(() => {
    let isMounted = true;
    const fetchData = async () => {
      try {
        setLoading(true);

        // SOL price not needed for game leaderboard

        // Leaderboard (game only)
        let lbData = [];
        const resp = await apiClient.get('/utilities/game/leaderboard');
        const arr = resp?.data?.data || [];
        // Map game leaderboard data directly
        const mapped = arr.map((e, idx) => ({
          rank: e.rank ?? idx + 1,
          username: e.username || shortenAddress(e.wallet) || 'player',
          score: Number(e.score || 0),
          updatedAt: e.updatedAt || null,
          wallet: e.wallet,
          avatar: `https://api.dicebear.com/7.x/identicon/svg?seed=${encodeURIComponent(e.username || e.wallet || 'player')}`
        }));

        if (isMounted && Array.isArray(mapped)) {
          if (mapped.length === 0) {
            setLeaderboardData([]);
            setIsDemo(false);
          } else {
            setLeaderboardData(mapped);
            setIsDemo(false);
          }
        }

        // Global stats removed since we only show game leaderboard
      } catch (err) {
        console.error('Failed to load leaderboard:', err);
        toast.error('Failed to load leaderboard', toastStyles.error);
        // On error, keep empty state (no demo)
      } finally {
        if (isMounted) setLoading(false);
      }
    };
    fetchData();
    return () => { isMounted = false; };
  }, []);
  const getRankIcon = (rank) => {
    switch (rank) {
      case 1: return <FaCrown className="text-yellow-500 text-lg sm:text-xl" />;
      case 2: return <FaMedal className="text-gray-300 text-lg sm:text-xl" />;
      case 3: return <FaMedal className="text-amber-700 text-lg sm:text-xl" />;
      default: return <span className="text-gray-500 font-bold text-sm sm:text-base">{rank}</span>;
    }
  };

  const getRankColor = (rank) => {
    switch (rank) {
      case 1: return 'bg-gradient-to-r from-yellow-500/20 to-yellow-600/20 border border-yellow-500/30';
      case 2: return 'bg-gradient-to-r from-gray-400/20 to-gray-500/20 border border-gray-400/30';
      case 3: return 'bg-gradient-to-r from-amber-700/20 to-amber-800/20 border border-amber-700/30';
      default: return 'bg-container';
    }
  };

  // formatWallet removed - not needed for game leaderboard

  // formatSOL removed - not needed for game leaderboard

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

  const getDailyReward = (rank) => {
    const rewards = {
      1: 2.18,
      2: 1.96,
      3: 1.75,
      4: 1.53,
      5: 1.31,
      6: 1.09,
      7: 0.87,
      8: 0.65,
      9: 0.44,
      10: 0.22
    };
    return rewards[rank] || 0;
  };

  return (
    <div className="min-h-screen text-white relative">
      <ReferralBg3Background />
      <ClickSpark>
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
                <h1 className="text-5xl font-light mb-4 text-white tracking-tight">
                  Game <span className="text-yellow-500 font-medium">Leaderboard</span>
                </h1>
                <p className="text-xl text-gray-400 mb-8 font-light">
                  Top Trustfun Flappy scores (daily reset)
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
              {/* Search removed - no search functionality needed */}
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
            <div className="bg-[#0a0a0a]/80 backdrop-blur-md border border-white/10 rounded-xl overflow-hidden shadow-2xl">
              {/* Header */}
              <div className="px-3 sm:px-6 py-3 sm:py-4 border-b border-white/10 bg-white/5">
                <div className="grid grid-cols-12 gap-2 sm:gap-4 text-xs sm:text-sm font-medium uppercase tracking-wider">
                  <div className="col-span-2 text-gray-400">Rank</div>
                  <div className="col-span-6 text-gray-400">Player</div>
                  <div className="col-span-2 text-right text-gray-400">Score</div>
                  <div className="col-span-2 text-right text-gray-400">Rewards</div>
                </div>
              </div>

              {/* Leaderboard Items */}
              <div className="divide-y divide-border">
                {loading && (
                  <div className="p-6 text-center text-gray-400">Loading...</div>
                )}
                {!loading && leaderboardData.length === 0 && (
                  <div className="p-6 text-center text-gray-400">
                    <div className="text-lg mb-2">🏆 No Scores Yet</div>
                    <div className="text-sm">
                      Be the first to submit a high score! Connect your wallet and play Trustfun Flappy Bird to compete on the leaderboard.
                    </div>
                  </div>
                )}
                <AnimatePresence>
                  {leaderboardData.map((item, index) => (
                    <motion.div
                      key={`${item.rank}-${index}`}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ duration: 0.15, delay: index * 0.05 }}
                      whileHover={{ scale: 1.01 }}
                      className={`px-3 sm:px-6 py-3 sm:py-4 transition-all duration-300 bg-transparent hover:bg-white/5 border-b border-white/5`}
                    >
                      <div className="grid grid-cols-12 gap-2 sm:gap-4 items-center">
                        {/* Rank */}
                        <div className="col-span-2 flex items-center justify-center">
                          <div className="flex items-center gap-2">
                            {getRankIcon(item.rank)}
                          </div>
                        </div>

                        {/* Player */}
                        <div className="col-span-6 flex items-center gap-2 sm:gap-3">
                          <img
                            src={item.avatar || `https://api.dicebear.com/7.x/identicon/svg?seed=${encodeURIComponent(item.username || item.wallet || 'user')}`}
                            alt="Avatar"
                            className="w-8 h-8 sm:w-10 sm:h-10 rounded-full ring-2 ring-white/10"
                            onError={(e) => { e.currentTarget.src = `https://api.dicebear.com/7.x/identicon/svg?seed=${encodeURIComponent(item.username || item.wallet || 'user')}`; }}
                          />
                          <div className="min-w-0 flex-1">
                            <p className="font-medium text-white text-xs sm:text-sm truncate">{item.username || 'player'}</p>
                          </div>
                        </div>

                        {/* Score */}
                        <div className="col-span-2 flex items-center justify-end gap-2">
                          <p className="font-bold text-white text-xs sm:text-sm mr-1 tabular-nums">{item.score}</p>
                        </div>

                        {/* Rewards */}
                        <div className="col-span-2 flex items-center justify-end gap-2">
                          {(() => {
                            const reward = getDailyReward(item.rank);
                            return reward > 0 ? (
                              <p className="font-bold text-yellow-400 text-xs sm:text-sm mr-1 tabular-nums">
                                {reward.toFixed(2)} SOL
                              </p>
                            ) : (
                              <p className="text-gray-500 text-xs sm:text-sm mr-1">—</p>
                            );
                          })()}
                        </div>
                      </div>
                    </motion.div>
                  ))}
                </AnimatePresence>
              </div>
            </div>
          </motion.div>
        </div>
      </ClickSpark>
    </div>
  );
};

export default ReferralLeaderboard; 