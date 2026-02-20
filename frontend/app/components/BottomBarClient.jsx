"use client";

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Home, Plus, Wallet } from 'lucide-react';

export default function BottomBarClient() {
  const pathname = usePathname();

  const isActive = (path) => {
    if (path === '/explorer') return pathname === '/explorer' || pathname === '/';
    return pathname.startsWith(path);
  };

  return (
    <nav className="bg-[#0f0f0f]/95 backdrop-blur-xl border-t border-yellow-500/10 flex justify-around py-4 md:hidden h-20 bottom-bar pb-[env(safe-area-inset-bottom)]">
      <Link
        href="/explorer"
        className={`flex flex-col items-center gap-1 transition-all duration-300 ${isActive('/explorer') ? 'text-yellow-400 drop-shadow-[0_0_8px_rgba(250,204,21,0.3)]' : 'text-gray-500 hover:text-yellow-200'}`}
      >
        <div className="relative">
          <Home size={24} strokeWidth={isActive('/explorer') ? 2.5 : 2} />
        </div>
        <span className="text-[10px] font-medium tracking-wide">Home</span>
      </Link>

      <Link
        href="/launch-token"
        className={`flex flex-col items-center gap-1 transition-all duration-300 ${isActive('/launch-token') ? 'text-yellow-400 drop-shadow-[0_0_8px_rgba(250,204,21,0.3)]' : 'text-gray-500 hover:text-yellow-200'}`}
      >
        <Plus size={26} strokeWidth={isActive('/launch-token') ? 3 : 2} />
        <span className="text-[10px] font-medium tracking-wide">Create</span>
      </Link>

      <Link
        href="/profile"
        className={`flex flex-col items-center gap-1 transition-all duration-300 ${isActive('/profile') ? 'text-yellow-400 drop-shadow-[0_0_8px_rgba(250,204,21,0.3)]' : 'text-gray-500 hover:text-yellow-200'}`}
      >
        <Wallet size={24} strokeWidth={isActive('/profile') ? 2.5 : 2} />
        <span className="text-[10px] font-medium tracking-wide">Wallet</span>
      </Link>
    </nav>
  );
}
