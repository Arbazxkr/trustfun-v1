"use client";

import { useEffect } from 'react';
import api from '../../src/services/api.js';
import apiClient from '../../src/services/apiClient.js';
import useStore from '../../src/store/useStore.js';
import useWalletStore from '../../src/store/stores/walletStore.js';
import useUserStore from '../../src/store/stores/userStore.js';

export default function AuthBridgeClient() {
  useEffect(() => {
    let mounted = true;

    const prefetchDashboard = async (pubkey) => {
      try {
        const res = await api.getCreatorDashboard(pubkey);
        try {
          const avatarUrl = res?.user?.avatar || res?.data?.user?.avatar;
          const username = res?.user?.username || res?.data?.user?.username;
          if (avatarUrl || username) {
            if (!mounted) return;
            useUserStore.getState().setUser({ avatar: avatarUrl || null, username: username || null, avatarUpdatedAt: Date.now() });
          }
        } catch { }
      } catch { }
    };

    const handleConnectPhantom = async () => {
      try {
        const provider = (typeof window !== 'undefined') ? (window?.phantom?.solana || window?.solana) : null;
        if (provider) {
          let resp;
          if (provider.connect) {
            resp = await provider.connect();
          } else if (provider.request) {
            resp = await provider.request({ method: 'connect' });
          }
          const pubkey = resp?.publicKey?.toString() || provider.publicKey?.toString() || resp?.accounts?.[0] || provider.selectedAddress;
          if (pubkey) {
            // Use walletStore for wallet connection
            await useWalletStore.getState().connectWallet(pubkey, 'solana');
            // Background backend sync
            try { api.connectWallet(pubkey, 'solana'); } catch { }
            prefetchDashboard(pubkey);
            return;
          }
        }
        // Fallbacks
        const isMobile = typeof navigator !== 'undefined' && /Android|webOS|iPhone|iPad|iPod/i.test(navigator.userAgent);
        if (isMobile && typeof window !== 'undefined') {
          const url = new URL(window.location.href);
          url.searchParams.set('openInPhantom', '1');
          const deepLink = `https://phantom.app/ul/browse/${encodeURIComponent(url.toString())}`;
          window.location.href = deepLink;
        } else if (typeof window !== 'undefined') {
          window.open('https://phantom.app/', '_blank');
        }
      } catch (e) {
        // Swallow errors to avoid breaking UI
        console.error('Wallet connection failed:', e);
      }
    };

    const handleGoogleLogin = () => {
      try {
        if (typeof window === 'undefined') return;
        const backend = process.env.NEXT_PUBLIC_BACKEND_URL || 'https://api.Trustfun.xyz';
        const returnTo = encodeURIComponent(window.location.pathname + window.location.search + window.location.hash);
        window.location.href = `${backend}/auth/google?returnTo=${returnTo}`;
      } catch { }
    };

    // Attach event listeners from login modal
    try { window.addEventListener('tf-connect-phantom', handleConnectPhantom); } catch { }
    try { window.addEventListener('tf-login-google', handleGoogleLogin); } catch { }

    // On mount: handle Phantom deep link
    (async () => {
      // Phantom deep link return
      try {
        if (typeof window !== 'undefined') {
          const params = new URLSearchParams(window.location.search);
          if (params.get('openInPhantom') === '1') {
            const provider = window?.phantom?.solana;
            if (provider) {
              try {
                const resp = await provider.connect();
                const pubkey = resp?.publicKey?.toString() || provider.publicKey?.toString();
                if (pubkey) {
                  await useWalletStore.getState().connectWallet(pubkey, 'solana');
                  try { api.connectWallet(pubkey, 'solana'); } catch { }
                  prefetchDashboard(pubkey);
                }
              } catch { }
            }
          }
        }
      } catch { }
    })();

    return () => {
      mounted = false;
      try { window.removeEventListener('tf-connect-phantom', handleConnectPhantom); } catch { }
      try { window.removeEventListener('tf-login-google', handleGoogleLogin); } catch { }
    };
  }, []);

  return null;
}


