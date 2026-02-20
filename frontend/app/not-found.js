import React from 'react';
import Link from 'next/link';
import dynamic from 'next/dynamic';

// Dynamically import the AnimatedRobotR1 component since it might use browser APIs
const AnimatedRobotR1 = dynamic(() => import('../src/components/AnimatedRobotR1.jsx'), {
  ssr: false,
  loading: () => <div className="w-[300px] md:w-[360px] h-[300px] md:h-[360px] bg-gray-800 rounded-lg animate-pulse"></div>
});



const raydiumLogo = '/raydiumlogo.svg';
const trustLogo = '/Trustfunxyz.PNG';

export default function NotFound() {
  return (
    <div className="relative min-h-[calc(100vh-64px)] bg-[#0f0f0f]">
      {/* Foreground content */}
      <div className="relative z-10 flex flex-col items-center justify-center pt-8">
        <div className="w-full max-w-5xl h-[320px] md:h-[380px]">
          <div className="w-full h-full flex items-center justify-center">
            <div className="w-[300px] md:w-[360px]">
              <AnimatedRobotR1 />
            </div>
          </div>
        </div>
        {/* Brand lockup: Solana x Trustfun (ensure both visible) */}
        <div className="mt-1 flex items-center justify-center gap-3 md:gap-4">
          <img src={raydiumLogo} alt="Raydium" className="h-6 md:h-8 drop-shadow" />
          <span className="text-white/80 text-base md:text-lg font-bold">x</span>
          <img src={trustLogo} alt="Trustfun" className="h-10 md:h-12 drop-shadow" />
        </div>
        <h1 className="mt-3 text-3xl md:text-4xl font-extrabold text-white">404 — Page not found</h1>
        <p className="mt-1 text-gray-300 text-sm md:text-base">Looks like we drifted off the route.</p>
        <div className="mt-4 flex gap-3">
          <Link href="/" className="px-6 py-2.5 rounded-xl font-bold bg-white/5 border border-white/10 text-zinc-300 hover:text-white hover:bg-white/10 hover:border-white/20 transition-all text-sm">
            Go Home
          </Link>
          <Link href="/explorer" className="px-6 py-2.5 rounded-xl font-bold bg-yellow-500 hover:bg-yellow-400 text-black shadow-lg shadow-yellow-500/20 hover:scale-105 transition-all text-sm">
            Explore Tokens
          </Link>
        </div>
      </div>
    </div>
  );
}
