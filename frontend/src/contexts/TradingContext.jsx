"use client";

import React, { createContext, useContext, useReducer, useCallback, useRef, useEffect } from 'react';
import { queryClient } from '../providers/QueryProvider';
import { LOADING_STATES } from '../store/types';
import { useTradingPersistence } from '../hooks/usePersistence';
import solanaSubscriptionService from '../services/solanaSubscriptionService';

// Initial state
const initialState = {
  // Core trading state
  trades: [],
  liveTrades: [],
  pausedTrades: [],
  isLoading: false,
  isConnected: false,
  isConnecting: false,
  connectionStatus: 'DISCONNECTED',
  connectionError: null,
  currentToken: null,
  recentTrades: [],
  tradeHistory: [],

  // Trading metrics
  tradingMetrics: {
    totalVolume: 0,
    totalTrades: 0,
    averageTradeSize: 0,
    buySellRatio: 0,
  },

  // Subscriptions and connections
  subscriptions: {},
  componentSubscriptions: {},
  abortController: null,
  updateBatchTimeout: null,
  pendingTradeUpdates: [],
  lastTradeUpdate: {},

  // Trading settings
  tradingSettings: {
    soundAlertsEnabled: true,
    toastDuration: 5,
    pauseOnHover: true,
    showLargeTrades: true,
    minTradeSize: 0.1,
  },

  // Portfolio data
  walletBalances: {},
  portfolioValue: 0,
  unrealizedPnL: 0,
  realizedPnL: 0,
  filters: { search: '' },
  sortBy: { field: 'trending' },
  featuredTokens: [],

  // Simplified loading states - basic boolean flags
  loading: {
    trades: false,
    liveTrades: false,
    tradingMetrics: false,
    portfolio: false,
    wallet: false,
    tokens: false,
    userData: false,
    buySell: false,
    dashboard: false,
    explorer: false
  },

  // Additional state for compatibility (from other stores)
  tokens: [],
  wallet: null,
  chain: null,
  user: null,
  userProfile: null,
  isAuthenticated: false,
  tokenBalances: [],

  // Normalized token state (from tokenStore)
  normalizedTokens: {
    byId: {},
    allIds: [],
    byCreator: {},
    byStatus: {},
    byChain: {},
    bySymbol: {},
    byAddress: {}
  },
  cacheTimestamps: {},
  cacheTTLms: 120000, // 2 minutes
  selectedToken: null,
  isRefreshing: false,
  lastFetch: null,
  pagination: {
    page: 0,
    limit: 50,
    offset: 0,
    total: 0,
    hasMore: true
  },

  // Wallet connection state (from walletStore)
  connectionType: null,
  shouldAutoReconnect: false,
  walletInfo: {
    balance: null,
    network: null,
    lastSync: null
  },
  connectionHistory: [],

  // User preferences and data (from userStore)
  userPreferences: {
    notifications: { email: true, push: true, sms: false },
    privacy: { profileVisible: true, showWallet: false, showHoldings: false },
    trading: { confirmTrades: true, autoApprove: false, riskLevel: 'medium' }
  },
  userStats: {
    totalTrades: 0,
    successfulTrades: 0,
    totalVolume: 0,
    joinDate: null,
    lastActive: null
  },
  userActivity: [],
  userTokens: { owned: [], created: [], favorited: [] },
  userEarnings: { total: 0, thisMonth: 0, thisWeek: 0, history: [] },
  creatorDashboardCache: {},

  // Error and retry state (from errorStore)
  retryStates: {
    attempts: {},
    maxAttempts: 3,
    backoffMultiplier: 1.5,
    retryDelays: {}
  },
  errorHistory: [],
  errorAnalytics: {
    totalErrors: 0,
    errorsByType: {},
    errorsBySeverity: {},
    lastErrorTime: null
  },
  timeoutIds: {},

  // Token creation state
  tokenCreation: {
    isCreatingToken: false,
    isDeployingToken: false,
    isUploadingMetadata: false
  },
  loadedContent: {
    tokens: false,
    pulseMetrics: false,
    userData: false,
    wallet: false,
    blockchain: false
  },

  // Loading states
  loadingStates: {},
  errors: {}
};

// Action types
const TradingActionTypes = {
  SET_TRADES: 'SET_TRADES',
  SET_LIVE_TRADES: 'SET_LIVE_TRADES',
  ADD_LIVE_TRADE: 'ADD_LIVE_TRADE',
  SET_PAUSED_TRADES: 'SET_PAUSED_TRADES',
  SET_LOADING: 'SET_LOADING',
  SET_CONNECTED: 'SET_CONNECTED',
  SET_CONNECTING: 'SET_CONNECTING',
  SET_CONNECTION_STATUS: 'SET_CONNECTION_STATUS',
  SET_CONNECTION_ERROR: 'SET_CONNECTION_ERROR',
  SET_CURRENT_TOKEN: 'SET_CURRENT_TOKEN',
  SET_RECENT_TRADES: 'SET_RECENT_TRADES',
  SET_TRADE_HISTORY: 'SET_TRADE_HISTORY',
  SET_TRADING_METRICS: 'SET_TRADING_METRICS',
  SET_TRADING_SETTINGS: 'SET_TRADING_SETTINGS',
  SET_WALLET_BALANCES: 'SET_WALLET_BALANCES',
  SET_PORTFOLIO_VALUE: 'SET_PORTFOLIO_VALUE',
  SET_UNREALIZED_PNL: 'SET_UNREALIZED_PNL',
  SET_REALIZED_PNL: 'SET_REALIZED_PNL',
  SET_FILTERS: 'SET_FILTERS',
  SET_SORT_BY: 'SET_SORT_BY',
  SET_SUBSCRIPTIONS: 'SET_SUBSCRIPTIONS',
  ADD_SUBSCRIPTION: 'ADD_SUBSCRIPTION',
  REMOVE_SUBSCRIPTION: 'REMOVE_SUBSCRIPTION',
  UPDATE_FEATURED_TOKENS: 'UPDATE_FEATURED_TOKENS',
  SET_USER: 'SET_USER',
  SET_ERROR: 'SET_ERROR',
  CLEAR_ERROR: 'CLEAR_ERROR',
  RESET_STATE: 'RESET_STATE',
  SET_LAST_TRADE_UPDATE: 'SET_LAST_TRADE_UPDATE',
  SET_STATE: 'SET_STATE',
  SET_PAGINATION: 'SET_PAGINATION'
};

// Reducer
function tradingReducer(state, action) {
  switch (action.type) {
    case TradingActionTypes.SET_TRADES:
      return { ...state, trades: action.payload };

    case TradingActionTypes.SET_LIVE_TRADES:
      return { ...state, liveTrades: action.payload };

    case TradingActionTypes.ADD_LIVE_TRADE:
      const newLiveTrades = [...state.liveTrades, action.payload];
      return { ...state, liveTrades: newLiveTrades.slice(-100) }; // Keep last 100 trades

    case TradingActionTypes.SET_PAUSED_TRADES:
      return { ...state, pausedTrades: action.payload };

    case TradingActionTypes.SET_LOADING:
      return { ...state, isLoading: action.payload };

    case TradingActionTypes.SET_CONNECTED:
      return { ...state, isConnected: action.payload };

    case TradingActionTypes.SET_CONNECTING:
      return { ...state, isConnecting: action.payload };

    case TradingActionTypes.SET_CONNECTION_STATUS:
      return { ...state, connectionStatus: action.payload };

    case TradingActionTypes.SET_CONNECTION_ERROR:
      return { ...state, connectionError: action.payload };

    case TradingActionTypes.SET_CURRENT_TOKEN:
      return { ...state, currentToken: action.payload };

    case TradingActionTypes.SET_RECENT_TRADES:
      return { ...state, recentTrades: action.payload };

    case TradingActionTypes.SET_TRADE_HISTORY:
      return { ...state, tradeHistory: action.payload };

    case TradingActionTypes.SET_TRADING_METRICS:
      return { ...state, tradingMetrics: { ...state.tradingMetrics, ...action.payload } };

    case TradingActionTypes.SET_TRADING_SETTINGS:
      return { ...state, tradingSettings: { ...state.tradingSettings, ...action.payload } };

    case TradingActionTypes.SET_WALLET_BALANCES:
      return { ...state, walletBalances: action.payload };

    case TradingActionTypes.SET_PORTFOLIO_VALUE:
      return { ...state, portfolioValue: action.payload };

    case TradingActionTypes.SET_UNREALIZED_PNL:
      return { ...state, unrealizedPnL: action.payload };

    case TradingActionTypes.SET_REALIZED_PNL:
      return { ...state, realizedPnL: action.payload };

    case TradingActionTypes.SET_FILTERS:
      return { ...state, filters: { ...state.filters, ...action.payload } };

    case TradingActionTypes.SET_PAGINATION:
      return { ...state, pagination: { ...state.pagination, ...action.payload } };

    case TradingActionTypes.SET_SORT_BY:
      return { ...state, sortBy: action.payload };

    case TradingActionTypes.SET_SUBSCRIPTIONS:
      return { ...state, subscriptions: action.payload };

    case TradingActionTypes.ADD_SUBSCRIPTION:
      return { ...state, subscriptions: { ...state.subscriptions, [action.payload.id]: action.payload.subscription } };

    case TradingActionTypes.REMOVE_SUBSCRIPTION:
      const filteredSubscriptions = { ...state.subscriptions };
      delete filteredSubscriptions[action.payload];
      return { ...state, subscriptions: filteredSubscriptions };

    case TradingActionTypes.SET_ERROR:
      return { ...state, errors: { ...state.errors, [action.payload.key]: action.payload.error } };

    case TradingActionTypes.CLEAR_ERROR:
      const clearedErrors = { ...state.errors };
      delete clearedErrors[action.payload];
      return { ...state, errors: clearedErrors };

    case TradingActionTypes.RESET_STATE:
      return { ...initialState };

    case TradingActionTypes.SET_STATE:
      return { ...state, ...action.payload };

    case TradingActionTypes.SET_LAST_TRADE_UPDATE:
      return { ...state, lastTradeUpdate: action.payload };

    case TradingActionTypes.SET_USER:
      return { ...state, user: action.payload };

    case TradingActionTypes.UPDATE_FEATURED_TOKENS:
      return { ...state, featuredTokens: action.payload.featuredTokens };

    case TradingActionTypes.UPDATE_TOKEN:
      const { tokenId, updates } = action.payload;
      const updatedTokens = state.tokens?.map(token =>
        (token._id === tokenId || token.address === tokenId || token.contractAddress === tokenId)
          ? { ...token, ...updates }
          : token
      );
      return { ...state, tokens: updatedTokens };

    default:
      return state;
  }
}

// Context
const TradingContext = createContext();

// Provider component
export function TradingProvider({ children }) {
  const [state, dispatch] = useReducer(tradingReducer, initialState);
  const abortControllerRef = useRef(null);
  const updateBatchTimeoutRef = useRef(null);
  const stateRef = useRef(state);

  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  // Persistence integration
  const { saveState, loadState, clearState } = useTradingPersistence(state, (newState) => {
    dispatch({ type: TradingActionTypes.SET_STATE, payload: newState });
  });

  // Solana subscription management
  const initializeSolanaSubscriptions = useCallback(async () => {
    try {
      const rpcUrl = process.env.NEXT_PUBLIC_SOLANA_RPC_URL || 'https://mainnet.helius-rpc.com/?api-key=27c7be83-a1d6-4853-aea0-84780643f593';
      await solanaSubscriptionService.initialize(rpcUrl);
    } catch (error) {
      console.error('❌ Failed to initialize Solana subscriptions:', error);
    }
  }, []);

  // Trade subscription management
  const subscribeToTokenTrades = useCallback(async (tokenAddress, onTrade) => {
    try {
      // Register the trade callback first
      solanaSubscriptionService.subscribeToTrades(tokenAddress, onTrade);

      // Find the token in state to get pool/bonding curve address
      const token = state.tokens.find(t =>
        t.address === tokenAddress ||
        t.contractAddress === tokenAddress ||
        t._id === tokenAddress
      );

      if (!token) {
        console.warn(`⚠️ Token not found in state for trade subscription: ${tokenAddress}`);
        return;
      }

      // Skip blockchain subscriptions for draft tokens (they don't exist on-chain yet)
      if (token.status === 'draft') {
        return;
      }

      // Get pool/bonding curve address
      const poolId = token.bondingCurveAddress || token.poolId || token.contractAddress || token.address;

      if (!poolId) {
        console.warn(`⚠️ No pool address found for token: ${tokenAddress}`);
        return;
      }

      // Check if we're already subscribed to this pool (avoid double subscription)
      const existingSubscription = solanaSubscriptionService.subscriptions.get(tokenAddress);
      if (existingSubscription && existingSubscription.poolId === poolId) {
        return;
      }

      // Subscribe to the pool for trade detection
      await solanaSubscriptionService.subscribeToToken(tokenAddress, poolId, (update) => {
        // This callback is for price updates, but trades are detected in the account change handler
      });


    } catch (error) {
      console.error('❌ Failed to subscribe to token trades:', error);
    }
  }, [state.tokens]);

  const unsubscribeFromTokenTrades = useCallback((tokenAddress, onTrade) => {
    try {
      solanaSubscriptionService.unsubscribeFromTrades(tokenAddress, onTrade);
    } catch (error) {
      console.error('❌ Failed to unsubscribe from token trades:', error);
    }
  }, []);

  const subscribeToTokenPrices = useCallback(async (tokens) => {
    if (!tokens || !Array.isArray(tokens)) return;

    for (const token of tokens) {
      try {
        // Only subscribe if token has a valid pool address
        if (token.poolId || token.contractAddress || token.address) {
          const poolId = token.poolId || token.contractAddress || token.address;
          const tokenAddress = token.address || token.contractAddress || token._id;

          await solanaSubscriptionService.subscribeToToken(
            tokenAddress,
            poolId,
            (update) => {
              // Update token in state with real-time data
              dispatch({
                type: TradingActionTypes.UPDATE_TOKEN,
                payload: {
                  tokenId: token._id || tokenAddress,
                  updates: {
                    currentPrice: update.price,
                    marketCap: update.marketCap,
                    lastUpdated: update.timestamp
                  }
                }
              });
            }
          );
        }
      } catch (error) {
        console.error(`❌ Failed to subscribe to token ${token.symbol || token.name}:`, error);
      }
    }
  }, []);

  const unsubscribeFromTokenPrices = useCallback((tokenAddress) => {
    try {
      solanaSubscriptionService.unsubscribeFromToken(tokenAddress);
    } catch (error) {
      console.error(`❌ Failed to unsubscribe from token ${tokenAddress}:`, error);
    }
  }, []);

  const getSolanaSubscriptionStats = useCallback(() => {
    return solanaSubscriptionService.getStats();
  }, []);

  // Action creators
  const setTrades = useCallback((trades) => {
    dispatch({ type: TradingActionTypes.SET_TRADES, payload: trades });
  }, []);

  const setLiveTrades = useCallback((trades) => {
    dispatch({ type: TradingActionTypes.SET_LIVE_TRADES, payload: trades });
  }, []);

  const addLiveTrade = useCallback((trade) => {
    dispatch({ type: TradingActionTypes.ADD_LIVE_TRADE, payload: trade });
  }, []);

  const setPausedTrades = useCallback((trades) => {
    dispatch({ type: TradingActionTypes.SET_PAUSED_TRADES, payload: trades });
  }, []);

  const setLoading = useCallback((loading) => {
    dispatch({ type: TradingActionTypes.SET_LOADING, payload: loading });
  }, []);

  const setConnected = useCallback((connected) => {
    dispatch({ type: TradingActionTypes.SET_CONNECTED, payload: connected });
  }, []);

  const setConnecting = useCallback((connecting) => {
    dispatch({ type: TradingActionTypes.SET_CONNECTING, payload: connecting });
  }, []);

  const setConnectionStatus = useCallback((status) => {
    dispatch({ type: TradingActionTypes.SET_CONNECTION_STATUS, payload: status });
  }, []);

  const setConnectionError = useCallback((error) => {
    dispatch({ type: TradingActionTypes.SET_CONNECTION_ERROR, payload: error });
  }, []);

  const setCurrentToken = useCallback((token) => {
    dispatch({ type: TradingActionTypes.SET_CURRENT_TOKEN, payload: token });
  }, []);

  const setRecentTrades = useCallback((trades) => {
    dispatch({ type: TradingActionTypes.SET_RECENT_TRADES, payload: trades });
  }, []);

  const setTradeHistory = useCallback((history) => {
    dispatch({ type: TradingActionTypes.SET_TRADE_HISTORY, payload: history });
  }, []);

  const setTradingMetrics = useCallback((metrics) => {
    dispatch({ type: TradingActionTypes.SET_TRADING_METRICS, payload: metrics });
  }, []);

  const setTradingSettings = useCallback((settings) => {
    dispatch({ type: TradingActionTypes.SET_TRADING_SETTINGS, payload: settings });
  }, []);

  const setWalletBalances = useCallback((balances) => {
    dispatch({ type: TradingActionTypes.SET_WALLET_BALANCES, payload: balances });
  }, []);

  const setPortfolioValue = useCallback((value) => {
    dispatch({ type: TradingActionTypes.SET_PORTFOLIO_VALUE, payload: value });
  }, []);

  const setUnrealizedPnL = useCallback((pnl) => {
    dispatch({ type: TradingActionTypes.SET_UNREALIZED_PNL, payload: pnl });
  }, []);

  const setRealizedPnL = useCallback((pnl) => {
    dispatch({ type: TradingActionTypes.SET_REALIZED_PNL, payload: pnl });
  }, []);

  const setFilters = useCallback((filters) => {
    // Ensure search is always a string
    const cleanFilters = {
      ...filters,
      search: String(filters.search || '')
    };


    // Clear current tokens when search changes to prevent showing stale results
    if (cleanFilters.search !== state.filters?.search) {
      dispatch({ type: TradingActionTypes.SET_STATE, payload: { tokens: [] } });
      dispatch({
        type: TradingActionTypes.SET_PAGINATION,
        payload: {
          page: 0,
          offset: 0,
          total: 0,
          hasMore: true,
          limit: state.pagination.limit
        }
      });
      // Set a brief loading state for search
      dispatch({ type: TradingActionTypes.SET_LOADING, payload: true });
    }
    dispatch({ type: TradingActionTypes.SET_FILTERS, payload: cleanFilters });
  }, [state.filters?.search, state.pagination.limit]);

  const setSortBy = useCallback((sortBy) => {
    // Handle both object and string formats for backward compatibility
    const sortByObject = typeof sortBy === 'string' ? { field: sortBy } : sortBy;
    const nextField = sortByObject?.field;
    const currentField = state.sortBy?.field;

    if (nextField && nextField !== currentField) {
      dispatch({ type: TradingActionTypes.SET_STATE, payload: { tokens: [] } });
      dispatch({
        type: TradingActionTypes.SET_PAGINATION,
        payload: {
          page: 0,
          offset: 0,
          total: 0,
          hasMore: true,
          limit: state.pagination.limit
        }
      });
      dispatch({ type: TradingActionTypes.SET_LOADING, payload: true });
    }

    dispatch({ type: TradingActionTypes.SET_SORT_BY, payload: sortByObject });
  }, [state.sortBy?.field, state.pagination.limit]);

  const setSort = setSortBy; // Alias for compatibility

  const setError = useCallback((key, error) => {
    dispatch({ type: TradingActionTypes.SET_ERROR, payload: { key, error } });
  }, []);

  const clearError = useCallback((key) => {
    dispatch({ type: TradingActionTypes.CLEAR_ERROR, payload: key });
  }, []);

  const setLastTradeUpdate = useCallback((updates) => {
    dispatch({ type: TradingActionTypes.SET_LAST_TRADE_UPDATE, payload: updates });
  }, []);

  // Subscription management
  const addSubscription = useCallback((id, subscription) => {
    dispatch({ type: TradingActionTypes.ADD_SUBSCRIPTION, payload: { id, subscription } });
  }, []);

  const removeSubscription = useCallback((id) => {
    dispatch({ type: TradingActionTypes.REMOVE_SUBSCRIPTION, payload: id });
  }, []);

  // Trading functions
  const connectToTrading = useCallback(async () => {
    try {
      setConnecting(true);
      setConnectionError(null);
      // Add your connection logic here
      setConnected(true);
      setConnectionStatus('CONNECTED');
    } catch (error) {
      setConnectionError(error);
      setConnectionStatus('DISCONNECTED');
    } finally {
      setConnecting(false);
    }
  }, [setConnecting, setConnectionError, setConnected, setConnectionStatus]);

  const disconnectFromTrading = useCallback(() => {
    // Clean up subscriptions
    Object.entries(state.subscriptions).forEach(([id, subscription]) => {
      removeSubscription(id);
    });

    // Abort any pending requests
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }

    // Clear batch timeout
    if (updateBatchTimeoutRef.current) {
      clearTimeout(updateBatchTimeoutRef.current);
    }

    setConnected(false);
    setConnectionStatus('DISCONNECTED');
    setConnectionError(null);
  }, [state.subscriptions, removeSubscription, setConnected, setConnectionStatus, setConnectionError]);

  const updateTradingMetrics = useCallback((newTrades) => {
    const totalVolume = newTrades.reduce((sum, trade) => sum + (trade.volume || 0), 0);
    const totalTrades = newTrades.length;
    const averageTradeSize = totalTrades > 0 ? totalVolume / totalTrades : 0;
    const buyTrades = newTrades.filter(trade => trade.type === 'buy').length;
    const buySellRatio = totalTrades > 0 ? buyTrades / totalTrades : 0;

    setTradingMetrics({
      totalVolume,
      totalTrades,
      averageTradeSize,
      buySellRatio
    });
  }, [setTradingMetrics]);

  const pauseTrades = useCallback(() => {
    setPausedTrades([...state.liveTrades]);
  }, [state.liveTrades, setPausedTrades]);

  const resumeTrades = useCallback(() => {
    setPausedTrades([]);
  }, [setPausedTrades]);

  const resetTradingState = useCallback(() => {
    dispatch({ type: TradingActionTypes.RESET_STATE });
  }, []);

  // User management
  // Disable user mutations here to avoid UI drift; MainContext owns user/wallet
  const setUser = useCallback((_user) => {
    // no-op
    return undefined;
  }, []);

  const fetchUser = useCallback(async () => {
    // Authentication removed - this is now a no-op
    return null;
  }, []);


  const loadMoreTokens = useCallback(async () => {
    try {
      // Placeholder for load more functionality
      // Placeholder for load more functionality
    } catch (error) {
      setError('loadMoreTokens', error);
    }
  }, [setError]);

  const updateTradesListOptimized = useCallback(() => {
    // Process pending trade updates
    if (!state.pendingTradeUpdates || state.pendingTradeUpdates.length === 0) return;

    const updates = [...state.pendingTradeUpdates];
    dispatch({ type: TradingActionTypes.SET_STATE, payload: { pendingTradeUpdates: [] } });

    // Process updates in batches
    const newTrades = [...state.trades];
    const newLastTradeUpdate = { ...state.lastTradeUpdate };

    updates.forEach((trade) => {
      newTrades.push(trade);
      newLastTradeUpdate[trade.id] = Date.now();
    });

    // Keep only recent trades (last 100)
    const sortedTrades = newTrades
      .sort((a, b) => b.timestamp - a.timestamp)
      .slice(0, 100);

    setTrades(sortedTrades);
    setLastTradeUpdate(newLastTradeUpdate);
  }, [state.pendingTradeUpdates, state.trades, state.lastTradeUpdate, setTrades, setLastTradeUpdate]);

  const scheduleTradeUpdate = useCallback(() => {
    if (updateBatchTimeoutRef.current) {
      clearTimeout(updateBatchTimeoutRef.current);
    }

    const timeout = setTimeout(() => {
      updateTradesListOptimized();
      updateBatchTimeoutRef.current = null;
    }, 100);

    updateBatchTimeoutRef.current = timeout;
  }, [updateTradesListOptimized]);

  const cleanupAsync = useCallback(() => {
    if (updateBatchTimeoutRef.current) {
      clearTimeout(updateBatchTimeoutRef.current);
      updateBatchTimeoutRef.current = null;
    }

    // Clean up all subscriptions
    Object.entries(state.subscriptions).forEach(([key, subscription]) => {
      try {
        if (subscription && typeof subscription.unsubscribe === 'function') {
          subscription.unsubscribe();
        }
      } catch (error) {
        console.warn('Error unsubscribing from trading subscription:', error);
      }
    });

    dispatch({
      type: TradingActionTypes.SET_SUBSCRIPTIONS,
      payload: []
    });
  }, [state.subscriptions]);

  // Token management functions (from tokenStore)
  const getTokenById = useCallback((id) => {
    return state.tokens?.find(token => token.id === id || token.address === id) || null;
  }, [state.tokens]);

  // Enhanced fetchTokens function that works with SWR hybrid approach
  const fetchTokens = useCallback(async (arg1 = null, arg2 = null) => {
    const currentState = stateRef.current;

    const isOptionsObject = typeof arg1 === 'object' && arg1 !== null && !Array.isArray(arg1);
    const options = isOptionsObject ? arg1 : { searchTerm: arg1, sortOption: arg2 };

    const appendMode = options.append === true;
    const shouldReset = options.reset !== undefined ? options.reset : !appendMode;
    const forceFetch = options.force === true;
    const persistLimit = options.persistLimit === true;

    const searchValue =
      options.searchTerm !== undefined && options.searchTerm !== null
        ? options.searchTerm
        : currentState.filters?.search;
    const sortValue =
      options.sortOption !== undefined && options.sortOption !== null
        ? options.sortOption
        : currentState.sortBy?.field;

    const baseLimit = currentState.pagination?.limit || 50;
    const parsedLimit = Number(options.limit ?? baseLimit);
    const requestLimit = Number.isFinite(parsedLimit) && parsedLimit > 0 ? parsedLimit : baseLimit;
    const limitForState = persistLimit ? requestLimit : baseLimit;

    const currentOffset = currentState.pagination?.offset || 0;
    const hasMore = currentState.pagination?.hasMore ?? true;

    if (!shouldReset && !forceFetch && hasMore === false) {
      return currentState.tokens || [];
    }

    const requestedOffset = options.offset !== undefined ? Number(options.offset) : undefined;
    const effectiveOffset = Number.isFinite(requestedOffset) && requestedOffset >= 0 ? requestedOffset : shouldReset ? 0 : currentOffset;
    const existingTokens = shouldReset ? [] : currentState.tokens || [];

    const params = new URLSearchParams();
    if (searchValue) params.append('search', searchValue);
    if (sortValue) params.append('sort', sortValue);
    params.append('limit', String(requestLimit));
    params.append('offset', String(Math.max(0, effectiveOffset)));

    const queryString = params.toString();
    // Use direct Raydium API or return empty array to avoid backend calls
    // The ExplorerApp now uses useRaydiumExplorerAdapter which handles Raydium fetching directly
    // This fetchTokens function is kept for compatibility but should not call the backend



    setLoading(true);

    try {
      // Immediate return with empty result to satisfy the contract without network calls
      const mockResult = [];
      const mockPagination = {
        page: shouldReset ? 0 : currentState.pagination?.page || 0,
        offset: shouldReset ? 0 : effectiveOffset,
        limit: limitForState,
        total: shouldReset ? 0 : existingTokens.length,
        hasMore: false
      };

      if (shouldReset) {
        dispatch({ type: TradingActionTypes.SET_STATE, payload: { tokens: [] } });
      }

      dispatch({
        type: TradingActionTypes.SET_PAGINATION,
        payload: mockPagination
      });

      setLoading(false);
      return [];

    } catch (error) {
      console.error('Error in fetchTokens (mock):', error);
      setError('fetchTokens', error);
      setLoading(false);
      return existingTokens;
    }

  }, [setLoading, setError]);

  // Real-time event-driven system (no polling)
  // All updates now come from Solana WebSocket subscriptions and NATS events
  // No automatic polling - purely event-driven for maximum efficiency

  const getFilteredTokens = useCallback(() => {
    try {
      const tokens = state.tokens || [];
      const searchTerm = (state.filters?.search || '').toLowerCase();
      const sortField = state.sortBy?.field || 'trending';

      // Backend now handles search filtering (including draft tokens in results)
      // So we don't need client-side search filtering here
      let filtered = [...tokens];

      // Filter by graduated status when graduated sort is selected
      if (sortField === 'graduated') {
        filtered = filtered.filter(token => token.graduated === true);
      }

      // Create featured token lookup map ONCE (not for each comparison) - PERFORMANCE OPTIMIZATION
      const featuredMap = new Map();
      if (state.featuredTokens) {
        state.featuredTokens.forEach(ft => {
          featuredMap.set(ft.address, ft);
        });
      }

      // Sort tokens based on sort field
      filtered.sort((a, b) => {
        switch (sortField) {
          case 'trending':
            // Use the lookup map instead of searching array each time - PERFORMANCE OPTIMIZATION
            const aFeatured = featuredMap.get(a.address);
            const bFeatured = featuredMap.get(b.address);

            if (aFeatured && bFeatured) {
              // Check if either token was added very recently (last 5 minutes)
              const now = Date.now();
              const fiveMinutesAgo = now - (5 * 60 * 1000);
              const aIsNew = new Date(aFeatured.addedAt).getTime() > fiveMinutesAgo;
              const bIsNew = new Date(bFeatured.addedAt).getTime() > fiveMinutesAgo;

              // New tokens always get priority over older ones
              if (aIsNew && !bIsNew) return -1; // a is new, comes first
              if (!aIsNew && bIsNew) return 1;  // b is new, comes first
              if (aIsNew && bIsNew) {
                // Both are new, sort by newest added first
                return new Date(bFeatured.addedAt) - new Date(aFeatured.addedAt);
              }

              // Both are not new, sort by activity level (most active first)
              const aActivity = aFeatured.recentTrades || 0;
              const bActivity = bFeatured.recentTrades || 0;
              return bActivity - aActivity;
            } else if (aFeatured) {
              return -1; // a is featured, comes first
            } else if (bFeatured) {
              return 1; // b is featured, comes first
            }
            // Neither is featured - sort by market cap for non-featured tokens
            return (b.marketCap || 0) - (a.marketCap || 0);
          case 'recent':
            // Sort by creation date (newest first)
            return new Date(b.createdAt || 0) - new Date(a.createdAt || 0);
          case 'marketCap':
            return (b.marketCap || 0) - (a.marketCap || 0);
          case 'price':
            return (b.price || 0) - (a.price || 0);
          case 'holders':
            return (b.holders || 0) - (a.holders || 0);
          case 'graduated':
            // Sort graduated tokens by graduation date (updatedAt when graduated field changed)
            return new Date(b.updatedAt || 0) - new Date(a.updatedAt || 0);
          default:
            return 0;
        }
      });

      return filtered;
    } catch (error) {
      console.error('Error filtering tokens:', error);
      return [];
    }
  }, [state.tokens, state.filters, state.sortBy, state.featuredTokens]);

  const updateFeaturedTokens = useCallback((featuredTokens) => {
    try {
      dispatch({
        type: TradingActionTypes.UPDATE_FEATURED_TOKENS,
        payload: { featuredTokens }
      });
    } catch (error) {
      console.error('Error updating featured tokens:', error);
    }
  }, []);

  const markContentLoaded = useCallback((contentType = 'general') => {
    dispatch({
      type: TradingActionTypes.SET_STATE,
      payload: {
        loadedContent: {
          ...state.loadedContent,
          [contentType]: true
        }
      }
    });
  }, [state.loadedContent]);

  const addTokenRealTime = useCallback((token) => {
    // Add token to the tokens array
    const currentTokens = state.tokens || [];
    const existingIndex = currentTokens.findIndex(t => t.address === token.address);

    if (existingIndex >= 0) {
      // Update existing token
      const updatedTokens = [...currentTokens];
      updatedTokens[existingIndex] = { ...updatedTokens[existingIndex], ...token };
      dispatch({ type: TradingActionTypes.SET_STATE, payload: { tokens: updatedTokens } });
    } else {
      // Add new token
      dispatch({ type: TradingActionTypes.SET_STATE, payload: { tokens: [token, ...currentTokens] } });
    }
  }, [state.tokens]);

  const addToken = useCallback((token) => {
    // Alias for addTokenRealTime for compatibility
    return addTokenRealTime(token);
  }, [addTokenRealTime]);

  const updateToken = useCallback((tokenAddress, updates) => {
    const currentTokens = state.tokens || [];
    const updatedTokens = currentTokens.map(token =>
      token.address === tokenAddress ? { ...token, ...updates } : token
    );
    dispatch({ type: TradingActionTypes.SET_STATE, payload: { tokens: updatedTokens } });
  }, [state.tokens]);


  const getTokensByCreator = useCallback((creatorWallet) => {
    const tokenIds = state.normalizedTokens.byCreator[creatorWallet] || [];
    return tokenIds.map(id => state.normalizedTokens.byId[id]);
  }, [state.normalizedTokens.byCreator, state.normalizedTokens.byId]);

  const getTokensByStatus = useCallback((status) => {
    const tokenIds = state.normalizedTokens.byStatus[status] || [];
    return tokenIds.map(id => state.normalizedTokens.byId[id]);
  }, [state.normalizedTokens.byStatus, state.normalizedTokens.byId]);

  const getTokensByChain = useCallback((chain) => {
    const tokenIds = state.normalizedTokens.byChain[chain] || [];
    return tokenIds.map(id => state.normalizedTokens.byId[id]);
  }, [state.normalizedTokens.byChain, state.normalizedTokens.byId]);

  const getTokenBySymbol = useCallback((symbol) => {
    const tokenId = state.normalizedTokens.bySymbol[symbol?.toUpperCase()];
    return tokenId ? state.normalizedTokens.byId[tokenId] : null;
  }, [state.normalizedTokens.bySymbol, state.normalizedTokens.byId]);

  const getTokenByAddress = useCallback((address) => {
    const tokenId = state.normalizedTokens.byAddress[address];
    return tokenId ? state.normalizedTokens.byId[tokenId] : null;
  }, [state.normalizedTokens.byAddress, state.normalizedTokens.byId]);

  const getTokenStats = useCallback(() => {
    const tokens = state.normalizedTokens.allIds.map(id => state.normalizedTokens.byId[id]);

    return {
      total: tokens.length,
      byStatus: Object.keys(state.normalizedTokens.byStatus).reduce((acc, status) => {
        acc[status] = state.normalizedTokens.byStatus[status].length;
        return acc;
      }, {}),
      byChain: Object.keys(state.normalizedTokens.byChain).reduce((acc, chain) => {
        acc[chain] = state.normalizedTokens.byChain[chain].length;
        return acc;
      }, {}),
      graduated: tokens.filter(t => t.graduated).length,
      flagged: tokens.filter(t => t.flagged).length,
      totalMarketCap: tokens.reduce((sum, t) => sum + (t.marketCap || 0), 0),
      totalVolume: tokens.reduce((sum, t) => sum + (t.volumeTotal || 0), 0)
    };
  }, [state.normalizedTokens]);

  const isFreshByAddress = useCallback((address) => {
    const token = state.tokens?.find(t => t.address === address);
    if (!token) return false;

    // Consider a token "fresh" if it was created within the last 24 hours
    const createdAt = new Date(token.createdAt);
    const now = new Date();
    const hoursSinceCreation = (now - createdAt) / (1000 * 60 * 60);

    return hoursSinceCreation < 24;
  }, [state.tokens]);

  // Removed global Solana subscription initialization
  // Solana connections should only be created when absolutely necessary (trading operations)
  // Not for general browsing/discovery

  // Cleanup effect
  useEffect(() => {
    return () => {
      disconnectFromTrading();
      solanaSubscriptionService.cleanup();
    };
  }, [disconnectFromTrading]);

  const contextValue = React.useMemo(() => ({
    // State
    ...state,

    // Actions
    setTrades,
    setLiveTrades,
    addLiveTrade,
    setPausedTrades,
    setLoading,
    setConnected,
    setConnecting,
    setConnectionStatus,
    setConnectionError,
    setCurrentToken,
    setRecentTrades,
    setTradeHistory,
    setTradingMetrics,
    setTradingSettings,
    setWalletBalances,
    setPortfolioValue,
    setUnrealizedPnL,
    setRealizedPnL,
    setFilters,
    setSortBy,
    setSort,
    setError,
    clearError,

    // Subscription management
    addSubscription,
    removeSubscription,

    // Solana subscription management
    initializeSolanaSubscriptions,
    subscribeToTokenPrices,
    unsubscribeFromTokenPrices,
    subscribeToTokenTrades,
    unsubscribeFromTokenTrades,
    getSolanaSubscriptionStats,

    // Trading functions
    connectToTrading,
    disconnectFromTrading,
    updateTradingMetrics,
    pauseTrades,
    resumeTrades,
    resetTradingState,

    // User management
    setUser,

    // Additional async functions
    fetchUser,
    loadMoreTokens,
    scheduleTradeUpdate,
    updateTradesListOptimized,
    cleanupAsync,


    // Token management functions
    getTokenById,
    getTokensByCreator,
    getTokensByStatus,
    getTokensByChain,
    getTokenBySymbol,
    getTokenByAddress,
    getTokenStats,
    isFreshByAddress,

    // Missing functions that ExplorerApp needs
    fetchTokens,
    getFilteredTokens,
    markContentLoaded,
    updateFeaturedTokens,
    addTokenRealTime,
    addToken,
    updateToken,

    // Refs
    abortController: abortControllerRef,
    updateBatchTimeout: updateBatchTimeoutRef
  }), [
    // Only include state properties that actually change
    state.trades,
    state.liveTrades,
    state.pausedTrades,
    state.isLoading,
    state.isConnected,
    state.isConnecting,
    state.connectionStatus,
    state.connectionError,
    state.currentToken,
    state.recentTrades,
    state.tradeHistory,
    state.tradingMetrics,
    state.tradingSettings,
    state.walletBalances,
    state.portfolioValue,
    state.unrealizedPnL,
    state.realizedPnL,
    state.filters,
    state.sortBy,
    state.subscriptions,
    state.componentSubscriptions,
    state.pendingTradeUpdates,
    state.lastTradeUpdate,
    state.tradingSettings,
    state.tokens,
    state.wallet,
    state.chain,
    state.user,
    state.userProfile,
    state.isAuthenticated,
    state.tokenBalances,
    state.normalizedTokens,
    state.cacheTimestamps,
    state.cacheTTLms,
    state.selectedToken,
    state.isRefreshing,
    state.lastFetch,
    state.pagination,
    state.connectionType,
    state.shouldAutoReconnect,
    state.walletInfo,
    state.userPreferences,
    state.userStats,
    state.userActivity,
    state.userTokens,
    state.userEarnings,
    state.creatorDashboardCache,
    state.retryStates,
    state.errorHistory,
    state.errorAnalytics,
    state.timeoutIds,
    state.tokenCreation,
    state.loadedContent,
    state.loadingStates,
    state.errors,
    state.featuredTokens,

    // Include all the memoized functions
    setTrades,
    setLiveTrades,
    addLiveTrade,
    setPausedTrades,
    setLoading,
    setConnected,
    setConnecting,
    setConnectionStatus,
    setConnectionError,
    setCurrentToken,
    setRecentTrades,
    setTradeHistory,
    setTradingMetrics,
    setTradingSettings,
    setWalletBalances,
    setPortfolioValue,
    setUnrealizedPnL,
    setRealizedPnL,
    setFilters,
    setSortBy,
    setSort,
    setError,
    clearError,
    addSubscription,
    removeSubscription,
    initializeSolanaSubscriptions,
    subscribeToTokenPrices,
    unsubscribeFromTokenPrices,
    subscribeToTokenTrades,
    unsubscribeFromTokenTrades,
    getSolanaSubscriptionStats,
    connectToTrading,
    disconnectFromTrading,
    updateTradingMetrics,
    pauseTrades,
    resumeTrades,
    resetTradingState,
    setUser,
    fetchUser,
    loadMoreTokens,
    scheduleTradeUpdate,
    updateTradesListOptimized,
    cleanupAsync,
    getTokenById,
    getTokensByCreator,
    getTokensByStatus,
    getTokensByChain,
    getTokenBySymbol,
    getTokenByAddress,
    getTokenStats,
    isFreshByAddress,
    fetchTokens,
    getFilteredTokens,
    markContentLoaded,
    updateFeaturedTokens,
    addTokenRealTime,
    addToken,
    updateToken
  ]);

  return (
    <TradingContext.Provider value={contextValue}>
      {children}
    </TradingContext.Provider>
  );
}

// Hook to use the context
export function useTradingContext() {
  const context = useContext(TradingContext);
  if (!context) {
    throw new Error('useTradingContext must be used within a TradingProvider');
  }
  return context;
}

// Legacy compatibility hook
export function useTradingStore() {
  return useTradingContext();
}
