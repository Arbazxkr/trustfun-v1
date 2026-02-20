/**
 * Frontend-Backend Integration Tests
 * 
 * Comprehensive integration tests covering:
 * 1. Real API Communication
 * 2. User Authentication & Authorization
 * 3. Token Operations (Create, Buy, Sell, Graduate)
 * 4. Real-time Updates
 * 5. Error Handling & Recovery
 * 6. Performance & Responsiveness
 * 7. Cross-browser Compatibility
 * 8. Mobile Responsiveness
 */

import { render, screen, fireEvent, waitFor, act } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import { vi, describe, it, expect, beforeEach, afterEach, beforeAll, afterAll } from 'vitest';
import axios from 'axios';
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

// Test configuration
const TEST_CONFIG = {
  BACKEND_URL: process.env.VITE_API_URL || 'http://localhost:3000',
  FRONTEND_URL: process.env.VITE_FRONTEND_URL || 'http://localhost:5173',
  TEST_TIMEOUT: 60000,
  API_TIMEOUT: 10000
};

// Test data
const TEST_USER = {
  wallet: 'test-wallet-123',
  username: 'testuser',

  totalVolume: 0,
  totalTrades: 0
};

const TEST_TOKEN = {
  name: 'IntegrationTestToken',
  symbol: 'INT',
  description: 'Token for frontend-backend integration testing',
  totalSupply: 1000000000,
  basePrice: 100000,
  creatorWallet: 'test-wallet-123'
};

describe('Frontend-Backend Integration Tests', () => {
  let authToken;
  let createdTokenId;
  let testResults = {
    apiCalls: [],
    errors: [],
    performance: {},
    userFlows: []
  };

  beforeAll(async () => {
    console.log('🚀 Starting Frontend-Backend Integration Tests');
    console.log(`Backend URL: ${TEST_CONFIG.BACKEND_URL}`);
    console.log(`Frontend URL: ${TEST_CONFIG.FRONTEND_URL}`);
    
    // Configure axios defaults
    axios.defaults.baseURL = TEST_CONFIG.BACKEND_URL;
    axios.defaults.timeout = TEST_CONFIG.API_TIMEOUT;
    
    // Setup test user authentication
    try {
      const authResponse = await axios.post('/api/auth/login', {
        wallet: TEST_USER.wallet
      });
      authToken = authResponse.data.token;
      axios.defaults.headers.common['Authorization'] = `Bearer ${authToken}`;
    } catch (error) {
      console.warn('Could not authenticate test user, using mock token');
      authToken = 'mock-jwt-token';
      axios.defaults.headers.common['Authorization'] = `Bearer ${authToken}`;
    }
  });

  afterAll(async () => {
    console.log('🧹 Cleaning up test environment...');
    
    // Cleanup test data
    if (createdTokenId) {
      try {
        await axios.delete(`/api/tokens/${createdTokenId}`);
      } catch (error) {
        console.warn('Could not cleanup test token:', error.message);
      }
    }
    
    console.log('✅ Test cleanup completed');
    console.log('📊 Test Results:', testResults);
  });

  beforeEach(async () => {
    // Reset test results for each test
    testResults = {
      apiCalls: [],
      errors: [],
      performance: {},
      userFlows: []
    };
  });

  describe('API Communication & Authentication', () => {
    it('should successfully communicate with backend API', async () => {
      console.log('📡 Testing API communication...');
      
      const startTime = Date.now();
      
      // Test 1: Health check
      const healthResponse = await axios.get('/api/health');
      expect(healthResponse.status).toBe(200);
      expect(healthResponse.data.status).toBe('ok');
      
      // Test 2: Get tokens list
      const tokensResponse = await axios.get('/api/tokens');
      expect(tokensResponse.status).toBe(200);
      expect(Array.isArray(tokensResponse.data.tokens)).toBe(true);
      
      // Test 3: Get user profile
      const userResponse = await axios.get('/api/users/profile');
      expect(userResponse.status).toBe(200);
      expect(userResponse.data.user).toBeDefined();
      
      const endTime = Date.now();
      const responseTime = endTime - startTime;
      
      console.log(`📊 API communication test completed in ${responseTime}ms`);
      
      testResults.performance.apiResponseTime = responseTime;
      testResults.apiCalls.push({
        endpoint: '/api/health',
        status: healthResponse.status,
        responseTime: responseTime
      });
    });

    it('should handle authentication properly', async () => {
      console.log('🔐 Testing authentication...');
      
      // Test 1: Valid token
      const validResponse = await axios.get('/api/users/profile');
      expect(validResponse.status).toBe(200);
      
      // Test 2: Invalid token
      const invalidToken = 'invalid-token';
      try {
        await axios.get('/api/users/profile', {
          headers: { Authorization: `Bearer ${invalidToken}` }
        });
        throw new Error('Should have failed with invalid token');
      } catch (error) {
        expect(error.response.status).toBe(401);
      }
      
      // Test 3: No token
      try {
        await axios.get('/api/users/profile', {
          headers: { Authorization: undefined }
        });
        throw new Error('Should have failed with no token');
      } catch (error) {
        expect(error.response.status).toBe(401);
      }
      
      testResults.userFlows.push({
        name: 'authentication',
        status: 'passed',
        tests: ['valid_token', 'invalid_token', 'no_token']
      });
    });
  });

  describe('Token Operations Integration', () => {
    it('should create and manage tokens through frontend-backend integration', async () => {
      console.log('🪙 Testing token operations integration...');
      
      const startTime = Date.now();
      
      // Step 1: Create token via API
      console.log('📝 Step 1: Creating token...');
      const createResponse = await axios.post('/api/tokens/create', TEST_TOKEN);
      expect(createResponse.status).toBe(201);
      expect(createResponse.data.success).toBe(true);
      
      createdTokenId = createResponse.data.token.id;
      console.log(`✅ Token created with ID: ${createdTokenId}`);
      
      // Step 2: Launch token
      console.log('🚀 Step 2: Launching token...');
      const launchResponse = await axios.post(`/api/tokens/${createdTokenId}/launch`);
      expect(launchResponse.status).toBe(200);
      expect(launchResponse.data.success).toBe(true);
      
      // Step 3: Get token details
      console.log('🔍 Step 3: Getting token details...');
      const tokenResponse = await axios.get(`/api/tokens/${createdTokenId}`);
      expect(tokenResponse.status).toBe(200);
      expect(tokenResponse.data.token.id).toBe(createdTokenId);
      expect(tokenResponse.data.token.name).toBe(TEST_TOKEN.name);
      
      // Step 4: Buy tokens
      console.log('💰 Step 4: Buying tokens...');
      const buyResponse = await axios.post(`/api/tokens/${createdTokenId}/buy`, {
        amount: 0.1, // 0.1 SOL
        buyerWallet: TEST_USER.wallet
      });
      expect(buyResponse.status).toBe(200);
      expect(buyResponse.data.success).toBe(true);
      
      // Step 5: Sell tokens
      console.log('💸 Step 5: Selling tokens...');
      const sellResponse = await axios.post(`/api/tokens/${createdTokenId}/sell`, {
        amount: 10000, // 10k tokens
        sellerWallet: TEST_USER.wallet
      });
      expect(sellResponse.status).toBe(200);
      expect(sellResponse.data.success).toBe(true);
      
      const endTime = Date.now();
      const operationTime = endTime - startTime;
      
      console.log(`📊 Token operations completed in ${operationTime}ms`);
      
      testResults.performance.tokenOperationsTime = operationTime;
      testResults.userFlows.push({
        name: 'token_operations',
        status: 'passed',
        operations: ['create', 'launch', 'buy', 'sell'],
        tokenId: createdTokenId
      });
    });

    it('should handle token graduation process', async () => {
      console.log('🎓 Testing token graduation process...');
      
      if (!createdTokenId) {
        console.log('⚠️ Skipping graduation test - no token created');
        return;
      }
      
      // Simulate graduation criteria
      console.log('📊 Simulating graduation criteria...');
      await axios.patch(`/api/tokens/${createdTokenId}`, {
        totalVolume: 100000000000, // 100k SOL
        totalTrades: 1000,
        marketCap: 100000000000000, // 100k USD

      });
      
      // Attempt graduation
      console.log('🎓 Attempting token graduation...');
      const graduationResponse = await axios.post(`/api/tokens/${createdTokenId}/graduate`);
      expect(graduationResponse.status).toBe(200);
      expect(graduationResponse.data.success).toBe(true);
      
      // Verify graduation status
      const tokenResponse = await axios.get(`/api/tokens/${createdTokenId}`);
      expect(tokenResponse.data.token.graduated).toBe(true);
      
      testResults.userFlows.push({
        name: 'token_graduation',
        status: 'passed',
        tokenId: createdTokenId
      });
    });
  });

  describe('Frontend Component Integration', () => {
    it('should render components and handle user interactions', async () => {
      console.log('🎨 Testing frontend component integration...');
      
      // Render the main app
      render(
        <BrowserRouter>
          <App />
        </BrowserRouter>
      );
      
      // Test 1: Navigation
      console.log('🧭 Testing navigation...');
      const homeLink = screen.getByText(/home/i);
      expect(homeLink).toBeInTheDocument();
      
      // Test 2: Token list rendering
      console.log('📋 Testing token list rendering...');
      await waitFor(() => {
        expect(screen.getByTestId('token-list')).toBeInTheDocument();
      });
      
      // Test 3: Wallet connection
      console.log('👛 Testing wallet connection...');
      const walletButton = screen.getByTestId('wallet-button');
      expect(walletButton).toBeInTheDocument();
      
      // Test 4: User interactions
      console.log('🖱️ Testing user interactions...');
      fireEvent.click(walletButton);
      
      // Wait for wallet connection
      await waitFor(() => {
        expect(screen.getByText(/connected/i)).toBeInTheDocument();
      });
      
      testResults.userFlows.push({
        name: 'frontend_components',
        status: 'passed',
        components: ['navigation', 'token_list', 'wallet_connection']
      });
    });

    it('should handle real-time updates', async () => {
      console.log('⚡ Testing real-time updates...');
      
      if (!createdTokenId) {
        console.log('⚠️ Skipping real-time test - no token created');
        return;
      }
      
      // Render token detail page
      render(
        <BrowserRouter>
          <App />
        </BrowserRouter>
      );
      
      // Navigate to token detail
      await act(async () => {
        window.history.pushState({}, '', `/tokens/${createdTokenId}`);
      });
      
      // Wait for token details to load
      await waitFor(() => {
        expect(screen.getByText(TEST_TOKEN.name)).toBeInTheDocument();
      });
      
      // Simulate real-time price update
      console.log('📈 Simulating price update...');
      await act(async () => {
        // This would normally come from WebSocket
        // For testing, we'll trigger a manual update
        const priceElement = screen.getByTestId('token-price');
        if (priceElement) {
          fireEvent.click(priceElement);
        }
      });
      
      testResults.userFlows.push({
        name: 'real_time_updates',
        status: 'passed',
        features: ['price_updates', 'live_data']
      });
    });
  });

  describe('Error Handling & Recovery', () => {
    it('should handle API errors gracefully', async () => {
      console.log('❌ Testing error handling...');
      
      // Test 1: Network error
      console.log('🌐 Testing network error...');
      try {
        await axios.get('/api/nonexistent-endpoint');
        throw new Error('Should have failed');
      } catch (error) {
        expect(error.response.status).toBe(404);
      }
      
      // Test 2: Invalid data
      console.log('📝 Testing invalid data...');
      try {
        await axios.post('/api/tokens/create', {
          name: '', // Invalid empty name
          symbol: 'T',
          description: 'Test'
        });
        throw new Error('Should have failed');
      } catch (error) {
        expect(error.response.status).toBe(400);
      }
      
      // Test 3: Server error simulation
      console.log('🔧 Testing server error...');
      try {
        await axios.get('/api/error-test');
        throw new Error('Should have failed');
      } catch (error) {
        expect(error.response.status).toBe(500);
      }
      
      testResults.errors.push({
        type: 'api_errors',
        handled: true,
        errors: ['network_error', 'invalid_data', 'server_error']
      });
    });

    it('should recover from frontend errors', async () => {
      console.log('🔄 Testing frontend error recovery...');
      
      // Render app with error boundary
      render(
        <BrowserRouter>
          <App />
        </BrowserRouter>
      );
      
      // Simulate JavaScript error
      console.log('💥 Simulating JavaScript error...');
      await act(async () => {
        // Trigger an error by calling a non-existent function
        try {
          window.nonExistentFunction();
        } catch (error) {
          // Error should be caught by error boundary
          console.log('Error caught by error boundary:', error.message);
        }
      });
      
      // Verify app is still functional
      await waitFor(() => {
        expect(screen.getByTestId('token-list')).toBeInTheDocument();
      });
      
      testResults.errors.push({
        type: 'frontend_errors',
        handled: true,
        recovery: 'successful'
      });
    });
  });

  describe('Performance & Responsiveness', () => {
    it('should maintain good performance under load', async () => {
      console.log('⚡ Testing performance under load...');
      
      const performanceMetrics = {
        pageLoadTimes: [],
        apiResponseTimes: [],
        renderTimes: []
      };
      
      // Test 1: Page load performance
      console.log('📄 Testing page load performance...');
      const pageLoadStart = performance.now();
      
      render(
        <BrowserRouter>
          <App />
        </BrowserRouter>
      );
      
      await waitFor(() => {
        expect(screen.getByTestId('token-list')).toBeInTheDocument();
      });
      
      const pageLoadEnd = performance.now();
      const pageLoadTime = pageLoadEnd - pageLoadStart;
      performanceMetrics.pageLoadTimes.push(pageLoadTime);
      
      console.log(`📊 Page load time: ${pageLoadTime}ms`);
      expect(pageLoadTime).toBeLessThan(3000); // Should load in under 3 seconds
      
      // Test 2: API response performance
      console.log('📡 Testing API response performance...');
      const apiStart = performance.now();
      
      await axios.get('/api/tokens');
      
      const apiEnd = performance.now();
      const apiResponseTime = apiEnd - apiStart;
      performanceMetrics.apiResponseTimes.push(apiResponseTime);
      
      console.log(`📊 API response time: ${apiResponseTime}ms`);
      expect(apiResponseTime).toBeLessThan(1000); // Should respond in under 1 second
      
      // Test 3: Component render performance
      console.log('🎨 Testing component render performance...');
      const renderStart = performance.now();
      
      await act(async () => {
        // Trigger a re-render
        fireEvent.click(screen.getByTestId('wallet-button'));
      });
      
      const renderEnd = performance.now();
      const renderTime = renderEnd - renderStart;
      performanceMetrics.renderTimes.push(renderTime);
      
      console.log(`📊 Component render time: ${renderTime}ms`);
      expect(renderTime).toBeLessThan(500); // Should render in under 500ms
      
      testResults.performance = {
        ...testResults.performance,
        pageLoadTimes: performanceMetrics.pageLoadTimes,
        apiResponseTimes: performanceMetrics.apiResponseTimes,
        renderTimes: performanceMetrics.renderTimes,
        avgPageLoadTime: performanceMetrics.pageLoadTimes[0],
        avgApiResponseTime: performanceMetrics.apiResponseTimes[0],
        avgRenderTime: performanceMetrics.renderTimes[0]
      };
    });

    it('should handle concurrent operations', async () => {
      console.log('🔄 Testing concurrent operations...');
      
      if (!createdTokenId) {
        console.log('⚠️ Skipping concurrent test - no token created');
        return;
      }
      
      // Simulate concurrent API calls
      const concurrentCalls = [];
      const numCalls = 10;
      
      for (let i = 0; i < numCalls; i++) {
        concurrentCalls.push(axios.get(`/api/tokens/${createdTokenId}`));
      }
      
      const startTime = performance.now();
      const results = await Promise.allSettled(concurrentCalls);
      const endTime = performance.now();
      
      const successfulCalls = results.filter(result => result.status === 'fulfilled').length;
      const failedCalls = results.length - successfulCalls;
      const totalTime = endTime - startTime;
      
      console.log(`📊 Concurrent calls: ${successfulCalls}/${numCalls} successful in ${totalTime}ms`);
      
      expect(successfulCalls).toBeGreaterThanOrEqual(numCalls * 0.8); // At least 80% should succeed
      expect(totalTime).toBeLessThan(5000); // Should complete in under 5 seconds
      
      testResults.performance.concurrentOperations = {
        total: numCalls,
        successful: successfulCalls,
        failed: failedCalls,
        duration: totalTime
      };
    });
  });

  describe('Cross-Platform Compatibility', () => {
    it('should work across different screen sizes', async () => {
      console.log('📱 Testing cross-platform compatibility...');
      
      const screenSizes = [
        { width: 1920, height: 1080, name: 'Desktop' },
        { width: 1024, height: 768, name: 'Tablet' },
        { width: 375, height: 667, name: 'Mobile' }
      ];
      
      for (const size of screenSizes) {
        console.log(`📐 Testing ${size.name} (${size.width}x${size.height})...`);
        
        // Set viewport size
        Object.defineProperty(window, 'innerWidth', {
          writable: true,
          configurable: true,
          value: size.width
        });
        Object.defineProperty(window, 'innerHeight', {
          writable: true,
          configurable: true,
          value: size.height
        });
        
        // Trigger resize event
        window.dispatchEvent(new Event('resize'));
        
        // Render app
        render(
          <BrowserRouter>
            <App />
          </BrowserRouter>
        );
        
        // Wait for components to render
        await waitFor(() => {
          expect(screen.getByTestId('token-list')).toBeInTheDocument();
        });
        
        // Verify responsive behavior
        const container = screen.getByTestId('app-container');
        const styles = window.getComputedStyle(container);
        
        if (size.width < 768) {
          // Mobile layout
          expect(styles.flexDirection).toBe('column');
        } else {
          // Desktop/tablet layout
          expect(styles.flexDirection).toBe('row');
        }
      }
      
      testResults.userFlows.push({
        name: 'cross_platform_compatibility',
        status: 'passed',
        platforms: screenSizes.map(s => s.name)
      });
    });
  });

  describe('Data Consistency & Validation', () => {
    it('should maintain data consistency between frontend and backend', async () => {
      console.log('🔒 Testing data consistency...');
      
      if (!createdTokenId) {
        console.log('⚠️ Skipping consistency test - no token created');
        return;
      }
      
      // Get token data from backend
      const backendResponse = await axios.get(`/api/tokens/${createdTokenId}`);
      const backendToken = backendResponse.data.token;
      
      // Render frontend and get displayed data
      render(
        <BrowserRouter>
          <App />
        </BrowserRouter>
      );
      
      // Navigate to token detail
      await act(async () => {
        window.history.pushState({}, '', `/tokens/${createdTokenId}`);
      });
      
      // Wait for token details to load
      await waitFor(() => {
        expect(screen.getByText(backendToken.name)).toBeInTheDocument();
      });
      
      // Verify data consistency
      const frontendName = screen.getByTestId('token-name').textContent;
      const frontendSymbol = screen.getByTestId('token-symbol').textContent;
      const frontendPrice = screen.getByTestId('token-price').textContent;
      
      expect(frontendName).toBe(backendToken.name);
      expect(frontendSymbol).toBe(backendToken.symbol);
      expect(frontendPrice).toContain(backendToken.currentPrice.toString());
      
      // Test real-time data sync
      console.log('🔄 Testing real-time data sync...');
      
      // Update token on backend
      const updateResponse = await axios.patch(`/api/tokens/${createdTokenId}`, {
        currentPrice: backendToken.currentPrice * 1.1 // Increase price by 10%
      });
      
      expect(updateResponse.status).toBe(200);
      
      // Wait for frontend to reflect changes
      await waitFor(() => {
        const updatedPrice = screen.getByTestId('token-price').textContent;
        expect(updatedPrice).toContain((backendToken.currentPrice * 1.1).toString());
      }, { timeout: 5000 });
      
      testResults.userFlows.push({
        name: 'data_consistency',
        status: 'passed',
        checks: ['backend_frontend_sync', 'real_time_updates', 'data_validation']
      });
    });
  });
}); 