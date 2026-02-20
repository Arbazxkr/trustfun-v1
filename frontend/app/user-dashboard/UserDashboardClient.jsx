"use client";
import { useState, useEffect } from 'react';
import dynamic from 'next/dynamic';
import useWalletStore from '../../src/store/stores/walletStore';
import { useWallet } from '@solana/wallet-adapter-react';
import { useWalletModal } from '@solana/wallet-adapter-react-ui';
import LoadingSpinner from '../../src/components/LoadingSpinner';
import { ToastProvider } from '../../src/components/ui/toast-1';

// This mirrors the Vite route target (CreatorDashboard is rendered when eligible)
const CreatorDashboard = dynamic(() => import('./UserDashboardApp'), { ssr: false });

export default function UserDashboardClient() {
  const walletStore = useWalletStore(state => state.wallet);
  const isConnectedStore = useWalletStore(state => state.isConnected);

  // Use wallet adapter to get actual connection state
  const { publicKey, connected: isConnectedAdapter } = useWallet();
  const { setVisible } = useWalletModal();

  // Use wallet adapter state if available, fallback to store
  const wallet = publicKey?.toString() || walletStore;
  const isConnected = isConnectedAdapter || isConnectedStore;

  const [username, setUsername] = useState('');
  const [checkingUsername, setCheckingUsername] = useState(true);

  // Backend is inactive - skip username fetching
  // Dashboard will use wallet address as display name
  useEffect(() => {
    if (!wallet || !isConnected) {
      setUsername('');
      setCheckingUsername(false);
      return;
    }

    // No backend call needed - dashboard works without username
    setUsername('');
    setCheckingUsername(false);
  }, [wallet, isConnected]);

  // Show loading state while checking username
  if (checkingUsername) {
    return (
      <div className="min-h-screen w-full bg-[#0f0f0f] flex items-center justify-center">
        <LoadingSpinner size="xl" />
      </div>
    );
  }

  // Show login button when wallet is disconnected
  if (!wallet || !isConnected) {
    return (
      <div className="min-h-screen w-full bg-[#0f0f0f] flex items-center justify-center">
        <div className="text-center">
          <div className="text-white text-2xl mb-6">Connect Your Wallet</div>
          <div className="text-gray-400 text-lg mb-8">Please connect your wallet to access your dashboard</div>
          <button
            className="px-8 py-4 rounded-xl bg-gradient-to-r from-yellow-500/20 to-amber-500/20 border border-yellow-400/40 text-white font-semibold hover:from-yellow-500/30 hover:to-amber-500/30 hover:shadow-[0_0_20px_rgba(234,179,8,0.35)] transition flex items-center gap-3 mx-auto"
            onClick={() => {
              try {
                // Use wallet adapter modal directly
                setVisible(true);
                // Also dispatch event as fallback
                window.dispatchEvent(new CustomEvent('tf-open-login-modal'));
              } catch (error) {
                console.error('Failed to open login modal:', error);
              }
            }}
          >
            <svg className="w-5 h-5 text-yellow-300" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M12 11V7a4 4 0 1 1 8 0v4" />
              <rect x="4" y="11" width="16" height="9" rx="2" />
            </svg>
            <span>Connect Wallet</span>
          </button>
        </div>
      </div>
    );
  }

  // Show loading while fetching username from backend
  if (checkingUsername) {
    return (
      <div className="min-h-screen w-full bg-[#0f0f0f] flex items-center justify-center">
        <LoadingSpinner size="xl" />
      </div>
    );
  }

  // Dashboard can work with empty username (will use wallet address as display name)
  return (
    <ToastProvider>
      <CreatorDashboard wallet={wallet} username={username || ''} setUsername={setUsername} />
    </ToastProvider>
  );
}
