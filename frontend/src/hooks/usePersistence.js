/**
 * usePersistence Hook for React Context
 * Replaces Zustand persist middleware functionality
 * Following pump.fun pattern for persistence
 */

import { useEffect, useRef, useCallback } from 'react';

// Persistence configuration
const PERSISTENCE_CONFIG = {
  // Storage keys
  keys: {
    main: 'Trustfun-main-context',
    trading: 'Trustfun-trading-context',
    nats: 'Trustfun-nats-context',
    holders: 'Trustfun-holders-context'
  },

  // Storage options
  options: {
    serialize: JSON.stringify,
    deserialize: JSON.parse,
    storage: typeof window !== 'undefined' ? localStorage : null
  },

  // Migration support
  version: 1,

  // Debounce delay for saves
  saveDebounceMs: 500
};

/**
 * Custom hook for persistence in React Context
 * @param {string} key - Storage key
 * @param {object} state - Current state to persist
 * @param {function} setState - State setter function
 * @param {function} partialize - Function to select what to persist (optional)
 * @param {function} onRehydrate - Callback when state is rehydrated (optional)
 */
export const usePersistence = (key, state, setState, partialize = null, onRehydrate = null) => {
  const saveTimeoutRef = useRef(null);
  const isInitializedRef = useRef(false);

  // Save state to storage
  const saveState = useCallback((stateToSave) => {
    if (!PERSISTENCE_CONFIG.options.storage) return;

    try {
      // Use partialize function if provided, otherwise save all state
      const dataToSave = partialize ? partialize(stateToSave) : stateToSave;

      // Add version info
      const persistedData = {
        version: PERSISTENCE_CONFIG.version,
        data: dataToSave,
        timestamp: Date.now()
      };

      // Save to storage
      PERSISTENCE_CONFIG.options.storage.setItem(
        key,
        PERSISTENCE_CONFIG.options.serialize(persistedData)
      );
    } catch (error) {
      console.error(`❌ Failed to persist state for ${key}:`, error);
    }
  }, [key, partialize]);

  // Load state from storage
  const loadState = useCallback(() => {
    if (!PERSISTENCE_CONFIG.options.storage) return null;

    try {
      const stored = PERSISTENCE_CONFIG.options.storage.getItem(key);
      if (!stored) return null;

      const parsed = PERSISTENCE_CONFIG.options.deserialize(stored);

      // Check version compatibility
      if (parsed.version !== PERSISTENCE_CONFIG.version) {
        console.warn(`⚠️ Version mismatch for ${key}, clearing storage`);
        PERSISTENCE_CONFIG.options.storage.removeItem(key);
        return null;
      }

      return parsed.data;
    } catch (error) {
      console.error(`❌ Failed to load state for ${key}:`, error);
      // Clear corrupted data
      PERSISTENCE_CONFIG.options.storage.removeItem(key);
      return null;
    }
  }, [key]);

  // Debounced save function
  const debouncedSave = useCallback((stateToSave) => {
    if (saveTimeoutRef.current) {
      clearTimeout(saveTimeoutRef.current);
    }

    saveTimeoutRef.current = setTimeout(() => {
      saveState(stateToSave);
    }, PERSISTENCE_CONFIG.saveDebounceMs);
  }, [saveState]);

  // Initialize persistence on mount
  useEffect(() => {
    if (isInitializedRef.current) return;

    const loadedState = loadState();
    if (loadedState) {
      setState(loadedState);
      if (onRehydrate) {
        onRehydrate(loadedState);
      }
    }

    isInitializedRef.current = true;
  }, [loadState, setState, onRehydrate]);

  // Save state when it changes
  useEffect(() => {
    if (!isInitializedRef.current) return;

    debouncedSave(state);
  }, [state, debouncedSave]);

  // Cleanup timeout on unmount
  useEffect(() => {
    return () => {
      if (saveTimeoutRef.current) {
        clearTimeout(saveTimeoutRef.current);
      }
    };
  }, []);

  return {
    saveState,
    loadState,
    clearState: () => {
      if (PERSISTENCE_CONFIG.options.storage) {
        PERSISTENCE_CONFIG.options.storage.removeItem(key);
      }
    }
  };
};

/**
 * Higher-order function to create persistence for specific context
 * @param {string} key - Storage key
 * @param {function} partialize - Function to select what to persist
 * @param {function} onRehydrate - Callback when state is rehydrated
 */
export const createPersistence = (key, partialize = null, onRehydrate = null) => {
  return (state, setState) => usePersistence(key, state, setState, partialize, onRehydrate);
};

// Pre-configured persistence hooks for each context
export const useMainPersistence = createPersistence(
  PERSISTENCE_CONFIG.keys.main,
  (state) => ({
    // Persist essential state only
    wallet: state.wallet,
    chain: state.chain,
    connectionType: state.connectionType,
    shouldAutoReconnect: state.shouldAutoReconnect,
    displaySettings: state.displaySettings,
    advancedDisplaySettings: state.advancedDisplaySettings,
    language: state.language,
    currency: state.currency,
    timezone: state.timezone,
    dateFormat: state.dateFormat,
    showConnectModal: state.showConnectModal,
    chartType: state.chartType,
    timeframe: state.timeframe,
    metric: state.metric,
    overlays: state.overlays,
    volumeVisible: state.volumeVisible,
    logScale: state.logScale,
    autoUpdate: state.autoUpdate,
    trackedWallets: state.trackedWallets,
    walletEmojis: state.walletEmojis
  })
);

export const useTradingPersistence = createPersistence(
  PERSISTENCE_CONFIG.keys.trading,
  (state) => ({
    // Only persist settings and metrics, not live data
    tradingSettings: state.tradingSettings,
    tradingMetrics: state.tradingMetrics,
    filters: state.filters,
    sortBy: state.sortBy,
    portfolioValue: state.portfolioValue,
    unrealizedPnL: state.unrealizedPnL,
    realizedPnL: state.realizedPnL
  })
);

export const useNatsPersistence = createPersistence(
  PERSISTENCE_CONFIG.keys.nats,
  (state) => ({
    // Only persist settings and health data, not live connections
    natsSettings: state.natsSettings,
    connectionHealth: state.connectionHealth,
    performanceMetrics: state.performanceMetrics
  })
);

export const useHoldersPersistence = createPersistence(
  PERSISTENCE_CONFIG.keys.holders,
  (state) => ({
    // Only persist essential state, not subscriptions or connections
    holderMetrics: state.holderMetrics,
    totalHoldersCount: state.totalHoldersCount,
    devWallets: Array.from(state.devWallets || []),
    isScanActive: state.isScanActive
  })
);

export default usePersistence;
