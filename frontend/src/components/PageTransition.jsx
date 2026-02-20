"use client";

import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { usePathname } from 'next/navigation';

// Page transition variants
const pageVariants = {
  initial: {
    opacity: 0,
    y: 20,
    scale: 0.98,
    filter: 'blur(10px)'
  },
  in: {
    opacity: 1,
    y: 0,
    scale: 1,
    filter: 'blur(0px)'
  },
  out: {
    opacity: 0,
    y: -20,
    scale: 1.02,
    filter: 'blur(10px)'
  }
};

const pageTransition = {
  type: 'tween',
  ease: [0.25, 0.46, 0.45, 0.94], // Custom easing curve
  duration: 0.4
};

// Special transitions for specific pages
const getPageTransition = (pathname) => {
  // Landing page to explorer (special transition) - also applies to home page
  if (pathname === '/explorer' || pathname === '/') {
    return {
      initial: { opacity: 0, scale: 0.9, y: 50 },
      in: { opacity: 1, scale: 1, y: 0 },
      out: { opacity: 0, scale: 1.1, y: -50 },
      transition: { type: 'spring', stiffness: 300, damping: 30, duration: 0.6 }
    };
  }

  // Trade page (slide from right)
  if (pathname.startsWith('/trade/')) {
    return {
      initial: { opacity: 0, x: 100, scale: 0.95 },
      in: { opacity: 1, x: 0, scale: 1 },
      out: { opacity: 0, x: -100, scale: 1.05 },
      transition: { type: 'tween', ease: 'easeInOut', duration: 0.3 }
    };
  }

  // Launch token page (slide from bottom)
  if (pathname === '/launch-token') {
    return {
      initial: { opacity: 0, y: 100, scale: 0.9 },
      in: { opacity: 1, y: 0, scale: 1 },
      out: { opacity: 0, y: -100, scale: 1.1 },
      transition: { type: 'spring', stiffness: 260, damping: 20, duration: 0.5 }
    };
  }

  // Pulse page (fade with scale)
  if (pathname === '/advanced') {
    return {
      initial: { opacity: 0, scale: 0.8, rotateY: 15 },
      in: { opacity: 1, scale: 1, rotateY: 0 },
      out: { opacity: 0, scale: 1.2, rotateY: -15 },
      transition: { type: 'tween', ease: 'easeOut', duration: 0.4 }
    };
  }

  // User dashboard (slide from left)
  if (pathname === '/user-dashboard') {
    return {
      initial: { opacity: 0, x: -100, scale: 0.95 },
      in: { opacity: 1, x: 0, scale: 1 },
      out: { opacity: 0, x: 100, scale: 1.05 },
      transition: { type: 'tween', ease: 'easeInOut', duration: 0.3 }
    };
  }

  // Rankings page (staggered reveal)
  if (pathname === '/rankings') {
    return {
      initial: { opacity: 0, y: 30, scale: 0.95 },
      in: { opacity: 1, y: 0, scale: 1 },
      out: { opacity: 0, y: -30, scale: 1.05 },
      transition: { type: 'spring', stiffness: 300, damping: 25, duration: 0.5 }
    };
  }

  // Game page (subtle fade + slide)
  if (pathname.startsWith('/game/')) {
    return {
      initial: { opacity: 0, y: 12, scale: 1 },
      in: { opacity: 1, y: 0, scale: 1 },
      out: { opacity: 0, y: -12, scale: 1 },
      transition: { type: 'tween', ease: [0.25, 0.46, 0.45, 0.94], duration: 0.28 }
    };
  }

  // Default transition
  return {
    initial: pageVariants.initial,
    in: pageVariants.in,
    out: pageVariants.out,
    transition: pageTransition
  };
};

// Loading overlay removed per request

// Main PageTransition component
export default function PageTransition({ children }) {
  const pathname = usePathname();
  const transition = getPageTransition(pathname);

  return (
    <>
      <motion.div
        key={pathname}
        initial={transition.initial}
        animate={transition.in}
        exit={transition.out}
        transition={transition.transition}
        className="w-full h-full"
        style={{
          transformOrigin: 'center center',
          perspective: '1000px',
          pointerEvents: 'auto'
        }}
      >
        {children}
      </motion.div>
    </>
  );
}

// HOC for wrapping pages with transitions
export function withPageTransition(Component) {
  return function WrappedComponent(props) {
    return (
      <PageTransition>
        <Component {...props} />
      </PageTransition>
    );
  };
}

// Hook for page transition state
export function usePageTransition() {
  const [isTransitioning, setIsTransitioning] = useState(false);
  const pathname = usePathname();

  useEffect(() => {
    setIsTransitioning(true);
    const timer = setTimeout(() => setIsTransitioning(false), 400);
    return () => clearTimeout(timer);
  }, [pathname]);

  return isTransitioning;
}
