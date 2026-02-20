"use client";

import React, { createContext, useContext, useReducer, useCallback, useRef, useEffect } from 'react';
import { queryClient } from '../providers/QueryProvider';
import { useHoldersPersistence } from '../hooks/usePersistence';

// Initial state
const initialState = {
  // Core holder state
  holders: [],
  isLoading: true,
  holderMetrics: {
    totalHolders: 0,
    topHolders: [],
    distribution: {},
  },
  totalHoldersCount: 0,
  holdersMap: {},
  devWallets: [],
  addressesHoldingToken: [],
  initialDataLoaded: false,
  hasInitialFetchCompleted: false,
  currentMintId: null,
  updateBatchTimeout: null,
  pendingUpdates: [],
  lastBalanceUpdate: {},
  sortedHolders: [],
  currentTop50Addresses: [],
  tokenAccountSubscriptions: {},
  solBalanceSubscriptions: {},
  abortController: null,
  fetchingTabs: [],

  // Additional state for compatibility
  connection: null,
  coinData: null,
  tokenPrice: 0,
  tokenSolPrice: 0,
  isScanActive: false,

  // Error handling
  errors: {}
};

// Action types
const HoldersActionTypes = {
  SET_HOLDERS: 'SET_HOLDERS',
  SET_LOADING: 'SET_LOADING',
  SET_HOLDER_METRICS: 'SET_HOLDER_METRICS',
  SET_TOTAL_HOLDERS_COUNT: 'SET_TOTAL_HOLDERS_COUNT',
  SET_HOLDERS_MAP: 'SET_HOLDERS_MAP',
  SET_DEV_WALLETS: 'SET_DEV_WALLETS',
  SET_ADDRESSES_HOLDING_TOKEN: 'SET_ADDRESSES_HOLDING_TOKEN',
  SET_INITIAL_DATA_LOADED: 'SET_INITIAL_DATA_LOADED',
  SET_HAS_INITIAL_FETCH_COMPLETED: 'SET_HAS_INITIAL_FETCH_COMPLETED',
  SET_CURRENT_MINT_ID: 'SET_CURRENT_MINT_ID',
  SET_SORTED_HOLDERS: 'SET_SORTED_HOLDERS',
  SET_CURRENT_TOP_50_ADDRESSES: 'SET_CURRENT_TOP_50_ADDRESSES',
  SET_CONNECTION: 'SET_CONNECTION',
  SET_COIN_DATA: 'SET_COIN_DATA',
  SET_TOKEN_PRICE: 'SET_TOKEN_PRICE',
  SET_TOKEN_SOL_PRICE: 'SET_TOKEN_SOL_PRICE',
  SET_SCAN_ACTIVE: 'SET_SCAN_ACTIVE',
  SET_ERROR: 'SET_ERROR',
  CLEAR_ERROR: 'CLEAR_ERROR',
  RESET_STATE: 'RESET_STATE',
  SET_TOKEN_ACCOUNT_SUBSCRIPTIONS: 'SET_TOKEN_ACCOUNT_SUBSCRIPTIONS',
  SET_SOL_BALANCE_SUBSCRIPTIONS: 'SET_SOL_BALANCE_SUBSCRIPTIONS',
  SET_STATE: 'SET_STATE'
};

// Reducer
function holdersReducer(state, action) {
  switch (action.type) {
    case HoldersActionTypes.SET_HOLDERS:
      return { ...state, holders: action.payload };

    case HoldersActionTypes.SET_LOADING:
      return { ...state, isLoading: action.payload };

    case HoldersActionTypes.SET_HOLDER_METRICS:
      return { ...state, holderMetrics: { ...state.holderMetrics, ...action.payload } };

    case HoldersActionTypes.SET_TOTAL_HOLDERS_COUNT:
      return { ...state, totalHoldersCount: action.payload };

    case HoldersActionTypes.SET_HOLDERS_MAP:
      return { ...state, holdersMap: action.payload };

    case HoldersActionTypes.SET_DEV_WALLETS:
      return { ...state, devWallets: action.payload };

    case HoldersActionTypes.SET_ADDRESSES_HOLDING_TOKEN:
      return { ...state, addressesHoldingToken: action.payload };

    case HoldersActionTypes.SET_INITIAL_DATA_LOADED:
      return { ...state, initialDataLoaded: action.payload };

    case HoldersActionTypes.SET_HAS_INITIAL_FETCH_COMPLETED:
      return { ...state, hasInitialFetchCompleted: action.payload };

    case HoldersActionTypes.SET_CURRENT_MINT_ID:
      return { ...state, currentMintId: action.payload };

    case HoldersActionTypes.SET_SORTED_HOLDERS:
      return { ...state, sortedHolders: action.payload };

    case HoldersActionTypes.SET_CURRENT_TOP_50_ADDRESSES:
      return { ...state, currentTop50Addresses: action.payload };

    case HoldersActionTypes.SET_CONNECTION:
      return { ...state, connection: action.payload };

    case HoldersActionTypes.SET_COIN_DATA:
      return { ...state, coinData: action.payload };

    case HoldersActionTypes.SET_TOKEN_PRICE:
      return { ...state, tokenPrice: action.payload };

    case HoldersActionTypes.SET_TOKEN_SOL_PRICE:
      return { ...state, tokenSolPrice: action.payload };

    case HoldersActionTypes.SET_SCAN_ACTIVE:
      return { ...state, isScanActive: action.payload };

    case HoldersActionTypes.SET_ERROR:
      return { ...state, errors: { ...state.errors, [action.payload.key]: action.payload.error } };

    case HoldersActionTypes.CLEAR_ERROR:
      const clearedErrors = { ...state.errors };
      delete clearedErrors[action.payload];
      return { ...state, errors: clearedErrors };

    case HoldersActionTypes.RESET_STATE:
      return { ...initialState };

    case HoldersActionTypes.SET_STATE:
      return { ...state, ...action.payload };

    case HoldersActionTypes.SET_TOKEN_ACCOUNT_SUBSCRIPTIONS:
      return { ...state, tokenAccountSubscriptions: action.payload };

    case HoldersActionTypes.SET_SOL_BALANCE_SUBSCRIPTIONS:
      return { ...state, solBalanceSubscriptions: action.payload };

    default:
      return state;
  }
}

// Context
const HoldersContext = createContext();

// Provider component
export function HoldersProvider({ children }) {
  const [state, dispatch] = useReducer(holdersReducer, initialState);
  const abortControllerRef = useRef(null);
  const updateBatchTimeoutRef = useRef(null);

  // Persistence integration
  const { saveState, loadState, clearState } = useHoldersPersistence(state, (newState) => {
    dispatch({ type: HoldersActionTypes.SET_STATE, payload: newState });
  });

  // Action creators
  const setHolders = useCallback((holders) => {
    dispatch({ type: HoldersActionTypes.SET_HOLDERS, payload: holders });
  }, []);

  const setLoading = useCallback((loading) => {
    dispatch({ type: HoldersActionTypes.SET_LOADING, payload: loading });
  }, []);

  const setHolderMetrics = useCallback((metrics) => {
    dispatch({ type: HoldersActionTypes.SET_HOLDER_METRICS, payload: metrics });
  }, []);

  const setTotalHoldersCount = useCallback((count) => {
    dispatch({ type: HoldersActionTypes.SET_TOTAL_HOLDERS_COUNT, payload: count });
  }, []);

  const setHoldersMap = useCallback((holdersMap) => {
    dispatch({ type: HoldersActionTypes.SET_HOLDERS_MAP, payload: holdersMap });
  }, []);

  const setDevWallets = useCallback((devWallets) => {
    dispatch({ type: HoldersActionTypes.SET_DEV_WALLETS, payload: devWallets });
  }, []);

  const setAddressesHoldingToken = useCallback((addresses) => {
    dispatch({ type: HoldersActionTypes.SET_ADDRESSES_HOLDING_TOKEN, payload: addresses });
  }, []);

  const setInitialDataLoaded = useCallback((loaded) => {
    dispatch({ type: HoldersActionTypes.SET_INITIAL_DATA_LOADED, payload: loaded });
  }, []);

  const setHasInitialFetchCompleted = useCallback((completed) => {
    dispatch({ type: HoldersActionTypes.SET_HAS_INITIAL_FETCH_COMPLETED, payload: completed });
  }, []);

  const setCurrentMintId = useCallback((mintId) => {
    dispatch({ type: HoldersActionTypes.SET_CURRENT_MINT_ID, payload: mintId });
  }, []);

  const setSortedHolders = useCallback((sortedHolders) => {
    dispatch({ type: HoldersActionTypes.SET_SORTED_HOLDERS, payload: sortedHolders });
  }, []);

  const setCurrentTop50Addresses = useCallback((addresses) => {
    dispatch({ type: HoldersActionTypes.SET_CURRENT_TOP_50_ADDRESSES, payload: addresses });
  }, []);

  const setConnection = useCallback((connection) => {
    dispatch({ type: HoldersActionTypes.SET_CONNECTION, payload: connection });
  }, []);

  const setCoinData = useCallback((coinData) => {
    dispatch({ type: HoldersActionTypes.SET_COIN_DATA, payload: coinData });
  }, []);

  const setTokenPrice = useCallback((tokenPrice) => {
    dispatch({ type: HoldersActionTypes.SET_TOKEN_PRICE, payload: tokenPrice });
  }, []);

  const setTokenSolPrice = useCallback((tokenSolPrice) => {
    dispatch({ type: HoldersActionTypes.SET_TOKEN_SOL_PRICE, payload: tokenSolPrice });
  }, []);

  const setScanActive = useCallback((isScanActive) => {
    dispatch({ type: HoldersActionTypes.SET_SCAN_ACTIVE, payload: isScanActive });
  }, []);

  const setError = useCallback((key, error) => {
    dispatch({ type: HoldersActionTypes.SET_ERROR, payload: { key, error } });
  }, []);

  const clearError = useCallback((key) => {
    dispatch({ type: HoldersActionTypes.CLEAR_ERROR, payload: key });
  }, []);

  // Holder management functions
  const fetchInitialHolders = useCallback(async (mintId) => {
    try {
      setLoading(true);
      setCurrentMintId(mintId);

      // Direct fetch call for holders via proxy
      const response = await fetch(`/api/tokens/${mintId}/holders`);
      if (response.ok) {
        const holders = await response.json();
        setHolders(holders);
      }

      setInitialDataLoaded(true);
      setHasInitialFetchCompleted(true);
    } catch (error) {
      setError('fetchInitialHolders', error);
      throw error;
    } finally {
      setLoading(false);
    }
  }, [setLoading, setCurrentMintId, setInitialDataLoaded, setHasInitialFetchCompleted, setError]);


  const unsubscribeFromAll = useCallback(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }

    if (updateBatchTimeoutRef.current) {
      clearTimeout(updateBatchTimeoutRef.current);
      updateBatchTimeoutRef.current = null;
    }
  }, []);

  const fastReset = useCallback(() => {
    // Reset all state
    dispatch({ type: HoldersActionTypes.RESET_STATE });

    // Clear refs
    abortControllerRef.current = null;
    updateBatchTimeoutRef.current = null;
  }, []);

  const updateHoldersBatch = useCallback((updates) => {
    // Process batch updates
    const newHoldersMap = new Map(state.holdersMap);
    const newSortedHolders = [...state.sortedHolders];

    updates.forEach(update => {
      if (newHoldersMap.has(update.address)) {
        const existingHolder = newHoldersMap.get(update.address);
        const updatedHolder = { ...existingHolder, ...update };
        newHoldersMap.set(update.address, updatedHolder);

        // Update in sorted array
        const index = newSortedHolders.findIndex(h => h.address === update.address);
        if (index !== -1) {
          newSortedHolders[index] = updatedHolder;
        }
      }
    });

    // Sort by balance
    newSortedHolders.sort((a, b) => (b.balance || 0) - (a.balance || 0));

    setHoldersMap(Array.from(newHoldersMap.entries()));
    setSortedHolders(newSortedHolders);

    // Update top 50 addresses
    const top50 = newSortedHolders.slice(0, 50).map(h => h.address);
    setCurrentTop50Addresses(top50);
  }, [state.holdersMap, state.sortedHolders, setHoldersMap, setSortedHolders, setCurrentTop50Addresses]);

  const calculateHolderMetrics = useCallback(() => {
    const totalHolders = state.holders.length;
    const topHolders = state.sortedHolders.slice(0, 20);

    // Calculate distribution
    const distribution = {
      whales: state.sortedHolders.filter(h => (h.balance || 0) > 1000000).length,
      dolphins: state.sortedHolders.filter(h => (h.balance || 0) > 100000 && (h.balance || 0) <= 1000000).length,
      fish: state.sortedHolders.filter(h => (h.balance || 0) <= 100000).length
    };

    setHolderMetrics({
      totalHolders,
      topHolders,
      distribution
    });

    setTotalHoldersCount(totalHolders);
  }, [state.holders.length, state.sortedHolders, setHolderMetrics, setTotalHoldersCount]);

  // Fetch holders data using React Query
  const fetchHoldersData = useCallback(async (tokenAddress) => {
    try {
      setLoading(true);
      setCurrentMintId(tokenAddress);

      const response = await fetch(`/api/tokens/${tokenAddress}/holders`);
      if (!response.ok) throw new Error('Failed to fetch holders');

      const data = await response.json();

      setHolders(data.holders || []);
      setTotalHoldersCount(data.totalCount || 0);
      setHolderMetrics(data.metrics || state.holderMetrics);
      setInitialDataLoaded(true);
      setHasInitialFetchCompleted(true);
    } catch (error) {
      setError('fetchHoldersData', error);
      throw error;
    } finally {
      setLoading(false);
    }
  }, [setLoading, setCurrentMintId, setHolders, setTotalHoldersCount, setHolderMetrics, setInitialDataLoaded, setHasInitialFetchCompleted, setError, state.holderMetrics]);

  // Get stats for monitoring
  const getStats = useCallback(() => {
    return {
      totalHolders: state.totalHoldersCount,
      activeSubscriptions: state.tokenAccountSubscriptions.size + state.solBalanceSubscriptions.size,
      pendingUpdates: state.pendingUpdates.size,
      isScanActive: state.isScanActive,
    };
  }, [state]);

  // Missing functions from holdersStore
  const cleanupAsync = useCallback(() => {
    if (updateBatchTimeoutRef.current) {
      clearTimeout(updateBatchTimeoutRef.current);
      updateBatchTimeoutRef.current = null;
    }

    (async () => {
      const programSubscription = state.tokenAccountSubscriptions.get('PROGRAM_SUBSCRIPTION');
      if (programSubscription && state.connection && typeof programSubscription === 'number' && programSubscription > 0) {
        try {
          state.connection.removeProgramAccountChangeListener(programSubscription);
        } catch (error) {
          console.warn('Error removing program subscription:', error);
        }
      }

      // Clean up token account subscriptions
      Array.from(state.tokenAccountSubscriptions.entries()).forEach(([key, subscriptionId]) => {
        if (key !== 'PROGRAM_SUBSCRIPTION' && state.connection) {
          try {
            if (typeof subscriptionId === 'number' && subscriptionId > 0) {
              state.connection.removeAccountChangeListener(subscriptionId);
            }
          } catch (error) {
            console.warn('Error removing token account subscription:', error);
          }
        }
      });

      // Clean up SOL balance subscriptions
      Array.from(state.solBalanceSubscriptions.values()).forEach((subscriptionId) => {
        if (state.connection) {
          try {
            if (typeof subscriptionId === 'number' && subscriptionId > 0) {
              state.connection.removeAccountChangeListener(subscriptionId);
            }
          } catch (error) {
            console.warn('Error removing SOL balance subscription:', error);
          }
        }
      });
    })();

    dispatch({
      type: HoldersActionTypes.SET_TOKEN_ACCOUNT_SUBSCRIPTIONS,
      payload: []
    });
    dispatch({
      type: HoldersActionTypes.SET_SOL_BALANCE_SUBSCRIPTIONS,
      payload: []
    });
    dispatch({
      type: HoldersActionTypes.SET_CURRENT_TOP_50_ADDRESSES,
      payload: []
    });
  }, [state.tokenAccountSubscriptions, state.solBalanceSubscriptions, state.connection]);

  // Effect to calculate metrics when holders change
  useEffect(() => {
    if (state.holders.length > 0) {
      calculateHolderMetrics();
    }
  }, [state.holders, calculateHolderMetrics]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      unsubscribeFromAll();
    };
  }, [unsubscribeFromAll]);

  const contextValue = {
    // State
    ...state,

    // Actions
    setHolders,
    setLoading,
    setHolderMetrics,
    setTotalHoldersCount,
    setHoldersMap,
    setDevWallets,
    setAddressesHoldingToken,
    setInitialDataLoaded,
    setHasInitialFetchCompleted,
    setCurrentMintId,
    setSortedHolders,
    setCurrentTop50Addresses,
    setConnection,
    setCoinData,
    setTokenPrice,
    setTokenSolPrice,
    setScanActive,
    setError,
    clearError,

    // Holder functions
    fetchInitialHolders,
    fetchHoldersData,
    unsubscribeFromAll,
    fastReset,
    updateHoldersBatch,
    calculateHolderMetrics,
    getStats,
    cleanupAsync,

    // Refs
    abortController: abortControllerRef,
    updateBatchTimeout: updateBatchTimeoutRef
  };

  return (
    <HoldersContext.Provider value={contextValue}>
      {children}
    </HoldersContext.Provider>
  );
}

// Hook to use the context
export function useHoldersContext() {
  const context = useContext(HoldersContext);
  if (!context) {
    throw new Error('useHoldersContext must be used within a HoldersProvider');
  }
  return context;
}

// Legacy compatibility hook
export function useHoldersStore() {
  return useHoldersContext();
}
