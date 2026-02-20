/**
 * Store Types - Type definitions for all stores
 * Provides type safety and documentation for store structures
 */

// Loading state types
export const LOADING_STATES = {
  IDLE: 'idle',
  LOADING: 'loading',
  SUCCESS: 'success',
  ERROR: 'error',
  RETRYING: 'retrying',
  CANCELLED: 'cancelled'
};

// Error severity levels
export const ERROR_SEVERITY = {
  LOW: 'low',
  MEDIUM: 'medium',
  HIGH: 'high',
  CRITICAL: 'critical'
};

// Operation types for race condition handling
export const OPERATION_TYPES = {
  FETCH_TOKENS: 'fetch_tokens',
  FETCH_USER_DATA: 'fetch_user_data',
  CONNECT_WALLET: 'connect_wallet',
  DISCONNECT_WALLET: 'disconnect_wallet',
  BUY_TOKEN: 'buy_token',
  SELL_TOKEN: 'sell_token',
  CREATE_TOKEN: 'create_token',
  UPDATE_SETTINGS: 'update_settings',


};

// Wallet types
export const WALLET_TYPES = {
  SOLANA: 'solana',
  BASE: 'base'
};

// Token status types
export const TOKEN_STATUS = {
  DRAFT: 'draft',
  LAUNCHED: 'launched',
  GRADUATED: 'graduated',
  PAUSED: 'paused',
  BLACKLISTED: 'blacklisted'
};

// Chart types
export const CHART_TYPES = {
  LINE: 'Line',
  CANDLESTICK: 'Candlestick',
  AREA: 'Area',
  BASELINE: 'Baseline'
};

// Timeframe types
export const TIMEFRAME_TYPES = {
  ONE_MINUTE: '1m',
  FIVE_MINUTES: '5m',
  FIFTEEN_MINUTES: '15m',
  ONE_HOUR: '1h',
  ONE_DAY: '1D'
};

// Metric types
export const METRIC_TYPES = {
  PRICE: 'Price',
  MARKET_CAP: 'Market Cap',
  VOLUME: 'Volume'
};

// Store state interfaces (for documentation)
export const STORE_INTERFACES = {
  // Wallet Store
  WALLET_STORE: {
    wallet: 'string | null',
    chain: 'string | null',
    isConnected: 'boolean',
    isConnecting: 'boolean',
    connectWallet: 'function',
    disconnectWallet: 'function',
    setWallet: 'function',
    setChain: 'function'
  },

  // Token Store
  TOKEN_STORE: {
    tokens: 'Token[]',
    selectedToken: 'Token | null',
    tokenById: 'Record<string, Token>',
    tokensByCreator: 'Record<string, Token[]>',
    tokensByStatus: 'Record<string, Token[]>',
    fetchTokens: 'function',
    selectToken: 'function',
    setTokens: 'function',
    addToken: 'function',
    updateToken: 'function',
    removeToken: 'function'
  },

  // User Store
  USER_STORE: {
    user: 'User | null',
    userProfile: 'UserProfile | null',
    userPreferences: 'UserPreferences',
    isAuthenticated: 'boolean',
    fetchUser: 'function',
    updateUser: 'function',
    setUser: 'function',
    clearUser: 'function'
  },

  // UI Store
  UI_STORE: {
    displaySettings: 'DisplaySettings',
    advancedDisplaySettings: 'AdvancedDisplaySettings',
    flagModal: 'FlagModalState',
    modals: 'ModalState',
    toasts: 'Toast[]',
    setDisplaySettings: 'function',
    setAdvancedDisplaySettings: 'function',
    showModal: 'function',
    hideModal: 'function',
    addToast: 'function',
    removeToast: 'function'
  },

  // Loading Store
  LOADING_STORE: {
    globalLoading: 'GlobalLoadingState',
    componentLoading: 'ComponentLoadingState',
    requestState: 'RequestState',
    startOperation: 'function',
    completeOperation: 'function',
    cancelOperation: 'function',
    setLoadingState: 'function',
    clearLoading: 'function',
    isAnyLoading: 'function'
  },

  // Error Store
  ERROR_STORE: {
    errors: 'ErrorState',
    retryStates: 'RetryState',
    setError: 'function',
    clearError: 'function',
    clearAllErrors: 'function',
    incrementRetryAttempt: 'function',
    resetRetryAttempts: 'function',
    canRetry: 'function'
  },

  // Chart Store
  CHART_STORE: {
    chartType: 'string',
    timeframe: 'string',
    metric: 'string',
    overlays: 'ChartOverlays',
    volumeVisible: 'boolean',
    logScale: 'boolean',
    autoUpdate: 'boolean',
    trackedWallets: 'string[]',
    walletEmojis: 'Record<string, string>',
    setChartType: 'function',
    setTimeframe: 'function',
    setMetric: 'function',
    setOverlays: 'function',
    addTrackedWallet: 'function',
    removeTrackedWallet: 'function'
  },

  // Admin Store
  ADMIN_STORE: {
  
  
    isAdmin: 'boolean',
    adminPermissions: 'string[]',
  
  
    processAdminAction: 'function',
    setAdminPermissions: 'function'
  }
};

// Data structure types
export const DATA_STRUCTURES = {
  // Normalized token structure
  NORMALIZED_TOKENS: {
    byId: 'Record<string, Token>',
    allIds: 'string[]',
    byCreator: 'Record<string, string[]>',
    byStatus: 'Record<string, string[]>',
    byChain: 'Record<string, string[]>'
  },

  // Normalized user structure
  NORMALIZED_USERS: {
    byId: 'Record<string, User>',
    allIds: 'string[]',
    byWallet: 'Record<string, string>'
  },

  // Request state structure
  REQUEST_STATE: {
    pendingRequests: 'Map<string, AbortController[]>',
    lastRequestId: 'string | null',
    operationTimestamps: 'Record<string, number>',
    cancelledOperations: 'Set<string>'
  },

  // Loading state structure
  LOADING_STATE: {
    state: 'LOADING_STATES',
    requestId: 'string | null',
    timestamp: 'number'
  }
};

// VALIDATION_SCHEMAS moved to constants.js to avoid duplicate export conflicts

export default {
  LOADING_STATES,
  ERROR_SEVERITY,
  OPERATION_TYPES,
  WALLET_TYPES,
  TOKEN_STATUS,
  CHART_TYPES,
  TIMEFRAME_TYPES,
  METRIC_TYPES,
  STORE_INTERFACES,
  DATA_STRUCTURES
  // VALIDATION_SCHEMAS moved to constants.js to avoid duplicate export conflicts
}; 