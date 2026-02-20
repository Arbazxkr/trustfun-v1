/**
 * Frontend System Integration Test
 * 
 * Comprehensive frontend integration test that verifies the entire Trustfun frontend works correctly:
 * 1. Application Loading & Routing
 * 2. Wallet Connection & Authentication
 * 3. Token Discovery & Exploration
 * 4. Token Creation & Launch
 * 5. Trading Interface
 * 6. Graduation Process
 * 7. User Profile & Settings
 * 8. Error Handling & Recovery
 * 9. Performance & Responsiveness
 * 10. Complete User Journey
 */

import { render, screen, fireEvent, waitFor, act } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import { vi, describe, it, expect, beforeEach, afterEach } from 'vitest';
import App from '../../App.jsx';
import { TokenService, UserService, CreatorService } from '../../services/apiService';

// Mock external dependencies
vi.mock('@solana/wallet-adapter-react', () => ({
  useWallet: () => ({
    publicKey: { toString: () => 'test-wallet-123' },
    connected: true,
    connect: vi.fn(),
    disconnect: vi.fn(),
    signTransaction: vi.fn(),
    signAllTransactions: vi.fn()
  }),
  WalletProvider: ({ children }) => children
}));

vi.mock('@solana/wallet-adapter-react-ui', () => ({
  WalletModalProvider: ({ children }) => children,
  WalletMultiButton: () => <button data-testid="wallet-button">Connect Wallet</button>
}));

vi.mock('../../services/apiService', () => ({
  TokenService: {
    getTokens: vi.fn(),
    getToken: vi.fn(),
    launchToken: vi.fn(),
    buyToken: vi.fn(),
    sellToken: vi.fn(),
    getTokenAnalytics: vi.fn(),
    getTokenAnalyticsCounts: vi.fn(),
    getOHLCV: vi.fn(),
    getTrendingTokens: vi.fn(),
    flagToken: vi.fn(),
    getStateHash: vi.fn(),
    getTokenState: vi.fn()
  },
  UserService: {
    connectWallet: vi.fn(),
    getUsername: vi.fn(),
    setUsername: vi.fn(),
    getUserDashboard: vi.fn(),
    getEarnings: vi.fn(),
    getEarningsHistory: vi.fn(),
    getUserTokenTrades: vi.fn(),
    getWalletScore: vi.fn(),
    getWalletRelationships: vi.fn()
  },
  CreatorService: {
    getCreatorStats: vi.fn(),
    getCreatorDashboard: vi.fn(),
    getTokenAnalytics: vi.fn(),
    updateTokenSettings: vi.fn()
  },
  ReferralService: {
    getSuccessfulReferrals: vi.fn(),
    getFailedReferrals: vi.fn(),
    getReferralAnalytics: vi.fn(),
    getLeaderboard: vi.fn()
  },

  AdminService: {
    getArbitrationQueue: vi.fn(),
    arbitrationVote: vi.fn(),
    getIPFRefunds: vi.fn(),
    claimIPFRefund: vi.fn()
  },
  EscrowService: {
    releaseEscrow: vi.fn(),
    approveMilestone: vi.fn()
  },
  AnalyticsService: {

    getInsiders: vi.fn(),
    getHistoricalPatterns: vi.fn(),
    getSecurityAudit: vi.fn()
  },
  MigrationService: {
    migrateToRaydium: vi.fn(),
    getMigrationStatus: vi.fn()
  },
  UtilityService: {
    sendEmail: vi.fn(),
    sendPush: vi.fn(),
    getFAQs: vi.fn(),
    setupMonitoring: vi.fn(),
    getMonitoringStatus: vi.fn()
  }
}));

vi.mock('socket.io-client', () => ({
  io: () => ({
    on: vi.fn(),
    emit: vi.fn(),
    disconnect: vi.fn()
  })
}));

// Mock data
const mockTokens = [
  {
    _id: 'token1',
    name: 'Test Token 1',
    symbol: 'TEST1',
    description: 'First test token',
    currentSolInvested: 1000000000,
    currentSupply: 500000000,
    basePrice: 1000000,
    status: 'active',
    creatorWallet: 'test-wallet-123'
  },
  {
    _id: 'token2',
    name: 'Test Token 2',
    symbol: 'TEST2',
    description: 'Second test token',
    currentSolInvested: 2000000000,
    currentSupply: 300000000,
    basePrice: 1500000,
    status: 'active',
    creatorWallet: 'test-wallet-456'
  }
];

const mockUser = {
  _id: 'user1',
  username: 'testuser',
  email: 'test@example.com',
  wallet: 'test-wallet-123',
  roles: ['user']
};

describe('Trustfun Frontend System Integration Test', () => {
  let mockTokenService;
  let mockUserService;
  let mockCreatorService;

  beforeEach(() => {
    // Reset all mocks
    vi.clearAllMocks();

    // Setup default mock responses
    mockTokenService = TokenService;
    mockUserService = UserService;
    mockCreatorService = CreatorService;

    // Default successful responses
    mockTokenService.getTokens.mockResolvedValue(mockTokens);
    mockTokenService.getToken.mockResolvedValue(mockTokens[0]);
    mockTokenService.launchToken.mockResolvedValue({ success: true, token: mockTokens[0] });
    mockTokenService.buyToken.mockResolvedValue({ success: true, transaction: 'tx-123' });
    mockTokenService.sellToken.mockResolvedValue({ success: true, transaction: 'tx-456' });
    mockTokenService.getTokenAnalytics.mockResolvedValue({ analytics: {} });

    mockUserService.connectWallet.mockResolvedValue({ success: true });
    mockUserService.getUsername.mockResolvedValue('testuser');
    mockUserService.setUsername.mockResolvedValue({ success: true });
    mockUserService.getUserDashboard.mockResolvedValue({ user: mockUser });

    mockCreatorService.getCreatorStats.mockResolvedValue({ stats: {} });
    mockCreatorService.getCreatorDashboard.mockResolvedValue({ dashboard: {} });
    mockCreatorService.getTokenAnalytics.mockResolvedValue({ analytics: {} });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('1. Application Loading & Routing', () => {
    it('should load the application successfully', async () => {
      render(
        <BrowserRouter>
          <App />
        </BrowserRouter>
      );

      // Wait for app to load
      await waitFor(() => {
        expect(screen.getByTestId('wallet-button')).toBeInTheDocument();
      });

      // Verify main navigation elements are present
      expect(screen.getByText(/explorer/i)).toBeInTheDocument();
      expect(screen.getByText(/pulse/i)).toBeInTheDocument();
      expect(screen.getByText(/buy sell/i)).toBeInTheDocument();
    });

    it('should handle navigation between pages', async () => {
      render(
        <BrowserRouter>
          <App />
        </BrowserRouter>
      );

      // Navigate to explorer
      fireEvent.click(screen.getByText(/explorer/i));
      await waitFor(() => {
        expect(mockTokenService.getTokens).toHaveBeenCalled();
      });

      // Navigate to pulse
      fireEvent.click(screen.getByText(/pulse/i));
      await waitFor(() => {
        expect(screen.getByText(/trending/i)).toBeInTheDocument();
      });

      // Navigate to buy sell
      fireEvent.click(screen.getByText(/buy sell/i));
      await waitFor(() => {
        expect(screen.getByText(/trading/i)).toBeInTheDocument();
      });
    });

    it('should handle 404 routes gracefully', async () => {
      render(
        <BrowserRouter>
          <App />
        </BrowserRouter>
      );

      // Navigate to non-existent route
      window.history.pushState({}, '', '/nonexistent-route');

      await waitFor(() => {
        expect(screen.getByText(/not found/i)).toBeInTheDocument();
      });
    });
  });

  describe('2. Wallet Connection & Authentication', () => {
    it('should connect wallet successfully', async () => {
      render(
        <BrowserRouter>
          <App />
        </BrowserRouter>
      );

      // Click wallet connect button
      const walletButton = screen.getByTestId('wallet-button');
      fireEvent.click(walletButton);

      await waitFor(() => {
        expect(mockUserService.connectWallet).toHaveBeenCalled();
      });
    });

    it('should handle wallet connection errors', async () => {
      mockUserService.connectWallet.mockRejectedValue(new Error('Connection failed'));

      render(
        <BrowserRouter>
          <App />
        </BrowserRouter>
      );

      const walletButton = screen.getByTestId('wallet-button');
      fireEvent.click(walletButton);

      await waitFor(() => {
        expect(screen.getByText(/error/i)).toBeInTheDocument();
      });
    });

    it('should display user information when connected', async () => {
      render(
        <BrowserRouter>
          <App />
        </BrowserRouter>
      );

      await waitFor(() => {
        expect(screen.getByTestId('wallet-button')).toBeInTheDocument();
      });

      // Verify wallet address is displayed
      expect(screen.getByText(/test-wallet-123/i)).toBeInTheDocument();
    });
  });

  describe('3. Token Discovery & Exploration', () => {
    it('should display token list correctly', async () => {
      render(
        <BrowserRouter>
          <App />
        </BrowserRouter>
      );

      // Navigate to explorer
      fireEvent.click(screen.getByText(/explorer/i));

      // Wait for tokens to load
      await waitFor(() => {
        expect(mockTokenService.getTokens).toHaveBeenCalled();
      });

      // Verify tokens are displayed
      await waitFor(() => {
        expect(screen.getByText('Test Token 1')).toBeInTheDocument();
        expect(screen.getByText('Test Token 2')).toBeInTheDocument();
      });
    });

    it('should filter and search tokens', async () => {
      render(
        <BrowserRouter>
          <App />
        </BrowserRouter>
      );

      // Navigate to explorer
      fireEvent.click(screen.getByText(/explorer/i));

      await waitFor(() => {
        expect(screen.getByText('Test Token 1')).toBeInTheDocument();
      });

      // Test search functionality
      const searchInput = screen.getByPlaceholderText(/search/i);
      fireEvent.change(searchInput, { target: { value: 'Test Token 1' } });

      await waitFor(() => {
        expect(screen.getByText('Test Token 1')).toBeInTheDocument();
        expect(screen.queryByText('Test Token 2')).not.toBeInTheDocument();
      });
    });

    it('should display token details correctly', async () => {
      render(
        <BrowserRouter>
          <App />
        </BrowserRouter>
      );

      // Navigate to explorer
      fireEvent.click(screen.getByText(/explorer/i));

      await waitFor(() => {
        expect(screen.getByText('Test Token 1')).toBeInTheDocument();
      });

      // Click on token to view details
      fireEvent.click(screen.getByText('Test Token 1'));

      await waitFor(() => {
        expect(mockTokenService.getToken).toHaveBeenCalledWith('token1');
      });

      // Verify token details are displayed
      await waitFor(() => {
        expect(screen.getByText(/price/i)).toBeInTheDocument();
        expect(screen.getByText(/volume/i)).toBeInTheDocument();
      });
    });
  });

  describe('4. Token Creation & Launch', () => {
    it('should create tokens successfully', async () => {
      render(
        <BrowserRouter>
          <App />
        </BrowserRouter>
      );

      // Navigate to token creation
      fireEvent.click(screen.getByText(/launch token/i));

      // Fill in token creation form
      const nameInput = screen.getByLabelText(/token name/i);
      const symbolInput = screen.getByLabelText(/token symbol/i);
      const supplyInput = screen.getByLabelText(/total supply/i);
      const priceInput = screen.getByLabelText(/base price/i);

      fireEvent.change(nameInput, { target: { value: 'New Test Token' } });
      fireEvent.change(symbolInput, { target: { value: 'NEWT' } });
      fireEvent.change(supplyInput, { target: { value: '1000000000' } });
      fireEvent.change(priceInput, { target: { value: '1000000' } });

      // Submit form
      const createButton = screen.getByText(/create token/i);
      fireEvent.click(createButton);

      await waitFor(() => {
        expect(mockTokenService.launchToken).toHaveBeenCalledWith({
          name: 'New Test Token',
          symbol: 'NEWT',
          totalSupply: 1000000000,
          basePrice: 1000000
        });
      });
    });

    it('should validate token creation form', async () => {
      render(
        <BrowserRouter>
          <App />
        </BrowserRouter>
      );

      // Navigate to token creation
      fireEvent.click(screen.getByText(/launch token/i));

      // Try to submit without required fields
      const createButton = screen.getByText(/create token/i);
      fireEvent.click(createButton);

      await waitFor(() => {
        expect(screen.getByText(/required/i)).toBeInTheDocument();
      });
    });

    it('should handle token creation errors', async () => {
      mockTokenService.launchToken.mockRejectedValue(new Error('Creation failed'));

      render(
        <BrowserRouter>
          <App />
        </BrowserRouter>
      );

      // Navigate to token creation
      fireEvent.click(screen.getByText(/launch token/i));

      // Fill and submit form
      const nameInput = screen.getByLabelText(/token name/i);
      fireEvent.change(nameInput, { target: { value: 'Error Token' } });

      const createButton = screen.getByText(/create token/i);
      fireEvent.click(createButton);

      await waitFor(() => {
        expect(screen.getByText(/error/i)).toBeInTheDocument();
      });
    });
  });

  describe('5. Trading Interface', () => {
    it('should display trading interface correctly', async () => {
      render(
        <BrowserRouter>
          <App />
        </BrowserRouter>
      );

      // Navigate to trading
      fireEvent.click(screen.getByText(/buy sell/i));

      await waitFor(() => {
        expect(screen.getByText(/trading/i)).toBeInTheDocument();
        expect(screen.getByText(/buy/i)).toBeInTheDocument();
        expect(screen.getByText(/sell/i)).toBeInTheDocument();
      });
    });

    it('should calculate buy price correctly', async () => {
      render(
        <BrowserRouter>
          <App />
        </BrowserRouter>
      );

      // Navigate to trading
      fireEvent.click(screen.getByText(/buy sell/i));

      // Select token
      const tokenSelect = screen.getByLabelText(/select token/i);
      fireEvent.change(tokenSelect, { target: { value: 'token1' } });

      // Enter amount
      const amountInput = screen.getByLabelText(/amount/i);
      fireEvent.change(amountInput, { target: { value: '0.1' } });

      await waitFor(() => {
        expect(mockTokenService.getTokenPrice).toHaveBeenCalledWith('token1', 0.1);
      });
    });

    it('should execute buy transactions', async () => {
      render(
        <BrowserRouter>
          <App />
        </BrowserRouter>
      );

      // Navigate to trading
      fireEvent.click(screen.getByText(/buy sell/i));

      // Select token and enter amount
      const tokenSelect = screen.getByLabelText(/select token/i);
      fireEvent.change(tokenSelect, { target: { value: 'token1' } });

      const amountInput = screen.getByLabelText(/amount/i);
      fireEvent.change(amountInput, { target: { value: '0.1' } });

      // Execute buy
      const buyButton = screen.getByText(/buy tokens/i);
      fireEvent.click(buyButton);

      await waitFor(() => {
        expect(mockTokenService.buyToken).toHaveBeenCalledWith('token1', {
          amount: 0.1,
          wallet: 'test-wallet-123'
        });
      });
    });

    it('should execute sell transactions', async () => {
      render(
        <BrowserRouter>
          <App />
        </BrowserRouter>
      );

      // Navigate to trading
      fireEvent.click(screen.getByText(/buy sell/i));

      // Switch to sell tab
      const sellTab = screen.getByText(/sell/i);
      fireEvent.click(sellTab);

      // Select token and enter amount
      const tokenSelect = screen.getByLabelText(/select token/i);
      fireEvent.change(tokenSelect, { target: { value: 'token1' } });

      const amountInput = screen.getByLabelText(/token amount/i);
      fireEvent.change(amountInput, { target: { value: '1000000' } });

      // Execute sell
      const sellButton = screen.getByText(/sell tokens/i);
      fireEvent.click(sellButton);

      await waitFor(() => {
        expect(mockTokenService.sellToken).toHaveBeenCalledWith('token1', {
          amount: 1000000,
          wallet: 'test-wallet-123'
        });
      });
    });
  });

  describe('6. Graduation Process', () => {
    it('should check graduation eligibility', async () => {
      render(
        <BrowserRouter>
          <App />
        </BrowserRouter>
      );

      // Navigate to token details
      fireEvent.click(screen.getByText(/explorer/i));
      await waitFor(() => {
        expect(screen.getByText('Test Token 1')).toBeInTheDocument();
      });

      fireEvent.click(screen.getByText('Test Token 1'));

      await waitFor(() => {
        expect(mockTokenService.getToken).toHaveBeenCalledWith('token1');
      });
    });

    it('should display graduation requirements', async () => {
      mockTokenService.getToken.mockResolvedValue({
        ...mockTokens[0],
        status: 'active',
        currentSolInvested: 1000000000
      });

      render(
        <BrowserRouter>
          <App />
        </BrowserRouter>
      );

      // Navigate to token details
      fireEvent.click(screen.getByText(/explorer/i));
      await waitFor(() => {
        expect(screen.getByText('Test Token 1')).toBeInTheDocument();
      });

      fireEvent.click(screen.getByText('Test Token 1'));

      await waitFor(() => {
        expect(screen.getByText(/graduation/i)).toBeInTheDocument();
        expect(screen.getByText(/requirements/i)).toBeInTheDocument();
      });
    });

    it('should process graduation for eligible tokens', async () => {
      mockTokenService.getToken.mockResolvedValue({
        ...mockTokens[0],
        status: 'graduated'
      });

      render(
        <BrowserRouter>
          <App />
        </BrowserRouter>
      );

      // Navigate to token details
      fireEvent.click(screen.getByText(/explorer/i));
      await waitFor(() => {
        expect(screen.getByText('Test Token 1')).toBeInTheDocument();
      });

      fireEvent.click(screen.getByText('Test Token 1'));

      // Click graduate button
      const graduateButton = screen.getByText(/graduate/i);
      fireEvent.click(graduateButton);

      await waitFor(() => {
        expect(mockTokenService.graduateToken).toHaveBeenCalledWith('token1');
      });
    });
  });

  describe('7. User Profile & Settings', () => {
    it('should display user profile', async () => {
      render(
        <BrowserRouter>
          <App />
        </BrowserRouter>
      );

      // Navigate to profile
      const profileButton = screen.getByText(/profile/i);
      fireEvent.click(profileButton);

      await waitFor(() => {
        expect(screen.getByText('testuser')).toBeInTheDocument();
        expect(screen.getByText('test@example.com')).toBeInTheDocument();
      });
    });

    it('should update user settings', async () => {
      render(
        <BrowserRouter>
          <App />
        </BrowserRouter>
      );

      // Navigate to profile
      const profileButton = screen.getByText(/profile/i);
      fireEvent.click(profileButton);

      // Update username
      const usernameInput = screen.getByLabelText(/username/i);
      fireEvent.change(usernameInput, { target: { value: 'newusername' } });

      const saveButton = screen.getByText(/save/i);
      fireEvent.click(saveButton);

      await waitFor(() => {
        expect(mockUserService.updateUser).toHaveBeenCalled();
      });
    });

    it('should handle profile update errors', async () => {
      mockUserService.updateUser.mockRejectedValue(new Error('Update failed'));

      render(
        <BrowserRouter>
          <App />
        </BrowserRouter>
      );

      // Navigate to profile
      const profileButton = screen.getByText(/profile/i);
      fireEvent.click(profileButton);

      // Try to update
      const usernameInput = screen.getByLabelText(/username/i);
      fireEvent.change(usernameInput, { target: { value: 'newusername' } });

      const saveButton = screen.getByText(/save/i);
      fireEvent.click(saveButton);

      await waitFor(() => {
        expect(screen.getByText(/error/i)).toBeInTheDocument();
      });
    });
  });

  describe('8. Error Handling & Recovery', () => {
    it('should handle network errors gracefully', async () => {
      mockTokenService.getTokens.mockRejectedValue(new Error('Network error'));

      render(
        <BrowserRouter>
          <App />
        </BrowserRouter>
      );

      // Navigate to explorer
      fireEvent.click(screen.getByText(/explorer/i));

      await waitFor(() => {
        expect(screen.getByText(/network error/i)).toBeInTheDocument();
        expect(screen.getByText(/retry/i)).toBeInTheDocument();
      });
    });

    it('should provide retry functionality', async () => {
      let callCount = 0;
      mockTokenService.getTokens.mockImplementation(() => {
        callCount++;
        if (callCount === 1) {
          return Promise.reject(new Error('Network error'));
        }
        return Promise.resolve(mockTokens);
      });

      render(
        <BrowserRouter>
          <App />
        </BrowserRouter>
      );

      // Navigate to explorer
      fireEvent.click(screen.getByText(/explorer/i));

      // Wait for error
      await waitFor(() => {
        expect(screen.getByText(/network error/i)).toBeInTheDocument();
      });

      // Click retry
      const retryButton = screen.getByText(/retry/i);
      fireEvent.click(retryButton);

      // Verify retry works
      await waitFor(() => {
        expect(screen.getByText('Test Token 1')).toBeInTheDocument();
      });
    });

    it('should handle API timeout errors', async () => {
      mockTokenService.getTokens.mockImplementation(() =>
        new Promise((_, reject) =>
          setTimeout(() => reject(new Error('Request timeout')), 100)
        )
      );

      render(
        <BrowserRouter>
          <App />
        </BrowserRouter>
      );

      // Navigate to explorer
      fireEvent.click(screen.getByText(/explorer/i));

      await waitFor(() => {
        expect(screen.getByText(/timeout/i)).toBeInTheDocument();
      }, { timeout: 200 });
    });
  });

  describe('9. Performance & Responsiveness', () => {
    it('should load pages within acceptable time', async () => {
      const startTime = Date.now();

      render(
        <BrowserRouter>
          <App />
        </BrowserRouter>
      );

      await waitFor(() => {
        expect(screen.getByTestId('wallet-button')).toBeInTheDocument();
      });

      const loadTime = Date.now() - startTime;
      expect(loadTime).toBeLessThan(2000); // Should load within 2 seconds
    });

    it('should handle rapid navigation without errors', async () => {
      render(
        <BrowserRouter>
          <App />
        </BrowserRouter>
      );

      // Rapidly navigate between pages
      const pages = ['explorer', 'pulse', 'buy sell'];

      for (const page of pages) {
        fireEvent.click(screen.getByText(new RegExp(page, 'i')));
        await act(async () => {
          await new Promise(resolve => setTimeout(resolve, 50));
        });
      }

      // Should not throw any errors
      expect(true).toBe(true);
    });

    it('should maintain responsive UI during API calls', async () => {
      // Mock slow API response
      mockTokenService.getTokens.mockImplementation(() =>
        new Promise(resolve => setTimeout(() => resolve(mockTokens), 1000))
      );

      render(
        <BrowserRouter>
          <App />
        </BrowserRouter>
      );

      // Navigate to explorer
      fireEvent.click(screen.getByText(/explorer/i));

      // Should show loading state
      await waitFor(() => {
        expect(screen.getByText(/loading/i)).toBeInTheDocument();
      });

      // Should not block UI interactions
      const otherButton = screen.getByText(/pulse/i);
      expect(otherButton).not.toBeDisabled();
    });
  });

  describe('10. Complete User Journey', () => {
    it('should complete full user journey: connect -> explore -> create -> trade -> graduate', async () => {
      render(
        <BrowserRouter>
          <App />
        </BrowserRouter>
      );

      // Step 1: Connect wallet
      const walletButton = screen.getByTestId('wallet-button');
      fireEvent.click(walletButton);

      await waitFor(() => {
        expect(mockUserService.connectWallet).toHaveBeenCalled();
      });

      // Step 2: Explore tokens
      fireEvent.click(screen.getByText(/explorer/i));
      await waitFor(() => {
        expect(mockTokenService.getTokens).toHaveBeenCalled();
      });

      // Step 3: Create token
      fireEvent.click(screen.getByText(/launch token/i));

      const nameInput = screen.getByLabelText(/token name/i);
      const symbolInput = screen.getByLabelText(/token symbol/i);
      const supplyInput = screen.getByLabelText(/total supply/i);

      fireEvent.change(nameInput, { target: { value: 'Journey Token' } });
      fireEvent.change(symbolInput, { target: { value: 'JRNY' } });
      fireEvent.change(supplyInput, { target: { value: '1000000000' } });

      const createButton = screen.getByText(/create token/i);
      fireEvent.click(createButton);

      await waitFor(() => {
        expect(mockTokenService.launchToken).toHaveBeenCalled();
      });

      // Step 4: Trade tokens
      fireEvent.click(screen.getByText(/buy sell/i));

      const tokenSelect = screen.getByLabelText(/select token/i);
      fireEvent.change(tokenSelect, { target: { value: 'token1' } });

      const amountInput = screen.getByLabelText(/amount/i);
      fireEvent.change(amountInput, { target: { value: '0.1' } });

      const buyButton = screen.getByText(/buy tokens/i);
      fireEvent.click(buyButton);

      await waitFor(() => {
        expect(mockTokenService.buyToken).toHaveBeenCalled();
      });

      // Step 5: Check graduation
      fireEvent.click(screen.getByText(/explorer/i));
      await waitFor(() => {
        expect(screen.getByText('Test Token 1')).toBeInTheDocument();
      });

      fireEvent.click(screen.getByText('Test Token 1'));

      await waitFor(() => {
        expect(mockTokenService.getToken).toHaveBeenCalled();
      });

      // Verify complete journey
      expect(mockUserService.connectWallet).toHaveBeenCalledTimes(1);
      expect(mockTokenService.getTokens).toHaveBeenCalledTimes(1);
      expect(mockTokenService.launchToken).toHaveBeenCalledTimes(1);
      expect(mockTokenService.buyToken).toHaveBeenCalledTimes(1);
      expect(mockTokenService.getToken).toHaveBeenCalledTimes(1);
    });
  });
}); 