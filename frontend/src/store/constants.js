/**
 * Store Constants - Shared constants for all stores
 * Provides consistent values across the application
 */

// Store names for persistence
export const STORE_NAMES = {
  WALLET: 'Trustfun-wallet-store',
  TOKEN: 'Trustfun-token-store',
  USER: 'Trustfun-user-store',
  UI: 'Trustfun-ui-store',
  LOADING: 'Trustfun-loading-store',
  ERROR: 'Trustfun-error-store',
  CHART: 'Trustfun-chart-store',
  ADMIN: 'Trustfun-admin-store',
  LEGACY: 'Trustfun-store'
};

// Store configuration
export const STORE_CONFIG = {
  // Persistence settings
  PERSISTENCE: {
    enabled: true,
    version: 1,
    migrate: (persistedState, version) => {
      // Handle store migrations here
      if (version === 0) {
        // Migrate from version 0 to 1
        return {
          ...persistedState,
          version: 1
        };
      }
      return persistedState;
    }
  },

  // Request management
  REQUEST: {
    timeout: 30000, // 30 seconds
    retryAttempts: 3,
    retryDelay: 1000, // 1 second
    backoffMultiplier: 1.5
  },

  // Loading states
  LOADING: {
    debounceDelay: 300, // 300ms debounce for loading states
    minLoadingTime: 500, // Minimum time to show loading state
    maxLoadingTime: 30000 // Maximum time before timeout
  },

  // Error handling
  ERROR: {
    autoClearDelay: {
      low: 5000, // 5 seconds
      medium: 10000, // 10 seconds
      high: 30000, // 30 seconds
      critical: 0 // Never auto-clear
    },
    maxErrorHistory: 100,
    maxRetryAttempts: 3
  },

  // Cache settings
  CACHE: {
    defaultTTL: 5 * 60 * 1000, // 5 minutes
    maxSize: 100, // Maximum number of cached items
    cleanupInterval: 60 * 1000 // 1 minute
  }
};

// Default values for stores
export const DEFAULT_VALUES = {
  // Wallet store defaults
  WALLET: {
    wallet: null,
    chain: null,
    isConnected: false,
    isConnecting: false,
    connectionError: null,
    walletInfo: {
      balance: null,
      network: null,
      lastSync: null
    },
    connectionHistory: []
  },

  // Token store defaults
  TOKEN: {
    normalizedTokens: {
      byId: {},
      allIds: [],
      byCreator: {},
      byStatus: {},
      byChain: {},
      bySymbol: {},
      byAddress: {}
    },
    selectedToken: null,
    isLoading: false,
    isRefreshing: false,
    lastFetch: null,
    error: null,
    filters: {
      status: null,
      chain: null,
      creator: null,
      search: ''
    },
    sortBy: {
      field: 'createdAt',
      direction: 'desc'
    },
    pagination: {
      page: 1,
      limit: 50,
      total: 0,
      hasMore: true
    }
  },

  // User store defaults
  USER: {
    user: null,
    userProfile: null,
    isAuthenticated: false,
    isAuthenticating: false,
    authError: null,
    userPreferences: {
      notifications: {
        email: true,
        push: true,
        sms: false
      },
      privacy: {
        profileVisible: true,
        showWallet: false,
        showHoldings: false
      },
      trading: {
        confirmTrades: true,
        autoApprove: false,
        riskLevel: 'medium'
      }
    },
    userStats: {
      totalTrades: 0,
      successfulTrades: 0,
      totalVolume: 0,
      joinDate: null,
      lastActive: null
    },
    userActivity: [],
    userTokens: {
      owned: [],
      created: [],
      favorited: []
    },
    userEarnings: {
      total: 0,
      thisMonth: 0,
      thisWeek: 0,
      history: []
    }
  },

  // UI store defaults
  UI: {
    displaySettings: {
      paddingX: 16,
      paddingY: 16,
      syncPadding: true,
      cardBg: '#18191c',
      gridBg: '#111',
      border: '#66FF99'
    },
    advancedDisplaySettings: {
      hideSearchBar: false,
      showHiddenTokens: false,
      circleImages: false,
      progressRing: false,
      compactTables: false,
      metrics: {
        mcap: true,
        volume: true,
        fees: false,
        tx: true
      },
      fontSize: 'small',
      rowOptions: {
        marketCap: true,
        volume: true,
        fees: false,
        tx: true,
        socials: true,
        holders: true,
        proTraders: false,
        devMigrations: false,
        top10: true,
        devHolding: true,


        bundlers: false,
        dexPaid: false
      }
    },
    modals: {
      flag: { open: false, token: null },
      error: { open: false, content: null },
      confirmation: { open: false, content: null },
      info: { open: false, content: null },
      settings: { open: false },
      help: { open: false }
    },
    toasts: [],
    sidebar: {
      isOpen: false,
      activeTab: 'tokens'
    },
    theme: {
      mode: 'dark',
      primaryColor: '#66FF99',
      accentColor: '#FF6B6B',
      borderRadius: 'medium'
    },
    layout: {
      gridColumns: 3,
      cardSize: 'medium',
      showSidebar: true,
      showHeader: true,
      showFooter: false
    },
    animations: {
      enabled: true,
      duration: 300,
      easing: 'ease-in-out'
    },
    accessibility: {
      highContrast: false,
      reducedMotion: false,
      fontSize: 'normal',
      screenReader: false
    }
  },

  // Loading store defaults
  LOADING: {
    requestState: {
      pendingRequests: new Map(),
      lastRequestId: null,
      operationTimestamps: {},
      cancelledOperations: new Set()
    },
    globalLoading: {
      app: { state: 'idle', requestId: null },
      wallet: { state: 'idle', requestId: null },
      tokens: { state: 'idle', requestId: null },
      trades: { state: 'idle', requestId: null },
      userData: { state: 'idle', requestId: null },
      blockchain: { state: 'idle', requestId: null }
    },
    componentLoading: {
      tokenList: { state: 'idle', requestId: null },
      tokenDetails: { state: 'idle', requestId: null },
      buySell: { state: 'idle', requestId: null },
      dashboard: { state: 'idle', requestId: null },
      explorer: { state: 'idle', requestId: null },
      pulse: { state: 'idle', requestId: null },
      rating: { state: 'idle', requestId: null },
      referrals: { state: 'idle', requestId: null },
      admin: { state: 'idle', requestId: null },
      settings: { state: 'idle', requestId: null }
    },
    tokenCreation: {
      isCreatingToken: false,
      isDeployingToken: false,
      isUploadingMetadata: false
    }
  },

  // Error store defaults
  ERROR: {
    errors: {
      global: null,
      components: {},
      network: null,
      blockchain: null,
      user: null,
      wallet: null,
      tokens: null,
      trades: null
    },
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
    }
  },

  // Chart store defaults
  CHART: {
    chartType: 'Candlestick',
    timeframe: '1m',
    metric: 'Price',
    overlays: {
      buySellBubbles: true,
      volumeProfile: false,
      supportResistance: false,
      trendLines: false,
      fibonacci: false
    },
    volumeVisible: true,
    logScale: false,
    autoUpdate: true,
    showGrid: true,
    showLegend: true,
    trackedWallets: [],
    walletEmojis: {},
    dataPreferences: {
      maxDataPoints: 1000,
      updateInterval: 5000,
      showRealTime: true,
      cacheData: true
    },
    appearance: {
      theme: 'dark',
      colors: {
        up: '#00ff88',
        down: '#ff4444',
        volume: '#666666',
        grid: '#333333',
        text: '#ffffff'
      },
      fontSize: '12px',
      lineWidth: 1
    },
    interactions: {
      zoomEnabled: true,
      panEnabled: true,
      tooltipEnabled: true,
      crosshairEnabled: true,
      selectionEnabled: false
    },
    indicators: {
      sma: { enabled: false, period: 20 },
      ema: { enabled: false, period: 12 },
      rsi: { enabled: false, period: 14 },
      macd: { enabled: false },
      bollinger: { enabled: false, period: 20, stdDev: 2 }
    }
  },

  // Admin store defaults
  ADMIN: {
    isAdmin: false,
    adminPermissions: [],
    adminRole: null,


    isLoading: {
      queue: false,
      refunds: false,
      actions: false
    },
    errors: {
      queue: null,
      refunds: null,
      actions: null
    },
    adminStats: {
      totalActions: 0,
      actionsToday: 0,
      pendingQueue: 0,
      pendingRefunds: 0,
      lastAction: null
    },
    adminActivity: [],
    adminSettings: {
      autoApprove: false,
      requireConfirmation: true,
      notificationLevel: 'medium',
      maxQueueSize: 100
    }
  }
};

// Validation schemas
export const VALIDATION_SCHEMAS = {
  WALLET: {
    address: {
      type: 'string',
      minLength: 20,
      pattern: /^[A-Za-z0-9]+$/
    },
    chain: {
      type: 'string',
      enum: ['solana', 'base']
    }
  },

  TOKEN: {
    id: {
      type: 'string',
      required: true
    },
    name: {
      type: 'string',
      required: true,
      minLength: 1,
      maxLength: 100
    },
    symbol: {
      type: 'string',
      required: true,
      minLength: 1,
      maxLength: 10
    },
    creatorWallet: {
      type: 'string',
      required: true,
      minLength: 20
    },
    status: {
      type: 'string',
      enum: ['draft', 'launched', 'graduated', 'paused', 'blacklisted']
    }
  },

  USER: {
    id: {
      type: 'string',
      required: true
    },
    wallet: {
      type: 'string',
      required: true,
      minLength: 20
    },
    email: {
      type: 'string',
      format: 'email',
      required: false
    }
  },

  DISPLAY_SETTINGS: {
    paddingX: {
      type: 'number',
      min: 0,
      max: 100
    },
    paddingY: {
      type: 'number',
      min: 0,
      max: 100
    },
    cardBg: {
      type: 'string',
      pattern: /^#[0-9A-Fa-f]{6}$/
    },
    gridBg: {
      type: 'string',
      pattern: /^#[0-9A-Fa-f]{6}$/
    },
    border: {
      type: 'string',
      pattern: /^#[0-9A-Fa-f]{6}$/
    }
  }
};

export default {
  STORE_NAMES,
  STORE_CONFIG,
  DEFAULT_VALUES,
  VALIDATION_SCHEMAS
}; 