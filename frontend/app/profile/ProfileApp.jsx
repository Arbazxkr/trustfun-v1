'use client';

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
    User, Wallet, Crown, Share2, Copy, Settings,
    Grid, List, Award, ExternalLink, Zap,
    TrendingUp, BarChart3, Coins, Loader2, Pencil, Plus, X, Download, Globe
} from 'lucide-react';
import html2canvas from 'html2canvas';
import QRCode from 'react-qr-code';
import { useWalletAdapter } from '../../src/hooks/useWalletAdapter';
import { useMainContext } from '../../src/contexts/MainContext';
import toast from 'react-hot-toast';
import { useRouter, useSearchParams } from 'next/navigation';
import { useRef } from 'react';
import raydiumTokenService from '../../src/services/raydiumTokenService';
import raydiumCreatorFeeService from '../../src/services/raydiumCreatorFeeService';
import raydiumCpmmCreatorFeeService from '../../src/services/raydiumCpmmCreatorFeeService';
import raydiumLpFeeService from '../../src/services/raydiumLpFeeService';
import { useSolPrice } from '../../src/contexts/solPriceContext';
import imageService from '../../src/services/image-service';
import { formatLargeNumberINR } from '../../src/utils/formatters';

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

export default function ProfileApp() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const queryAddress = searchParams.get('address');

    const { publicKey, isConnected, raydiumWalletAdapter } = useWalletAdapter();
    const { price: solPrice } = useSolPrice();
    const viewAddress = queryAddress || (isConnected ? publicKey?.toBase58() : null);
    const isOwnProfile = isConnected && publicKey?.toBase58() === viewAddress;

    // Toast helper
    const showToast = (message, type = 'success') => {
        if (type === 'error') showErrorToast(message);
        else showSuccessToast(message);
    };

    const { user, setUser, usdToInr } = useMainContext();

    const [profileData, setProfileData] = useState(null);

    const [activeTab, setActiveTab] = useState(searchParams.get('tab') || 'creations');

    const handleTabChange = (tab) => {
        setActiveTab(tab);
        const newUrl = new URL(window.location.href);
        newUrl.searchParams.set('tab', tab);
        window.history.replaceState({}, '', newUrl);
    };
    const [tokens, setTokens] = useState([]);
    const [launchedTokens, setLaunchedTokens] = useState([]);
    const [royalties, setRoyalties] = useState(null);
    const [isLoading, setIsLoading] = useState(false);
    const [isClaiming, setIsClaiming] = useState(false);
    const [mounted, setMounted] = useState(false);

    useEffect(() => {
        setMounted(true);
    }, []);

    // INR Rate from MainContext (Removed redundant local fetch)

    // Creator Fees State
    const [pendingFees, setPendingFees] = useState({ totalSol: 0 });
    const [pendingCpmmFees, setPendingCpmmFees] = useState({ totalPendingSol: 0 });
    const [pendingLpFees, setPendingLpFees] = useState(0);
    const [lpPositions, setLpPositions] = useState([]); // Store LP positions for claiming
    const [refreshTrigger, setRefreshTrigger] = useState(0); // Trigger re-fetch after claiming

    // Separate Claim Loading States
    const [isClaimingLaunchpad, setIsClaimingLaunchpad] = useState(false);
    const [isClaimingCpmm, setIsClaimingCpmm] = useState(false);
    const [isClaimingLp, setIsClaimingLp] = useState(false);





    // Edit Profile State
    const [isEditing, setIsEditing] = useState(false);
    const [isSharing, setIsSharing] = useState(false);

    // Fetch Data
    useEffect(() => {
        if (!viewAddress) return;

        setIsLoading(true);

        // Progressive Loading: Fire all requests independently

        // 0. User Profile (Updates Header immediately)
        fetch(`/api/user/${viewAddress}`)
            .then(res => res.ok ? res.json() : null)
            .then(profileJson => {
                if (profileJson && profileJson.success && profileJson.data && profileJson.data.user) {
                    setProfileData(profileJson.data.user);
                } else {
                    setProfileData({ username: null, bio: null, avatar: null });
                }
            })
            .catch(() => setProfileData({ username: null, bio: null, avatar: null }));

        // 1. Portfolio (Updates Portfolio Tab)
        raydiumTokenService.fetchWalletTokenBalances(viewAddress)
            .then(holdings => {
                const sortedHoldings = (holdings || []).sort((a, b) => (b.valueUsd || 0) - (a.valueUsd || 0));
                setTokens(sortedHoldings);
                // We can turn off the main loader once tokens are here (or keep it if we want to wait for everything)
                // For now, let's keep isLoading as 'isTokensLoading' effectively
            })
            .catch(() => setTokens([]));

        // 2. Launched Tokens & Fees (Updates Creations Tab)
        raydiumTokenService.fetchLaunchedTokens(viewAddress)
            .then(async (launched) => {
                setLaunchedTokens(launched || []);

                // Fetch Fees if we have launched tokens
                if (launched && launched.length > 0) {
                    const [pFees, cFees, lFees] = await Promise.all([
                        raydiumCreatorFeeService.getTotalPendingFees(viewAddress, launched, 0).catch(() => ({ totalSol: 0 })),
                        raydiumCpmmCreatorFeeService.fetchPendingCpmmCreatorFees(viewAddress, launched).catch(() => ({ totalPendingSol: 0 })),
                        raydiumLpFeeService.fetchPendingLpFees(viewAddress, launched).catch(() => ({ totalPendingUsd: 0, positions: [] }))
                    ]);
                    setPendingFees(pFees);
                    setPendingCpmmFees(cFees);
                    setPendingLpFees(lFees.totalPendingUsd || 0);
                    setLpPositions(lFees.positions || []);
                }
            })
            .catch(() => setLaunchedTokens([]));

        // 3. Royalties (Updates Rewards Tab)
        fetch(`https://api.trustfun.xyz/api/creator-royalties/stats/${viewAddress}`)
            .then(res => res.ok ? res.json() : null)
            .then(data => setRoyalties(data))
            .catch(() => setRoyalties(null));

        // Turn off main loader after a short delay or immediately? 
        // Since requests are async, we don't know when they finish unless we track them.
        // But we want 'isLoading' to control the Spinner in Tabs.
        // Let's create a Promise.all just for 'isLoading' state but NOT for data setting.

        Promise.allSettled([
            raydiumTokenService.fetchWalletTokenBalances(viewAddress),
            raydiumTokenService.fetchLaunchedTokens(viewAddress)
        ]).then(() => setIsLoading(false));
    }, [viewAddress, isOwnProfile, user, refreshTrigger]);

    const copyAddress = () => {
        if (viewAddress) {
            navigator.clipboard.writeText(viewAddress);
            showToast('Address copied to clipboard', 'success');
        }
    };

    // Claim Royalties Logic
    const handleClaimRoyalties = async () => {
        if (!isOwnProfile || isClaiming) return;
        setIsClaiming(true);
        try {
            const res = await fetch('https://api.trustfun.xyz/api/creator-royalties/claim', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ wallet: viewAddress })
            });
            const data = await res.json();
            if (data.success) {
                showToast(`Successfully claimed ${data.amount} SOL!`, 'success');
                setRefreshTrigger(prev => prev + 1); // Refresh data
            } else {
                showToast(data.error || 'Claim failed', 'error');
            }
        } catch (e) {
            showToast('Claim failed: ' + e.message, 'error');
        } finally {
            setIsClaiming(false);
        }
    };

    // 1. Claim Launchpad Fees
    const handleClaimLaunchpad = async () => {
        if (!isOwnProfile || isClaimingLaunchpad || !raydiumWalletAdapter) return;
        setIsClaimingLaunchpad(true);
        try {
            const res = await raydiumCreatorFeeService.claimAllCreatorFees(viewAddress, raydiumWalletAdapter, launchedTokens, 'SOL');
            if (res.success) {
                showToast('Launchpad fees claimed successfully!', 'success');
                setRefreshTrigger(prev => prev + 1);
            } else {
                showToast('Failed to claim launchpad fees', 'error');
            }
        } catch (e) {
            console.error(e);
            showToast('Error claiming fees', 'error');
        } finally {
            setIsClaimingLaunchpad(false);
        }
    };

    // 2. Claim CPMM Fees
    const handleClaimCpmm = async () => {
        if (!isOwnProfile || isClaimingCpmm || !raydiumWalletAdapter) return;
        setIsClaimingCpmm(true);
        try {
            const res = await raydiumCpmmCreatorFeeService.claimAllCpmmCreatorFees(viewAddress, raydiumWalletAdapter, launchedTokens);
            if (res.success) {
                showToast('CPMM fees claimed successfully!', 'success');
                setRefreshTrigger(prev => prev + 1);
            } else {
                showToast('Failed to claim CPMM fees', 'error');
            }
        } catch (e) {
            console.error(e);
            showToast('Error claiming CPMM fees', 'error');
        } finally {
            setIsClaimingCpmm(false);
        }
    };

    // 3. Claim LP Fees
    const handleClaimLp = async () => {
        if (!isOwnProfile || isClaimingLp || !raydiumWalletAdapter) return;
        setIsClaimingLp(true);
        try {
            if (lpPositions.length > 0) {
                const res = await raydiumLpFeeService.claimAllLpFees(viewAddress, raydiumWalletAdapter, lpPositions);
                if (res.success) {
                    showToast('LP fees claimed successfully!', 'success');
                    setRefreshTrigger(prev => prev + 1);
                } else {
                    showToast('Failed to claim LP fees', 'error');
                }
            } else {
                showToast('No LP positions found', 'error');
            }
        } catch (e) {
            console.error(e);
            showToast('Error claiming LP fees', 'error');
        } finally {
            setIsClaimingLp(false);
        }
    };

    if (!viewAddress) {
        return (
            <div className="min-h-screen bg-[#0f0f0f] flex items-center justify-center">
                <div className="text-center">
                    <Wallet size={48} className="mx-auto text-yellow-500 mb-4" />
                    <h2 className="text-2xl font-bold text-white mb-2">Connect Wallet</h2>
                    <p className="text-neutral-400 mb-6">Please connect your wallet to view your profile.</p>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-[#0f0f0f] text-white pb-24 relative">
            {/* Edit Profile Modal */}
            <AnimatePresence>
                {isEditing && (
                    <EditProfileModal
                        isOpen={isEditing}
                        onClose={() => setIsEditing(false)}
                        currentData={profileData}
                        wallet={viewAddress}
                        onSuccess={(newData) => {
                            setProfileData({ ...profileData, ...newData });
                            // Update global context so header reflects changes instantly
                            if (isOwnProfile && setUser) {
                                setUser({ ...user, ...newData });
                            }
                            setIsEditing(false);
                        }}
                    />
                )}
            </AnimatePresence>

            {/* Share Profile Modal */}
            <AnimatePresence>
                {isSharing && (
                    <ShareProfileModal
                        isOpen={isSharing}
                        onClose={() => setIsSharing(false)}
                        profileData={profileData}
                        viewAddress={viewAddress}
                        tokens={tokens}
                        totalNetWorth={tokens.reduce((acc, curr) => acc + (curr.valueUsd || 0), 0) * (usdToInr || 87.5)}
                    />
                )}
            </AnimatePresence>

            <div className="pt-12 px-4 md:px-6 max-w-4xl mx-auto">
                {/* Profile Card */}
                <div className="flex flex-col md:flex-row items-center md:items-start gap-6 md:gap-10 mb-8">
                    {/* Avatar */}
                    <div className="relative group shrink-0">
                        <div className="w-32 h-32 md:w-36 md:h-36 rounded-full p-[2px] bg-gradient-to-tr from-yellow-400 via-orange-500 to-red-600 shadow-xl shadow-yellow-500/10">
                            <div className="w-full h-full rounded-full overflow-hidden relative group-hover:opacity-80 transition duration-300 bg-neutral-900 flex items-center justify-center text-4xl">
                                {profileData?.avatar ? (
                                    <img src={profileData.avatar} alt="Profile" className="w-full h-full object-cover" />
                                ) : (
                                    <img src="/avtar.PNG" alt="Profile" className="w-full h-full object-cover" />
                                )}
                            </div>
                        </div>

                    </div>

                    {/* Info Section */}
                    <div className="flex-1 flex flex-col items-center md:items-start text-center md:text-left gap-4 w-full">
                        <div className="flex flex-col items-center md:items-start gap-1 w-full relative">
                            {/* Row 1: Username & Edit Button */}
                            <div className="flex items-center gap-4">
                                <h1 className="text-3xl font-bold tracking-tight text-white mb-1">
                                    {profileData?.username || (mounted && viewAddress ? viewAddress.slice(0, 6) : (mounted ? "User" : ""))}
                                </h1>
                                {isOwnProfile && (
                                    <button
                                        onClick={() => setIsEditing(true)}
                                        className="px-3 py-1 bg-neutral-800 hover:bg-neutral-700 text-xs font-bold rounded-lg transition text-neutral-400 border border-neutral-700 uppercase tracking-widest"
                                    >
                                        Edit
                                    </button>
                                )}
                            </div>

                            {/* Row 2: Address & Link */}
                            <div className="flex items-center gap-3">
                                {/* Address Pill */}
                                <div
                                    onClick={() => {
                                        if (viewAddress) {
                                            navigator.clipboard.writeText(viewAddress);
                                            showToast('Address Copied');
                                        }
                                    }}
                                    className="flex items-center gap-2 bg-neutral-900 border border-neutral-800 hover:border-neutral-700 px-3 py-1.5 rounded-lg text-xs text-neutral-400 font-mono cursor-pointer transition group"
                                >
                                    <span>{viewAddress ? `${viewAddress.slice(0, 4)}...${viewAddress.slice(-4)}` : ''}</span>
                                    <Copy size={12} className="text-neutral-500 group-hover:text-white transition-colors" />
                                </div>

                                {/* Orbmarkets Link */}
                                <a
                                    href={`https://orbmarkets.io/address/${viewAddress}`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="text-neutral-500 hover:text-neutral-300 transition-colors p-1"
                                    title="View on Orbmarkets"
                                >
                                    <ExternalLink size={14} />
                                </a>

                                {/* Share Button */}
                                <button
                                    onClick={() => setIsSharing(true)}
                                    className="text-neutral-500 hover:text-yellow-500 transition-colors p-1"
                                    title="Share Profile"
                                >
                                    <Share2 size={14} />
                                </button>
                            </div>
                        </div>

                        <div className="flex items-center gap-8 md:gap-12 py-2 border-y border-neutral-800/50 md:border-none w-full md:w-auto justify-center md:justify-start">
                            <StatItem value={tokens.length} label="Tokens" />
                            <StatItem value={launchedTokens.length} label="Launched" />
                            <StatItem value={royalties?.summary?.count || 0} label="Referrals" />
                        </div>

                        <div className="hidden md:block max-w-lg">
                            {profileData?.bio && (
                                <p className="text-neutral-300 text-sm leading-relaxed">
                                    {profileData.bio}
                                </p>
                            )}
                        </div>
                    </div>

                    {/* Premium Launch Button - Only for Own Profile */}
                    {isOwnProfile && (
                        <button
                            onClick={() => router.push('/launch-token')}
                            className="hidden md:flex w-full sm:w-auto h-16 px-8 rounded-2xl bg-yellow-500 hover:bg-yellow-400 text-black font-bold shadow-[0_0_30px_-5px_rgba(234,179,8,0.4)] transition-all hover:scale-[1.02] active:scale-[0.98] items-center justify-center gap-3 group/btn ml-auto shrink-0"
                        >
                            <div className="w-8 h-8 rounded-full bg-black/10 flex items-center justify-center group-hover/btn:rotate-90 transition-transform duration-500">
                                <Plus className="w-5 h-5 text-black" />
                            </div>
                            <div className="flex flex-col items-start">
                                <span className="text-xs uppercase tracking-wide opacity-60 font-semibold">Ready to ship?</span>
                                <span className="text-lg leading-none">Launch Token</span>
                            </div>
                        </button>
                    )}
                </div>

                {/* Mobile Bio */}
                {profileData?.bio && (
                    <div className="md:hidden mb-8 text-center px-4">
                        <p className="text-neutral-300 text-sm leading-relaxed">
                            {profileData.bio}
                        </p>
                    </div>
                )}



                <div className="sticky top-16 z-10 bg-[#0f0f0f]/95 backdrop-blur-md border-b border-neutral-800">
                    <div className="flex justify-around">
                        <TabButton active={activeTab === 'creations'} onClick={() => handleTabChange('creations')} icon={<Award size={20} />} label="Creations" />
                        <TabButton active={activeTab === 'portfolio'} onClick={() => handleTabChange('portfolio')} icon={<Grid size={20} />} label="Portfolio" />
                        <TabButton active={activeTab === 'royalties'} onClick={() => handleTabChange('royalties')} icon={<Crown size={20} />} label="Rewards" />
                    </div>
                </div>

                <div className="mt-6 min-h-[400px]">
                    {isLoading ? (
                        <div className="flex justify-center py-20">
                            <Loader2 className="animate-spin text-yellow-500" size={32} />
                        </div>
                    ) : (
                        <AnimatePresence mode="wait">
                            {activeTab === 'creations' && (
                                <motion.div key="creations" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}>



                                    {/* Unclaimed Earnings - Professional Dashboard Style */}
                                    {(pendingFees.totalSol > 0 || pendingCpmmFees.totalPendingSol > 0 || pendingLpFees > 0) && (
                                        <div className="mb-10 bg-neutral-900/20 border border-neutral-800 rounded-2xl p-6">
                                            <div className="flex items-center justify-between mb-6">
                                                <h4 className="text-[11px] font-black text-neutral-500 uppercase tracking-[0.2em]">Unclaimed Earnings</h4>
                                            </div>

                                            <div className="space-y-4">
                                                {/* Launchpad Fees */}
                                                {pendingFees.totalSol > 0 && (
                                                    <div className="flex items-center justify-between group">
                                                        <div className="flex flex-col">
                                                            <span className="text-[10px] text-neutral-500 font-bold uppercase tracking-wider mb-1">Launchpad Revenue</span>
                                                            <div className="flex items-baseline gap-1.5">
                                                                <span className="text-2xl font-semibold tracking-tight text-white">
                                                                    ₹{solPrice && usdToInr ? ((pendingFees.totalSol * solPrice) * usdToInr).toLocaleString('en-IN', { maximumFractionDigits: 2 }) : '--'}
                                                                </span>
                                                                <span className="text-xs font-bold text-neutral-600">INR</span>
                                                            </div>
                                                        </div>
                                                        {isOwnProfile && (
                                                            <button
                                                                onClick={handleClaimLaunchpad}
                                                                disabled={isClaimingLaunchpad}
                                                                className="h-10 px-8 bg-yellow-500 hover:bg-yellow-400 text-black font-bold rounded-xl text-xs transition duration-200 disabled:opacity-50 flex items-center justify-center leading-none"
                                                            >
                                                                {isClaimingLaunchpad ? <Loader2 className="animate-spin w-4 h-4" /> : 'Claim'}
                                                            </button>
                                                        )}
                                                    </div>
                                                )}



                                                {/* CPMM Fees */}
                                                {pendingCpmmFees.totalPendingSol > 0 && (
                                                    <div className="flex items-center justify-between group">
                                                        <div className="flex flex-col">
                                                            <span className="text-[10px] text-neutral-500 font-bold uppercase tracking-wider mb-1">DEX Trading Fees</span>
                                                            <div className="flex items-baseline gap-1.5">
                                                                <span className="text-2xl font-semibold tracking-tight text-white">
                                                                    ₹{solPrice && usdToInr ? ((pendingCpmmFees.totalPendingSol * solPrice) * usdToInr).toLocaleString('en-IN', { maximumFractionDigits: 2 }) : '--'}
                                                                </span>
                                                                <span className="text-xs font-bold text-neutral-600">INR</span>
                                                            </div>
                                                        </div>
                                                        {isOwnProfile && (
                                                            <button
                                                                onClick={handleClaimCpmm}
                                                                disabled={isClaimingCpmm}
                                                                className="h-10 px-8 bg-yellow-500 hover:bg-yellow-400 text-black font-bold rounded-xl text-xs transition duration-200 disabled:opacity-50 flex items-center justify-center leading-none"
                                                            >
                                                                {isClaimingCpmm ? <Loader2 className="animate-spin w-4 h-4" /> : 'Claim'}
                                                            </button>
                                                        )}
                                                    </div>
                                                )}



                                                {/* LP Fees */}
                                                {pendingLpFees > 0 && (
                                                    <div className="flex items-center justify-between group">
                                                        <div className="flex flex-col">
                                                            <span className="text-[10px] text-neutral-500 font-bold uppercase tracking-wider mb-1">Liquidity Pool Rewards</span>
                                                            <div className="flex items-baseline gap-1.5">
                                                                <span className="text-2xl font-semibold tracking-tight text-white">
                                                                    ₹{usdToInr ? (pendingLpFees * usdToInr).toLocaleString('en-IN', { maximumFractionDigits: 2 }) : '--'}
                                                                </span>
                                                                <span className="text-xs font-bold text-neutral-600">INR</span>
                                                            </div>
                                                        </div>
                                                        {isOwnProfile && (
                                                            <button
                                                                onClick={handleClaimLp}
                                                                disabled={isClaimingLp}
                                                                className="h-10 px-8 bg-yellow-500 hover:bg-yellow-400 text-black font-bold rounded-xl text-xs transition duration-200 disabled:opacity-50 flex items-center justify-center leading-none"
                                                            >
                                                                {isClaimingLp ? <Loader2 className="animate-spin w-4 h-4" /> : 'Claim'}
                                                            </button>
                                                        )}
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    )}

                                    <div className="flex flex-col gap-3">
                                        {launchedTokens.length > 0 ? launchedTokens.map((token, i) => (
                                            <CreationCard key={i} token={token} creatorAddress={viewAddress} isOwnProfile={isOwnProfile} />
                                        )) : (
                                            <EmptyState message="No launched tokens found." button={isOwnProfile ? "Launch Token" : null} onBtnClick={() => router.push('/launch-token')} />
                                        )}
                                    </div>
                                </motion.div>
                            )}

                            {activeTab === 'portfolio' && (
                                <motion.div key="portfolio" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} className="flex flex-col gap-3">
                                    {tokens.length > 0 && (
                                        <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-6 mb-2">
                                            <div className="text-neutral-500 text-[10px] font-black uppercase tracking-[0.2em] mb-2">Total Net Worth</div>
                                            <div className="text-3xl font-bold tracking-tight text-green-400 flex items-baseline gap-2">
                                                <span>₹{(tokens.reduce((acc, curr) => acc + (curr.valueUsd || 0), 0) * (usdToInr || 87.5)).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                                                <span className="text-xs text-neutral-600 font-bold">INR</span>
                                            </div>
                                        </div>
                                    )}
                                    {tokens.length > 0 ? tokens.map((token, i) => (
                                        <TokenCard key={i} token={token} inrRate={usdToInr} />
                                    )) : (
                                        <EmptyState message="No tokens found in wallet." />
                                    )}
                                </motion.div>
                            )}

                            {activeTab === 'royalties' && (
                                <motion.div key="royalties" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}>
                                    <div className="max-w-2xl mx-auto space-y-4">
                                        {/* Top bar — Referral info */}
                                        {isOwnProfile && (
                                            <div className="bg-neutral-900/60 border border-neutral-800 rounded-xl p-4">
                                                <div className="flex items-center justify-between mb-4">
                                                    <div className="flex items-center gap-2">
                                                        <Share2 size={16} className="text-neutral-500" />
                                                        <span className="text-sm text-neutral-400">Referral code</span>
                                                    </div>
                                                    <div className="flex items-center gap-2">
                                                        <span className="text-sm font-medium text-white">{profileData?.username || viewAddress?.slice(0, 8) + '...'}</span>
                                                        <button onClick={() => { navigator.clipboard.writeText(profileData?.username || viewAddress); showToast('Code copied!', 'success'); }} className="text-neutral-500 hover:text-yellow-500 transition-colors">
                                                            <Copy size={14} />
                                                        </button>
                                                    </div>
                                                </div>
                                                <div className="flex items-center justify-between bg-black/40 rounded-lg px-4 py-3 border border-neutral-800">
                                                    <span className="text-sm text-neutral-500">Your referral link</span>
                                                    <div className="flex items-center gap-2">
                                                        <span className="text-sm text-neutral-300 font-mono">https://trustfun.xyz/@{profileData?.username || viewAddress}</span>
                                                        <button onClick={() => { navigator.clipboard.writeText(`https://trustfun.xyz/@${profileData?.username || viewAddress}`); showToast('Referral link copied!', 'success'); }} className="text-neutral-500 hover:text-yellow-500 transition-colors">
                                                            <Copy size={14} />
                                                        </button>
                                                    </div>
                                                </div>
                                            </div>
                                        )}

                                        {/* Unclaimed Rewards — Center */}
                                        <div className="bg-neutral-900/60 border border-neutral-800 rounded-xl p-6 text-center">
                                            <p className="text-sm text-neutral-500 mb-1">Unclaimed Rewards</p>
                                            <p className="text-4xl font-bold text-white mb-1 font-mono">
                                                ₹{solPrice && usdToInr ? (royalties?.summary?.pending * solPrice * usdToInr).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : '0.00'}
                                            </p>
                                            {isOwnProfile && (
                                                (royalties?.summary?.pending * (solPrice || 0) * (usdToInr || 87.5)) >= 450 ? (
                                                    <button onClick={handleClaimRoyalties} disabled={isClaiming} className="mt-4 px-8 py-3 bg-yellow-500 hover:bg-yellow-400 text-black font-bold rounded-lg transition inline-flex items-center gap-2 disabled:opacity-50">
                                                        {isClaiming ? <Loader2 size={16} className="animate-spin" /> : null}
                                                        Claim
                                                    </button>
                                                ) : (
                                                    <button disabled className="mt-4 px-8 py-3 bg-neutral-800 text-neutral-500 font-bold rounded-lg cursor-not-allowed text-sm">
                                                        Claim (Min ₹450)
                                                    </button>
                                                )
                                            )}
                                            <p className="text-xs text-neutral-600 mt-3">
                                                Total claimed &nbsp;·&nbsp; ₹{solPrice && usdToInr ? ((royalties?.summary?.totalEarned - (royalties?.summary?.pending || 0)) * solPrice * usdToInr).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : '0.00'}
                                            </p>
                                        </div>

                                        {/* Stats Grid */}
                                        <div className="grid grid-cols-2 gap-3">
                                            <div className="bg-neutral-900/60 border border-neutral-800 rounded-xl p-4">
                                                <p className="text-xs text-neutral-500 mb-1">Your Share</p>
                                                <p className="text-lg font-semibold text-white">20%</p>
                                            </div>
                                            <div className="bg-neutral-900/60 border border-neutral-800 rounded-xl p-4">
                                                <p className="text-xs text-neutral-500 mb-1">Total Earned</p>
                                                <p className="text-lg font-semibold text-green-400 font-mono">
                                                    ₹{solPrice && usdToInr ? (royalties?.summary?.totalEarned * solPrice * usdToInr).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : '0.00'}
                                                </p>
                                            </div>
                                            <div className="bg-neutral-900/60 border border-neutral-800 rounded-xl p-4">
                                                <p className="text-xs text-neutral-500 mb-1">Friends Invited</p>
                                                <p className="text-lg font-semibold text-white">{royalties?.summary?.totalReferrals || 0}</p>
                                            </div>
                                            <div className="bg-neutral-900/60 border border-neutral-800 rounded-xl p-4">
                                                <p className="text-xs text-neutral-500 mb-1">Total Launches</p>
                                                <p className="text-lg font-semibold text-white">{royalties?.summary?.totalTokens || 0}</p>
                                            </div>
                                        </div>

                                        {/* Description */}
                                        <p className="text-xs text-neutral-600 text-center">
                                            Earn 20% of platform fees from every creator you refer. Share your link and start earning.
                                        </p>
                                    </div>
                                </motion.div>
                            )}
                        </AnimatePresence>
                    )}
                </div>
            </div>
        </div>
    );
}

// Edit Profile Modal Component
function EditProfileModal({ isOpen, onClose, currentData, wallet, onSuccess }) {
    const [username, setUsername] = useState(currentData?.username || '');
    const [bio, setBio] = useState(currentData?.bio || '');
    const [avatar, setAvatar] = useState(currentData?.avatar || '');
    const [loading, setLoading] = useState(false);
    const [isUploading, setIsUploading] = useState(false);
    const fileInputRef = useRef(null);

    const handleFileSelect = async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;

        // Validate file size (5MB)
        if (file.size > 5 * 1024 * 1024) {
            showErrorToast('File size too large (max 5MB)');
            return;
        }

        setIsUploading(true);
        try {
            // Upload to Pinata (client-side) using ImageService
            const result = await imageService.uploadImage(file, `avatar-${wallet}`);

            if (result.gatewayUrl) {
                setAvatar(result.gatewayUrl);
                showSuccessToast('Image uploaded successfully');
            } else {
                throw new Error('Upload failed');
            }
        } catch (err) {
            console.error('Avatar upload error:', err);
            showErrorToast('Failed to upload image');
        } finally {
            setIsUploading(false);
            // Reset input so same file can be selected again if needed
            if (fileInputRef.current) fileInputRef.current.value = '';
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        try {
            const res = await fetch('/api/user/update-profile', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ wallet, username, bio, avatar })
            });
            const data = await res.json();
            if (data.success) {
                onSuccess(data.data);
                showSuccessToast('Profile updated successfully');
                onClose();
            } else {
                showErrorToast(data.message || 'Update failed');
            }
        } catch (e) {
            console.error(e);
            showErrorToast('Failed to update profile');
        } finally {
            setLoading(false);
        }
    };

    return (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
            <motion.div initial={{ scale: 0.95 }} animate={{ scale: 1 }} className="bg-[#1a1a1a] w-full max-w-md rounded-2xl border border-neutral-800 p-6 relative">
                <button onClick={onClose} className="absolute top-4 right-4 text-neutral-500 hover:text-white"><Settings size={20} /></button>
                <h2 className="text-xl font-bold mb-6">Edit Profile</h2>

                <form onSubmit={handleSubmit} className="space-y-4">
                    {/* Avatar Upload Section */}
                    <div className="flex flex-col items-center mb-6">
                        <div
                            className="relative w-24 h-24 rounded-full overflow-hidden mb-2 cursor-pointer group bg-neutral-800 border-2 border-neutral-700"
                            onClick={() => !isUploading && fileInputRef.current?.click()}
                        >
                            {avatar ? (
                                <img src={avatar} alt="Avatar" className="w-full h-full object-cover" />
                            ) : (
                                <div className="w-full h-full flex items-center justify-center text-neutral-500">
                                    <User size={40} />
                                </div>
                            )}

                            {/* Overlay */}
                            <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                                <Pencil className="text-white" size={24} />
                            </div>

                            {/* Loading overlay */}
                            {isUploading && (
                                <div className="absolute inset-0 bg-black/70 flex items-center justify-center z-10">
                                    <Loader2 className="animate-spin text-yellow-500" size={32} />
                                </div>
                            )}
                        </div>
                        <div className="text-xs text-neutral-500">Click to change avatar</div>
                        <input
                            type="file"
                            ref={fileInputRef}
                            onChange={handleFileSelect}
                            className="hidden"
                            accept="image/png,image/jpeg,image/gif,image/webp"
                        />
                    </div>

                    <div>
                        <label className="block text-xs font-bold text-neutral-500 uppercase mb-1">Username</label>
                        <input
                            type="text"
                            value={username}
                            onChange={(e) => setUsername(e.target.value)}
                            className="w-full bg-black border border-neutral-800 rounded-lg p-3 text-white focus:border-yellow-500 outline-none focus:outline-none focus:ring-0"
                            placeholder="Username"
                        />
                    </div>
                    <div>
                        <label className="block text-xs font-bold text-neutral-500 uppercase mb-1">Bio</label>
                        <textarea
                            value={bio}
                            onChange={(e) => setBio(e.target.value)}
                            className="w-full bg-black border border-neutral-800 rounded-lg p-3 text-white focus:border-yellow-500 outline-none focus:outline-none focus:ring-0 h-24 resize-none"
                            placeholder="Tell us about yourself..."
                        />
                    </div>

                    {/* Avatar URL input removed in favor of direct upload */}

                    <div className="pt-4 flex gap-3">
                        <button type="button" onClick={onClose} className="flex-1 py-3 bg-neutral-800 rounded-xl font-medium hover:bg-neutral-700">Cancel</button>
                        <button type="submit" disabled={loading || isUploading} className="flex-1 py-3 bg-yellow-500 text-black rounded-xl font-bold hover:bg-yellow-400 disabled:opacity-50">
                            {loading ? 'Saving...' : 'Save Changes'}
                        </button>
                    </div>
                </form>
            </motion.div>
        </motion.div>
    );
}

function TabButton({ active, onClick, icon, label }) {
    return (
        <button onClick={onClick} className={`flex items-center gap-2 py-4 px-4 border-b-2 transition-all text-sm font-bold tracking-wide flex-1 justify-center ${active ? 'border-white text-white' : 'border-transparent text-neutral-500 hover:text-neutral-300'}`}>
            {icon}
            <span className="hidden md:inline uppercase text-xs">{label}</span>
        </button>
    );
}

function StatItem({ value, label }) {
    return (
        <div className="flex flex-col items-center cursor-pointer hover:opacity-80 transition">
            <span className="font-bold text-lg md:text-xl">{value}</span>
            <span className="text-neutral-400 text-xs md:text-sm">{label}</span>
        </div>
    );
}

function TokenCard({ token, inrRate }) {
    return (
        <div className="bg-neutral-900 border border-neutral-800 rounded-xl p-4 flex items-center justify-between hover:bg-neutral-800/50 transition cursor-pointer group">
            <div className="flex items-center gap-4 min-w-0">
                <div className="w-12 h-12 rounded-lg bg-neutral-800 overflow-hidden shrink-0 flex items-center justify-center p-1">
                    {token.image ? (
                        <img
                            src={token.image}
                            className="w-full h-full object-contain rounded"
                            onError={(e) => { e.target.src = '/trust.jpeg'; }}
                        />
                    ) : (
                        <div className="w-full h-full bg-yellow-500/20 rounded" />
                    )}
                </div>
                <div className="min-w-0">
                    <h4 className="font-bold text-white truncate">{token.name || 'Unknown'}</h4>
                    <div className="text-xs text-neutral-500 font-mono">{token.symbol}</div>
                </div>
            </div>
            <div className="text-right shrink-0">
                <div className="font-bold text-green-400 tracking-tight">
                    ₹{((token.valueUsd || 0) * (inrRate || 87.5)).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </div>
                <div className="text-[11px] text-white font-medium">
                    {token.amount?.toLocaleString('en-IN', { minimumFractionDigits: 0, maximumFractionDigits: 4 })} {token.symbol || ''}
                </div>
            </div>
        </div>
    );
}

function CreationCard({ token, creatorAddress, isOwnProfile }) {
    const router = useRouter();
    const { usdToInr } = useMainContext();
    const handleCreatorClick = (e) => {
        e.stopPropagation();
        router.push(`/profile?address=${creatorAddress}`);
    };
    const handleCardClick = () => {
        const addr = token.address || token.mint;
        if (addr) router.push(`/trade/${addr}`);
    };
    const creatorHandle = `@${creatorAddress.slice(0, 6)}`;
    return (
        <div onClick={handleCardClick} className="bg-neutral-900 border border-neutral-800 rounded-xl p-4 flex gap-4 hover:bg-neutral-800/50 transition cursor-pointer group relative">
            <div className="w-16 h-16 rounded-lg bg-neutral-800 overflow-hidden shrink-0 flex items-center justify-center p-1">
                {token.image ? (
                    <img
                        src={token.image}
                        className="w-full h-full object-contain rounded"
                        onError={(e) => { e.target.src = '/trust.jpeg'; }}
                    />
                ) : (
                    <div className="w-full h-full bg-yellow-500/20 animate-pulse rounded" />
                )}
            </div>
            <div className="flex-1 min-w-0">
                <div className="flex justify-between items-start">
                    <h4 className="font-bold truncate pr-2">{token.name}</h4>
                </div>
                <div className="text-sm text-neutral-400 flex items-center gap-1">
                    <span>{token.symbol}</span>
                    <span className="text-neutral-600">•</span>
                    <button onClick={handleCreatorClick} className="text-xs bg-neutral-800 hover:bg-neutral-700 px-1.5 py-0.5 rounded text-neutral-300 transition-colors flex items-center gap-1">
                        <span className="w-3 h-3 rounded-full bg-gradient-to-tr from-yellow-500 to-red-500 block"></span>
                        {creatorHandle}
                    </button>
                </div>
                <div className="mt-3 text-xs flex gap-3 text-neutral-500 font-mono">
                    <div className="flex items-center gap-1">
                        <BarChart3 size={12} />
                        <span>MCap: {token.marketCap && usdToInr ? formatLargeNumberINR(token.marketCap * usdToInr) : (token.marketCap ? `$${(token.marketCap >= 1000000 ? `${(token.marketCap / 1000000).toFixed(2)}M` : token.marketCap >= 1000 ? `${(token.marketCap / 1000).toFixed(1)}K` : Math.floor(token.marketCap))}` : '--')}</span>
                    </div>
                </div>
            </div>
        </div>
    );
}

function StatsBox({ label, value, unit, color }) {
    const colorClasses = { green: 'text-green-400', yellow: 'text-yellow-400' };
    return (
        <div className="bg-black/40 rounded-xl p-4 border border-neutral-800">
            <div className="text-neutral-500 text-xs font-bold uppercase tracking-wider mb-1">{label}</div>
            <div className={`text-2xl font-mono font-medium ${colorClasses[color]}`}>
                {value} <span className="text-sm text-neutral-600">{unit}</span>
            </div>
        </div>
    );
}

function EmptyState({ message, button, onBtnClick }) {
    return (
        <div className="col-span-full py-16 text-center text-neutral-500 flex flex-col items-center">
            <div className="w-16 h-16 bg-neutral-900 rounded-full flex items-center justify-center mb-4"><Grid size={24} className="text-neutral-700" /></div>
            <p>{message}</p>
            {button && <button onClick={onBtnClick} className="mt-4 text-yellow-500 font-bold hover:underline">{button}</button>}
        </div>
    );
}

// Share Profile Modal Component
function ShareProfileModal({ isOpen, onClose, profileData, viewAddress, tokens, totalNetWorth }) {
    const cardRef = useRef(null);
    const [isGenerating, setIsGenerating] = useState(false);
    const [hideValues, setHideValues] = useState(false);

    const handleDownload = async () => {
        if (!cardRef.current) return;
        setIsGenerating(true);
        try {
            const canvas = await html2canvas(cardRef.current, {
                useCORS: true,
                logging: false,
                scale: 2.13125, // Target approx 682px width
                backgroundColor: '#000000',
            });

            const link = document.createElement('a');
            link.download = `trustfun-profile-${viewAddress.slice(0, 6)}.png`;
            link.href = canvas.toDataURL('image/png');
            link.click();
            showSuccessToast('Image saved to gallery!');
        } catch (err) {
            console.error('Download error:', err);
            showErrorToast('Failed to generate image');
        } finally {
            setIsGenerating(false);
        }
    };

    const displayNetWorth = totalNetWorth || 0;
    const profileUrl = `https://trustfun.xyz/profile?address=${viewAddress}`;

    return (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/90 backdrop-blur-md">
            <motion.div initial={{ scale: 0.9, y: 20 }} animate={{ scale: 1, y: 0 }} className="relative flex flex-col items-center">

                {/* Controls Removed - Minimal UI */}

                {/* The Card (Hidden/Visible for Capture) */}
                <div
                    ref={cardRef}
                    className="w-[320px] aspect-[2/3] bg-black text-white relative overflow-hidden rounded-3xl shadow-2xl border border-neutral-800/50 flex flex-col"
                    style={{ backgroundColor: '#000000' }}
                >
                    {/* Dark Overlay for readability */}
                    <div className="absolute inset-0 bg-black/10 pointer-events-none" />

                    {/* Header Image */}
                    <div className="w-full relative z-10 pt-8 px-2">
                        <img src="/bgxd.png" className="w-full h-auto object-contain" alt="TrustFun" />
                    </div>

                    {/* Content Container - Centered */}
                    <div className="flex-1 flex flex-col justify-center items-center relative z-10 -mt-8">
                        {/* User Info */}
                        <div className="px-6 text-center mb-8">
                            <div className="w-24 h-24 mx-auto rounded-full p-1 bg-gradient-to-tr from-yellow-400 via-orange-500 to-red-600 mb-4 shadow-lg shadow-yellow-500/20">
                                <img
                                    src={profileData?.avatar || "/avtar.PNG"}
                                    className="w-full h-full rounded-full object-cover bg-neutral-900"
                                    crossOrigin="anonymous" // Crucial for html2canvas
                                    alt="Profile"
                                />
                            </div>
                            <h2 className="text-3xl font-bold drop-shadow-md">{profileData?.username || "Elite"}</h2>
                            <p className="text-neutral-400 text-sm font-mono mt-1 opacity-80">{viewAddress.slice(0, 4)}...{viewAddress.slice(-4)}</p>
                        </div>

                        {/* Net Worth */}
                        <div className="px-6 text-center">
                            <p className="text-xs font-bold text-neutral-400 uppercase tracking-widest mb-2 opacity-90">Total Net Worth</p>
                            <h3 className="text-5xl font-black tracking-tight text-white leading-none drop-shadow-xl">
                                {hideValues ? '****' : `₹${displayNetWorth.toLocaleString('en-IN', { maximumFractionDigits: 0 })}`}
                            </h3>
                            {/* Percentage removed as requested */}
                        </div>
                    </div>

                    {/* Footer Hook */}
                    <div className="absolute bottom-8 w-full text-center z-0">
                        <p className="text-[10px] font-bold text-white/40 tracking-widest uppercase flex items-center justify-center gap-2">
                            <span>EARN 10% REFERRAL REWARDS</span>
                            <span>•</span>
                            <span className="flex items-center gap-1"><Globe className="w-3 h-3 translate-y-[1px]" /> TRUSTFUN.XYZ</span>
                        </p>
                    </div>

                    {/* Overlay Actions - Ignored during export */}
                    <div className="absolute top-4 right-4 flex gap-2 z-50 pointer-events-auto" data-html2canvas-ignore="true">
                        <button
                            onClick={handleDownload}
                            disabled={isGenerating}
                            className="bg-white/10 hover:bg-white/20 backdrop-blur-md border border-white/10 text-white p-2 rounded-full transition shadow-lg disabled:opacity-50"
                            title="Download Image"
                        >
                            {isGenerating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
                        </button>
                        <button
                            onClick={onClose}
                            className="bg-black/40 hover:bg-black/60 backdrop-blur-md border border-white/10 text-white p-2 rounded-full transition shadow-lg"
                            title="Close"
                        >
                            <X className="w-4 h-4" />
                        </button>
                    </div>

                </div>

                {/* Action Buttons Removed */}
            </motion.div>
        </motion.div>
    );
}
