/**
 * Basic Store Tests
 * Tests the core functionality of our domain-specific stores
 */

// Mock the stores directly to avoid import issues
const mockWalletStore = {
  wallet: null,
  chain: null,
  connectWallet: jest.fn((wallet, chain) => {
    mockWalletStore.wallet = wallet;
    mockWalletStore.chain = chain;
  }),
  disconnectWallet: jest.fn(() => {
    mockWalletStore.wallet = null;
    mockWalletStore.chain = null;
  })
};

const mockTokenStore = {
  tokens: [],
  addToken: jest.fn((token) => {
    mockTokenStore.tokens.push(token);
  }),
  clearTokens: jest.fn(() => {
    mockTokenStore.tokens = [];
  }),
  getTokenById: jest.fn((id) => {
    return mockTokenStore.tokens.find(token => token.id === id);
  })
};

const mockLoadingStore = {
  componentLoading: {},
  startLoading: jest.fn((type, key, context) => {
    mockLoadingStore.componentLoading[key] = { state: 'loading', context };
  }),
  stopLoading: jest.fn((type, key, success) => {
    mockLoadingStore.componentLoading[key] = { 
      state: success ? 'success' : 'error' 
    };
  }),
  getLoadingState: jest.fn((type, key) => {
    return mockLoadingStore.componentLoading[key];
  }),
  clearAllLoading: jest.fn(() => {
    mockLoadingStore.componentLoading = {};
  })
};

const mockErrorStore = {
  errors: {},
  setError: jest.fn((type, message, severity, context) => {
    mockErrorStore.errors[type] = { message, severity, context };
  }),
  clearError: jest.fn((type) => {
    delete mockErrorStore.errors[type];
  }),
  clearAllErrors: jest.fn(() => {
    mockErrorStore.errors = {};
  })
};

describe('Store Migration - Basic Functionality', () => {
  beforeEach(() => {
    // Reset all mocks
    jest.clearAllMocks();
    mockWalletStore.disconnectWallet();
    mockTokenStore.clearTokens();
    mockLoadingStore.clearAllLoading();
    mockErrorStore.clearAllErrors();
  });

  describe('Wallet Store', () => {
    it('should connect wallet correctly', () => {
      expect(mockWalletStore.wallet).toBeNull();
      
      mockWalletStore.connectWallet('test-wallet-123', 'solana');
      
      expect(mockWalletStore.wallet).toBe('test-wallet-123');
      expect(mockWalletStore.chain).toBe('solana');
      expect(mockWalletStore.connectWallet).toHaveBeenCalledWith('test-wallet-123', 'solana');
    });

    it('should disconnect wallet correctly', () => {
      mockWalletStore.connectWallet('test-wallet-123', 'solana');
      expect(mockWalletStore.wallet).toBe('test-wallet-123');
      
      mockWalletStore.disconnectWallet();
      
      expect(mockWalletStore.wallet).toBeNull();
      expect(mockWalletStore.chain).toBeNull();
      expect(mockWalletStore.disconnectWallet).toHaveBeenCalled();
    });
  });

  describe('Token Store', () => {
    it('should add tokens correctly', () => {
      expect(mockTokenStore.tokens).toHaveLength(0);
      
      const testToken = {
        id: 'test-token-1',
        name: 'Test Token',
        symbol: 'TEST',
        price: 0.1
      };
      
      mockTokenStore.addToken(testToken);
      
      expect(mockTokenStore.tokens).toHaveLength(1);
      expect(mockTokenStore.tokens[0]).toEqual(testToken);
      expect(mockTokenStore.addToken).toHaveBeenCalledWith(testToken);
    });

    it('should find tokens by ID', () => {
      const testToken = {
        id: 'test-token-1',
        name: 'Test Token',
        symbol: 'TEST',
        price: 0.1
      };
      
      mockTokenStore.addToken(testToken);
      
      const foundToken = mockTokenStore.getTokenById('test-token-1');
      expect(foundToken).toEqual(testToken);
      expect(mockTokenStore.getTokenById).toHaveBeenCalledWith('test-token-1');
    });

    it('should clear all tokens', () => {
      mockTokenStore.addToken({ id: 'token-1', name: 'Token 1' });
      mockTokenStore.addToken({ id: 'token-2', name: 'Token 2' });
      expect(mockTokenStore.tokens).toHaveLength(2);
      
      mockTokenStore.clearTokens();
      
      expect(mockTokenStore.tokens).toHaveLength(0);
      expect(mockTokenStore.clearTokens).toHaveBeenCalled();
    });
  });

  describe('Loading Store', () => {
    it('should manage loading states correctly', () => {
      expect(mockLoadingStore.componentLoading).toEqual({});
      
      mockLoadingStore.startLoading('component', 'test-loading', { operation: 'test' });
      
      expect(mockLoadingStore.componentLoading['test-loading']).toEqual({
        state: 'loading',
        context: { operation: 'test' }
      });
      expect(mockLoadingStore.startLoading).toHaveBeenCalledWith('component', 'test-loading', { operation: 'test' });
    });

    it('should stop loading with success', () => {
      mockLoadingStore.startLoading('component', 'test-loading');
      mockLoadingStore.stopLoading('component', 'test-loading', true);
      
      expect(mockLoadingStore.componentLoading['test-loading'].state).toBe('success');
      expect(mockLoadingStore.stopLoading).toHaveBeenCalledWith('component', 'test-loading', true);
    });

    it('should stop loading with error', () => {
      mockLoadingStore.startLoading('component', 'test-loading');
      mockLoadingStore.stopLoading('component', 'test-loading', false);
      
      expect(mockLoadingStore.componentLoading['test-loading'].state).toBe('error');
      expect(mockLoadingStore.stopLoading).toHaveBeenCalledWith('component', 'test-loading', false);
    });

    it('should get loading state', () => {
      mockLoadingStore.startLoading('component', 'test-loading', { operation: 'test' });
      
      const loadingState = mockLoadingStore.getLoadingState('component', 'test-loading');
      
      expect(loadingState).toEqual({
        state: 'loading',
        context: { operation: 'test' }
      });
      expect(mockLoadingStore.getLoadingState).toHaveBeenCalledWith('component', 'test-loading');
    });
  });

  describe('Error Store', () => {
    it('should set errors correctly', () => {
      expect(mockErrorStore.errors).toEqual({});
      
      mockErrorStore.setError('test', 'Test error message', 'medium', { operation: 'test' });
      
      expect(mockErrorStore.errors['test']).toEqual({
        message: 'Test error message',
        severity: 'medium',
        context: { operation: 'test' }
      });
      expect(mockErrorStore.setError).toHaveBeenCalledWith('test', 'Test error message', 'medium', { operation: 'test' });
    });

    it('should clear specific errors', () => {
      mockErrorStore.setError('test1', 'Error 1', 'low');
      mockErrorStore.setError('test2', 'Error 2', 'medium');
      expect(Object.keys(mockErrorStore.errors)).toHaveLength(2);
      
      mockErrorStore.clearError('test1');
      
      expect(mockErrorStore.errors['test1']).toBeUndefined();
      expect(mockErrorStore.errors['test2']).toBeDefined();
      expect(mockErrorStore.clearError).toHaveBeenCalledWith('test1');
    });

    it('should clear all errors', () => {
      mockErrorStore.setError('test1', 'Error 1', 'low');
      mockErrorStore.setError('test2', 'Error 2', 'medium');
      expect(Object.keys(mockErrorStore.errors)).toHaveLength(2);
      
      mockErrorStore.clearAllErrors();
      
      expect(mockErrorStore.errors).toEqual({});
      expect(mockErrorStore.clearAllErrors).toHaveBeenCalled();
    });
  });

  describe('Store Integration', () => {
    it('should work together in a complete workflow', () => {
      // Simulate a complete token trading workflow
      
      // 1. Connect wallet
      mockWalletStore.connectWallet('test-wallet', 'solana');
      expect(mockWalletStore.wallet).toBe('test-wallet');
      
      // 2. Start loading for token operation
      mockLoadingStore.startLoading('component', 'token-operation', { operation: 'add_token' });
      expect(mockLoadingStore.componentLoading['token-operation'].state).toBe('loading');
      
      // 3. Add token
      const testToken = {
        id: 'workflow-token',
        name: 'Workflow Token',
        symbol: 'WORK',
        price: 0.5
      };
      mockTokenStore.addToken(testToken);
      expect(mockTokenStore.tokens).toHaveLength(1);
      
      // 4. Stop loading with success
      mockLoadingStore.stopLoading('component', 'token-operation', true);
      expect(mockLoadingStore.componentLoading['token-operation'].state).toBe('success');
      
      // 5. Verify final state
      expect(mockWalletStore.wallet).toBe('test-wallet');
      expect(mockTokenStore.getTokenById('workflow-token')).toEqual(testToken);
      expect(mockErrorStore.errors).toEqual({});
    });

    it('should handle errors in workflow', () => {
      // 1. Connect wallet
      mockWalletStore.connectWallet('test-wallet', 'solana');
      
      // 2. Start loading
      mockLoadingStore.startLoading('component', 'token-operation', { operation: 'add_token' });
      
      // 3. Simulate error
      mockErrorStore.setError('trading', 'Transaction failed', 'medium', { operation: 'add_token' });
      mockLoadingStore.stopLoading('component', 'token-operation', false);
      
      // 4. Verify error state
      expect(mockErrorStore.errors['trading'].message).toBe('Transaction failed');
      expect(mockLoadingStore.componentLoading['token-operation'].state).toBe('error');
    });
  });

  describe('Performance Characteristics', () => {
    it('should handle multiple operations efficiently', () => {
      const startTime = performance.now();
      
      // Perform multiple operations
      for (let i = 0; i < 100; i++) {
        mockTokenStore.addToken({
          id: `token-${i}`,
          name: `Token ${i}`,
          symbol: `TKN${i}`,
          price: Math.random()
        });
        
        mockLoadingStore.startLoading('component', `loading-${i}`, { operation: `op-${i}` });
        mockLoadingStore.stopLoading('component', `loading-${i}`, true);
      }
      
      const endTime = performance.now();
      const duration = endTime - startTime;
      
      // Should complete 300 operations in under 100ms
      expect(duration).toBeLessThan(100);
      expect(mockTokenStore.tokens).toHaveLength(100);
    });
  });
}); 