"use client";

import { usePathname } from 'next/navigation';
import dynamic from 'next/dynamic';

const HeaderClient = dynamic(() => import('./HeaderClient.jsx'), { ssr: false });

export default function GlobalHeader() {
  const pathname = usePathname();
  const isLandingPage = pathname === '/';

  // Don't render header on landing page
  if (isLandingPage) {
    return null;
  }

  return (
    <>
      {/* Content Masking Layer */}
      <div className="fixed top-0 left-0 right-0 h-24 md:h-32 bg-[#0f0f0f] z-[999998] pointer-events-none" />
      <HeaderClient />
    </>
  );
}
