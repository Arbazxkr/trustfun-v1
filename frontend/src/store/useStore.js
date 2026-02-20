import { create } from 'zustand';
import api from '../services/api';
import { persist } from 'zustand/middleware';
import secureStorage from '../utils/secureStorage';
// Import state synchronization service
import stateSynchronizationService from '../services/state-synchronization-service';

// Request cancellation and race condition handling
class RequestManager {
  constructor() {
    this.pendingRequests = new Map();
    this.operationQueue = new Map();
    this.requestCounters = new Map();
  }

  // Generate unique request ID
  generateRequestId(operation) {
    const counter = this.requestCounters.get(operation) || 0;
    this.requestCounters.set(operation, counter + 1);
    return `${operation}_${Date.now()}_${counter}`;
  }

  // Cancel previous requests for the same operation
  cancelPreviousRequests(operation) {
    const requests = this.pendingRequests.get(operation) || [];
    requests.forEach(controller => {
      if (controller && !controller.signal.aborted) {
        controller.abort();
      }
    });
    this.pendingRequests.set(operation, []);
  }

  // Add new request
  addRequest(operation, controller) {
    if (!this.pendingRequests.has(operation)) {
      this.pendingRequests.set(operation, []);
    }
    this.pendingRequests.get(operation).push(controller);
  }

  // Remove completed request
  removeRequest(operation, controller) {
    const requests = this.pendingRequests.get(operation) || [];
    const filtered = requests.filter(req => req !== controller);
    this.pendingRequests.set(operation, filtered);
  }

  // Check if operation is in progress
  isOperationInProgress(operation) {
    const requests = this.pendingRequests.get(operation) || [];
    return requests.length > 0;
  }

  // Queue operation to prevent conflicts
  async queueOperation(operation, operationFn) {
    if (this.operationQueue.has(operation)) {
      // Wait for existing operation to complete
      await this.operationQueue.get(operation);
    }

    const operationPromise = operationFn();
    this.operationQueue.set(operation, operationPromise);

    try {
      const result = await operationPromise;
      return result;
    } finally {
      this.operationQueue.delete(operation);
    }
  }

  // Abort all pending requests
  abortAll() {
    this.pendingRequests.forEach(requests => {
      requests.forEach(controller => {
        if (controller && !controller.signal.aborted) {
          controller.abort();
        }
      });
    });
    this.pendingRequests.clear();
  }
}

// Create global request manager instance
const requestManager = new RequestManager();

function safeWallet(val) {
  return typeof val === 'string' && val.length > 20 ? val : null;
}

function safeChain(val) {
  return typeof val === 'string' && val.length > 1 ? val : null;
}

const defaultDisplaySettings = {
  paddingX: 16,
  paddingY: 16,
  syncPadding: true,
  cardBg: '#18191c',
  gridBg: '#111',
  border: '#66FF99',
};

const defaultAdvancedDisplaySettings = {
  hideSearchBar: false,
  showHiddenTokens: false,
  circleImages: false,
  progressRing: false,
  compactTables: false,
  metrics: { mcap: true, volume: true, fees: false, tx: true },
  fontSize: 'small',
  rowOptions: { marketCap: true, volume: true, fees: false, tx: true, socials: true, holders: true, proTraders: false, devMigrations: false, top10: true, devHolding: true, bundlers: false, dexPaid: false },
};

function safeDisplaySettings(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const { paddingX, paddingY, syncPadding, cardBg, gridBg, border } = raw;
  return {
    paddingX: typeof paddingX === 'number' ? paddingX : 16,
    paddingY: typeof paddingY === 'number' ? paddingY : 16,
    syncPadding: typeof syncPadding === 'boolean' ? syncPadding : true,
    cardBg: cardBg || '#18191c',
    gridBg: gridBg || '#111',
    border: border || '#66FF99',
  };
}

function safeAdvancedSettings(raw) {
  if (!raw || typeof raw !== 'object') return null;
  return raw;
}

// Initialize secure storage data (will be loaded asynchronously)
let savedWallet = null;
let savedChain = null;
let savedDisplaySettings = null;
let savedAdvancedDisplaySettings = null;

// Load saved data asynchronously
const loadSavedData = async () => {
  try {
    await secureStorage.initialize();
    const [wallet, chain, displaySettings, advancedDisplaySettings] = await Promise.all([
      secureStorage.getItem('wallet'),
      secureStorage.getItem('chain'),
      secureStorage.getItem('displaySettings'),
      secureStorage.getItem('advancedDisplaySettings')
    ]);

    savedWallet = safeWallet(wallet);
    savedChain = safeChain(chain);
    savedDisplaySettings = safeDisplaySettings(displaySettings);
    savedAdvancedDisplaySettings = safeAdvancedSettings(advancedDisplaySettings);

    // Secure storage data loaded
  } catch (error) {
    console.error('❌ Failed to load secure storage data:', error);
  }
};

// Load data on module initialization
loadSavedData();

// Loading state types
const LOADING_STATES = {
  IDLE: 'idle',
  LOADING: 'loading',
  SUCCESS: 'success',
  ERROR: 'error',
  RETRYING: 'retrying',
  CANCELLED: 'cancelled'
};

// Error severity levels
const ERROR_SEVERITY = {
  LOW: 'low',
  MEDIUM: 'medium',
  HIGH: 'high',
  CRITICAL: 'critical'
};

// Operation types for race condition handling
const OPERATION_TYPES = {
  FETCH_TOKENS: 'fetch_tokens',
  FETCH_USER_DATA: 'fetch_user_data',
  CONNECT_WALLET: 'connect_wallet',
  DISCONNECT_WALLET: 'disconnect_wallet',
  BUY_TOKEN: 'buy_token',
  SELL_TOKEN: 'sell_token',
  CREATE_TOKEN: 'create_token',
  UPDATE_SETTINGS: 'update_settings',
  FETCH_ADMIN_QUEUE: 'fetch_admin_queue',
  FETCH_IPF_REFUNDS: 'fetch_ipf_refunds'
};

const useStore = create(
  persist(
    (set, get) => ({
      // === EXISTING STATE ===
      wallet: savedWallet || null,
      chain: savedChain || null,
      tokens: [],
      selectedToken: null,
      flagModal: { open: false, token: null },


      user: null,
      displaySettings: savedDisplaySettings || defaultDisplaySettings,
      advancedDisplaySettings: savedAdvancedDisplaySettings || defaultAdvancedDisplaySettings,
      hasHydrated: false, // <-- hydration state
      setHasHydrated: (v) => set({ hasHydrated: v }),

      // === ENHANCED: RACE CONDITION HANDLING ===

      // Request tracking
      requestState: {
        pendingRequests: new Map(),
        lastRequestId: null,
        operationTimestamps: {},
        cancelledOperations: new Set()
      },

      // Global loading states with request IDs
      globalLoading: {
        app: { state: LOADING_STATES.IDLE, requestId: null },
        wallet: { state: LOADING_STATES.IDLE, requestId: null },
        tokens: { state: LOADING_STATES.IDLE, requestId: null },
        trades: { state: LOADING_STATES.IDLE, requestId: null },
        userData: { state: LOADING_STATES.IDLE, requestId: null },
        blockchain: { state: LOADING_STATES.IDLE, requestId: null }
      },

      // Component-specific loading states with request IDs
      componentLoading: {
        tokenList: { state: LOADING_STATES.IDLE, requestId: null },
        tokenDetails: { state: LOADING_STATES.IDLE, requestId: null },
        buySell: { state: LOADING_STATES.IDLE, requestId: null },
        dashboard: { state: LOADING_STATES.IDLE, requestId: null },
        explorer: { state: LOADING_STATES.IDLE, requestId: null },
        pulse: { state: LOADING_STATES.IDLE, requestId: null },
        rating: { state: LOADING_STATES.IDLE, requestId: null },
        referrals: { state: LOADING_STATES.IDLE, requestId: null }
      },

      // Error states with severity and context
      errors: {
        global: null,
        components: {},
        network: null,
        blockchain: null,
        user: null
      },

      // User feedback states
      feedback: {
        toasts: [],
        modals: {
          error: null,
          confirmation: null,
          info: null
        }
      },

      // Retry states
      retryStates: {
        attempts: {},
        maxAttempts: 3,
        backoffMultiplier: 1.5
      },

      // === RACE CONDITION HANDLING ACTIONS ===

      // Start operation with request ID
      startOperation: (operation, requestId = null) => {
        const id = requestId || requestManager.generateRequestId(operation);

        set((state) => ({
          requestState: {
            ...state.requestState,
            lastRequestId: id,
            operationTimestamps: {
              ...state.requestState.operationTimestamps,
              [operation]: Date.now()
            }
          }
        }));

        return id;
      },

      // Complete operation
      completeOperation: (operation, requestId, success = true) => {
        set((state) => {
          const newState = { ...state };

          // Update global loading if this was a global operation
          if (state.globalLoading[operation]) {
            newState.globalLoading[operation] = {
              state: success ? LOADING_STATES.SUCCESS : LOADING_STATES.ERROR,
              requestId: null
            };
          }

          // Update component loading if this was a component operation
          if (state.componentLoading[operation]) {
            newState.componentLoading[operation] = {
              state: success ? LOADING_STATES.SUCCESS : LOADING_STATES.ERROR,
              requestId: null
            };
          }

          // Clear operation timestamp
          const { [operation]: removed, ...remainingTimestamps } = state.requestState.operationTimestamps;
          newState.requestState.operationTimestamps = remainingTimestamps;

          return newState;
        });
      },

      // Cancel operation
      cancelOperation: (operation, requestId) => {
        set((state) => ({
          requestState: {
            ...state.requestState,
            cancelledOperations: new Set([...state.requestState.cancelledOperations, requestId])
          }
        }));

        // Cancel requests in request manager
        requestManager.cancelPreviousRequests(operation);
      },

      // Check if operation was cancelled
      isOperationCancelled: (requestId) => {
        const state = get();
        return state.requestState.cancelledOperations.has(requestId);
      },

      // Set loading state with request ID
      setLoadingState: (type, key, state, requestId = null) => {
        const loadingState = {
          state,
          requestId,
          timestamp: Date.now()
        };

        if (type === 'global') {
          set((state) => ({
            globalLoading: {
              ...state.globalLoading,
              [key]: loadingState
            }
          }));
        } else if (type === 'component') {
          set((state) => ({
            componentLoading: {
              ...state.componentLoading,
              [key]: loadingState
            }
          }));
        }
      },

      // Clear loading state
      clearLoading: (type, key) => {
        if (type === 'global') {
          set((state) => ({
            globalLoading: {
              ...state.globalLoading,
              [key]: { state: LOADING_STATES.IDLE, requestId: null }
            }
          }));
        } else if (type === 'component') {
          set((state) => ({
            componentLoading: {
              ...state.componentLoading,
              [key]: { state: LOADING_STATES.IDLE, requestId: null }
            }
          }));
        }
      },

      // Clear all loading states
      clearAllLoading: () => {
        set({
          globalLoading: {
            app: { state: LOADING_STATES.IDLE, requestId: null },
            wallet: { state: LOADING_STATES.IDLE, requestId: null },
            tokens: { state: LOADING_STATES.IDLE, requestId: null },
            trades: { state: LOADING_STATES.IDLE, requestId: null },
            userData: { state: LOADING_STATES.IDLE, requestId: null },
            blockchain: { state: LOADING_STATES.IDLE, requestId: null }
          },
          componentLoading: {
            tokenList: { state: LOADING_STATES.IDLE, requestId: null },
            tokenDetails: { state: LOADING_STATES.IDLE, requestId: null },
            buySell: { state: LOADING_STATES.IDLE, requestId: null },
            dashboard: { state: LOADING_STATES.IDLE, requestId: null },
            explorer: { state: LOADING_STATES.IDLE, requestId: null },
            pulse: { state: LOADING_STATES.IDLE, requestId: null },
            rating: { state: LOADING_STATES.IDLE, requestId: null },
            referrals: { state: LOADING_STATES.IDLE, requestId: null }
          }
        });
      },

      // === ERROR HANDLING ACTIONS ===

      // Set error with severity and context
      setError: (type, error, severity = ERROR_SEVERITY.MEDIUM, context = {}) => {
        const errorData = {
          message: error.message || error,
          severity,
          timestamp: Date.now(),
          context,
          id: Date.now().toString()
        };

        set((state) => ({
          errors: {
            ...state.errors,
            [type]: errorData
          }
        }));

        // Auto-clear low severity errors after 5 seconds
        if (severity === ERROR_SEVERITY.LOW) {
          setTimeout(() => get().clearError(type), 5000);
        }
      },

      // Clear specific error
      clearError: (type) => {
        set((state) => ({
          errors: {
            ...state.errors,
            [type]: null
          }
        }));
      },

      // Clear all errors
      clearAllErrors: () => {
        set({
          errors: {
            global: null,
            components: {},
            network: null,
            blockchain: null,
            user: null
          }
        });
      },

      // === USER FEEDBACK ACTIONS ===

      // Show modal
      showModal: (type, content) => {
        set((state) => ({
          feedback: {
            ...state.feedback,
            modals: {
              ...state.feedback.modals,
              [type]: content
            }
          }
        }));
      },

      // Hide modal
      hideModal: (type) => {
        set((state) => ({
          feedback: {
            ...state.feedback,
            modals: {
              ...state.feedback.modals,
              [type]: null
            }
          }
        }));
      },

      // === RETRY LOGIC ===

      // Track retry attempts
      incrementRetryAttempt: (key) => {
        set((state) => ({
          retryStates: {
            ...state.retryStates,
            attempts: {
              ...state.retryStates.attempts,
              [key]: (state.retryStates.attempts[key] || 0) + 1
            }
          }
        }));
      },

      // Reset retry attempts
      resetRetryAttempts: (key) => {
        set((state) => ({
          retryStates: {
            ...state.retryStates,
            attempts: {
              ...state.retryStates.attempts,
              [key]: 0
            }
          }
        }));
      },

      // Check if can retry
      canRetry: (key) => {
        const state = get();
        return state.retryStates.attempts[key] < state.retryStates.maxAttempts;
      },

      // === UTILITY ACTIONS ===

      // Check if any loading is happening
      isAnyLoading: () => {
        const state = get();
        const globalLoading = Object.values(state.globalLoading).some(
          loading => loading.state === LOADING_STATES.LOADING || loading.state === LOADING_STATES.RETRYING
        );
        const componentLoading = Object.values(state.componentLoading).some(
          loading => loading.state === LOADING_STATES.LOADING || loading.state === LOADING_STATES.RETRYING
        );
        return globalLoading || componentLoading;
      },

      // Get loading state for specific key
      getLoadingState: (type, key) => {
        const state = get();
        if (type === 'global') {
          return state.globalLoading[key];
        } else if (type === 'component') {
          return state.componentLoading[key];
        }
        return null;
      },

      // === ENHANCED ASYNC OPERATIONS ===

      // Enhanced fetch tokens with race condition handling
      fetchTokens: async () => {
        const operation = OPERATION_TYPES.FETCH_TOKENS;
        const requestId = get().startOperation(operation);

        // Cancel previous requests
        requestManager.cancelPreviousRequests(operation);

        // Create abort controller
        const controller = new AbortController();
        requestManager.addRequest(operation, controller);

        try {
          get().setLoadingState('global', 'tokens', LOADING_STATES.LOADING, requestId);

          const tokens = await requestManager.queueOperation(operation, async () => {
            const result = await api.getTokens();

            // Check if operation was cancelled
            if (get().isOperationCancelled(requestId)) {
              throw new Error('Operation cancelled');
            }

            return result;
          });

          // Check if operation was cancelled
          if (get().isOperationCancelled(requestId)) {
            return;
          }

          set({ tokens });
          get().completeOperation(operation, requestId, true);
          get().setLoadingState('global', 'tokens', LOADING_STATES.SUCCESS, null);

        } catch (error) {
          if (error.name === 'AbortError' || get().isOperationCancelled(requestId)) {
            get().setLoadingState('global', 'tokens', LOADING_STATES.CANCELLED, null);
            return;
          }

          get().setError('global', error, ERROR_SEVERITY.MEDIUM, { operation, requestId });
          get().completeOperation(operation, requestId, false);
          get().setLoadingState('global', 'tokens', LOADING_STATES.ERROR, null);
        } finally {
          requestManager.removeRequest(operation, controller);
        }
      },

      // Enhanced connect wallet with state synchronization and race condition handling
      connectWallet: async (address, chain) => {
        const operation = OPERATION_TYPES.CONNECT_WALLET;
        const requestId = get().startOperation(operation);

        // Cancel previous requests
        requestManager.cancelPreviousRequests(operation);

        try {
          get().setLoadingState('global', 'wallet', LOADING_STATES.LOADING, requestId);

          // Use state synchronization service for optimistic updates
          const result = await stateSynchronizationService.executeWithOptimisticUpdate(
            'wallet_connect',
            { address, chain },
            // Optimistic update - immediately update UI
            async (data) => {
              // Check if operation was cancelled
              if (get().isOperationCancelled(requestId)) {
                throw new Error('Operation cancelled');
              }

              // Immediately update state for instant UI feedback
              set({ wallet: data.address, chain: data.chain });

              return { connected: true, address: data.address, chain: data.chain };
            },
            // Actual operation - persist to storage
            async (data) => {
              // Check if operation was cancelled
              if (get().isOperationCancelled(requestId)) {
                throw new Error('Operation cancelled');
              }

              // Persist to secure storage
              await Promise.all([
                secureStorage.setItem('wallet', data.address),
                secureStorage.setItem('chain', data.chain)
              ]);

              return { connected: true, address: data.address, chain: data.chain };
            },
            // Rollback operation - revert state on failure
            async (data) => {
              // Revert to previous state
              set({ wallet: null, chain: null });

              // Remove from storage
              await Promise.all([
                secureStorage.removeItem('wallet'),
                secureStorage.removeItem('chain')
              ]);

              return { connected: false, address: null, chain: null };
            }
          );

          // Check if operation was cancelled
          if (get().isOperationCancelled(requestId)) {
            return;
          }

          get().completeOperation(operation, requestId, true);
          get().setLoadingState('global', 'wallet', LOADING_STATES.SUCCESS, null);

          return result;

        } catch (error) {
          if (error.name === 'AbortError' || get().isOperationCancelled(requestId)) {
            get().setLoadingState('global', 'wallet', LOADING_STATES.CANCELLED, null);
            return;
          }

          get().setError('user', error, ERROR_SEVERITY.MEDIUM, { operation, requestId });
          get().completeOperation(operation, requestId, false);
          get().setLoadingState('global', 'wallet', LOADING_STATES.ERROR, null);

          throw error;
        }
      },

      // Enhanced disconnect wallet
      disconnectWallet: () => {
        const operation = OPERATION_TYPES.DISCONNECT_WALLET;
        const requestId = get().startOperation(operation);

        try {
          get().setLoadingState('global', 'wallet', LOADING_STATES.LOADING, requestId);

          set({ wallet: null, chain: null });
          secureStorage.removeItem('wallet');
          secureStorage.removeItem('chain');

          get().completeOperation(operation, requestId, true);
          get().setLoadingState('global', 'wallet', LOADING_STATES.SUCCESS, null);

        } catch (error) {
          get().setError('user', error, ERROR_SEVERITY.MEDIUM, { operation, requestId });
          get().completeOperation(operation, requestId, false);
          get().setLoadingState('global', 'wallet', LOADING_STATES.ERROR, null);
        }
      },



      // === EXISTING ACTIONS (KEPT FOR COMPATIBILITY) ===
      setWallet: async (wallet) => {
        set({ wallet });
        try {
          await secureStorage.setItem('wallet', wallet);
        } catch (error) {
          console.error('Failed to save wallet to secure storage:', error);
        }
      },
      setTokens: tokens => set({ tokens }),
      setUser: user => set({ user }),


      // === TOKEN CREATION LOADING STATES ===
      isCreatingToken: false,
      isDeployingToken: false,
      isUploadingMetadata: false,
      setIsCreatingToken: (value) => set({ isCreatingToken: value }),
      setIsDeployingToken: (value) => set({ isDeployingToken: value }),
      setIsUploadingMetadata: (value) => set({ isUploadingMetadata: value }),

      setDisplaySettings: async (settings) => {
        set({ displaySettings: settings });
        try {
          await secureStorage.setItem('displaySettings', JSON.stringify(settings));
        } catch (error) {
          console.error('Failed to save display settings to secure storage:', error);
        }
      },

      setAdvancedDisplaySettings: async (settings) => {
        set({ advancedDisplaySettings: settings });
        try {
          await secureStorage.setItem('advancedDisplaySettings', JSON.stringify(settings));
        } catch (error) {
          console.error('Failed to save advanced display settings to secure storage:', error);
        }
      },

      selectToken: (token) => set({ selectedToken: token }),

      // Advanced Chart State
      chartType: 'Candlestick', // 'Line', 'Candlestick', 'Area', 'Baseline'
      timeframe: '1m', // '1m', '5m', '15m', '1h', '1D'
      metric: 'Price', // 'Price', 'Market Cap', 'Volume'
      overlays: { buySellBubbles: true },
      volumeVisible: true,
      logScale: false,
      autoUpdate: true,

      setChartType: chartType => set({ chartType }),
      setTimeframe: timeframe => set({ timeframe }),
      setMetric: metric => set({ metric }),
      setOverlays: overlays => set({ overlays }),
      setVolumeVisible: volumeVisible => set({ volumeVisible }),
      setLogScale: logScale => set({ logScale }),
      setAutoUpdate: autoUpdate => set({ autoUpdate }),

      // Tracked wallets and emoji mapping for chart overlays
      trackedWallets: [], // array of wallet addresses
      walletEmojis: {}, // { [wallet]: emoji }
      addTrackedWallet: wallet => set(state => ({ trackedWallets: [...state.trackedWallets, wallet] })),
      removeTrackedWallet: wallet => set(state => ({ trackedWallets: state.trackedWallets.filter(w => w !== wallet) })),
      setWalletEmoji: (wallet, emoji) => set(state => ({ walletEmojis: { ...state.walletEmojis, [wallet]: emoji } })),
    }),
    {
      name: 'Trustfun-store',
      partialize: (state) => ({
        wallet: state.wallet,
        chain: state.chain,
        displaySettings: state.displaySettings,
        advancedDisplaySettings: state.advancedDisplaySettings
      }),
      // Add hydration callback
      onRehydrateStorage: () => (state) => {
        state.setHasHydrated(true);
      }
    }
  )
);

// Export request manager for external use
export { requestManager, OPERATION_TYPES, LOADING_STATES, ERROR_SEVERITY };

export default useStore;
