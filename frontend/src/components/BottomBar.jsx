import React, { useState, useEffect } from 'react';
import { usePathname } from 'next/navigation';
import Link from 'next/link';
import { Home, Plus, Wallet } from 'lucide-react';

export default function BottomBar() {
  const pathname = usePathname();
  const [isVisible, setIsVisible] = useState(false);
  const [hasAnimated, setHasAnimated] = useState(false);
  const [isFromLanding, setIsFromLanding] = useState(false);

  useEffect(() => {
    // Check if we're coming from landing page to explorer
    if (pathname === '/explorer' && !hasAnimated) {
      // Check if user came from landing page by looking at session storage
      const cameFromLanding = sessionStorage.getItem('cameFromLanding');

      if (cameFromLanding === 'true') {
        // Animated transition from landing page
        const timer = setTimeout(() => {
          setIsVisible(true);
          setHasAnimated(true);
          setIsFromLanding(true);
        }, 200); // Slightly longer delay for smoother transition

        return () => clearTimeout(timer);
      } else {
        // Direct navigation to explorer, show immediately
        setIsVisible(true);
        setHasAnimated(true);
        setIsFromLanding(false);
      }
    } else if (pathname !== '/') {
      // For other pages, show immediately without animation
      setIsVisible(true);
      setHasAnimated(true);
      setIsFromLanding(false);
    } else {
      // On landing page, hide the bar and mark that we're on landing
      setIsVisible(false);
      sessionStorage.setItem('cameFromLanding', 'true');
    }
  }, [pathname, hasAnimated]);

  return (
    <nav className={`fixed bottom-0 left-0 right-0 bg-black/90 backdrop-blur-md border-t border-gray-800 flex justify-around py-4 md:hidden z-[2147483000] h-20 bottom-bar pb-[env(safe-area-inset-bottom)] ${isVisible
      ? (isFromLanding ? 'animate-bottom-bar-slide-in' : 'translate-y-0 opacity-100')
      : 'translate-y-full opacity-0'
      }`}>
      <Link
        href="/explorer"
        className={`flex flex-col items-center gap-1 transition ${pathname === '/explorer' ? 'text-cyan-400' : 'text-gray-400 hover:text-cyan-400'
          }`}
        prefetch
      >
        <Home size={18} />
        <span className="text-xs">Home</span>
      </Link>
      <Link
        href="/launch-token"
        className={`flex flex-col items-center gap-1 transition ${pathname === '/launch-token' ? 'text-cyan-400' : 'text-gray-400 hover:text-cyan-400'
          }`}
        prefetch
      >
        <Plus size={18} />
        <span className="text-xs">Create</span>
      </Link>
      <Link
        href="/profile"
        className={`flex flex-col items-center gap-1 transition ${pathname === '/profile' ? 'text-cyan-400' : 'text-gray-400 hover:text-cyan-400'
          }`}
        prefetch
      >
        <Wallet size={18} />
        <span className="text-xs">Profile</span>
      </Link>
    </nav>
  );
} 