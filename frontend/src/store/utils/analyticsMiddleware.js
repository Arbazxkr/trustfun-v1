import useAnalyticsStore from '../stores/analyticsStore';

// Analytics middleware for store actions
export const analyticsMiddleware = (store) => (next) => (action) => {
  const startTime = performance.now();
  const result = next(action);
  const endTime = performance.now();
  
  // Track store action performance
  useAnalyticsStore.getState().trackStoreAction(action.type, endTime - startTime);
  
  return result;
};

// Track specific user actions
export const trackWalletConnection = (wallet) => {
  useAnalyticsStore.getState().trackWalletActivity(wallet, 'connect');
  useAnalyticsStore.getState().trackUserAction('wallet_connected', { wallet });
};

export const trackWalletDisconnection = (wallet) => {
  useAnalyticsStore.getState().trackWalletActivity(wallet, 'disconnect');
  useAnalyticsStore.getState().trackUserAction('wallet_disconnected', { wallet });
};

export const trackTokenView = (tokenId, tokenData = {}) => {
  useAnalyticsStore.getState().trackTokenInteraction(tokenId, 'view', tokenData);
  useAnalyticsStore.getState().trackUserAction('token_viewed', { tokenId, ...tokenData });
};

export const trackTokenTrade = (tokenId, tradeData) => {
  useAnalyticsStore.getState().trackTokenInteraction(tokenId, 'trade', tradeData);
  useAnalyticsStore.getState().trackTrade(tradeData);
  useAnalyticsStore.getState().trackUserAction('token_traded', { tokenId, ...tradeData });
};

export const trackTokenCreation = (tokenData) => {
  useAnalyticsStore.getState().trackTokenCreation(tokenData);
  useAnalyticsStore.getState().trackUserAction('token_created', tokenData);
};

export const trackPageView = (page, data = {}) => {
  useAnalyticsStore.getState().trackPageView(page, data);
};

export const trackUserAction = (action, data = {}) => {
  useAnalyticsStore.getState().trackUserAction(action, data);
};

export const trackError = (error, context = {}) => {
  useAnalyticsStore.getState().trackError(error, context);
};

export const trackApiCall = (endpoint, responseTime, success, data = {}) => {
  useAnalyticsStore.getState().trackApiCall(endpoint, responseTime, success, data);
};

export const trackApiError = (endpoint, error, context = {}) => {
  useAnalyticsStore.getState().trackApiError(endpoint, error, context);
};

export const trackComponentRender = (component, renderTime) => {
  useAnalyticsStore.getState().trackComponentRender(component, renderTime);
};

// Session management
export const startAnalyticsSession = () => {
  return useAnalyticsStore.getState().startSession();
};

export const endAnalyticsSession = (sessionId) => {
  useAnalyticsStore.getState().endSession(sessionId);
};

// Auto-start session when app loads
if (typeof window !== 'undefined') {
  // Start session on page load
  window.addEventListener('load', () => {
    startAnalyticsSession();
  });
  
  // End session on page unload
  window.addEventListener('beforeunload', () => {
    const sessionId = useAnalyticsStore.getState().getCurrentSessionId();
    if (sessionId) {
      endAnalyticsSession(sessionId);
    }
  });
  
  // Track page visibility changes
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      useAnalyticsStore.getState().trackUserAction('page_hidden');
    } else {
      useAnalyticsStore.getState().trackUserAction('page_visible');
    }
  });
} 