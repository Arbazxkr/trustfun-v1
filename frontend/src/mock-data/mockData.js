/**
 * Mock Data for Frontend Integration Tests
 * 
 * Comprehensive mock data covering all application scenarios:
 * - Token data with various states
 * - User data and profiles
 * - Trading data and transactions
 * - Graduation data and processes
 * - Error scenarios and edge cases
 */

export const mockTokens = [
  {
    _id: 'token-1',
    name: 'Test Token Alpha',
    symbol: 'TTA',
    description: 'A comprehensive test token for integration testing',
    creatorWallet: 'creator-wallet-123',
    contractAddress: 'token-address-123',
    totalSupply: 1000000000,
    currentSupply: 500000000,
    basePrice: 1000000,
    currentPrice: 1500000,
    volume: 500000000000,
    solInvested: 500,

    status: 'active',
    graduationEligible: false,
    bondingCurvePercent: 50,
    website: 'https://test.com',
    twitter: '@testtoken',
    telegram: 't.me/testtoken',
    createdAt: new Date('2024-01-01'),
    updatedAt: new Date('2024-01-15')
  },
  {
    _id: 'token-2',
    name: 'Graduation Ready Token',
    symbol: 'GRT',
    description: 'A token ready for graduation to Raydium',
    creatorWallet: 'creator-wallet-456',
    contractAddress: 'token-address-456',
    totalSupply: 1000000000,
    currentSupply: 800000000,
    basePrice: 1000000,
    currentPrice: 2000000,
    volume: 1000000000000,
    solInvested: 1000,

    status: 'active',
    graduationEligible: true,
    bondingCurvePercent: 80,
    website: 'https://grad.com',
    twitter: '@gradtoken',
    telegram: 't.me/gradtoken',
    createdAt: new Date('2024-01-01'),
    updatedAt: new Date('2024-01-20')
  },
  {
    _id: 'token-3',
    name: 'New Launch Token',
    symbol: 'NLT',
    description: 'A newly launched token for testing',
    creatorWallet: 'creator-wallet-789',
    contractAddress: 'token-address-789',
    totalSupply: 1000000000,
    currentSupply: 100000000,
    basePrice: 1000000,
    currentPrice: 1100000,
    volume: 100000000000,
    solInvested: 100,

    status: 'active',
    graduationEligible: false,
    bondingCurvePercent: 10,
    website: 'https://new.com',
    twitter: '@newtoken',
    telegram: 't.me/newtoken',
    createdAt: new Date('2024-01-10'),
    updatedAt: new Date('2024-01-10')
  },
  {
    _id: 'token-4',
    name: 'Graduated Token',
    symbol: 'GT',
    description: 'A token that has graduated to Raydium',
    creatorWallet: 'creator-wallet-101',
    contractAddress: 'token-address-101',
    totalSupply: 1000000000,
    currentSupply: 1000000000,
    basePrice: 1000000,
    currentPrice: 5000000,
    volume: 2000000000000,
    solInvested: 2000,

    status: 'graduated',
    graduationEligible: false,
    bondingCurvePercent: 100,
    website: 'https://graduated.com',
    twitter: '@graduatedtoken',
    telegram: 't.me/graduatedtoken',
    createdAt: new Date('2024-01-01'),
    updatedAt: new Date('2024-01-25')
  },
  {
    _id: 'token-5',
    name: 'Pending Token',
    symbol: 'PT',
    description: 'A token pending launch',
    creatorWallet: 'creator-wallet-202',
    contractAddress: null,
    totalSupply: 1000000000,
    currentSupply: 0,
    basePrice: 1000000,
    currentPrice: 1000000,
    volume: 0,
    solInvested: 0,

    status: 'pending',
    graduationEligible: false,
    bondingCurvePercent: 0,
    website: 'https://pending.com',
    twitter: '@pendingtoken',
    telegram: 't.me/pendingtoken',
    createdAt: new Date('2024-01-15'),
    updatedAt: new Date('2024-01-15')
  }
];

export const mockUsers = [
  {
    _id: 'user-1',
    wallet: 'user-wallet-123',
    username: 'testuser1',

    totalVolume: 1000000000000,
    totalTrades: 50,
    createdAt: new Date('2024-01-01'),
    updatedAt: new Date('2024-01-15')
  },
  {
    _id: 'user-2',
    wallet: 'user-wallet-456',
    username: 'testuser2',

    totalVolume: 2000000000000,
    totalTrades: 100,
    createdAt: new Date('2024-01-01'),
    updatedAt: new Date('2024-01-20')
  },
  {
    _id: 'creator-1',
    wallet: 'creator-wallet-123',
    username: 'testcreator1',

    totalVolume: 5000000000000,
    totalTrades: 200,
    createdAt: new Date('2024-01-01'),
    updatedAt: new Date('2024-01-15')
  },
  {
    _id: 'creator-2',
    wallet: 'creator-wallet-456',
    username: 'testcreator2',

    totalVolume: 10000000000000,
    totalTrades: 500,
    createdAt: new Date('2024-01-01'),
    updatedAt: new Date('2024-01-20')
  }
];

export const mockTradeEvents = [
  {
    _id: 'trade-1',
    tokenId: 'token-1',
    tokenSymbol: 'TTA',
    type: 'buy',
    amount: 1000000000, // 1 SOL in lamports
    tokenAmount: 1000000,
    wallet: 'user-wallet-123',
    price: 1500000,
    timestamp: new Date('2024-01-15T10:00:00Z'),
    transactionHash: 'tx-hash-123'
  },
  {
    _id: 'trade-2',
    tokenId: 'token-1',
    tokenSymbol: 'TTA',
    type: 'sell',
    amount: 500000000, // 0.5 SOL in lamports
    tokenAmount: 500000,
    wallet: 'user-wallet-456',
    price: 1600000,
    timestamp: new Date('2024-01-15T11:00:00Z'),
    transactionHash: 'tx-hash-456'
  },
  {
    _id: 'trade-3',
    tokenId: 'token-2',
    tokenSymbol: 'GRT',
    type: 'buy',
    amount: 2000000000, // 2 SOL in lamports
    tokenAmount: 1000000,
    wallet: 'user-wallet-123',
    price: 2000000,
    timestamp: new Date('2024-01-20T10:00:00Z'),
    transactionHash: 'tx-hash-789'
  }
];

export const mockGraduationEvents = [
  {
    _id: 'graduation-1',
    tokenId: 'token-4',
    tokenSymbol: 'GT',
    status: 'completed',
    steps: [
      'initialization',
      'readiness_check',
      'market_cap_calculation',
      'pool_creation',
      'lp_token_burning',
      'lp_verification',
      'token_burning',
      'sol_transfer',
      'database_update'
    ],
    marketCap: 65000000000000, // $65k
    solInvested: 2000,
    timestamp: new Date('2024-01-25T10:00:00Z'),
    transactionHash: 'grad-tx-hash-123'
  }
];

export const mockErrorScenarios = {
  networkError: {
    message: 'Network error occurred',
    code: 'NETWORK_ERROR',
    retryable: true
  },
  insufficientBalance: {
    message: 'Insufficient SOL balance',
    code: 'INSUFFICIENT_BALANCE',
    retryable: false
  },
  invalidInput: {
    message: 'Invalid input provided',
    code: 'VALIDATION_ERROR',
    retryable: false
  },
  tokenNotFound: {
    message: 'Token not found',
    code: 'TOKEN_NOT_FOUND',
    retryable: false
  },
  graduationInProgress: {
    message: 'Token is currently being graduated',
    code: 'GRADUATION_IN_PROGRESS',
    retryable: true
  }
};

export const mockPerformanceData = {
  responseTimes: {
    fast: 100,
    normal: 500,
    slow: 2000,
    timeout: 10000
  },
  memoryUsage: {
    low: 50 * 1024 * 1024, // 50MB
    normal: 100 * 1024 * 1024, // 100MB
    high: 200 * 1024 * 1024 // 200MB
  },
  concurrentUsers: {
    low: 10,
    medium: 50,
    high: 100
  }
};

export const mockAccessibilityData = {
  violations: [
    {
      id: 'color-contrast',
      impact: 'serious',
      description: 'Elements must meet minimum color contrast ratio requirements',
      help: 'Ensures text has sufficient contrast ratio',
      helpUrl: 'https://dequeuniversity.com/rules/axe/4.7/color-contrast'
    },
    {
      id: 'button-name',
      impact: 'critical',
      description: 'Buttons must have discernible text',
      help: 'Ensures buttons have accessible names',
      helpUrl: 'https://dequeuniversity.com/rules/axe/4.7/button-name'
    }
  ],
  passes: [
    {
      id: 'html-has-lang',
      impact: null,
      description: 'Ensures every HTML document has a lang attribute',
      help: 'Ensures every HTML document has a lang attribute',
      helpUrl: 'https://dequeuniversity.com/rules/axe/4.7/html-has-lang'
    }
  ],
  warnings: [
    {
      id: 'landmark-one-main',
      impact: 'moderate',
      description: 'Document should have one main landmark',
      help: 'Ensures the document has a main landmark',
      helpUrl: 'https://dequeuniversity.com/rules/axe/4.7/landmark-one-main'
    }
  ]
};

export const mockUsabilityData = {
  issues: [
    {
      severity: 'high',
      category: 'navigation',
      description: 'Users cannot easily find the trading interface',
      impact: 'Reduces user engagement and trading volume'
    },
    {
      severity: 'medium',
      category: 'forms',
      description: 'Token creation form has too many required fields',
      impact: 'Increases abandonment rate during token creation'
    }
  ],
  improvements: [
    {
      priority: 'high',
      category: 'performance',
      description: 'Add loading skeletons for better perceived performance',
      impact: 'Improves user experience during data loading'
    },
    {
      priority: 'medium',
      category: 'accessibility',
      description: 'Add keyboard shortcuts for common actions',
      impact: 'Improves accessibility for power users'
    }
  ]
};

export const mockDeviceProfiles = {
  desktop: {
    width: 1920,
    height: 1080,
    userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
    touch: false
  },
  tablet: {
    width: 768,
    height: 1024,
    userAgent: 'Mozilla/5.0 (iPad; CPU OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1',
    touch: true
  },
  mobile: {
    width: 375,
    height: 667,
    userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1',
    touch: true
  }
};

export const mockBrowserProfiles = {
  chrome: {
    name: 'Chrome',
    version: '120.0.0.0',
    userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
  },
  firefox: {
    name: 'Firefox',
    version: '121.0',
    userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:121.0) Gecko/20100101 Firefox/121.0'
  },
  safari: {
    name: 'Safari',
    version: '17.0',
    userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 14_0) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Safari/605.1.15'
  }
};

export const mockNetworkConditions = {
  fast: {
    latency: 10,
    downloadSpeed: 10000,
    uploadSpeed: 5000
  },
  slow: {
    latency: 1000,
    downloadSpeed: 1000,
    uploadSpeed: 500
  },
  offline: {
    latency: 0,
    downloadSpeed: 0,
    uploadSpeed: 0
  }
};

// Helper functions for test data
export const createMockToken = (overrides = {}) => ({
  _id: `token-${Date.now()}`,
  name: 'Mock Token',
  symbol: 'MTK',
  description: 'A mock token for testing',
  creatorWallet: 'mock-creator-wallet',
  contractAddress: 'mock-contract-address',
  totalSupply: 1000000000,
  currentSupply: 0,
  basePrice: 1000000,
  currentPrice: 1000000,
  volume: 0,
  solInvested: 0,
  
  status: 'pending',
  graduationEligible: false,
  bondingCurvePercent: 0,
  website: 'https://mock.com',
  twitter: '@mocktoken',
  telegram: 't.me/mocktoken',
  createdAt: new Date(),
  updatedAt: new Date(),
  ...overrides
});

export const createMockUser = (overrides = {}) => ({
  _id: `user-${Date.now()}`,
  wallet: `mock-wallet-${Date.now()}`,
  username: `mockuser${Date.now()}`,
  
  totalVolume: 0,
  totalTrades: 0,
  createdAt: new Date(),
  updatedAt: new Date(),
  ...overrides
});

export const createMockTradeEvent = (overrides = {}) => ({
  _id: `trade-${Date.now()}`,
  tokenId: 'mock-token-id',
  tokenSymbol: 'MTK',
  type: 'buy',
  amount: 1000000000,
  tokenAmount: 1000000,
  wallet: 'mock-wallet',
  price: 1000000,
  timestamp: new Date(),
  transactionHash: `tx-hash-${Date.now()}`,
  ...overrides
}); 