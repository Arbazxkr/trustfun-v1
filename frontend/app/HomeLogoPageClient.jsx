"use client";
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';

// Import the logo GIF
const logoGif = '/logo.gif';

// HomeLogoPage component that auto-navigates to explorer
export default function HomeLogoPageClient() {
  const router = useRouter();
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const timer = setTimeout(() => {
      try { sessionStorage.setItem('cameFromLanding', 'true'); } catch { }
      router.replace('/explorer');
    }, 3500);

    // Animate progress bar
    const progressInterval = setInterval(() => {
      setProgress(prev => {
        if (prev >= 100) {
          clearInterval(progressInterval);
          return 100;
        }
        return prev + 2;
      });
    }, 70);

    return () => {
      clearTimeout(timer);
      clearInterval(progressInterval);
    };
  }, [router]);

  return (
    <div className="min-h-screen w-full relative overflow-hidden bg-[#0f0f0f] font-inter">
      {/* Floating Gold Particles */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        {Array.from({ length: 30 }).map((_, i) => (
          <div
            key={i}
            className="absolute w-1 h-1 bg-[#EAB308] rounded-full opacity-60 animate-pulse"
            style={{
              left: `${Math.random() * 100}%`,
              top: `${Math.random() * 100}%`,
              animationDelay: `${Math.random() * 2}s`,
              animationDuration: `${3 + Math.random() * 2}s`
            }}
          />
        ))}
      </div>

      {/* Main Content */}
      <div className="relative z-10 min-h-screen flex flex-col items-center justify-center px-4">
        {/* Logo Container */}
        <div className="relative mb-8">
          <div className="w-24 h-24 bg-[#0a0a0a] border border-white/10 rounded-2xl flex items-center justify-center shadow-2xl">
            <img
              src="/Trustfunxyz.PNG"
              alt="Trustfun Logo"
              className="w-16 h-16 object-contain"
            />
          </div>
        </div>

        {/* Brand Name */}
        <div className="text-center mb-8">
          <h1 className="text-5xl md:text-7xl font-bold tracking-wide font-orbitron mb-4">
            <span className="text-white">TRUST</span>
            <span className="text-[#EAB308] font-medium">FUN</span>
          </h1>
          <p className="text-sm md:text-base text-gray-500 font-bold tracking-[0.2em] font-sans uppercase">
            The Future of Token Trading on Solana
          </p>
        </div>

        {/* Loading Progress Bar */}
        <div className="w-96 max-w-full px-4 mb-16">
          <div className="text-center mb-2">
            <span className="text-xs text-[#EAB308] font-mono tracking-widest uppercase">
              Loading Experience... {progress}%
            </span>
          </div>
          <div className="w-full h-1 bg-gray-900 rounded-full overflow-hidden">
            <div
              className="h-full bg-[#EAB308] transition-all duration-300 ease-out"
              style={{ width: `${progress}%` }}
            ></div>
          </div>
        </div>

        {/* Feature Highlights */}
        <div className="flex flex-wrap justify-center gap-4 mb-20">
          {[
            { icon: '🚀', text: 'LAUNCH TOKENS' },
            { icon: '📈', text: 'LIVE TRADING' },
            { icon: '🛡️', text: 'SECURE PLATFORM' },
            { icon: '💎', text: 'PREMIUM FEATURES' }
          ].map((feature, index) => (
            <div
              key={index}
              className="flex items-center gap-3 px-6 py-3 rounded bg-[#0a0a0a] border border-white/10 hover:border-[#EAB308]/30 transition-colors cursor-default"
            >
              <span className="text-lg">{feature.icon}</span>
              <span className="text-xs text-gray-400 font-bold tracking-wider">{feature.text}</span>
            </div>
          ))}
        </div>

        {/* Footer Text */}
        <div className="absolute bottom-10 text-center animate-fade-in text-gray-600 text-[10px] font-bold tracking-[0.2em] uppercase">
          Powered by Solana • Built for the Future
        </div>
      </div>
    </div>
  );
}
