import { renderHook, act } from '@testing-library/react';
import useAnalyticsStore from '../stores/analyticsStore';

// Mock localStorage for persistence
const localStorageMock = {
  getItem: jest.fn(),
  setItem: jest.fn(),
  removeItem: jest.fn(),
  clear: jest.fn(),
};
global.localStorage = localStorageMock;

describe('Analytics Store', () => {
  beforeEach(() => {
    // Clear store state before each test
    act(() => {
      useAnalyticsStore.setState({
        events: [],
        metrics: {},
        userSessions: [],
        performanceData: {},
        errorLogs: [],
        businessMetrics: {}
      });
    });
    localStorageMock.clear();
  });

  describe('User Behavior Tracking', () => {
    test('should track page views', () => {
      const { result } = renderHook(() => useAnalyticsStore());
      
      act(() => {
        result.current.trackPageView('/dashboard', { userId: '123' });
      });
      
      expect(result.current.events).toHaveLength(1);
      expect(result.current.events[0]).toMatchObject({
        type: 'page_view',
        page: '/dashboard',
        data: { userId: '123' }
      });
    });

    test('should track user actions', () => {
      const { result } = renderHook(() => useAnalyticsStore());
      
      act(() => {
        result.current.trackUserAction('button_click', { buttonId: 'trade' });
      });
      
      expect(result.current.events).toHaveLength(1);
      expect(result.current.events[0]).toMatchObject({
        type: 'user_action',
        action: 'button_click',
        data: { buttonId: 'trade' }
      });
    });

    test('should track token interactions', () => {
      const { result } = renderHook(() => useAnalyticsStore());
      
      act(() => {
        result.current.trackTokenInteraction('token123', 'view', { price: 100 });
      });
      
      expect(result.current.events).toHaveLength(1);
      expect(result.current.events[0]).toMatchObject({
        type: 'token_interaction',
        tokenId: 'token123',
        action: 'view',
        data: { price: 100 }
      });
    });
  });

  describe('Performance Tracking', () => {
    test('should track component render times', () => {
      const { result } = renderHook(() => useAnalyticsStore());
      
      act(() => {
        result.current.trackComponentRender('TokenCard', 150);
        result.current.trackComponentRender('TokenCard', 200);
      });
      
      expect(result.current.performanceData.componentRenders.TokenCard).toEqual([150, 200]);
    });

    test('should track API calls', () => {
      const { result } = renderHook(() => useAnalyticsStore());
      
      act(() => {
        result.current.trackApiCall('/api/tokens', 300, true, { count: 10 });
      });
      
      expect(result.current.metrics.apiCalls).toHaveLength(1);
      expect(result.current.metrics.apiCalls[0]).toMatchObject({
        endpoint: '/api/tokens',
        responseTime: 300,
        success: true,
        data: { count: 10 }
      });
    });
  });

  describe('Error Tracking', () => {
    test('should track errors', () => {
      const { result } = renderHook(() => useAnalyticsStore());
      const error = new Error('API failed');
      
      act(() => {
        result.current.trackError(error, { component: 'TokenCard' });
      });
      
      expect(result.current.errorLogs).toHaveLength(1);
      expect(result.current.errorLogs[0]).toMatchObject({
        message: 'API failed',
        context: { component: 'TokenCard' }
      });
    });

    test('should track API errors', () => {
      const { result } = renderHook(() => useAnalyticsStore());
      const error = { message: '404 Not Found', status: 404 };
      
      act(() => {
        result.current.trackApiError('/api/tokens', error, { retryCount: 3 });
      });
      
      expect(result.current.errorLogs).toHaveLength(1);
      expect(result.current.errorLogs[0]).toMatchObject({
        type: 'api_error',
        endpoint: '/api/tokens',
        message: '404 Not Found',
        status: 404,
        context: { retryCount: 3 }
      });
    });
  });

  describe('Business Metrics', () => {
    test('should track token creation', () => {
      const { result } = renderHook(() => useAnalyticsStore());
      const tokenData = { id: 'token123', creator: 'wallet456', name: 'Test Token' };
      
      act(() => {
        result.current.trackTokenCreation(tokenData);
      });
      
      expect(result.current.businessMetrics.tokenCreations).toHaveLength(1);
      expect(result.current.businessMetrics.tokenCreations[0]).toMatchObject({
        type: 'token_creation',
        tokenId: 'token123',
        creator: 'wallet456',
        data: tokenData
      });
    });

    test('should track trades', () => {
      const { result } = renderHook(() => useAnalyticsStore());
      const tradeData = { tokenId: 'token123', amount: 100, type: 'buy' };
      
      act(() => {
        result.current.trackTrade(tradeData);
      });
      
      expect(result.current.businessMetrics.trades).toHaveLength(1);
      expect(result.current.businessMetrics.trades[0]).toMatchObject({
        type: 'trade',
        tokenId: 'token123',
        amount: 100,
        tradeType: 'buy',
        data: tradeData
      });
    });
  });

  describe('Session Management', () => {
    test('should start and end sessions', () => {
      const { result } = renderHook(() => useAnalyticsStore());
      
      let sessionId;
      act(() => {
        sessionId = result.current.startSession();
      });
      
      expect(result.current.userSessions).toHaveLength(1);
      expect(result.current.userSessions[0].id).toBe(sessionId);
      expect(result.current.userSessions[0].startTime).toBeDefined();
      
      act(() => {
        result.current.endSession(sessionId);
      });
      
      expect(result.current.userSessions[0].endTime).toBeDefined();
    });
  });

  describe('Reports Generation', () => {
    test('should generate user report', () => {
      const { result } = renderHook(() => useAnalyticsStore());
      
      // Add some test data
      act(() => {
        result.current.trackPageView('/dashboard');
        result.current.trackPageView('/tokens');
        result.current.trackUserAction('button_click');
        result.current.startSession();
      });
      
      const report = result.current.generateUserReport();
      
      expect(report.totalSessions).toBe(1);
      expect(report.totalEvents).toBe(3);
      expect(report.mostVisitedPages).toHaveLength(2);
      expect(report.userActions).toHaveProperty('button_click');
    });

    test('should generate performance report', () => {
      const { result } = renderHook(() => useAnalyticsStore());
      
      // Add some test data
      act(() => {
        result.current.trackComponentRender('TokenCard', 100);
        result.current.trackApiCall('/api/tokens', 200, true);
        result.current.trackApiCall('/api/tokens', 300, false);
      });
      
      const report = result.current.generatePerformanceReport();
      
      expect(report.averageComponentRenderTime).toBe(100);
      expect(report.averageApiResponseTime).toBe(250);
      expect(report.apiErrorRate).toBe(50);
      expect(report.totalApiCalls).toBe(2);
    });

    test('should generate business report', () => {
      const { result } = renderHook(() => useAnalyticsStore());
      
      // Add some test data
      act(() => {
        result.current.trackTrade({ tokenId: 'token1', amount: 100 });
        result.current.trackTrade({ tokenId: 'token1', amount: 200 });
        result.current.trackTrade({ tokenId: 'token2', amount: 150 });
        result.current.trackTokenCreation({ id: 'token1', creator: 'wallet1' });
      });
      
      const report = result.current.generateBusinessReport();
      
      expect(report.totalTrades).toBe(3);
      expect(report.totalTokenCreations).toBe(1);
      expect(report.tradingVolume).toBe(450);
      expect(report.popularTokens).toHaveLength(2);
    });

    test('should generate error report', () => {
      const { result } = renderHook(() => useAnalyticsStore());
      
      // Add some test data
      act(() => {
        result.current.trackError(new Error('Test error'));
        result.current.trackApiError('/api/tokens', { message: 'API error', status: 500 });
        result.current.trackPageView('/dashboard'); // Add a non-error event
      });
      
      const report = result.current.generateErrorReport();
      
      expect(report.totalErrors).toBe(2);
      expect(report.errorTypes).toHaveProperty('general');
      expect(report.errorTypes).toHaveProperty('api_error');
      expect(report.errorRate).toBe(200); // 2 errors out of 1 total events (page_view doesn't count as error event)
    });
  });

  describe('Data Export', () => {
    test('should export analytics data', () => {
      const { result } = renderHook(() => useAnalyticsStore());
      
      // Add some test data
      act(() => {
        result.current.trackPageView('/dashboard');
        result.current.trackUserAction('button_click');
        result.current.startSession();
      });
      
      const exportedData = result.current.exportAnalytics();
      
      expect(exportedData).toHaveProperty('events');
      expect(exportedData).toHaveProperty('userSessions');
      expect(exportedData).toHaveProperty('reports');
      expect(exportedData.reports).toHaveProperty('user');
      expect(exportedData.reports).toHaveProperty('performance');
      expect(exportedData.reports).toHaveProperty('business');
      expect(exportedData.reports).toHaveProperty('errors');
    });
  });

  describe('Data Cleanup', () => {
    test('should clear old data', () => {
      const { result } = renderHook(() => useAnalyticsStore());
      
      // Add some test data
      act(() => {
        result.current.trackPageView('/dashboard');
        result.current.trackUserAction('button_click');
        result.current.startSession();
      });
      
      expect(result.current.events).toHaveLength(2);
      expect(result.current.userSessions).toHaveLength(1);
      
      act(() => {
        result.current.clearOldData(0); // Clear all data
      });
      
      expect(result.current.events).toHaveLength(0);
      expect(result.current.userSessions).toHaveLength(0);
    });
  });
}); 