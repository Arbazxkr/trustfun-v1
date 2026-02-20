/**
 * Wallet Store - Domain-specific store for wallet and chain management
 * Handles wallet connection, disconnection, and chain switching
 */

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import secureStorage from '../../utils/secureStorage';
import { OPERATION_TYPES, LOADING_STATES } from '../types';

// Validation functions
const safeWallet = (val) => {
  return typeof val === 'string' && val.length > 20 ? val : null;
};

const safeChain = (val) => {
  return typeof val === 'string' && val.length > 1 ? val : null;
};

// Initialize secure storage data
let savedWallet = null;
let savedChain = null;

// Try to load data synchronously from localStorage as fallback for immediate use (browser only)
if (typeof window !== 'undefined') {
  try {
    const walletFromStorage = localStorage.getItem('wallet');
    const chainFromStorage = localStorage.getItem('chain');

    if (walletFromStorage && chainFromStorage) {
      savedWallet = safeWallet(walletFromStorage);
      savedChain = safeChain(chainFromStorage);
      console.log('🔧 Wallet store: Loaded from localStorage fallback:', savedWallet, savedChain);
    }
  } catch (error) {
    console.error('❌ Wallet store: Failed to load from localStorage fallback:', error);
  }
}

// Load saved data asynchronously from secure storage
const loadSavedData = async () => {
  try {
    await secureStorage.initialize();
    const [wallet, chain] = await Promise.all([
      secureStorage.getItem('wallet'),
      secureStorage.getItem('chain')
    ]);

    // Update saved data with secure storage values
    savedWallet = safeWallet(wallet) || savedWallet;
    savedChain = safeChain(chain) || savedChain;

    // Wallet store: Secure storage data loaded
  } catch (error) {
    console.error('❌ Wallet store: Failed to load secure storage data:', error);
  }
};

// Load data asynchronously for secure storage
loadSavedData();

const useWalletStore = create(
  persist(
    (set, get) => ({
      // === STATE ===

      // Wallet connection state
      wallet: savedWallet || null,
      chain: savedChain || null,

      // Connection status - set to true if we have saved data
      isConnected: !!(savedWallet && savedChain),
      isConnecting: false,
      connectionError: null,

      // Wallet metadata
      walletInfo: {
        balance: null,
        network: null,
        lastSync: null
      },

      // Connection history
      connectionHistory: [],

      // === ACTIONS ===

      // Initialize connection status from saved data
      initializeConnection: async () => {
        try {
          console.log('🔧 Wallet store: Initializing connection status from saved data');

          // Load saved data
          await loadSavedData();

          // Set state based on loaded data
          if (savedWallet && savedChain) {
            console.log('🔧 Wallet store: Found saved wallet:', savedWallet, 'chain:', savedChain);
            set({
              wallet: savedWallet,
              chain: savedChain,
              isConnected: true
            });
          } else {
            console.log('🔧 Wallet store: No saved wallet found');
          }
        } catch (error) {
          console.error('❌ Wallet store: Failed to initialize connection:', error);
        }
      },

      // Connect wallet
      connectWallet: async (address, chain, options = {}) => {
        const operation = OPERATION_TYPES.CONNECT_WALLET;

        try {
          set({
            isConnecting: true,
            connectionError: null
          });

          // Validate inputs
          const validAddress = safeWallet(address);
          const validChain = safeChain(chain);

          if (!validAddress || !validChain) {
            throw new Error('Invalid wallet address or chain');
          }

          // Check for referrer code in localStorage (from URL parameters)
          let referrerCode = null;
          try {
            if (typeof window !== 'undefined') {
              referrerCode = localStorage.getItem('Trustfun_referrer');
            }
          } catch (error) {
            console.warn('⚠️ Failed to get referrer code from localStorage:', error);
          }

          // Prepare payload
          const payload = {
            walletAddress: validAddress,
            chain: validChain
          };

          // Add referrer code if available (from options or localStorage)
          if (options.referralCode || referrerCode) {
            payload.referralCode = options.referralCode || referrerCode;
            console.log('🎯 Including referrer code in wallet connection:', payload.referralCode);
          }

          // Call backend API to connect wallet and get JWT token
          const backendUrl = process.env.NEXT_PUBLIC_BACKEND_URL || 'https://api.Trustfun.xyz';
          const response = await fetch(`${backendUrl}/api/connect-wallet`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify(payload)
          });

          const result = await response.json();

          if (!result.success) {
            throw new Error(result.error || 'Failed to connect wallet');
          }

          // Don't automatically check admin permissions - only check when explicitly needed
          // Admin permissions should only be checked when user accesses admin features

          // Save JWT token to localStorage like 
          if (result.token) {
            try {
              // Store in localStorage like 
              localStorage.setItem('authToken', result.token);
              console.log('✅ JWT token saved to localStorage for wallet:', validAddress);
            } catch (storageError) {
              console.error('❌ Failed to save JWT token to localStorage:', storageError);
            }
          } else {
            console.warn('⚠️ No JWT token received from backend');
          }

          // Update state
          set({
            wallet: validAddress,
            chain: validChain,
            isConnected: true,
            isConnecting: false,
            connectionError: null
          });

          // Save to secure storage and localStorage fallback
          await Promise.all([
            secureStorage.setItem('wallet', validAddress),
            secureStorage.setItem('chain', validChain)
          ]);

          // Also save to localStorage for immediate fallback
          try {
            if (typeof window !== 'undefined') {
              localStorage.setItem('wallet', validAddress);
              localStorage.setItem('chain', validChain);
              // Track connection type (Phantom wallet)
              localStorage.setItem('lastConnectionType', 'phantom');

              // Try to get and store username for referral links
              try {
                const usernameResponse = await fetch(`${backendUrl}/api/username/${validAddress}`);
                const usernameData = await usernameResponse.json();
                if (usernameData?.username) {
                  localStorage.setItem('Trustfun_username', usernameData.username);
                  console.log('✅ Username stored for referral links:', usernameData.username);
                }
              } catch (error) {
                console.log('Could not fetch username during wallet connection:', error);
              }
            }
          } catch (error) {
            console.warn('⚠️ Failed to save to localStorage fallback:', error);
          }

          // Add to connection history
          const connectionRecord = {
            address: validAddress,
            chain: validChain,
            timestamp: Date.now(),
            success: true
          };

          set(state => ({
            connectionHistory: [connectionRecord, ...(state.connectionHistory || []).slice(0, 9)]
          }));

          console.log('✅ Wallet connected:', validAddress, validChain);

        } catch (error) {
          console.error('❌ Wallet connection failed:', error);

          set({
            isConnecting: false,
            connectionError: error.message
          });

          // Add failed connection to history
          const connectionRecord = {
            address: address,
            chain: chain,
            timestamp: Date.now(),
            success: false,
            error: error.message
          };

          set(state => ({
            connectionHistory: [connectionRecord, ...(state.connectionHistory || []).slice(0, 9)]
          }));

          throw error;
        }
      },

      // Disconnect wallet
      disconnectWallet: async () => {
        const operation = OPERATION_TYPES.DISCONNECT_WALLET;

        try {
          set({ isConnecting: true });

          // Clear state
          set({
            wallet: null,
            chain: null,
            isConnected: false,
            isConnecting: false,
            connectionError: null,
            walletInfo: {
              balance: null,
              network: null,
              lastSync: null
            }
          });

          // Remove from secure storage and localStorage fallback
          await Promise.all([
            secureStorage.removeItem('wallet'),
            secureStorage.removeItem('chain'),
            secureStorage.removeItem('authToken') // Clear JWT token
          ]);

          // Clear JWT token from localStorage like pump.fun
          try {
            localStorage.removeItem('authToken');
            console.log('✅ JWT token cleared from localStorage');
          } catch (error) {
            console.error('❌ Failed to clear JWT token from localStorage:', error);
          }

          console.log('✅ Wallet disconnected and JWT token cleared');

        } catch (error) {
          console.error('❌ Wallet disconnection failed:', error);
          set({ isConnecting: false });
          throw error;
        }
      },

      // Set wallet (legacy compatibility)
      setWallet: async (wallet) => {
        const validWallet = safeWallet(wallet);
        if (!validWallet) {
          throw new Error('Invalid wallet address');
        }

        set({ wallet: validWallet });

        try {
          await secureStorage.setItem('wallet', validWallet);
        } catch (error) {
          console.error('❌ Failed to save wallet to secure storage:', error);
        }
      },

      // Set chain
      setChain: async (chain) => {
        const validChain = safeChain(chain);
        if (!validChain) {
          throw new Error('Invalid chain');
        }

        set({ chain: validChain });

        try {
          await secureStorage.setItem('chain', validChain);
        } catch (error) {
          console.error('❌ Failed to save chain to secure storage:', error);
        }
      },

      // Update wallet info
      updateWalletInfo: (info) => {
        set(state => ({
          walletInfo: {
            ...state.walletInfo,
            ...info,
            lastSync: Date.now()
          }
        }));
      },

      // Clear connection error
      clearConnectionError: () => {
        set({ connectionError: null });
      },

      // Check if wallet is connected
      isWalletConnected: () => {
        const state = get();
        return state.isConnected && state.wallet !== null;
      },

      // Get wallet address
      getWalletAddress: () => {
        return get().wallet;
      },

      // Get current chain
      getCurrentChain: () => {
        return get().chain;
      },

      // Get connection status
      getConnectionStatus: () => {
        const state = get();
        return {
          isConnected: state.isConnected,
          isConnecting: state.isConnecting,
          hasError: state.connectionError !== null,
          error: state.connectionError
        };
      },

      // Get recent connection history
      getConnectionHistory: (limit = 5) => {
        const state = get();
        return state.connectionHistory.slice(0, limit);
      },

      // Validate wallet address
      validateWalletAddress: (address) => {
        return safeWallet(address) !== null;
      },

      // Validate chain
      validateChain: (chain) => {
        return safeChain(chain) !== null;
      }
    }),
    {
      name: 'Trustfun-wallet-store',
      partialize: (state) => ({
        wallet: state.wallet,
        chain: state.chain,
        connectionHistory: state.connectionHistory
      })
    }
  )
);

export default useWalletStore; 