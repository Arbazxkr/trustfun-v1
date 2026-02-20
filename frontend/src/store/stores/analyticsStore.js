import { create } from 'zustand';
import { persist } from 'zustand/middleware';

// Helper functions
const generateSessionId = () => `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

const getMostVisitedPages = (events) => {
  const pageViews = events.filter(e => e.type === 'page_view');
  const pageCounts = {};
  pageViews.forEach(e => {
    pageCounts[e.page] = (pageCounts[e.page] || 0) + 1;
  });
  return Object.entries(pageCounts)
    .sort(([,a], [,b]) => b - a)
    .slice(0, 5)
    .map(([page, count]) => ({ page, count }));
};

const getAverageSessionDuration = (sessions) => {
  if (sessions.length === 0) return 0;
  const totalDuration = sessions.reduce((sum, session) => {
    const duration = session.endTime ? session.endTime - session.startTime : Date.now() - session.startTime;
    return sum + duration;
  }, 0);
  return Math.round(totalDuration / sessions.length / 1000); // Return in seconds
};

const getActionBreakdown = (events) => {
  const actions = events.filter(e => e.type === 'user_action');
  const actionCounts = {};
  actions.forEach(e => {
    actionCounts[e.action] = (actionCounts[e.action] || 0) + 1;
  });
  return actionCounts;
};

const getAverageRenderTime = (performanceData) => {
  const allRenderTimes = Object.values(performanceData.componentRenders || {}).flat();
  if (allRenderTimes.length === 0) return 0;
  return Math.round(allRenderTimes.reduce((sum, time) => sum + time, 0) / allRenderTimes.length);
};

const getAverageApiTime = (metrics) => {
  const apiCalls = metrics.apiCalls || [];
  if (apiCalls.length === 0) return 0;
  return Math.round(apiCalls.reduce((sum, call) => sum + call.responseTime, 0) / apiCalls.length);
};

const getSlowestComponents = (performanceData) => {
  const components = performanceData.componentRenders || {};
  return Object.entries(components)
    .map(([component, times]) => ({
      component,
      averageTime: times.reduce((sum, time) => sum + time, 0) / times.length
    }))
    .sort((a, b) => b.averageTime - a.averageTime)
    .slice(0, 5);
};

const getApiErrorRate = (metrics) => {
  const apiCalls = metrics.apiCalls || [];
  if (apiCalls.length === 0) return 0;
  const errors = apiCalls.filter(call => !call.success).length;
  return Math.round((errors / apiCalls.length) * 100);
};

const calculateTradingVolume = (trades) => {
  if (!trades || trades.length === 0) return 0;
  return trades.reduce((sum, trade) => sum + (trade.amount || 0), 0);
};

const getPopularTokens = (trades) => {
  if (!trades || trades.length === 0) return [];
  const tokenCounts = {};
  trades.forEach(trade => {
    tokenCounts[trade.tokenId] = (tokenCounts[trade.tokenId] || 0) + 1;
  });
  return Object.entries(tokenCounts)
    .sort(([,a], [,b]) => b - a)
    .slice(0, 10)
    .map(([tokenId, count]) => ({ tokenId, trades: count }));
};

const useAnalyticsStore = create(
  persist(
    (set, get) => ({
      // === STATE ===
      events: [],
      metrics: {},
      userSessions: [],
      performanceData: {},
      errorLogs: [],
      businessMetrics: {},
      
      // === USER BEHAVIOR TRACKING ===
      trackPageView: (page, data = {}) => {
        const event = {
          type: 'page_view',
          page,
          timestamp: Date.now(),
          sessionId: get().getCurrentSessionId(),
          data
        };
        set(state => ({ events: [...state.events, event] }));
      },
      
      trackUserAction: (action, data = {}) => {
        const event = {
          type: 'user_action',
          action,
          timestamp: Date.now(),
          sessionId: get().getCurrentSessionId(),
          data
        };
        set(state => ({ events: [...state.events, event] }));
      },
      
      trackTokenInteraction: (tokenId, action, data = {}) => {
        const event = {
          type: 'token_interaction',
          tokenId,
          action, // 'view', 'trade', 'favorite', 'share'
          timestamp: Date.now(),
          sessionId: get().getCurrentSessionId(),
          data
        };
        set(state => ({ events: [...state.events, event] }));
      },
      
      trackWalletActivity: (wallet, action, data = {}) => {
        const event = {
          type: 'wallet_activity',
          wallet,
          action, // 'connect', 'disconnect', 'transaction'
          timestamp: Date.now(),
          sessionId: get().getCurrentSessionId(),
          data
        };
        set(state => ({ events: [...state.events, event] }));
      },
      
      // === PERFORMANCE TRACKING ===
      trackComponentRender: (component, renderTime) => {
        set(state => ({
          performanceData: {
            ...state.performanceData,
            componentRenders: {
              ...state.performanceData.componentRenders,
              [component]: [...(state.performanceData.componentRenders?.[component] || []), renderTime]
            }
          }
        }));
      },
      
      trackApiCall: (endpoint, responseTime, success, data = {}) => {
        const metric = {
          endpoint,
          responseTime,
          success,
          timestamp: Date.now(),
          data
        };
        set(state => ({
          metrics: {
            ...state.metrics,
            apiCalls: [...(state.metrics.apiCalls || []), metric]
          }
        }));
      },
      
      trackStoreAction: (actionType, executionTime) => {
        set(state => ({
          metrics: {
            ...state.metrics,
            storeActions: [...(state.metrics.storeActions || []), {
              action: actionType,
              executionTime,
              timestamp: Date.now()
            }]
          }
        }));
      },
      
      // === ERROR TRACKING ===
      trackError: (error, context = {}) => {
        const errorLog = {
          message: error.message,
          stack: error.stack,
          context,
          timestamp: Date.now(),
          sessionId: get().getCurrentSessionId()
        };
        set(state => ({ errorLogs: [...state.errorLogs, errorLog] }));
      },
      
      trackApiError: (endpoint, error, context = {}) => {
        const errorLog = {
          type: 'api_error',
          endpoint,
          message: error.message,
          status: error.status,
          context,
          timestamp: Date.now(),
          sessionId: get().getCurrentSessionId()
        };
        set(state => ({ errorLogs: [...state.errorLogs, errorLog] }));
      },
      
      // === BUSINESS METRICS ===
      trackTokenCreation: (tokenData) => {
        const metric = {
          type: 'token_creation',
          tokenId: tokenData.id || tokenData._id,
          creator: tokenData.creator,
          timestamp: Date.now(),
          data: tokenData
        };
        set(state => ({
          businessMetrics: {
            ...state.businessMetrics,
            tokenCreations: [...(state.businessMetrics.tokenCreations || []), metric]
          }
        }));
      },
      
      trackTrade: (tradeData) => {
        const metric = {
          type: 'trade',
          tokenId: tradeData.tokenId,
          amount: tradeData.amount,
          tradeType: tradeData.type, // 'buy' or 'sell'
          timestamp: Date.now(),
          data: tradeData
        };
        set(state => ({
          businessMetrics: {
            ...state.businessMetrics,
            trades: [...(state.businessMetrics.trades || []), metric]
          }
        }));
      },
      
      trackRevenue: (amount, source, data = {}) => {
        const metric = {
          type: 'revenue',
          amount,
          source, // 'trading_fees', 'token_creation', 'referrals'
          timestamp: Date.now(),
          data
        };
        set(state => ({
          businessMetrics: {
            ...state.businessMetrics,
            revenue: [...(state.businessMetrics.revenue || []), metric]
          }
        }));
      },
      
      // === SESSION MANAGEMENT ===
      startSession: () => {
        const session = {
          id: generateSessionId(),
          startTime: Date.now(),
          userAgent: typeof navigator !== 'undefined' ? navigator.userAgent : 'server',
          screenResolution: typeof screen !== 'undefined' ? `${screen.width}x${screen.height}` : 'unknown',
          language: typeof navigator !== 'undefined' ? navigator.language : 'unknown'
        };
        set(state => ({ userSessions: [...state.userSessions, session] }));
        return session.id;
      },
      
      endSession: (sessionId) => {
        set(state => ({
          userSessions: state.userSessions.map(session => 
            session.id === sessionId 
              ? { ...session, endTime: Date.now() }
              : session
          )
        }));
      },
      
      getCurrentSessionId: () => {
        const sessions = get().userSessions;
        return sessions[sessions.length - 1]?.id;
      },
      
      // === ANALYTICS REPORTS ===
      generateUserReport: () => {
        const { events, userSessions } = get();
        return {
          totalSessions: userSessions.length,
          totalEvents: events.length,
          mostVisitedPages: getMostVisitedPages(events),
          averageSessionDuration: getAverageSessionDuration(userSessions),
          userActions: getActionBreakdown(events),
          activeSessions: userSessions.filter(s => !s.endTime).length
        };
      },
      
      generatePerformanceReport: () => {
        const { performanceData, metrics } = get();
        return {
          averageComponentRenderTime: getAverageRenderTime(performanceData),
          averageApiResponseTime: getAverageApiTime(metrics),
          slowestComponents: getSlowestComponents(performanceData),
          apiErrorRate: getApiErrorRate(metrics),
          totalApiCalls: (metrics.apiCalls || []).length,
          totalStoreActions: (metrics.storeActions || []).length
        };
      },
      
      generateBusinessReport: () => {
        const { businessMetrics } = get();
        return {
          totalTrades: businessMetrics.trades?.length || 0,
          totalTokenCreations: businessMetrics.tokenCreations?.length || 0,
          tradingVolume: calculateTradingVolume(businessMetrics.trades),
          popularTokens: getPopularTokens(businessMetrics.trades),
          totalRevenue: businessMetrics.revenue?.reduce((sum, r) => sum + r.amount, 0) || 0,
          revenueBySource: businessMetrics.revenue?.reduce((acc, r) => {
            acc[r.source] = (acc[r.source] || 0) + r.amount;
            return acc;
          }, {}) || {}
        };
      },
      
      generateErrorReport: () => {
        const { errorLogs } = get();
        const errorTypes = errorLogs.reduce((acc, error) => {
          const type = error.type || 'general';
          acc[type] = (acc[type] || 0) + 1;
          return acc;
        }, {});
        
        return {
          totalErrors: errorLogs.length,
          errorTypes,
          recentErrors: errorLogs.slice(-10),
          errorRate: errorLogs.length > 0 ? Math.round((errorLogs.length / get().events.length) * 100) : 0
        };
      },
      
      // === DATA EXPORT ===
      exportAnalytics: () => {
        const state = get();
        return {
          events: state.events,
          metrics: state.metrics,
          userSessions: state.userSessions,
          performanceData: state.performanceData,
          errorLogs: state.errorLogs,
          businessMetrics: state.businessMetrics,
          reports: {
            user: get().generateUserReport(),
            performance: get().generatePerformanceReport(),
            business: get().generateBusinessReport(),
            errors: get().generateErrorReport()
          }
        };
      },
      
      // === CLEANUP ===
      clearOldData: (daysToKeep = 30) => {
        const cutoff = Date.now() - (daysToKeep * 24 * 60 * 60 * 1000);
        set(state => ({
          events: state.events.filter(e => e.timestamp > cutoff),
          metrics: {
            ...state.metrics,
            apiCalls: (state.metrics.apiCalls || []).filter(call => call.timestamp > cutoff),
            storeActions: (state.metrics.storeActions || []).filter(action => action.timestamp > cutoff)
          },
          userSessions: state.userSessions.filter(s => s.startTime > cutoff),
          errorLogs: state.errorLogs.filter(e => e.timestamp > cutoff),
          businessMetrics: {
            ...state.businessMetrics,
            trades: (state.businessMetrics.trades || []).filter(t => t.timestamp > cutoff),
            tokenCreations: (state.businessMetrics.tokenCreations || []).filter(t => t.timestamp > cutoff),
            revenue: (state.businessMetrics.revenue || []).filter(r => r.timestamp > cutoff)
          }
        }));
      },
      
      // === UTILITIES ===
      getEventsByType: (type) => {
        return get().events.filter(e => e.type === type);
      },
      
      getEventsByTimeRange: (startTime, endTime) => {
        return get().events.filter(e => e.timestamp >= startTime && e.timestamp <= endTime);
      },
      
      getSessionEvents: (sessionId) => {
        return get().events.filter(e => e.sessionId === sessionId);
      }
    }),
    {
      name: 'analytics-store',
      partialize: (state) => ({
        events: state.events.slice(-1000), // Keep last 1000 events
        userSessions: state.userSessions.slice(-100), // Keep last 100 sessions
        errorLogs: state.errorLogs.slice(-500), // Keep last 500 errors
        businessMetrics: {
          trades: (state.businessMetrics.trades || []).slice(-500),
          tokenCreations: (state.businessMetrics.tokenCreations || []).slice(-100),
          revenue: (state.businessMetrics.revenue || []).slice(-200)
        }
      })
    }
  )
);

export default useAnalyticsStore; 