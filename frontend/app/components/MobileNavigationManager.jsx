"use client";

import { useEffect, useState, useRef } from 'react';
import { usePathname } from 'next/navigation';
import dynamic from 'next/dynamic';

const BottomBar = dynamic(() => import('./BottomBarClient'), { ssr: false });

export default function MobileNavigationManager() {
  const pathname = usePathname();
  const [scrollDirection, setScrollDirection] = useState('down'); // 'up' or 'down'
  const [lastScrollY, setLastScrollY] = useState(0);
  const [isVisible, setIsVisible] = useState(false);
  const [hasAnimated, setHasAnimated] = useState(false);
  const [isFromLanding, setIsFromLanding] = useState(false);
  const scrollTimeoutRef = useRef(null);

  // Handle scroll direction detection
  useEffect(() => {
    const handleScroll = () => {
      const currentScrollY = window.scrollY;

      // Determine scroll direction
      if (currentScrollY > lastScrollY) {
        setScrollDirection('down');
      } else if (currentScrollY < lastScrollY) {
        setScrollDirection('up');
      }

      setLastScrollY(currentScrollY);

      // Clear existing timeout
      if (scrollTimeoutRef.current) {
        clearTimeout(scrollTimeoutRef.current);
      }

      // Set a timeout to reset direction after scrolling stops
      scrollTimeoutRef.current = setTimeout(() => {
        setScrollDirection('down'); // Default to showing bottom bar
      }, 1500);
    };

    window.addEventListener('scroll', handleScroll, { passive: true });

    return () => {
      window.removeEventListener('scroll', handleScroll);
      if (scrollTimeoutRef.current) {
        clearTimeout(scrollTimeoutRef.current);
      }
    };
  }, [lastScrollY]);

  // Handle visibility logic (same as original BottomBar)
  useEffect(() => {
    const isExplorerOrHome = pathname === '/explorer' || pathname === '/';

    if (isExplorerOrHome && !hasAnimated) {
      const cameFromLanding = typeof window !== 'undefined' ? sessionStorage.getItem('cameFromLanding') : null;
      if (cameFromLanding === 'true') {
        const timer = setTimeout(() => {
          setIsVisible(true);
          setHasAnimated(true);
          setIsFromLanding(true);
          try { sessionStorage.removeItem('cameFromLanding'); } catch { }
        }, 200);
        return () => clearTimeout(timer);
      } else {
        setIsVisible(true);
        setHasAnimated(true);
        setIsFromLanding(false);
      }
    } else if (!isExplorerOrHome) {
      // Show on all other pages (not home/explorer)
      setIsVisible(true);
      setHasAnimated(true);
      setIsFromLanding(false);
    }
  }, [pathname, hasAnimated]);

  // Don't render anything if not visible
  if (!isVisible) return null;

  // Don't render on desktop
  if (typeof window !== 'undefined' && window.innerWidth >= 768) return null;

  // Always show bottom bar on mobile - footer removed
  return (
    <>
      {/* Bottom Bar - slides down on scroll */}
      <div
        className={`fixed bottom-0 left-0 right-0 z-[2147483000] transition-transform duration-300 ease-in-out ${scrollDirection === 'down' && lastScrollY > 50 ? 'translate-y-full' : 'translate-y-0'
          }`}
      >
        <BottomBar />
      </div>
    </>
  );
}
