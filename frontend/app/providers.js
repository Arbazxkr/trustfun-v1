'use client';

import { WalletAdapterNetwork } from '@solana/wallet-adapter-base';
import { ConnectionProvider, WalletProvider } from '@solana/wallet-adapter-react';
import { WalletModalProvider } from '@solana/wallet-adapter-react-ui';
// Phantom and Solflare are auto-detected as Standard Wallets, but we explicitly add them for priority
import { PhantomWalletAdapter } from '@solana/wallet-adapter-phantom';
import { SolflareWalletAdapter } from '@solana/wallet-adapter-solflare';
import { TrustWalletAdapter } from '@solana/wallet-adapter-trust';
import { SolanaMobileWalletAdapter, createDefaultAddressSelector, createDefaultAuthorizationResultCache, createDefaultWalletNotFoundHandler } from '@solana-mobile/wallet-adapter-mobile';
import { clusterApiUrl } from '@solana/web3.js';
import { useMemo, useEffect } from 'react';
import { SolPriceProvider } from '../src/contexts/solPriceContext';
import { QueryProvider } from '../src/providers/QueryProvider';
import { AppContextProvider } from '../src/contexts/AppContextProvider';
import RaydiumStoreInitializer from '../src/components/RaydiumStoreInitializer';
// Lenis integration removed - using react-window's built-in scrolling instead

// Import wallet adapter styles
import '@solana/wallet-adapter-react-ui/styles.css';
import './styles/wallet-adapter-overrides.css';

export function Providers({ children }) {
  // Set up Solana network - hardcoded to mainnet for production
  const network = WalletAdapterNetwork.Mainnet;
  const endpoint = useMemo(() =>
    process.env.NEXT_PUBLIC_SOLANA_RPC_URL || 'https://mainnet.helius-rpc.com/?api-key=27c7be83-a1d6-4853-aea0-84780643f593',
    [network]
  );

  // Check if user was previously connected (auto-connect only for returning users)
  const shouldAutoConnect = useMemo(() => {
    // Delay auto-connect decision until after hydration to prevent SSR issues
    if (typeof window === 'undefined') return false;

    try {
      // Check both localStorage (for wallet data) and session state
      const savedWallet = localStorage.getItem('wallet');
      const savedChain = localStorage.getItem('chain');

      // Only auto-connect if we have valid saved wallet data
      const hasValidWalletData = savedWallet && savedChain && savedWallet.length > 20;

      if (hasValidWalletData) {

        return true;
      }


      return false;
    } catch (error) {
      console.warn('⚠️ Error checking auto-connect state:', error);
      return false;
    }
  }, []);

  // Set up wallet adapters - Only show popular Solana wallets
  // Note: Phantom and Solflare are now Standard Wallets and auto-detected by wallet adapter
  // Note: Jupiter is a DEX (not a wallet), MetaMask Solana requires Snaps (different integration)
  const wallets = useMemo(
    () => {
      try {
        const walletList = [
          new SolanaMobileWalletAdapter({
            appIdentity: {
              name: 'Trustfun',
              uri: typeof window !== 'undefined' ? window.location.origin : 'https://trustfun.xyz',
              icon: '/Trustfun.PNG',
            },
            addressSelector: createDefaultAddressSelector(),
            authorizationResultCache: createDefaultAuthorizationResultCache(),
            cluster: network,
            onWalletNotFound: createDefaultWalletNotFoundHandler(),
          }),
          new TrustWalletAdapter({
            network,
          }),
          new SolflareWalletAdapter({
            network,
          }),
          new PhantomWalletAdapter({
            network,
          }),
        ];
        // Debug: Log wallets to console
        if (typeof window !== 'undefined') {

        }
        return walletList;
      } catch (error) {
        console.error('❌ Error initializing wallet adapters:', error);
        return [];
      }
    },
    [network]
  );

  // Custom error handler to suppress harmless wallet context errors during disconnect
  const onError = (error, adapter) => {
    // Suppress "WalletContext" errors during disconnect - these are harmless timing issues
    if (error?.message?.includes('WalletContext') ||
      error?.message?.includes('publicKey') ||
      error?.message?.includes('wallet')) {
      console.warn('[Wallet] Harmless context error during disconnect (ignored):', error.message);
      return;
    }
    // Suppress WalletNotSelectedError as it's expected when user cancels
    if (error?.name === 'WalletNotSelectedError' || error?.message?.includes('WalletNotSelectedError')) {
      console.warn('[Wallet] Wallet not selected (user cancelled)');
      return;
    }
    // Suppress Phantom autoConnect errors - Phantom handles connection differently
    if (adapter?.name === 'Phantom' && error?.name === 'WalletConnectionError') {
      console.warn('[Wallet] Phantom autoConnect blocked - this is normal, please click Connect again');
      return;
    }
    // Suppress user rejection errors
    if (error?.message?.includes('User rejected') || error?.message?.includes('User cancelled')) {
      console.warn('[Wallet] User rejected connection');
      return;
    }
    // Log other errors normally
    console.error('[Wallet] Error:', error);
  };

  return (
    <QueryProvider>
      <SolPriceProvider>
        <ConnectionProvider endpoint={endpoint}>
          <WalletProvider wallets={wallets} autoConnect onError={onError}>
            <WalletModalProvider>
              <AppContextProvider>
                <RaydiumStoreInitializer />
                {children}
              </AppContextProvider>
            </WalletModalProvider>
          </WalletProvider>
        </ConnectionProvider>
      </SolPriceProvider>
    </QueryProvider>
  );
}
