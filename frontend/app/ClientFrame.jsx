"use client";

import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import dynamic from 'next/dynamic';

import HeaderClient from './components/HeaderClient.jsx';

const MobileNavigationManager = dynamic(() => import('./components/MobileNavigationManager'), { ssr: false });

const GlobalAppClient = dynamic(() => import('./components/GlobalAppClient.jsx'), { ssr: false });
const LoginModalClient = dynamic(() => import('./components/LoginModalClient.jsx'), { ssr: false });
const AnalyticsClient = dynamic(() => import('./components/AnalyticsClient.jsx'), { ssr: false });
const FooterClient = dynamic(() => import('./components/FooterClient.jsx'), { ssr: false });
const AuthBridgeClient = dynamic(() => import('./components/AuthBridgeClient.jsx'), { ssr: false });
const GlobalShareHandler = dynamic(() => import('../src/components/GlobalShareHandler.jsx'), { ssr: false });

export default function ClientFrame({ children }) {
  const pathname = usePathname();

  return (
    <div className="min-h-screen w-full bg-[#0f0f0f] text-white font-inter flex flex-col">
      <AnalyticsClient />
      <AuthBridgeClient />
      <GlobalAppClient />
      <GlobalShareHandler />



      <HeaderClient />
      {/* Scrollable Content Wrapper */}
      <div className="flex flex-col overflow-x-hidden relative min-h-screen">
        <main className="flex-1 px-4 py-6 pt-20 md:pt-24 pb-14">
          {children}
        </main>

        {/* Mobile Navigation Manager - inside relative container for correct layering context if needed, 
            but strictly speaking it uses fixed positioning so it breaks out unless trapped. */}
        <MobileNavigationManager />
      </div>

      {/* Global Fixed Elements - Outside the scroll flow */}
      <LoginModalClient />

      {/* Desktop Footer - always show on desktop */}
      <div className="hidden md:block">
        <FooterClient />
      </div>
    </div>
  );
}


