"use client";

import { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useSolPrice } from '../../src/contexts/solPriceContext';

export default function HowItWorksModal() {
    const [isOpen, setIsOpen] = useState(false);
    const { price: solPriceUSD } = useSolPrice();
    const [usdToInr, setUsdToInr] = useState(null);

    // Fetch live USD to INR exchange rate
    useEffect(() => {
        const fetchExchangeRate = async () => {
            try {
                const response = await fetch('https://api.exchangerate-api.com/v4/latest/USD');
                const data = await response.json();
                setUsdToInr(data.rates.INR);
            } catch (error) {
                console.error('Failed to fetch exchange rate:', error);
                // No fallback - just don't show INR if API fails
            }
        };

        fetchExchangeRate();
        // Refresh every 30 minutes
        const interval = setInterval(fetchExchangeRate, 30 * 60 * 1000);
        return () => clearInterval(interval);
    }, []);

    // Calculate INR value (0.025 SOL)
    const launchFeeINR = useMemo(() => {
        if (!solPriceUSD || !usdToInr) return null;
        const solInUSD = 0.025 * solPriceUSD;
        const solInINR = solInUSD * usdToInr;
        return solInINR.toFixed(0); // Round to nearest rupee
    }, [solPriceUSD, usdToInr]);

    useEffect(() => {
        const handleOpen = () => setIsOpen(true);
        window.addEventListener('tf-open-how-it-works', handleOpen);
        return () => window.removeEventListener('tf-open-how-it-works', handleOpen);
    }, []);

    return (
        <AnimatePresence>
            {isOpen && (
                <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="fixed inset-0 z-[99999999] flex items-center justify-center p-4 bg-black/60 backdrop-blur-md"
                >
                    <motion.div
                        initial={{ scale: 0.9, opacity: 0, y: 20 }}
                        animate={{ scale: 1, opacity: 1, y: 0 }}
                        exit={{ scale: 0.95, opacity: 0, y: 10 }}
                        transition={{ type: "spring", duration: 0.5, bounce: 0.3 }}
                        className="bg-[#09090b] border border-white/10 rounded-3xl w-full max-w-xl relative shadow-2xl overflow-hidden flex flex-col max-h-[85vh]"
                    >
                        {/* Decorative Background Elements */}
                        <div className="absolute top-0 right-0 w-64 h-64 bg-yellow-500/10 rounded-full blur-[80px] -translate-y-1/2 translate-x-1/2 pointer-events-none" />
                        <div className="absolute bottom-0 left-0 w-48 h-48 bg-purple-500/10 rounded-full blur-[60px] translate-y-1/2 -translate-x-1/2 pointer-events-none" />

                        {/* Close Button */}
                        <button
                            onClick={() => setIsOpen(false)}
                            className="absolute top-4 right-4 p-2 text-gray-400 hover:text-white bg-white/5 hover:bg-white/10 rounded-full transition-all z-20"
                        >
                            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                <path d="M18 6L6 18M6 6l12 12" />
                            </svg>
                        </button>

                        {/* Modal Header */}
                        <div className="p-6 pb-2 relative z-10 text-center">
                            <h3 className="text-2xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-yellow-200 via-yellow-400 to-yellow-600 inline-block">
                                How it works
                            </h3>
                        </div>

                        {/* Scrollable Content */}
                        <div className="flex-1 overflow-y-auto p-5 pt-2 pb-6 space-y-5 relative z-10 custom-scrollbar">

                            {/* Fair Launch Card */}
                            <div className="bg-zinc-900/50 rounded-2xl p-4 border border-white/5 relative overflow-hidden group">
                                <div className="absolute inset-0 bg-gradient-to-r from-green-500/5 to-transparent opacity-50" />
                                <div className="relative flex items-start gap-4">
                                    <div className="mt-1 p-2 rounded-lg bg-green-500/10 text-green-400">
                                        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 6l3 1m0 0l-3 9a5.002 5.002 0 006.001 0M6 7l3 9M6 7l6-2m6 2l3-1m-3 1l-3 9a5.002 5.002 0 006.001 0M18 7l3 9m-3-9l-6-2m0-2v2m0 16V5m0 16H9m3 0h3" />
                                        </svg>
                                    </div>
                                    <div>
                                        <h4 className="text-white font-semibold mb-1">Fair Launch Protocol</h4>
                                        <p className="text-sm text-gray-400 leading-relaxed">
                                            Every coin is fair-launched with no presale. Everyone has equal access from second one.
                                        </p>
                                    </div>
                                </div>
                            </div>

                            {/* Trading Steps Timeline */}
                            <div className="space-y-6 px-2">
                                {/* Step 1 */}
                                <div className="flex gap-4">
                                    <div className="flex-shrink-0 w-8 h-8 rounded-full bg-white/10 flex items-center justify-center text-white font-bold text-sm">
                                        1
                                    </div>
                                    <div className="flex-1 pt-1.5">
                                        <h5 className="text-white font-medium mb-1">Pick a gem</h5>
                                        <p className="text-sm text-gray-500">Discover new fair-launched tokens on Trustfun.</p>
                                    </div>
                                </div>

                                {/* Step 2 */}
                                <div className="flex gap-4">
                                    <div className="flex-shrink-0 w-8 h-8 rounded-full bg-white/10 flex items-center justify-center text-white font-bold text-sm">
                                        2
                                    </div>
                                    <div className="flex-1 pt-1.5">
                                        <h5 className="text-white font-medium mb-1">Buy on bonding curve</h5>
                                        <p className="text-sm text-gray-500">Instant trade execution via bonding curve liquidity.</p>
                                    </div>
                                </div>

                                {/* Step 3 */}
                                <div className="flex gap-4">
                                    <div className="flex-shrink-0 w-8 h-8 rounded-full bg-white/10 flex items-center justify-center text-white font-bold text-sm">
                                        3
                                    </div>
                                    <div className="flex-1 pt-1.5">
                                        <h5 className="text-white font-medium mb-1">Trade & Create</h5>
                                        <p className="text-sm text-gray-500 mb-3">Sell profits anytime, or launch your own token:</p>

                                        {/* Compact Create Token Subsection */}
                                        <div className="bg-white/5 rounded-xl p-3 border border-white/5 text-sm">
                                            <div className="flex flex-col gap-2">
                                                <div className="flex items-center gap-2">
                                                    <span className="w-1.5 h-1.5 rounded-full bg-yellow-500/50" />
                                                    <span className="text-gray-400">Click <span className="text-white font-mono text-xs border border-white/20 rounded px-1">Create Token</span></span>
                                                </div>
                                                <div className="flex items-center gap-2">
                                                    <span className="w-1.5 h-1.5 rounded-full bg-yellow-500/50" />
                                                    <span className="text-gray-400">Set details & upload image</span>
                                                </div>
                                                <div className="flex items-center gap-2">
                                                    <span className="w-1.5 h-1.5 rounded-full bg-yellow-500/50" />
                                                    <span className="text-gray-400">
                                                        Launch for <span className="text-yellow-400 font-medium">0.025 SOL</span>
                                                        {launchFeeINR && (
                                                            <span className="text-gray-500 ml-1">(₹{launchFeeINR})</span>
                                                        )}
                                                    </span>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                {/* Mobile Users Step */}
                                <div className="flex gap-4">
                                    <div className="flex-shrink-0 w-8 h-8 rounded-full bg-white/10 flex items-center justify-center text-gray-300 shrink-0">
                                        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                                            <rect x="5" y="2" width="14" height="20" rx="2" ry="2" />
                                            <line x1="12" y1="18" x2="12.01" y2="18" />
                                        </svg>
                                    </div>
                                    <div className="flex-1 pt-1.5">
                                        <h5 className="text-white font-medium mb-1">Mobile Users</h5>
                                        <p className="text-sm text-gray-500 mb-2">Use these apps to buy SOL, then visit <span className="text-white font-semibold">trustfun.xyz</span> using their inbuilt browser to create or trade:</p>
                                        <div className="flex gap-2">
                                            <a href="https://trustwallet.com/download" target="_blank" rel="noopener noreferrer"
                                                className="bg-white/5 hover:bg-white/10 border border-white/10 hover:border-yellow-500/30 rounded-lg px-3 py-1.5 text-xs text-gray-300 hover:text-yellow-400 transition-colors flex items-center gap-2 group">
                                                <span>Trust Wallet</span>
                                            </a>
                                            <a href="https://jup.ag/mobile" target="_blank" rel="noopener noreferrer"
                                                className="bg-white/5 hover:bg-white/10 border border-white/10 hover:border-yellow-500/30 rounded-lg px-3 py-1.5 text-xs text-gray-300 hover:text-yellow-400 transition-colors flex items-center gap-2 group">
                                                <span>Jupiter</span>
                                            </a>
                                            <a href="https://www.solflare.com/download/" target="_blank" rel="noopener noreferrer"
                                                className="bg-white/5 hover:bg-white/10 border border-white/10 hover:border-yellow-500/30 rounded-lg px-3 py-1.5 text-xs text-gray-300 hover:text-yellow-400 transition-colors flex items-center gap-2 group">
                                                <span>Solflare</span>
                                            </a>
                                        </div>
                                        <p className="text-[11px] text-gray-500 mt-2.5 leading-relaxed bg-white/5 p-2 rounded-lg border border-white/5">
                                            <span className="text-yellow-500 font-medium">💡 Note:</span> You can buy Solana through <span className="text-gray-300 font-medium">UPI</span> inside Solflare/Jupiter. For first time buyers, you have to go through a KYC providing <span className="text-gray-300 font-medium">PAN</span>.
                                        </p>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </motion.div>
                </motion.div>
            )}
        </AnimatePresence>
    );
}
