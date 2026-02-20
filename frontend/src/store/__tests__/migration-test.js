import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import React from 'react';

// Import the new stores
import { 
  useWalletStore, 
  useTokenStore, 
  useLoadingStore, 
  useErrorStore,
  useUserStore,
  useUIStore,
  useChartStore,
  useAdminStore 
} from '../index';

// Mock components for testing
const TestWalletComponent = () => {
  const { wallet, connectWallet, disconnectWallet } = useWalletStore();
  
  return (
    <div>
      <div data-testid="wallet-status">
        {wallet ? `Connected: ${wallet}` : 'Not connected'}
      </div>
      <button 
        data-testid="connect-btn" 
        onClick={() => connectWallet('test-wallet-123', 'solana')}
      >
        Connect
      </button>
      <button 
        data-testid="disconnect-btn" 
        onClick={disconnectWallet}
      >
        Disconnect
      </button>
    </div>
  );
};

const TestTokenComponent = () => {
  const { tokens, fetchTokens, addToken } = useTokenStore();
  
  return (
    <div>
      <div data-testid="token-count">
        Tokens: {tokens.length}
      </div>
      <button 
        data-testid="fetch-tokens-btn" 
        onClick={() => fetchTokens()}
      >
        Fetch Tokens
      </button>
      <button 
        data-testid="add-token-btn" 
        onClick={() => addToken({
          id: 'test-token-1',
          name: 'Test Token',
          symbol: 'TEST',
          price: 0.1
        })}
      >
        Add Token
      </button>
      <div data-testid="token-list">
        {tokens.map(token => (
          <div key={token.id} data-testid={`token-${token.id}`}>
            {token.name} ({token.symbol})
          </div>
        ))}
      </div>
    </div>
  );
};

const TestLoadingComponent = () => {
  const { startLoading, stopLoading, getLoadingState } = useLoadingStore();
  
  const handleStartLoading = () => {
    startLoading('component', 'test-loading', { operation: 'test' });
  };
  
  const handleStopLoading = () => {
    stopLoading('component', 'test-loading', true);
  };
  
  const loadingState = getLoadingState('component', 'test-loading');
  
  return (
    <div>
      <div data-testid="loading-status">
        {loadingState?.state || 'idle'}
      </div>
      <button data-testid="start-loading-btn" onClick={handleStartLoading}>
        Start Loading
      </button>
      <button data-testid="stop-loading-btn" onClick={handleStopLoading}>
        Stop Loading
      </button>
    </div>
  );
};

const TestErrorComponent = () => {
  const { setError, clearError, errors } = useErrorStore();
  
  const handleSetError = () => {
    setError('test', 'Test error message', 'medium', { operation: 'test' });
  };
  
  const handleClearError = () => {
    clearError('test');
  };
  
  return (
    <div>
      <div data-testid="error-count">
        Errors: {Object.keys(errors).length}
      </div>
      <button data-testid="set-error-btn" onClick={handleSetError}>
        Set Error
      </button>
      <button data-testid="clear-error-btn" onClick={handleClearError}>
        Clear Error
      </button>
      {errors.test && (
        <div data-testid="error-message">
          {errors.test.message}
        </div>
      )}
    </div>
  );
};

// Test suite for store migration
describe('Store Migration Tests', () => {
  beforeEach(() => {
    // Reset all stores before each test
    useWalletStore.getState().disconnectWallet();
    useTokenStore.getState().clearTokens();
    useLoadingStore.getState().clearAllLoading();
    useErrorStore.getState().clearAllErrors();
    useUserStore.getState().clearUser();
    useUIStore.getState().resetUI();
    useChartStore.getState().resetChart();
    useAdminStore.getState().clearAdmin();
  });

  describe('Wallet Store Migration', () => {
    it('should connect and disconnect wallet correctly', async () => {
      render(<TestWalletComponent />);
      
      // Initially not connected
      expect(screen.getByTestId('wallet-status')).toHaveTextContent('Not connected');
      
      // Connect wallet
      fireEvent.click(screen.getByTestId('connect-btn'));
      
      await waitFor(() => {
        expect(screen.getByTestId('wallet-status')).toHaveTextContent('Connected: test-wallet-123');
      });
      
      // Disconnect wallet
      fireEvent.click(screen.getByTestId('disconnect-btn'));
      
      await waitFor(() => {
        expect(screen.getByTestId('wallet-status')).toHaveTextContent('Not connected');
      });
    });

    it('should persist wallet connection', () => {
      const { unmount } = render(<TestWalletComponent />);
      
      // Connect wallet
      fireEvent.click(screen.getByTestId('connect-btn'));
      
      // Unmount and remount
      unmount();
      render(<TestWalletComponent />);
      
      // Should still be connected due to persistence
      expect(screen.getByTestId('wallet-status')).toHaveTextContent('Connected: test-wallet-123');
    });
  });

  describe('Token Store Migration', () => {
    it('should manage tokens correctly', async () => {
      render(<TestTokenComponent />);
      
      // Initially no tokens
      expect(screen.getByTestId('token-count')).toHaveTextContent('Tokens: 0');
      
      // Add token
      fireEvent.click(screen.getByTestId('add-token-btn'));
      
      await waitFor(() => {
        expect(screen.getByTestId('token-count')).toHaveTextContent('Tokens: 1');
        expect(screen.getByTestId('token-test-token-1')).toHaveTextContent('Test Token (TEST)');
      });
    });

    it('should normalize token state', () => {
      const { addToken, getTokenById, getTokensByCreator } = useTokenStore.getState();
      
      // Add multiple tokens
      addToken({
        id: 'token-1',
        name: 'Token 1',
        symbol: 'TKN1',
        creator: 'creator-1',
        price: 0.1
      });
      
      addToken({
        id: 'token-2',
        name: 'Token 2',
        symbol: 'TKN2',
        creator: 'creator-1',
        price: 0.2
      });
      
      // Test normalized access
      expect(getTokenById('token-1')).toBeDefined();
      expect(getTokensByCreator('creator-1')).toHaveLength(2);
    });
  });

  describe('Loading Store Migration', () => {
    it('should manage loading states correctly', async () => {
      render(<TestLoadingComponent />);
      
      // Initially idle
      expect(screen.getByTestId('loading-status')).toHaveTextContent('idle');
      
      // Start loading
      fireEvent.click(screen.getByTestId('start-loading-btn'));
      
      await waitFor(() => {
        expect(screen.getByTestId('loading-status')).toHaveTextContent('loading');
      });
      
      // Stop loading
      fireEvent.click(screen.getByTestId('stop-loading-btn'));
      
      await waitFor(() => {
        expect(screen.getByTestId('loading-status')).toHaveTextContent('success');
      });
    });

    it('should handle multiple loading states', () => {
      const { startLoading, getLoadingState, isAnyLoading } = useLoadingStore.getState();
      
      // Start multiple loading states
      startLoading('component', 'loading-1', { operation: 'test1' });
      startLoading('component', 'loading-2', { operation: 'test2' });
      
      expect(getLoadingState('component', 'loading-1')?.state).toBe('loading');
      expect(getLoadingState('component', 'loading-2')?.state).toBe('loading');
      expect(isAnyLoading()).toBe(true);
    });
  });

  describe('Error Store Migration', () => {
    it('should manage errors correctly', async () => {
      render(<TestErrorComponent />);
      
      // Initially no errors
      expect(screen.getByTestId('error-count')).toHaveTextContent('Errors: 0');
      
      // Set error
      fireEvent.click(screen.getByTestId('set-error-btn'));
      
      await waitFor(() => {
        expect(screen.getByTestId('error-count')).toHaveTextContent('Errors: 1');
        expect(screen.getByTestId('error-message')).toHaveTextContent('Test error message');
      });
      
      // Clear error
      fireEvent.click(screen.getByTestId('clear-error-btn'));
      
      await waitFor(() => {
        expect(screen.getByTestId('error-count')).toHaveTextContent('Errors: 0');
      });
    });

    it('should handle error severity levels', () => {
      const { setError, getErrorsBySeverity } = useErrorStore.getState();
      
      setError('error1', 'Low error', 'low', { operation: 'test1' });
      setError('error2', 'Medium error', 'medium', { operation: 'test2' });
      setError('error3', 'High error', 'high', { operation: 'test3' });
      
      expect(getErrorsBySeverity('medium')).toHaveLength(1);
      expect(getErrorsBySeverity('high')).toHaveLength(1);
    });
  });

  describe('Store Integration', () => {
    it('should work together seamlessly', async () => {
      const { connectWallet } = useWalletStore.getState();
      const { addToken } = useTokenStore.getState();
      const { startLoading, stopLoading } = useLoadingStore.getState();
      const { setError } = useErrorStore.getState();
      
      // Simulate a complete workflow
      connectWallet('test-wallet', 'solana');
      startLoading('component', 'token-operation', { operation: 'add_token' });
      
      try {
        addToken({
          id: 'workflow-token',
          name: 'Workflow Token',
          symbol: 'WORK',
          price: 0.5
        });
        stopLoading('component', 'token-operation', true);
      } catch (error) {
        setError('workflow', error.message, 'medium', { operation: 'add_token' });
        stopLoading('component', 'token-operation', false);
      }
      
      // Verify all stores are in correct state
      expect(useWalletStore.getState().wallet).toBe('test-wallet');
      expect(useTokenStore.getState().getTokenById('workflow-token')).toBeDefined();
      expect(useLoadingStore.getState().getLoadingState('component', 'token-operation')?.state).toBe('success');
    });
  });

  describe('Performance Tests', () => {
    it('should handle large token lists efficiently', () => {
      const { addToken, getTokensByCreator } = useTokenStore.getState();
      
      const startTime = performance.now();
      
      // Add 1000 tokens
      for (let i = 0; i < 1000; i++) {
        addToken({
          id: `token-${i}`,
          name: `Token ${i}`,
          symbol: `TKN${i}`,
          creator: `creator-${i % 10}`,
          price: Math.random()
        });
      }
      
      const addTime = performance.now() - startTime;
      
      // Query tokens by creator
      const queryStartTime = performance.now();
      const tokens = getTokensByCreator('creator-1');
      const queryTime = performance.now() - queryStartTime;
      
      // Performance assertions
      expect(addTime).toBeLessThan(1000); // Should add 1000 tokens in under 1 second
      expect(queryTime).toBeLessThan(10); // Should query in under 10ms
      expect(tokens).toHaveLength(100); // Should find 100 tokens for creator-1
    });
  });
}); 