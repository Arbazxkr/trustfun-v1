"use client";

import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { ChevronDown, Flame, Clock4, DollarSign, BarChart2, GraduationCap } from 'lucide-react';
import { useWallet } from '@solana/wallet-adapter-react';
import { useWalletModal } from '@solana/wallet-adapter-react-ui';
import { PublicKey } from '@solana/web3.js';
import { motion, AnimatePresence } from 'framer-motion';

import { useWalletStore } from '../../src/store';
import { useTradingContext } from '../../src/contexts/TradingContext';

const WalletConnect = dynamic(() => import('../../src/components/WalletConnect.jsx'), { ssr: false });


export default function HeaderClient() {
  const pathname = usePathname();
  const router = useRouter(); // Initialize router
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [termsDropdownOpen, setTermsDropdownOpen] = useState(false);

  return (
    <header
      className="fixed top-0 left-0 right-0 z-[9999999] bg-[#0f0f0f] border-b border-white/10"
    >
      <div className="max-w-[1920px] mx-auto px-4 md:px-6 h-16 md:h-20 flex flex-col justify-center">
        <HeaderContent onToggleMobileMenu={() => setMobileMenuOpen(v => !v)} mobileMenuOpen={mobileMenuOpen} router={router} />

        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="md:hidden absolute top-full left-0 right-0 bg-[#0f0f0f] border-b border-white/10 shadow-2xl overflow-hidden"
            >
              <div className="py-4 space-y-1 px-4">
                <MobileNavLink href="/explorer" onClick={() => setMobileMenuOpen(false)}>EXPLORER</MobileNavLink>
                <MobileNavLink href="/advanced" onClick={() => setMobileMenuOpen(false)}>ADVANCED</MobileNavLink>
                <MobileNavLink href="/launch-token" onClick={() => setMobileMenuOpen(false)}>CREATE</MobileNavLink>

                <MobileNavLink href="/profile" onClick={() => setMobileMenuOpen(false)}>PROFILE</MobileNavLink>

                {/* Terms Dropdown */}
                <div className="pt-2 border-t border-white/10 mt-2">
                  <button
                    onClick={() => setTermsDropdownOpen(!termsDropdownOpen)}
                    className="w-full flex items-center justify-between text-gray-400 hover:text-[#eab308] font-bold tracking-wider uppercase transition-colors px-4 py-3 rounded-lg hover:bg-white/5"
                  >
                    <span>TERMS</span>
                    <svg
                      className={`w-4 h-4 transition-transform duration-200 ${termsDropdownOpen ? 'rotate-180' : ''}`}
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                    </svg>
                  </button>

                  <AnimatePresence>
                    {termsDropdownOpen && (
                      <motion.div
                        initial={{ opacity: 0, y: -10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -10 }}
                        className="mt-1 ml-4 space-y-1"
                      >
                        <MobileNavLink href="/fees" onClick={() => setMobileMenuOpen(false)} isSubItem>Fees</MobileNavLink>
                        <MobileNavLink href="/terms-conditions" onClick={() => setMobileMenuOpen(false)} isSubItem>Terms & Conditions</MobileNavLink>
                        <MobileNavLink href="/privacy-policy" onClick={() => setMobileMenuOpen(false)} isSubItem>Privacy Policy</MobileNavLink>
                        <MobileNavLink href="/how-it-works" onClick={() => setMobileMenuOpen(false)} isSubItem>HOW IT WORKS</MobileNavLink>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </header>
  );
}

function MobileNavLink({ href, children, onClick, isSubItem = false }) {
  return (
    <Link
      href={href}
      onClick={onClick}
      className={`block w-full text-left rounded-lg transition-colors ${isSubItem
        ? 'text-gray-500 hover:text-[#eab308] text-sm py-2 px-4 hover:bg-white/5'
        : 'text-white hover:text-[#eab308] font-bold tracking-wider uppercase py-3 px-4 hover:bg-white/5'
        }`}
      prefetch
    >
      {children}
    </Link>
  );
}

function HeaderContent({ onToggleMobileMenu, mobileMenuOpen, router }) {
  const pathname = usePathname();
  const [wallet, setWallet] = useState(null);
  const { publicKey, disconnect } = useWallet();
  const { setVisible } = useWalletModal();
  const activeWallet = wallet || publicKey?.toString();
  const { filters, setFilters, sortBy, setSort } = useTradingContext();
  const [filterDropdownOpen, setFilterDropdownOpen] = useState(false);

  useEffect(() => {
    let mounted = true;
    try {
      if (mounted) {
        setWallet(useWalletStore.getState().wallet || null);
      }
      const walletUnsub = useWalletStore.subscribe(s => {
        if (mounted) setWallet(s.wallet || null);
      });
      return () => {
        walletUnsub && walletUnsub();
      };
    } catch (error) {
      // Handle error silently
    }
    return () => { mounted = false; };
  }, []);

  const handleSortChange = (field) => {
    try {
      setSort(field);
      setFilterDropdownOpen(false);
    } catch (error) {
      console.error('Error updating sort:', error);
    }
  };

  const getSortLabel = (field) => {
    switch (field) {
      case 'trending': return 'Trending';
      case 'recent': return 'New';
      case 'market_cap': return 'Mcap';
      case 'last_trade': return 'Last Trade';
      default: return 'Trending';
    }
  };

  const getSortIcon = (field) => {
    switch (field) {
      case 'trending': return <Flame size={16} />;
      case 'recent': return <Clock4 size={16} />;
      case 'market_cap': return <DollarSign size={16} />;
      case 'last_trade': return <BarChart2 size={16} />;
      default: return <Flame size={16} />;
    }
  };

  const isExplorerPage = pathname === '/explorer' || pathname === '/explorer/' || pathname === '/';

  return (
    <div className="flex justify-between items-center">
      {/* Mobile: Hamburger menu first, then logo */}
      <div className="flex items-center gap-4">
        {/* Mobile hamburger menu - appears before logo on mobile */}
        <motion.button
          whileTap={{ scale: 0.9 }}
          whileHover={{ scale: 1.05 }}
          className="md:hidden inline-flex items-center justify-center p-2 rounded-xl text-white hover:text-yellow-500 transition outline-none focus:outline-none bg-white/5 border border-white/10"
          aria-label="Toggle navigation menu"
          aria-expanded={mobileMenuOpen ? 'true' : 'false'}
          onClick={onToggleMobileMenu}
        >
          <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <line x1="3" y1="6" x2="21" y2="6" />
            <line x1="3" y1="12" x2="21" y2="12" />
            <line x1="3" y1="18" x2="21" y2="18" />
          </svg>
        </motion.button>

        {/* Logo */}
        <Link href="/explorer" className="flex items-center gap-3 group relative z-10">
          <motion.div
            whileHover={{ rotate: [0, -10, 10, -5, 5, 0], scale: 1.1 }}
            transition={{ duration: 0.5 }}
          >
            <img src="/Trustfunxyz.PNG" alt="Trustfun Logo" className="w-10 h-10 md:w-11 md:h-11" />
          </motion.div>
          <div className="hidden md:flex flex-col">
            <h1 className="text-2xl font-bold font-orbitron tracking-wide leading-none">
              <span className="bg-gradient-to-r from-yellow-200 via-orange-300 to-yellow-500 bg-clip-text text-transparent drop-shadow-sm">
                TRUSTFUN
              </span>
            </h1>
          </div>
        </Link>

        {/* Desktop navigation */}
        <nav className="hidden md:flex items-center ml-8 space-x-8">
          <DesktopNavLink href="/explorer" label="Explorer" isActive={pathname === '/explorer' || pathname === '/'} />
          <DesktopNavLink href="/advanced" label="Advanced" isActive={pathname.includes('/advanced')} />

          <DesktopNavLink href="/profile" label="Profile" isActive={pathname.includes('/profile')} />
        </nav>
      </div>

      {/* Right side: Search (only on explorer), Filter dropdown (only on explorer), Admin header and login */}
      <div className="flex items-center gap-3">
        {/* Mobile Filter Dropdown - only visible on explorer page */}
        {isExplorerPage && (
          <div className="md:hidden relative">
            <motion.button
              whileTap={{ scale: 0.95 }}
              onClick={() => setFilterDropdownOpen(!filterDropdownOpen)}
              className="inline-flex items-center justify-center p-2 rounded-xl text-white hover:text-yellow-500 transition outline-none focus:outline-none bg-white/5 border border-white/10"
              aria-label="Filter options"
            >
              {getSortIcon(sortBy.field)}
            </motion.button>

            <AnimatePresence>
              {filterDropdownOpen && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.9, y: 10 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.9, y: 10 }}
                  className="absolute top-full right-0 mt-3 bg-[#0a0a0a] border border-white/10 rounded-xl shadow-2xl z-50 min-w-[180px] overflow-hidden"
                >
                  <div className="p-1 space-y-0.5">
                    <FilterOption active={sortBy.field === 'trending'} onClick={() => handleSortChange('trending')} icon={<Flame size={14} />} label="Hot" />
                    <FilterOption active={sortBy.field === 'new'} onClick={() => handleSortChange('new')} icon={<Clock4 size={14} />} label="New" />
                    <FilterOption active={sortBy.field === 'marketCap'} onClick={() => handleSortChange('marketCap')} icon={<DollarSign size={14} />} label="Mcap" />
                    <FilterOption active={sortBy.field === 'graduated'} onClick={() => handleSortChange('graduated')} icon={<GraduationCap size={14} />} label="Graduated" />
                    <FilterOption active={sortBy.field === 'usd1'} onClick={() => handleSortChange('usd1')} icon={<img src="/USD1ttGY1N17NEEHLmELoaybftRBUSErhqYiQzvEmuB.webp" className="w-3.5 h-3.5 object-contain" alt="USD1" />} label="USD1" />
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        )}

        {/* Create Token Button (Desktop) - Replicating four.meme style */}
        <Link href="/launch-token" className="hidden md:flex items-center">
          <motion.div
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            className="relative flex items-center justify-center gap-4 px-6 py-2 bg-black border border-yellow-500/50 rounded-xl overflow-hidden group"
          >
            {/* Left Arrows (>>>) - Pointing Right */}
            <div className="flex space-x-1">
              {[0, 1, 2].map((i) => (
                <motion.div
                  key={`l-${i}`}
                  animate={{ opacity: [0.2, 1, 0.2] }}
                  transition={{
                    duration: 1.2,
                    repeat: Infinity,
                    delay: i * 0.2, // Sequential delay from left to right
                    ease: "easeInOut"
                  }}
                  className="w-2 h-3 bg-yellow-500"
                  style={{ clipPath: 'polygon(0 0, 70% 50%, 0 100%, 30% 100%, 100% 50%, 30% 0)' }} // Chevron shape
                />
              ))}
            </div>

            {/* Text */}
            <span className="text-sm font-bold tracking-widest uppercase text-yellow-500 drop-shadow-[0_0_8px_rgba(234,179,8,0.5)] z-10">
              Create Token
            </span>

            {/* Right Arrows (<<<) - Pointing Left */}
            <div className="flex space-x-1">
              {[0, 1, 2].map((i) => (
                <motion.div
                  key={`r-${i}`}
                  animate={{ opacity: [0.2, 1, 0.2] }}
                  transition={{
                    duration: 1.2,
                    repeat: Infinity,
                    delay: (2 - i) * 0.2, // Reverse sequential delay (outside to inside)
                    ease: "easeInOut"
                  }}
                  className="w-2 h-3 bg-yellow-500"
                  style={{ clipPath: 'polygon(100% 0, 30% 50%, 100% 100%, 70% 100%, 0% 50%, 70% 0)' }} // Reverse Chevron shape
                />
              ))}
            </div>

            {/* Background Glow */}
            <div className="absolute inset-0 bg-yellow-500/5 group-hover:bg-yellow-500/10 transition-colors" />
          </motion.div>
        </Link>

        {activeWallet ? (
          <WalletConnect address={activeWallet} chain={'solana'} onDisconnect={() => { try { window.dispatchEvent(new Event('tf-open-login-modal-close')); } catch { } }} />
        ) : (
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            className="px-6 py-2.5 rounded-xl bg-white text-black text-xs font-bold tracking-widest hover:bg-[#eab308] hover:text-black transition shadow-[0_0_20px_rgba(255,255,255,0.2)] hover:shadow-[0_0_30px_rgba(234,179,8,0.4)] outline-none focus:outline-none"
            onClick={() => setVisible(true)}
          >
            CONNECT
          </motion.button>
        )}
      </div>
    </div>
  );
}

function DesktopNavLink({ href, label, isActive }) {
  return (
    <Link href={href} className="text-gray-400 text-sm font-bold hover:text-white uppercase tracking-wider relative group transition-colors" prefetch>
      <span className={isActive ? 'text-white' : ''}>{label}</span>
      <div className={`absolute -bottom-1 left-0 h-0.5 bg-[#eab308] transition-all duration-300 ${isActive ? 'w-full' : 'w-0 group-hover:w-full'}`}></div>
    </Link>
  );
}

function FilterOption({ active, onClick, icon, label }) {
  return (
    <button
      onClick={onClick}
      className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-xs font-bold uppercase tracking-wider text-left transition-all ${active
        ? 'text-yellow-500 bg-yellow-500/10'
        : 'text-gray-400 hover:text-white hover:bg-white/5'
        }`}
    >
      <span className={active ? 'text-yellow-500' : 'text-gray-500'}>{icon}</span>
      <span>{label}</span>
    </button>
  );
}
