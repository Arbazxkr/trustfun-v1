import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { Users, Gift, TrendingUp, Zap, Shield, Star, ArrowRight } from 'lucide-react';

// L3 Theme Background
function FeesBackground() {
  return (
    <div className="fixed inset-0 z-0 pointer-events-none bg-black" aria-hidden="true" />
  );
}

const Fees = () => {
  return (
    <div className="min-h-screen w-full font-inter relative">
      <FeesBackground />
      <div className="absolute inset-0 top-0 h-[500px] bg-gradient-to-r from-yellow-500/10 via-amber-500/10 to-transparent blur-[100px] pointer-events-none" />
      <div className="relative z-10 w-full flex items-center justify-center py-8 sm:py-12 px-4 sm:px-6">
        <div className="w-full max-w-4xl mx-auto">
          {/* Header Section */}
          <div className="text-center mb-12">
            <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-yellow-300 via-amber-200 to-yellow-500 mb-4">
              Fee Structure
            </h1>
            <p className="text-lg sm:text-xl text-gray-300 max-w-2xl mx-auto">
              Transparent, simple, and rewarding. Our fee structure is designed to benefit everyone in the ecosystem.
            </p>
          </div>

          {/* Main Fee Card */}
          <div className="bg-[#0a0a0a] border border-white/10 rounded-3xl p-8 mb-8 shadow-2xl border-white/10">
            <div className="text-center mb-8">
              <div className="inline-flex items-center justify-center w-16 h-16 bg-white/5 border border-white/10 rounded-full mb-4">
                <Zap className="w-8 h-8 text-[#EAB308]" />
              </div>
              <h2 className="text-2xl sm:text-3xl font-bold text-white mb-2">Total Fee: 1%</h2>
              <p className="text-gray-400">Per transaction on bonding curve</p>
            </div>

            {/* Fee Breakdown Grid */}
            <div className="grid md:grid-cols-3 gap-6 mb-8">
              {/* Creator Rewards */}
              <div className="bg-[#0a0a0a] border border-white/10 rounded-2xl p-6 text-center group hover:bg-white/5 transition-all duration-300">
                <div className="inline-flex items-center justify-center w-12 h-12 bg-white/5 border border-white/10 rounded-full mb-4 group-hover:scale-110 transition-transform">
                  <Star className="w-6 h-6 text-[#EAB308]" />
                </div>
                <h3 className="text-xl font-bold text-[#EAB308] mb-2">Creator Rewards</h3>
                <div className="text-3xl font-bold text-white mb-2">0.5%</div>
                <p className="text-gray-300 text-sm">Direct to token creators for building communities</p>
              </div>

              {/* Referral Rewards */}
              <div className="bg-[#0a0a0a] border border-white/10 rounded-2xl p-6 text-center group hover:bg-white/5 transition-all duration-300">
                <div className="inline-flex items-center justify-center w-12 h-12 bg-white/5 border border-white/10 rounded-full mb-4 group-hover:scale-110 transition-transform">
                  <Gift className="w-6 h-6 text-white" />
                </div>
                <h3 className="text-xl font-bold text-white mb-2">Referral Rewards</h3>
                <div className="text-3xl font-bold text-white mb-2">Portal</div>
                <p className="text-gray-300 text-sm">Dashboard referral portal for rewards</p>
              </div>

              {/* Platform Fee */}
              <div className="bg-[#0a0a0a] border border-white/10 rounded-2xl p-6 text-center group hover:bg-white/5 transition-all duration-300">
                <div className="inline-flex items-center justify-center w-12 h-12 bg-white/5 border border-white/10 rounded-full mb-4 group-hover:scale-110 transition-transform">
                  <Shield className="w-6 h-6 text-white" />
                </div>
                <h3 className="text-xl font-bold text-gray-300 mb-2">Platform Fee</h3>
                <div className="text-3xl font-bold text-white mb-2">0.5%</div>
                <p className="text-gray-300 text-sm">For development, security & ecosystem growth (includes referral rewards)</p>
              </div>
            </div>
          </div>

          {/* Features Grid */}
          <div className="grid lg:grid-cols-2 gap-8">
            {/* Creator Benefits */}
            <div className="bg-[#0a0a0a] border border-white/10 rounded-2xl p-6 shadow-xl">
              <div className="flex items-center mb-6">
                <div className="w-12 h-12 bg-white/5 border border-white/10 rounded-xl flex items-center justify-center mr-4">
                  <Users className="w-6 h-6 text-[#EAB308]" />
                </div>
                <h3 className="text-xl font-bold text-white">Creator Benefits</h3>
              </div>
              <ul className="space-y-3">
                <li className="flex items-start">
                  <div className="w-2 h-2 bg-[#EAB308] rounded-full mt-2 mr-3 flex-shrink-0"></div>
                  <span className="text-text-main">Earn <span className="text-[#EAB308] font-semibold">0.5%</span> of every bonding curve trade</span>
                </li>
                <li className="flex items-start">
                  <div className="w-2 h-2 bg-[#EAB308] rounded-full mt-2 mr-3 flex-shrink-0"></div>
                  <span className="text-text-main">Automatic distribution to your wallet</span>
                </li>
                <li className="flex items-start">
                  <div className="w-2 h-2 bg-[#EAB308] rounded-full mt-2 mr-3 flex-shrink-0"></div>
                  <span className="text-text-main">Real-time earnings as your token gains popularity</span>
                </li>
                <li className="flex items-start">
                  <div className="w-2 h-2 bg-[#EAB308] rounded-full mt-2 mr-3 flex-shrink-0"></div>
                  <span className="text-text-main">No withdrawal limits - earn as you build</span>
                </li>
              </ul>
            </div>

            {/* Referral System */}
            <div className="bg-[#0a0a0a] border border-white/10 rounded-2xl p-6 shadow-xl">
              <div className="flex items-center mb-6">
                <div className="w-12 h-12 bg-white/5 border border-white/10 rounded-xl flex items-center justify-center mr-4">
                  <TrendingUp className="w-6 h-6 text-[#EAB308]" />
                </div>
                <h3 className="text-xl font-bold text-white">Referral System</h3>
              </div>
              <ul className="space-y-3">
                <li className="flex items-start">
                  <div className="w-2 h-2 bg-[#EAB308] rounded-full mt-2 mr-3 flex-shrink-0"></div>
                  <span className="text-text-main">Earn rewards through <span className="text-white font-semibold">referral portal</span> in your dashboard</span>
                </li>
                <li className="flex items-start">
                  <div className="w-2 h-2 bg-[#EAB308] rounded-full mt-2 mr-3 flex-shrink-0"></div>
                  <span className="text-text-main">Lifetime rewards from all future trades</span>
                </li>
                <li className="flex items-start">
                  <div className="w-2 h-2 bg-[#EAB308] rounded-full mt-2 mr-3 flex-shrink-0"></div>
                  <span className="text-text-main">No limits on referrals</span>
                </li>
                <li className="flex items-start">
                  <div className="w-2 h-2 bg-[#EAB308] rounded-full mt-2 mr-3 flex-shrink-0"></div>
                  <span className="text-text-main">Automatic distribution to your wallet</span>
                </li>
              </ul>
            </div>
          </div>

          {/* Raydium Graduation Section */}
          <div className="mt-8 bg-[#0a0a0a] border border-white/10 rounded-2xl p-6 shadow-xl">
            <div className="flex items-center mb-6">
              <div className="w-12 h-12 bg-white/5 border border-white/10 rounded-xl flex items-center justify-center mr-4">
                <ArrowRight className="w-6 h-6 text-white" />
              </div>
              <h3 className="text-xl font-bold text-white">Raydium Graduation</h3>
            </div>
            <p className="text-text-main mb-4">
              When tokens successfully complete their bonding curve journey, they automatically graduate to Raydium for continued trading.
            </p>
            <div className="bg-[#0a0a0a] border border-white/10 rounded-xl p-4">
              <p className="text-gray-300 text-sm font-medium">
                <span className="text-white">Graduation is </span>
                <span className="font-bold">fully automatic and algorithmic</span>
                <span className="text-white"> - ensuring a fair and transparent process.</span>
              </p>
            </div>
          </div>

          {/* Why This Structure */}
          <div className="mt-8 bg-[#0a0a0a] border border-white/10 rounded-2xl p-6 shadow-xl">
            <h3 className="text-xl font-bold text-white mb-6 text-center">Why This Fee Structure?</h3>
            <div className="grid md:grid-cols-2 gap-4">
              <div className="flex items-center">
                <div className="w-3 h-3 bg-[#EAB308] rounded-full mr-3"></div>
                <span className="text-text-main">Simple & Transparent</span>
              </div>
              <div className="flex items-center">
                <div className="w-3 h-3 bg-[#EAB308] rounded-full mr-3"></div>
                <span className="text-text-main">Enhanced Creator Rewards</span>
              </div>
              <div className="flex items-center">
                <div className="w-3 h-3 bg-[#EAB308] rounded-full mr-3"></div>
                <span className="text-text-main">Built-in Referral System</span>
              </div>
              <div className="flex items-center">
                <div className="w-3 h-3 bg-[#EAB308] rounded-full mr-3"></div>
                <span className="text-text-main">Platform Sustainability</span>
              </div>
              <div className="flex items-center">
                <div className="w-3 h-3 bg-[#EAB308] rounded-full mr-3"></div>
                <span className="text-text-main">No Hidden Fees</span>
              </div>
              <div className="flex items-center">
                <div className="w-3 h-3 bg-[#EAB308] rounded-full mr-3"></div>
                <span className="text-gray-300">No Time-Based Penalties</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Fees; 