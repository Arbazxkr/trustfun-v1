import React, { useMemo, useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useMainContext } from '../contexts/MainContext';
import { useWallet } from '@solana/wallet-adapter-react';
import { WalletMultiButton } from '@solana/wallet-adapter-react-ui';
// FUTURE: Privy integration - DO NOT FOCUS ON THIS
// This Privy wallet integration is marked for future implementation and should not be actively developed.
// Focus development efforts on Phantom/external wallet integrations instead.
// import { usePrivyWallet } from '../hooks/usePrivyWallet';
// Analytics tracking - using React Context analytics instead of deprecated middleware
const trackWalletConnection = () => { }; // No-op - analytics handled by React Context
const trackWalletDisconnection = () => { }; // No-op - analytics handled by React Context

import api from '../services/api';
// Use a plain string path for default avatar to avoid object module imports
const DEFAULT_AVATAR_SRC = '/avtar.PNG';

// Phantom wallet icon
const PhantomIcon = 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMTI4IiBoZWlnaHQ9IjEyOCIgdmlld0JveD0iMCAwIDEyOCAxMjgiIGZpbGw9Im5vbmUiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+CjxyZWN0IHdpZHRoPSIxMjgiIGhlaWdodD0iMTI4IiByeD0iNjQiIGZpbGw9InVybCgjZ3JhZGllbnQpIi8+CjxkZWZzPgo8bGluZWFyR3JhZGllbnQgaWQ9ImdyYWRpZW50IiB4MT0iMCIgeTE9IjAiIHgyPSIxIiB5Mj0iMSI+CjxzdG9wIG9mZnNldD0iMCIgc3RvcC1jb2xvcj0iIzUxNUZGRiIvPgo8c3RvcCBvZmZzZXQ9IjEiIHN0b3AtY29sb3I9IiNBQjZGRkYiLz4KPC9saW5lYXJHcmFkaWVudD4KPC9kZWZzPgo8cGF0aCBkPSJNMzIuNDUgNjQuMDAxQzMyLjQ1IDQ2LjE3NyA0Ni4xNzcgMzIuNDUgNjQuMDAxIDMyLjQ1QzgxLjgyNSAzMi40NSA5NS41NSA0Ni4xNzcgOTUuNTUgNjQuMDAxQzk1LjU1IDgxLjgyNSA4MS44MjUgOTUuNTUgNjQuMDAxIDk1LjU1QzQ2LjE3NyA5NS41NSAzMi40NSA4MS44MjUgMzIuNDUgNjQuMDAxWiIgZmlsbD0id2hpdGUiLz4KPHBhdGggZD0iTTQ4LjUgNjQuMDAxQzQ4LjUgNTUuNzI3IDU1LjcyNyA0OC41IDY0LjAwMSA0OC41QzcyLjI3NSA0OC41IDc5LjUgNTUuNzI3IDc5LjUgNjQuMDAxQzc5LjUgNzIuMjc1IDcyLjI3NSA3OS41IDY0LjAwMSA3OS41QzU1LjcyNyA3OS41IDQ4LjUgNzIuMjc1IDQ4LjUgNjQuMDAxWiIgZmlsbD0iIzUxNUZGRiIvPgo8L3N2Zz4K';

// Privy wallet icon (simplified logo)
// const PrivyIcon = 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAiIGhlaWdodD0iNDAiIHZpZXdCb3g9IjAgMCA0MCA0MCIgZmlsbD0ibm9uZSIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj4KPHJlY3Qgd2lkdGg9IjQwIiBoZWlnaHQ9IjQwIiByeD0iOCIgZmlsbD0iI2ZmNmIzNSIvPgo8cGF0aCBkPSJNMjAgMTJDMTYuOSAxMiAxNCAxNC45IDE0IDIwVjIyQzE0IDI1LjMgMTYuOSAyOCAyMiAyOEgyNUMyOCAyNS4zIDI1LjEgMjIgMjIgMjBWMThIMjBWMjBaIiBmaWxsPSJ3aGl0ZSIvPgo8cGF0aCBkPSJNMjggMjBIMzJWMjJDMzIgMjMuMSAyOC45IDI2IDI2IDI2SDE4QzE1LjEgMjYgMTIgMjMuMSAxMiAyMFYxOEMxMiAxNC45IDE0LjkgMTIgMTggMTJIMjJDMjUuMSAxMiAyOCAxNC45IDI4IDE4VjIwWiIgZmlsbD0iI2ZmZmZmZiIvPgo8L3N2Zz4K';

export const CONNECT_WALLET_BTN_CLASS = "px-6 py-2 rounded bg-white text-black text-xs font-bold tracking-widest hover:bg-gray-200 transition shadow-lg outline-none focus:outline-none";

export default function WalletConnect({ onDisconnect, address, chain }) {
  const router = useRouter();
  const mainContext = useMainContext();
  const { connectWallet, disconnectWallet, wallet, chain: walletChain } = mainContext;

  // Use wallet adapter - must be called unconditionally (React hooks rule)
  const walletAdapter = useWallet();

  const {
    connect,
    disconnect: disconnectSolanaWallet,
    publicKey,
    connected,
    connecting,
    wallet: selectedWallet,
    select,
    wallets
  } = walletAdapter || {};

  // Wallet adapter readiness state
  const [isWalletAdapterReady, setIsWalletAdapterReady] = useState(false);

  // Ensure wallet adapter is ready before allowing connections
  useEffect(() => {
    // Give wallet adapter time to initialize
    const timer = setTimeout(() => {
      setIsWalletAdapterReady(true);
    }, 500);

    return () => clearTimeout(timer);
  }, []);
  // const privyWallet = usePrivyWallet();

  // Wallet sync is now handled by AuthBridgeClient - this component should not sync
  // Just log connection status for debugging
  useEffect(() => {
    if (connected && publicKey) {
    }
    // Debug: Log available wallets
    if (wallets && wallets.length > 0) {
    } else {
      console.warn('⚠️ WalletConnect: No wallets available in context');
    }
  }, [connected, publicKey, wallets]);

  // Subscribe to user store so header re-renders when avatar/username arrives
  const avatar = mainContext.user?.avatar || mainContext.userProfile?.avatar;
  const avatarVersion = mainContext.user?.avatarUpdatedAt || 0;
  const displayName = mainContext.user?.username || mainContext.user?.displayName || mainContext.userProfile?.displayName;

  // Wallet selection state
  const [showWalletSelector, setShowWalletSelector] = useState(false);

  // Extra-safe hydration fallback: read from store snapshot and persisted localStorage
  const { snapshotAvatar, snapshotName } = useMemo(() => {
    try {
      const snap = mainContext;
      const persistedRaw = typeof window !== 'undefined' ? localStorage.getItem('Trustfun-user-store') : null;
      const persisted = persistedRaw ? JSON.parse(persistedRaw)?.state || {} : {};
      const pUser = persisted.user || {};
      const pProfile = persisted.userProfile || {};

      // Simple avatar handling
      const userAvatar = snap?.user?.avatar || snap?.userProfile?.avatar || pUser?.avatar || pProfile?.avatar;
      const safeAvatar = (typeof userAvatar === 'string' && userAvatar.trim() !== '') ? userAvatar : null;

      return {
        snapshotAvatar: safeAvatar,
        snapshotName: snap?.user?.username || snap?.user?.displayName || pUser?.username || pUser?.displayName || pProfile?.displayName || null,
      };
    } catch {
      return { snapshotAvatar: null, snapshotName: null };
    }
  }, []);
  const prefetchDashboard = async (pubkey) => {
    try {
      const { default: api } = await import('../services/api');
      // Fire and forget prefetch to warm caches/stores
      Promise.all([
        api.getCreatorDashboard(pubkey),
        api.getUserDashboard(pubkey)
      ])
        .then((res) => {
          try {
            const currentUser = mainContext.user || { wallet: pubkey };
            const dash = Array.isArray(res) ? res[0] : res;
            const profile = Array.isArray(res) ? res[1] : null;
            const fetchedAvatar = (dash?.user?.avatar || dash?.data?.user?.avatar) || (profile?.user?.avatar || profile?.data?.user?.avatar);
            const fetchedUsername = (dash?.user?.username || dash?.data?.user?.username) || (profile?.user?.username || profile?.data?.user?.username);
            const fetchedDisplay = (dash?.user?.displayName || dash?.data?.user?.displayName) || (profile?.user?.displayName || profile?.data?.user?.displayName);

            const safeAvatar = (typeof fetchedAvatar === 'string' && fetchedAvatar.trim() !== '') ? fetchedAvatar : null;

            if (safeAvatar || fetchedUsername || fetchedDisplay) {
              mainContext.setUser({
                ...currentUser,
                wallet: pubkey,
                avatar: safeAvatar || currentUser.avatar,
                username: fetchedUsername || currentUser.username,
                displayName: fetchedDisplay || currentUser.displayName
              });
            }
            try { mainContext.setCreatorDashboardCache?.(pubkey, dash || profile); } catch { }
          } catch { }
        })
        .catch(() => { });
    } catch { }
  };

  // Enhanced wallet connect handler - use wallet adapter modal
  const handleConnect = async () => {
    if (!isWalletAdapterReady) {
      console.warn('Wallet adapter not ready yet');
      return;
    }

    // The WalletMultiButton will handle showing all wallets
    // Just trigger the connect - wallet adapter will show modal automatically
    try {
      await connect();
    } catch (error) {
      console.error('Connection error:', error);
      // Don't throw for WalletNotSelectedError as it's part of normal flow
      // This error is expected when user cancels wallet selection
      if (!error?.message?.includes('WalletNotSelectedError') && !error?.message?.includes('User rejected')) {
        throw error;
      }
    }
  };

  // Connect with Phantom wallet using wallet adapter
  const connectPhantomWallet = async () => {
    try {
      setShowWalletSelector(false);

      // Check if Phantom is available in browser
      const isPhantomInstalled = window?.phantom?.solana?.isPhantom;

      if (!isPhantomInstalled) {
        const isMobile = /Android|webOS|iPhone|iPad|iPod/i.test(navigator.userAgent);
        if (isMobile) {
          // Deep link to open current site inside Phantom's in-app browser
          const url = new URL(window.location.href);
          url.searchParams.set('openInPhantom', '1');
          const deepLink = `https://phantom.app/ul/browse/${encodeURIComponent(url.toString())}`;
          window.location.href = deepLink;
          return;
        }
        // Desktop: guide to install extension
        const isFirefox = navigator.userAgent.includes('Firefox');
        if (isFirefox) {
          window.open('https://addons.mozilla.org/en-US/firefox/addon/phantom-wallet/', '_blank');
        } else {
          window.open('https://phantom.app/', '_blank');
        }
        return;
      }

      // Use wallet adapter to connect (proper way - wallet controls everything)

      // Trigger connection - wallet adapter handles blockhash, feePayer, etc.
      // The wallet adapter will automatically use Phantom if it's available
      try {
        await connect();
      } catch (error) {
        console.error('❌ Wallet adapter connection error:', error);
        // Don't re-throw WalletNotSelectedError or User rejected errors
        if (!error?.message?.includes('WalletNotSelectedError') && !error?.message?.includes('User rejected')) {
          throw error;
        }
      }

      // State sync happens in useEffect above

    } catch (e) {
      console.error('❌ Phantom wallet connection error:', e);
      if (e.message.includes('User rejected') || e.message.includes('User cancelled')) {
        console.error('Wallet connection was cancelled.');
      } else {
        console.error('Wallet connection failed. Please try again.');
      }
    }
  };

  // Connect with Solflare wallet using wallet adapter
  const connectSolflareWallet = async () => {
    try {
      setShowWalletSelector(false);

      // Check if Solflare is available in browser
      const isSolflareInstalled = window?.solflare?.isSolflare;

      if (!isSolflareInstalled) {
        const isMobile = /Android|webOS|iPhone|iPad|iPod/i.test(navigator.userAgent);
        if (isMobile) {
          // Deep link to open current site inside Solflare's in-app browser
          const url = new URL(window.location.href);
          url.searchParams.set('openInSolflare', '1');
          const deepLink = `https://solflare.com/ul/v1/browse/${encodeURIComponent(url.toString())}`;
          window.location.href = deepLink;
          return;
        }
        // Desktop: guide to install extension
        window.open('https://solflare.com/', '_blank');
        return;
      }

      // Use wallet adapter to connect
      try {
        await connect();
      } catch (error) {
        console.error('❌ Wallet adapter connection error:', error);
        // Don't re-throw WalletNotSelectedError or User rejected errors
        if (!error?.message?.includes('WalletNotSelectedError') && !error?.message?.includes('User rejected')) {
          throw error;
        }
      }

      // State sync happens in useEffect above

    } catch (e) {
      console.error('❌ Solflare wallet connection error:', e);
      if (e.message.includes('User rejected') || e.message.includes('User cancelled')) {
        console.error('Wallet connection was cancelled.');
      } else {
        console.error('Wallet connection failed. Please try again.');
      }
    }
  };

  // Connect with Privy wallet
  // const connectPrivyWallet = async () => {
  //   try {
  //     setShowWalletSelector(false);
  //     await privyWallet.connectWallet();
  //   } catch (error) {
  //     console.error('❌ Privy wallet connection error:', error);
  //   }
  // };




  const [showDropdown, setShowDropdown] = useState(false);

  const normalizeImageUrl = (url) => {
    if (!url || typeof url !== 'string') return null;
    const trimmed = url.trim();
    if (trimmed.startsWith('ipfs://')) {
      return trimmed.replace('ipfs://', 'https://gateway.pinata.cloud/ipfs/');
    }
    return trimmed;
  };

  return (
    <div className="flex items-center gap-3 font-inter relative">
      {wallet ? (
        <div className="relative z-[999999]">
          <div
            className="flex items-center gap-2 bg-container px-3 py-1.5 rounded-lg border border-border cursor-pointer hover:bg-gray-800/50 transition-all duration-200"
            onClick={() => setShowDropdown(!showDropdown)}
          >
            <img
              src={avatar ? normalizeImageUrl(avatar) : DEFAULT_AVATAR_SRC}
              alt="avatar"
              className="w-6 h-6 rounded-full object-cover bg-neutral-800"
            />
            <span className="hidden sm:inline text-xs text-white font-semibold">
              {displayName || (wallet && (wallet.slice(0, 4) + "..." + wallet.slice(-4)))}
            </span>
            <svg className={`w-4 h-4 text-white transition-transform duration-200 ${showDropdown ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
            </svg>
          </div>

          {/* Dropdown Menu */}
          {showDropdown && (
            <div className="absolute top-full mt-2 right-0 bg-black/90 backdrop-blur-sm border border-gray-600/30 rounded-lg shadow-lg z-[999999] w-max min-w-[12rem] max-w-[90vw] overflow-hidden animate-fade-in">
              <Link
                href="/profile"
                className="block w-full px-4 py-3 text-left text-white hover:text-yellow-400 hover:bg-yellow-500/10 transition-all duration-200 flex items-center gap-2"
                onClick={() => setShowDropdown(false)}
              >
                {/* User/Profile icon */}
                <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M20 21v-2a4 4 0 0 0-3-3.87M7 15.13A4 4 0 0 0 4 19v2" /><circle cx="12" cy="7" r="4" /></svg>
                <span className="flex-1 truncate">Profile</span>
              </Link>
              <button
                className="w-full px-4 py-3 text-left text-red-400 hover:text-red-300 hover:bg-red-500/10 transition-all duration-200 flex items-center gap-2"
                onClick={async () => {
                  try {
                    // Clear persistence on explicit disconnect
                    if (wallet) {
                      localStorage.removeItem(`tf_verified_${wallet}`);
                    }
                    // Disconnect from wallet adapter - useWalletSync will handle state updates
                    await disconnectSolanaWallet();
                    if (onDisconnect) onDisconnect();
                    setShowDropdown(false);
                  } catch (error) {
                    console.error('Disconnect error:', error);
                    // Still close dropdown even if disconnect fails
                    setShowDropdown(false);
                  }
                }}
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                </svg>
                <span className="flex-1 truncate">Disconnect</span>
              </button>
            </div>
          )}

          {/* Use Wallet Adapter's built-in modal - shows all 15 wallets automatically */}
        </div>
      ) : (
        <div className="flex flex-col items-center gap-1">
          {
            isWalletAdapterReady ? (
              <WalletMultiButton
                className={CONNECT_WALLET_BTN_CLASS}
                onError={(error) => {
                  console.error('Wallet connection error:', error);
                  if (!error?.message?.includes('WalletNotSelectedError')) {
                  }
                }}
              />
            ) : (
              <button
                className={`${CONNECT_WALLET_BTN_CLASS} opacity-50 cursor-not-allowed`}
                disabled
              >
                Loading Wallets...
              </button>
            )}

        </div>
      )}
    </div >
  );
}

