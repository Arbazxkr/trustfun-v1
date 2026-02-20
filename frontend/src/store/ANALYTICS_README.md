# Analytics Store - Complete Guide

## 🎯 Overview

The Analytics Store is a comprehensive tracking system that monitors user behavior, performance metrics, and business intelligence in your Trustfun application.

## 📊 What It Tracks

### 1. **User Behavior**
- Page views and navigation
- User actions (clicks, form submissions, etc.)
- Token interactions (views, trades, favorites)
- Wallet activities (connections, transactions)
- Session duration and engagement

### 2. **Performance Metrics**
- Component render times
- API response times
- Store action execution times
- Error rates and types
- Page load performance

### 3. **Business Intelligence**
- Token creation statistics
- Trading volume and patterns
- Revenue tracking by source
- Popular tokens and trends
- User engagement metrics

### 4. **Error Tracking**
- JavaScript errors
- API errors with status codes
- Component errors
- Error context and stack traces

## 🚀 Quick Start

### 1. Import the Store
```javascript
import { useAnalyticsStore } from '../store';
```

### 2. Track User Actions
```javascript
const { trackPageView, trackUserAction, trackTokenInteraction } = useAnalyticsStore();

// Track page views
trackPageView('/dashboard', { userId: '123' });

// Track user actions
trackUserAction('button_click', { buttonId: 'trade', tokenId: 'abc123' });

// Track token interactions
trackTokenInteraction('token123', 'view', { price: 100 });
```

### 3. Track Performance
```javascript
const { trackComponentRender, trackApiCall } = useAnalyticsStore();

// Track component render time
const startTime = performance.now();
// ... component renders
const endTime = performance.now();
trackComponentRender('TokenCard', endTime - startTime);

// Track API calls
trackApiCall('/api/tokens', 300, true, { count: 10 });
```

### 4. Track Business Events
```javascript
const { trackTokenCreation, trackTrade, trackRevenue } = useAnalyticsStore();

// Track token creation
trackTokenCreation({ id: 'token123', creator: 'wallet456', name: 'Test Token' });

// Track trades
trackTrade({ tokenId: 'token123', amount: 100, type: 'buy' });

// Track revenue
trackRevenue(5, 'trading_fees', { tokenId: 'token123' });
```

## 📈 Generate Reports

### User Report
```javascript
const { generateUserReport } = useAnalyticsStore();
const userReport = generateUserReport();

console.log(userReport);
// {
//   totalSessions: 150,
//   totalEvents: 1250,
//   mostVisitedPages: [{ page: '/dashboard', count: 45 }],
//   averageSessionDuration: 180,
//   userActions: { button_click: 89, form_submit: 23 },
//   activeSessions: 12
// }
```

### Performance Report
```javascript
const { generatePerformanceReport } = useAnalyticsStore();
const performanceReport = generatePerformanceReport();

console.log(performanceReport);
// {
//   averageComponentRenderTime: 45,
//   averageApiResponseTime: 250,
//   slowestComponents: [{ component: 'TokenChart', averageTime: 120 }],
//   apiErrorRate: 2.5,
//   totalApiCalls: 450,
//   totalStoreActions: 1200
// }
```

### Business Report
```javascript
const { generateBusinessReport } = useAnalyticsStore();
const businessReport = generateBusinessReport();

console.log(businessReport);
// {
//   totalTrades: 89,
//   totalTokenCreations: 12,
//   tradingVolume: 15000,
//   popularTokens: [{ tokenId: 'token123', trades: 23 }],
//   totalRevenue: 750,
//   revenueBySource: { trading_fees: 500, token_creation: 250 }
// }
```

### Error Report
```javascript
const { generateErrorReport } = useAnalyticsStore();
const errorReport = generateErrorReport();

console.log(errorReport);
// {
//   totalErrors: 15,
//   errorTypes: { api_error: 8, general: 7 },
//   recentErrors: [...],
//   errorRate: 1.2
// }
```

## 🎨 Analytics Dashboard

Use the `AnalyticsDashboard` component to visualize your data:

```javascript
import AnalyticsDashboard from '../components/AnalyticsDashboard';

function AdminPage() {
  return (
    <div>
      <h1>Admin Dashboard</h1>
      <AnalyticsDashboard />
    </div>
  );
}
```

The dashboard includes:
- **Overview**: Key metrics at a glance
- **Users**: Session data and user behavior
- **Performance**: Speed and error metrics
- **Business**: Trading and revenue data
- **Errors**: Error tracking and analysis

## 🔧 Middleware Integration

### Automatic Tracking
The analytics middleware automatically tracks:
- Store action performance
- Page visibility changes
- Session management
- Error handling

### Manual Tracking
Use the tracking functions for specific events:

```javascript
import { 
  trackWalletConnection, 
  trackWalletDisconnection,
  trackTokenView,
  trackTokenTrade,
  trackTokenCreation,
  trackPageView,
  trackUserAction,
  trackError,
  trackApiCall,
  trackApiError,
  trackComponentRender
} from '../store';

// Example usage in components
const handleTrade = async (tokenId, amount) => {
  try {
    const result = await api.trade(tokenId, amount);
    trackTokenTrade(tokenId, { amount, type: 'buy' });
    trackUserAction('trade_success', { tokenId, amount });
  } catch (error) {
    trackError(error, { context: 'trade', tokenId, amount });
  }
};
```

## 📊 Data Export

Export analytics data for external analysis:

```javascript
const { exportAnalytics } = useAnalyticsStore();
const data = exportAnalytics();

// Save to file
const blob = new Blob([JSON.stringify(data, null, 2)], { 
  type: 'application/json' 
});
const url = URL.createObjectURL(blob);
const a = document.createElement('a');
a.href = url;
a.download = `analytics-${new Date().toISOString().split('T')[0]}.json`;
a.click();
```

## 🧹 Data Management

### Clear Old Data
```javascript
const { clearOldData } = useAnalyticsStore();

// Keep last 30 days of data
clearOldData(30);
```

### Automatic Cleanup
The store automatically limits data storage:
- Events: Last 1000 events
- Sessions: Last 100 sessions
- Errors: Last 500 errors
- Business data: Limited by type

## 🔍 Advanced Queries

### Filter Events by Type
```javascript
const { getEventsByType } = useAnalyticsStore();
const pageViews = getEventsByType('page_view');
const userActions = getEventsByType('user_action');
```

### Filter by Time Range
```javascript
const { getEventsByTimeRange } = useAnalyticsStore();
const today = new Date().setHours(0, 0, 0, 0);
const now = Date.now();
const todayEvents = getEventsByTimeRange(today, now);
```

### Get Session Events
```javascript
const { getSessionEvents } = useAnalyticsStore();
const sessionId = 'session_1234567890_abc123';
const sessionEvents = getSessionEvents(sessionId);
```

## 🎯 Best Practices

### 1. **Track Meaningful Events**
```javascript
// Good: Track business-relevant actions
trackUserAction('token_purchased', { tokenId, amount, price });

// Avoid: Track every mouse movement
trackUserAction('mouse_move', { x: 100, y: 200 });
```

### 2. **Include Context**
```javascript
// Good: Include relevant context
trackTokenInteraction('token123', 'view', { 
  price: 100, 
  marketCap: 1000000,
  fromPage: '/explorer' 
});

// Avoid: Minimal context
trackTokenInteraction('token123', 'view');
```

### 3. **Handle Errors Gracefully**
```javascript
try {
  const result = await api.call();
  trackApiCall('/api/endpoint', responseTime, true, result);
} catch (error) {
  trackApiError('/api/endpoint', error, { retryCount: 3 });
}
```

### 4. **Monitor Performance**
```javascript
// Track slow components
const startTime = performance.now();
// ... component logic
const renderTime = performance.now() - startTime;
if (renderTime > 100) {
  console.warn(`Slow component: ${componentName} took ${renderTime}ms`);
}
trackComponentRender(componentName, renderTime);
```

## 🧪 Testing

Run the analytics tests:

```bash
npm test -- analytics-store.test.js
```

The tests cover:
- User behavior tracking
- Performance monitoring
- Error handling
- Business metrics
- Session management
- Report generation
- Data export and cleanup

## 📈 Example Integration

Here's how to integrate analytics into a typical component:

```javascript
import React, { useEffect } from 'react';
import { useAnalyticsStore, trackTokenView, trackUserAction } from '../store';

function TokenCard({ token }) {
  const { trackComponentRender } = useAnalyticsStore();
  
  useEffect(() => {
    // Track component render time
    const startTime = performance.now();
    return () => {
      const renderTime = performance.now() - startTime;
      trackComponentRender('TokenCard', renderTime);
    };
  }, []);
  
  const handleView = () => {
    trackTokenView(token.id, { 
      name: token.name, 
      price: token.price,
      marketCap: token.marketCap 
    });
    trackUserAction('token_card_clicked', { tokenId: token.id });
  };
  
  const handleTrade = () => {
    trackUserAction('trade_button_clicked', { tokenId: token.id });
    // ... trading logic
  };
  
  return (
    <div onClick={handleView}>
      <h3>{token.name}</h3>
      <p>${token.price}</p>
      <button onClick={handleTrade}>Trade</button>
    </div>
  );
}
```

## 🎉 That's It!

Your analytics system is now ready to track user behavior, monitor performance, and provide business insights. The data will help you:

- **Improve UX**: Identify slow components and user pain points
- **Optimize Performance**: Track API response times and render performance
- **Understand Users**: See which features are most popular
- **Monitor Business**: Track trading volume and revenue
- **Debug Issues**: Catch and analyze errors quickly

Start tracking events in your components and check the Analytics Dashboard to see the insights! 