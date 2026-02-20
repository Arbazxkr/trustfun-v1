
"use client";

import React, { useEffect, useRef } from 'react';
import { Users, Gift, TrendingUp, Zap, Shield, Star, Award, Coins } from 'lucide-react';

const Fees = () => {
  return (
    <div className="min-h-screen w-full font-inter relative bg-[#0f0f0f]">
      {/* Background Gradients - Removed yellow accents */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
      </div>

      <div className="relative z-10 w-full flex items-center justify-center py-16 px-4 sm:px-6">
        <div className="w-full max-w-5xl mx-auto">
          {/* Header Section */}
          <div className="text-center mb-16">
            <h1 className="text-5xl sm:text-6xl font-extrabold mb-6 tracking-tight">
              <span className="bg-gradient-to-r from-yellow-200 via-orange-300 to-yellow-500 bg-clip-text text-transparent drop-shadow-sm">
                Fee Structure
              </span>
            </h1>
            <p className="text-xl text-gray-400 max-w-2xl mx-auto font-light leading-relaxed">
              Transparent, simple, and rewarding. Designed to fuel the ecosystem and reward creators.
            </p>
          </div>

          {/* Main Fee Card */}
          <div className="relative group mb-12">
            <div className="absolute -inset-0.5 bg-gradient-to-r from-yellow-500/20 to-orange-500/20 rounded-3xl blur opacity-75"></div>
            <div className="relative bg-zinc-900/40 backdrop-blur-xl border border-white/10 rounded-3xl p-10 shadow-2xl overflow-hidden">
              {/* Yellow Diamonds Background */}
              <div
                className="absolute inset-0 opacity-100 pointer-events-none overflow-hidden"
                style={{
                  backgroundImage: 'url(/diamonds-bg-yellow.svg)',
                  backgroundSize: '400px',
                  backgroundPosition: 'center',
                  backgroundRepeat: 'repeat',
                }}
              />

              {/* Content */}
              <div className="relative z-10">
                <div className="text-center mb-10">
                  <div className="inline-flex items-center justify-center w-20 h-20 bg-gradient-to-br from-yellow-400/20 to-orange-500/20 rounded-2xl mb-6 ring-1 ring-yellow-500/30">
                    <Zap className="w-10 h-10 text-yellow-400" />
                  </div>
                  <h2 className="text-4xl font-bold text-white mb-2">Total Fee: <span className="text-yellow-400">1.05%</span></h2>
                  <p className="text-gray-400">Consistent low fees across all phases.</p>
                </div>

                {/* Fee Breakdown Grid */}
                <div className="grid md:grid-cols-3 gap-6">
                  {/* Creator Rewards */}
                  <div className="bg-black/40 backdrop-blur-sm border border-yellow-500/20 rounded-2xl p-6 text-center group/card hover:bg-yellow-500/5 transition-all duration-300">
                    <div className="inline-flex items-center justify-center w-12 h-12 bg-yellow-500/10 rounded-full mb-4 group-hover/card:scale-110 transition-transform ring-1 ring-yellow-500/30">
                      <Star className="w-6 h-6 text-yellow-400" />
                    </div>
                    <h3 className="text-lg font-bold text-yellow-100 mb-1">Creator Rewards</h3>
                    <div className="text-3xl font-bold text-yellow-400 mb-2">0.55%</div>
                    <p className="text-gray-500 text-xs">Total Creator Fee</p>
                  </div>

                  {/* Platform Fees */}
                  <div className="bg-black/40 backdrop-blur-sm border border-orange-500/20 rounded-2xl p-6 text-center group/card hover:bg-orange-500/5 transition-all duration-300">
                    <div className="inline-flex items-center justify-center w-12 h-12 bg-orange-500/10 rounded-full mb-4 group-hover/card:scale-110 transition-transform ring-1 ring-orange-500/30">
                      <Shield className="w-6 h-6 text-orange-400" />
                    </div>
                    <h3 className="text-lg font-bold text-orange-100 mb-1">Platform Fees</h3>
                    <div className="text-3xl font-bold text-orange-400 mb-2">0.33%</div>
                    <p className="text-gray-500 text-xs">Total Platform Fee</p>
                  </div>

                  {/* Raydium Fee */}
                  <div className="bg-black/40 backdrop-blur-sm border border-zinc-700/30 rounded-2xl p-6 text-center group/card hover:bg-zinc-700/10 transition-all duration-300">
                    <div className="inline-flex items-center justify-center w-12 h-12 bg-zinc-800 rounded-full mb-4 group-hover/card:scale-110 transition-transform ring-1 ring-white/10">
                      <TrendingUp className="w-6 h-6 text-zinc-300" />
                    </div>
                    <h3 className="text-lg font-bold text-zinc-300 mb-1">Raydium Fee</h3>
                    <div className="text-3xl font-bold text-white mb-2">0.12%</div>
                    <p className="text-gray-500 text-xs mt-3">Protocol Fee</p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Fee Phases Explanation */}
          <div className="mb-12">
            <h2 className="text-3xl font-bold text-white mb-8 text-center">Two-Phase Fee Structure</h2>
            <div className="grid md:grid-cols-2 gap-8">
              {/* Launchpad Phase */}
              <div className="relative overflow-hidden group">
                <div className="bg-zinc-900/60 backdrop-blur-md border border-white/10 rounded-3xl p-8 h-full">
                  <div className="flex items-center mb-6">
                    <div className="w-12 h-12 bg-yellow-500/10 rounded-xl flex items-center justify-center mr-4 ring-1 ring-yellow-500/30">
                      <Zap className="w-6 h-6 text-yellow-400" />
                    </div>
                    <div>
                      <h3 className="text-xl font-bold text-white">Phase 1: Launchpad</h3>
                      <p className="text-xs text-yellow-500/70 uppercase tracking-wider font-semibold">Bonding Curve</p>
                    </div>
                  </div>
                  <div className="space-y-4">
                    <div className="flex justify-between items-center py-2 border-b border-white/5">
                      <span className="text-gray-400">Platform Fee</span>
                      <span className="text-orange-400 font-mono font-bold">1.0%</span>
                    </div>
                    <div className="flex justify-between items-center py-2 border-b border-white/5">
                      <span className="text-gray-400">Creator Fee</span>
                      <span className="text-yellow-400 font-mono font-bold">0.05%</span>
                    </div>
                    <div className="flex justify-between items-center py-2 border-b border-white/5">
                      <span className="text-gray-400">Raydium Fee</span>
                      <span className="text-zinc-500 font-mono font-bold">0.25%</span>
                    </div>
                    <div className="flex justify-between items-center pt-2">
                      <span className="text-white font-semibold">Total</span>
                      <span className="text-white font-mono font-bold bg-white/10 px-2 py-0.5 rounded">1.30%</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* CPMM Phase */}
              <div className="relative overflow-hidden group">
                <div className="bg-zinc-900/60 backdrop-blur-md border border-white/10 rounded-3xl p-8 h-full">
                  <div className="flex items-center mb-6">
                    <div className="w-12 h-12 bg-orange-500/10 rounded-xl flex items-center justify-center mr-4 ring-1 ring-orange-500/30">
                      <TrendingUp className="w-6 h-6 text-orange-400" />
                    </div>
                    <div>
                      <h3 className="text-xl font-bold text-white">Phase 2: CPMM Pool</h3>
                      <p className="text-xs text-orange-500/70 uppercase tracking-wider font-semibold">Post-Graduation</p>
                    </div>
                  </div>
                  <div className="space-y-4">
                    <div className="flex justify-between items-center py-2 border-b border-white/5">
                      <span className="text-gray-400">Creator Share</span>
                      <span className="text-yellow-400 font-mono font-bold">0.55%</span>
                    </div>
                    <div className="flex justify-between items-center py-2 border-b border-white/5">
                      <span className="text-gray-400">Platform Share</span>
                      <span className="text-orange-400 font-mono font-bold">0.33%</span>
                    </div>
                    <div className="flex justify-between items-center py-2 border-b border-white/5">
                      <span className="text-gray-400">Raydium Protocol</span>
                      <span className="text-zinc-500 font-mono font-bold">0.12%</span>
                    </div>
                    <div className="flex justify-between items-center pt-2">
                      <span className="text-white font-semibold">Total</span>
                      <span className="text-white font-mono font-bold bg-white/10 px-2 py-0.5 rounded">1.00%</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Benefits Grid */}
          <div className="grid lg:grid-cols-2 gap-8 mb-8">
            {/* Creator Benefits */}
            <div className="bg-zinc-900/40 backdrop-blur-md border border-yellow-500/10 rounded-3xl p-8 hover:border-yellow-500/30 transition-colors">
              <div className="flex items-center mb-6">
                <div className="w-12 h-12 bg-gradient-to-br from-yellow-400 to-orange-500 rounded-xl flex items-center justify-center mr-4 shadow-lg shadow-orange-500/20">
                  <Gift className="w-6 h-6 text-black" />
                </div>
                <h3 className="text-2xl font-bold text-white">Creator Benefits</h3>
              </div>
              <ul className="space-y-4">
                {[
                  { text: "Earn 0.05% fee during Launchpad Phase", highlight: "0.05%" },
                  { text: "Earn 0.55% share after graduation (Post-Bond)", highlight: "0.55%" },
                  { text: "Receive 50% of the LP tokens", highlight: "50%" },
                  { text: "Automatic distribution to your wallet", highlight: "Automatic" }
                ].map((item, i) => (
                  <li key={i} className="flex items-start">
                    <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-yellow-500/20 text-yellow-500 mr-3 mt-0.5">
                      <svg className="w-3 h-3 fill-current" viewBox="0 0 20 20"><path d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" /></svg>
                    </span>
                    <span className="text-gray-300">
                      {item.text.split(item.highlight).map((part, idx) => (
                        <React.Fragment key={idx}>
                          {part}
                          {idx < item.text.split(item.highlight).length - 1 && (
                            <span className="text-yellow-400 font-semibold">{item.highlight}</span>
                          )}
                        </React.Fragment>
                      ))}
                    </span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Platform Revenue */}
            <div className="bg-zinc-900/40 backdrop-blur-md border border-orange-500/10 rounded-3xl p-8 hover:border-orange-500/30 transition-colors">
              <div className="flex items-center mb-6">
                <div className="w-12 h-12 bg-gradient-to-br from-orange-400 to-red-500 rounded-xl flex items-center justify-center mr-4 shadow-lg shadow-orange-500/20">
                  <Coins className="w-6 h-6 text-white" />
                </div>
                <h3 className="text-2xl font-bold text-white">Platform Sustainability</h3>
              </div>
              <ul className="space-y-4">
                {[
                  { text: "1.0% platform fee during Launchpad Phase", highlight: "1.0%" },
                  { text: "0.33% platform share after graduation", highlight: "0.33%" },
                  { text: "Balanced model for long-term growth", highlight: "Balanced" },
                  { text: "High rewards for creators", highlight: "rewards" }
                ].map((item, i) => (
                  <li key={i} className="flex items-start">
                    <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-orange-500/20 text-orange-500 mr-3 mt-0.5">
                      <svg className="w-3 h-3 fill-current" viewBox="0 0 20 20"><path d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" /></svg>
                    </span>
                    <span className="text-gray-300">
                      {item.text.split(item.highlight).map((part, idx) => (
                        <React.Fragment key={idx}>
                          {part}
                          {idx < item.text.split(item.highlight).length - 1 && (
                            <span className="text-orange-400 font-semibold">{item.highlight}</span>
                          )}
                        </React.Fragment>
                      ))}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

        </div>
      </div>
    </div>
  );
};

export default Fees;