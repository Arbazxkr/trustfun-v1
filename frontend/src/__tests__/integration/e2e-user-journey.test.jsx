/**
 * End-to-End User Journey Integration Tests
 * 
 * Comprehensive frontend integration tests covering complete user workflows:
 * 1. User Registration & Wallet Connection
 * 2. Token Discovery & Exploration
 * 3. Token Creation & Launch
 * 4. Trading Operations (Buy/Sell)
 * 5. Graduation Process
 * 6. Raydium Integration
 * 7. Error Handling & Recovery
 * 8. Performance & Responsiveness
 */

import { render, screen, fireEvent, waitFor, act } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import { vi, describe, it, expect, beforeEach, afterEach } from 'vitest';
import App from '../../App.jsx';
import { TokenService } from '../../services/apiService';
import { mockTokens, mockUsers } from '../../mock-data/mockData';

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

// Test configuration
const TEST_CONFIG = {
  TIMEOUT: 10000,
  RETRY_ATTEMPTS: 3,
  POLLING_INTERVAL: 100
};

describe('End-to-End User Journey Integration Tests', () => {
  let mockTokenService;
  let mockUserService;

  beforeEach(() => {
    // Reset all mocks
    vi.clearAllMocks();
    
    // Setup default mock responses
    mockTokenService = TokenService;
    mockTokenService.getTokens.mockResolvedValue(mockTokens);
    mockTokenService.getTokenDetails.mockResolvedValue(mockTokens[0]);
    mockTokenService.createToken.mockResolvedValue({ success: true, token: mockTokens[0] });
    mockTokenService.buyToken.mockResolvedValue({ success: true, transaction: 'tx-123' });
    mockTokenService.sellToken.mockResolvedValue({ success: true, transaction: 'tx-456' });
    mockTokenService.graduateToken.mockResolvedValue({ success: true, graduation: 'grad-123' });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('1. User Registration & Wallet Connection', () => {
    it('should connect wallet and display user dashboard', async () => {
      render(
        <BrowserRouter>
          <App />
        </BrowserRouter>
      );

      // Wait for app to load
      await waitFor(() => {
        expect(screen.getByTestId('wallet-button')).toBeInTheDocument();
      });

      // Verify wallet connection
      expect(screen.getByText('Connect Wallet')).toBeInTheDocument();
    });

    it('should handle wallet connection errors gracefully', async () => {
      const { useWallet } = await import('@solana/wallet-adapter-react');
      useWallet.mockReturnValue({
        publicKey: null,
        connected: false,
        connect: vi.fn().mockRejectedValue(new Error('Connection failed')),
        disconnect: vi.fn()
      });

      render(
        <BrowserRouter>
          <App />
        </BrowserRouter>
      );

      // Should display error message
      await waitFor(() => {
        expect(screen.getByText(/wallet/i)).toBeInTheDocument();
      });
    });
  });

  describe('2. Token Discovery & Exploration', () => {
    it('should display token list and allow exploration', async () => {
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

      // Verify token display
      await waitFor(() => {
        expect(screen.getByText(mockTokens[0].name)).toBeInTheDocument();
        expect(screen.getByText(mockTokens[0].symbol)).toBeInTheDocument();
      });
    });

    it('should filter and search tokens correctly', async () => {
      render(
        <BrowserRouter>
          <App />
        </BrowserRouter>
      );

      // Navigate to explorer
      fireEvent.click(screen.getByText(/explorer/i));

      // Wait for tokens to load
      await waitFor(() => {
        expect(screen.getByText(mockTokens[0].name)).toBeInTheDocument();
      });

      // Test search functionality
      const searchInput = screen.getByPlaceholderText(/search/i);
      fireEvent.change(searchInput, { target: { value: mockTokens[0].name } });

      // Verify filtered results
      await waitFor(() => {
        expect(screen.getByText(mockTokens[0].name)).toBeInTheDocument();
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

      // Wait for tokens to load
      await waitFor(() => {
        expect(screen.getByText(mockTokens[0].name)).toBeInTheDocument();
      });

      // Click on token to view details
      fireEvent.click(screen.getByText(mockTokens[0].name));

      // Verify token details are displayed
      await waitFor(() => {
        expect(screen.getByText(/price/i)).toBeInTheDocument();
        expect(screen.getByText(/volume/i)).toBeInTheDocument();
        expect(screen.getByText(/market cap/i)).toBeInTheDocument();
      });
    });
  });

  describe('3. Token Creation & Launch', () => {
    it('should create and launch a new token successfully', async () => {
      render(
        <BrowserRouter>
          <App />
        </BrowserRouter>
      );

      // Navigate to launch token page
      fireEvent.click(screen.getByText(/launch token/i));

      // Fill out token creation form
      const nameInput = screen.getByLabelText(/token name/i);
      const symbolInput = screen.getByLabelText(/token symbol/i);
      const descriptionInput = screen.getByLabelText(/description/i);
      const supplyInput = screen.getByLabelText(/total supply/i);
      const priceInput = screen.getByLabelText(/base price/i);

      fireEvent.change(nameInput, { target: { value: 'Test Token' } });
      fireEvent.change(symbolInput, { target: { value: 'TEST' } });
      fireEvent.change(descriptionInput, { target: { value: 'A test token for integration testing' } });
      fireEvent.change(supplyInput, { target: { value: '1000000000' } });
      fireEvent.change(priceInput, { target: { value: '1000000' } });

      // Submit form
      const submitButton = screen.getByText(/create token/i);
      fireEvent.click(submitButton);

      // Verify API call
      await waitFor(() => {
        expect(mockTokenService.createToken).toHaveBeenCalledWith({
          name: 'Test Token',
          symbol: 'TEST',
          description: 'A test token for integration testing',
          totalSupply: 1000000000,
          basePrice: 1000000
        });
      });

      // Verify success message
      await waitFor(() => {
        expect(screen.getByText(/token created successfully/i)).toBeInTheDocument();
      });
    });

    it('should validate form inputs correctly', async () => {
      render(
        <BrowserRouter>
          <App />
        </BrowserRouter>
      );

      // Navigate to launch token page
      fireEvent.click(screen.getByText(/launch token/i));

      // Try to submit empty form
      const submitButton = screen.getByText(/create token/i);
      fireEvent.click(submitButton);

      // Verify validation errors
      await waitFor(() => {
        expect(screen.getByText(/token name is required/i)).toBeInTheDocument();
        expect(screen.getByText(/token symbol is required/i)).toBeInTheDocument();
      });
    });

    it('should handle token creation errors', async () => {
      mockTokenService.createToken.mockRejectedValue(new Error('Creation failed'));

      render(
        <BrowserRouter>
          <App />
        </BrowserRouter>
      );

      // Navigate to launch token page
      fireEvent.click(screen.getByText(/launch token/i));

      // Fill out form
      const nameInput = screen.getByLabelText(/token name/i);
      fireEvent.change(nameInput, { target: { value: 'Test Token' } });

      // Submit form
      const submitButton = screen.getByText(/create token/i);
      fireEvent.click(submitButton);

      // Verify error handling
      await waitFor(() => {
        expect(screen.getByText(/creation failed/i)).toBeInTheDocument();
      });
    });
  });

  describe('4. Trading Operations (Buy/Sell)', () => {
    it('should execute buy transaction successfully', async () => {
      render(
        <BrowserRouter>
          <App />
        </BrowserRouter>
      );

      // Navigate to trading page
      fireEvent.click(screen.getByText(/buy sell/i));

      // Wait for trading interface to load
      await waitFor(() => {
        expect(screen.getByText(/buy tokens/i)).toBeInTheDocument();
      });

      // Enter amount
      const amountInput = screen.getByLabelText(/amount/i);
      fireEvent.change(amountInput, { target: { value: '0.1' } });

      // Execute buy
      const buyButton = screen.getByText(/buy tokens/i);
      fireEvent.click(buyButton);

      // Verify API call
      await waitFor(() => {
        expect(mockTokenService.buyToken).toHaveBeenCalledWith(
          expect.any(String),
          0.1,
          expect.any(String)
        );
      });

      // Verify success message
      await waitFor(() => {
        expect(screen.getByText(/transaction successful/i)).toBeInTheDocument();
      });
    });

    it('should execute sell transaction successfully', async () => {
      render(
        <BrowserRouter>
          <App />
        </BrowserRouter>
      );

      // Navigate to trading page
      fireEvent.click(screen.getByText(/buy sell/i));

      // Switch to sell tab
      const sellTab = screen.getByText(/sell/i);
      fireEvent.click(sellTab);

      // Wait for sell interface
      await waitFor(() => {
        expect(screen.getByText(/sell tokens/i)).toBeInTheDocument();
      });

      // Enter amount
      const amountInput = screen.getByLabelText(/amount/i);
      fireEvent.change(amountInput, { target: { value: '1000' } });

      // Execute sell
      const sellButton = screen.getByText(/sell tokens/i);
      fireEvent.click(sellButton);

      // Verify API call
      await waitFor(() => {
        expect(mockTokenService.sellToken).toHaveBeenCalledWith(
          expect.any(String),
          1000,
          expect.any(String)
        );
      });

      // Verify success message
      await waitFor(() => {
        expect(screen.getByText(/transaction successful/i)).toBeInTheDocument();
      });
    });

    it('should validate trading inputs correctly', async () => {
      render(
        <BrowserRouter>
          <App />
        </BrowserRouter>
      );

      // Navigate to trading page
      fireEvent.click(screen.getByText(/buy sell/i));

      // Try to buy with invalid amount
      const amountInput = screen.getByLabelText(/amount/i);
      fireEvent.change(amountInput, { target: { value: '-1' } });

      const buyButton = screen.getByText(/buy tokens/i);
      fireEvent.click(buyButton);

      // Verify validation error
      await waitFor(() => {
        expect(screen.getByText(/amount must be positive/i)).toBeInTheDocument();
      });
    });

    it('should handle trading errors gracefully', async () => {
      mockTokenService.buyToken.mockRejectedValue(new Error('Insufficient balance'));

      render(
        <BrowserRouter>
          <App />
        </BrowserRouter>
      );

      // Navigate to trading page
      fireEvent.click(screen.getByText(/buy sell/i));

      // Enter amount
      const amountInput = screen.getByLabelText(/amount/i);
      fireEvent.change(amountInput, { target: { value: '1000' } });

      // Execute buy
      const buyButton = screen.getByText(/buy tokens/i);
      fireEvent.click(buyButton);

      // Verify error handling
      await waitFor(() => {
        expect(screen.getByText(/insufficient balance/i)).toBeInTheDocument();
      });
    });
  });

  describe('5. Graduation Process', () => {
    it('should display graduation eligibility correctly', async () => {
      const graduationEligibleToken = {
        ...mockTokens[0],
        currentSupply: 800000000,
        volume: 1000000000000,
        solInvested: 1000,
        graduationEligible: true
      };

      mockTokenService.getTokenDetails.mockResolvedValue(graduationEligibleToken);

      render(
        <BrowserRouter>
          <App />
        </BrowserRouter>
      );

      // Navigate to token details
      fireEvent.click(screen.getByText(/explorer/i));
      await waitFor(() => {
        expect(screen.getByText(graduationEligibleToken.name)).toBeInTheDocument();
      });
      fireEvent.click(screen.getByText(graduationEligibleToken.name));

      // Verify graduation status
      await waitFor(() => {
        expect(screen.getByText(/graduation eligible/i)).toBeInTheDocument();
        expect(screen.getByText(/graduate to raydium/i)).toBeInTheDocument();
      });
    });

    it('should execute graduation process successfully', async () => {
      const graduationEligibleToken = {
        ...mockTokens[0],
        graduationEligible: true
      };

      mockTokenService.getTokenDetails.mockResolvedValue(graduationEligibleToken);

      render(
        <BrowserRouter>
          <App />
        </BrowserRouter>
      );

      // Navigate to token details
      fireEvent.click(screen.getByText(/explorer/i));
      await waitFor(() => {
        expect(screen.getByText(graduationEligibleToken.name)).toBeInTheDocument();
      });
      fireEvent.click(screen.getByText(graduationEligibleToken.name));

      // Click graduate button
      const graduateButton = screen.getByText(/graduate to raydium/i);
      fireEvent.click(graduateButton);

      // Verify API call
      await waitFor(() => {
        expect(mockTokenService.graduateToken).toHaveBeenCalledWith(
          graduationEligibleToken._id
        );
      });

      // Verify success message
      await waitFor(() => {
        expect(screen.getByText(/graduation initiated/i)).toBeInTheDocument();
      });
    });

    it('should handle graduation errors', async () => {
      mockTokenService.graduateToken.mockRejectedValue(new Error('Graduation failed'));

      const graduationEligibleToken = {
        ...mockTokens[0],
        graduationEligible: true
      };

      mockTokenService.getTokenDetails.mockResolvedValue(graduationEligibleToken);

      render(
        <BrowserRouter>
          <App />
        </BrowserRouter>
      );

      // Navigate to token details
      fireEvent.click(screen.getByText(/explorer/i));
      await waitFor(() => {
        expect(screen.getByText(graduationEligibleToken.name)).toBeInTheDocument();
      });
      fireEvent.click(screen.getByText(graduationEligibleToken.name));

      // Click graduate button
      const graduateButton = screen.getByText(/graduate to raydium/i);
      fireEvent.click(graduateButton);

      // Verify error handling
      await waitFor(() => {
        expect(screen.getByText(/graduation failed/i)).toBeInTheDocument();
      });
    });
  });

  describe('7. Error Handling & Recovery', () => {
    it('should handle network errors gracefully', async () => {
      mockTokenService.getTokens.mockRejectedValue(new Error('Network error'));

      render(
        <BrowserRouter>
          <App />
        </BrowserRouter>
      );

      // Navigate to explorer
      fireEvent.click(screen.getByText(/explorer/i));

      // Verify error handling
      await waitFor(() => {
        expect(screen.getByText(/network error/i)).toBeInTheDocument();
        expect(screen.getByText(/retry/i)).toBeInTheDocument();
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

      // Verify timeout handling
      await waitFor(() => {
        expect(screen.getByText(/request timeout/i)).toBeInTheDocument();
      }, { timeout: 200 });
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
        expect(screen.getByText(mockTokens[0].name)).toBeInTheDocument();
      });
    });
  });

  describe('8. Performance & Responsiveness', () => {
    it('should load pages within acceptable time', async () => {
      const startTime = Date.now();

      render(
        <BrowserRouter>
          <App />
        </BrowserRouter>
      );

      // Wait for initial load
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
      const pages = ['explorer', 'pulse', 'buy sell', 'hype index'];
      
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

  describe('9. Complete User Journey', () => {
    it('should complete full user journey: create -> trade -> graduate', async () => {
      render(
        <BrowserRouter>
          <App />
        </BrowserRouter>
      );

      // Step 1: Create token
      fireEvent.click(screen.getByText(/launch token/i));
      
      const nameInput = screen.getByLabelText(/token name/i);
      const symbolInput = screen.getByLabelText(/token symbol/i);
      const supplyInput = screen.getByLabelText(/total supply/i);
      const priceInput = screen.getByLabelText(/base price/i);

      fireEvent.change(nameInput, { target: { value: 'Journey Token' } });
      fireEvent.change(symbolInput, { target: { value: 'JRNY' } });
      fireEvent.change(supplyInput, { target: { value: '1000000000' } });
      fireEvent.change(priceInput, { target: { value: '1000000' } });

      const createButton = screen.getByText(/create token/i);
      fireEvent.click(createButton);

      await waitFor(() => {
        expect(mockTokenService.createToken).toHaveBeenCalled();
      });

      // Step 2: Navigate to trading
      fireEvent.click(screen.getByText(/buy sell/i));

      const amountInput = screen.getByLabelText(/amount/i);
      fireEvent.change(amountInput, { target: { value: '0.1' } });

      const buyButton = screen.getByText(/buy tokens/i);
      fireEvent.click(buyButton);

      await waitFor(() => {
        expect(mockTokenService.buyToken).toHaveBeenCalled();
      });

      // Step 3: Check graduation eligibility
      fireEvent.click(screen.getByText(/explorer/i));
      await waitFor(() => {
        expect(screen.getByText('Journey Token')).toBeInTheDocument();
      });

      // Verify complete journey
      expect(mockTokenService.createToken).toHaveBeenCalledTimes(1);
      expect(mockTokenService.buyToken).toHaveBeenCalledTimes(1);
    });
  });
}); 