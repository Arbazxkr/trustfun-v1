/**
 * Enhanced Analytics System
 * Tracks user behavior, performance metrics, and engagement patterns
 */

class Analytics {
  constructor() {
    this.events = [];
    this.sessionId = this.generateSessionId();
    this.startTime = Date.now();
    this.pageViews = 0;
    this.interactions = 0;
    this.errors = 0;

    // Initialize analytics
    this.init();
  }

  init() {
    // Check if we're in browser environment
    if (typeof window === 'undefined' || typeof document === 'undefined') {
      return;
    }

    // Track page views
    this.trackPageView();

    // Track user interactions
    this.trackInteractions();

    // Track performance metrics
    this.trackPerformance();

    // Track errors
    this.trackErrors();

    // Track user engagement
    this.trackEngagement();

    // Send analytics data periodically
    this.startPeriodicReporting();
  }

  generateSessionId() {
    return 'session_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
  }

  // Track page views
  trackPageView() {
    // Check if we're in browser environment
    if (typeof window === 'undefined' || typeof document === 'undefined') {
      return;
    }

    const pageData = {
      type: 'pageview',
      url: window.location.href,
      title: document.title,
      timestamp: Date.now(),
      sessionId: this.sessionId,
      userAgent: navigator.userAgent,
      referrer: document.referrer,
      viewport: {
        width: window.innerWidth,
        height: window.innerHeight
      }
    };

    this.events.push(pageData);
    this.pageViews++;

    // Send to analytics endpoint
    this.sendAnalytics('pageview', pageData);
  }

  // Track user interactions
  trackInteractions() {
    // Check if we're in browser environment
    if (typeof document === 'undefined') {
      return;
    }

    const trackableElements = ['button', 'a', 'input', 'select'];

    document.addEventListener('click', (e) => {
      const element = e.target.closest(trackableElements.join(','));
      if (element) {
        const interactionData = {
          type: 'interaction',
          action: 'click',
          element: element.tagName.toLowerCase(),
          elementId: element.id || null,
          elementClass: element.className || null,
          text: element.textContent?.substring(0, 50) || null,
          timestamp: Date.now(),
          sessionId: this.sessionId,
          url: window.location.href
        };

        this.events.push(interactionData);
        this.interactions++;

        // Send to analytics endpoint
        this.sendAnalytics('interaction', interactionData);
      }
    });
  }

  // Track performance metrics
  trackPerformance() {
    // Check if we're in browser environment
    if (typeof window === 'undefined') {
      return;
    }

    if ('performance' in window) {
      window.addEventListener('load', () => {
        setTimeout(() => {
          const perfData = performance.getEntriesByType('navigation')[0];
          const performanceData = {
            type: 'performance',
            loadTime: perfData.loadEventEnd - perfData.loadEventStart,
            domContentLoaded: perfData.domContentLoadedEventEnd - perfData.domContentLoadedEventStart,
            firstPaint: performance.getEntriesByName('first-paint')[0]?.startTime || 0,
            firstContentfulPaint: performance.getEntriesByName('first-contentful-paint')[0]?.startTime || 0,
            timestamp: Date.now(),
            sessionId: this.sessionId,
            url: window.location.href
          };

          this.events.push(performanceData);
          this.sendAnalytics('performance', performanceData);
        }, 1000);
      });
    }
  }

  // Track errors
  trackErrors() {
    // Check if we're in browser environment
    if (typeof window === 'undefined') {
      return;
    }

    window.addEventListener('error', (e) => {
      const errorData = {
        type: 'error',
        message: e.message,
        filename: e.filename,
        lineno: e.lineno,
        colno: e.colno,
        stack: e.error?.stack || null,
        timestamp: Date.now(),
        sessionId: this.sessionId,
        url: window.location.href
      };

      this.events.push(errorData);
      this.errors++;

      this.sendAnalytics('error', errorData);
    });
  }

  // Track user engagement
  trackEngagement() {
    // Check if we're in browser environment
    if (typeof document === 'undefined') {
      return;
    }

    let lastActivity = Date.now();
    let isActive = true;

    const updateActivity = () => {
      lastActivity = Date.now();
      if (!isActive) {
        isActive = true;
        this.trackEvent('user_return', { timestamp: Date.now() });
      }
    };

    const checkInactivity = () => {
      const inactiveTime = Date.now() - lastActivity;
      if (inactiveTime > 30000 && isActive) { // 30 seconds
        isActive = false;
        this.trackEvent('user_inactive', {
          inactiveTime,
          timestamp: Date.now()
        });
      }
    };

    // Track user activity
    ['mousedown', 'mousemove', 'keypress', 'scroll', 'touchstart'].forEach(event => {
      document.addEventListener(event, updateActivity, { passive: true });
    });

    // Check inactivity every 10 seconds
    setInterval(checkInactivity, 10000);

    // Track session duration
    setInterval(() => {
      const sessionDuration = Date.now() - this.startTime;
      this.trackEvent('session_heartbeat', {
        sessionDuration,
        pageViews: this.pageViews,
        interactions: this.interactions,
        errors: this.errors
      });
    }, 60000); // Every minute
  }

  // Track custom events
  trackEvent(eventName, data = {}) {
    // Check if we're in browser environment
    if (typeof window === 'undefined') {
      return;
    }

    const eventData = {
      type: 'custom',
      eventName,
      data,
      timestamp: Date.now(),
      sessionId: this.sessionId,
      url: window.location.href
    };

    this.events.push(eventData);
    this.sendAnalytics('custom', eventData);
  }

  // Track trading events
  trackTradeEvent(action, tokenData, tradeData) {
    // Check if we're in browser environment
    if (typeof window === 'undefined') {
      return;
    }

    const tradeEventData = {
      type: 'trade',
      action, // 'buy', 'sell', 'attempt', 'success', 'failure'
      token: {
        address: tokenData.address,
        symbol: tokenData.symbol,
        name: tokenData.name
      },
      trade: {
        amount: tradeData.amount,
        price: tradeData.price,
        total: tradeData.total,
        slippage: tradeData.slippage
      },
      timestamp: Date.now(),
      sessionId: this.sessionId,
      url: window.location.href
    };

    this.events.push(tradeEventData);
    this.sendAnalytics('trade', tradeEventData);
  }

  // Send analytics data to backend
  async sendAnalytics(eventType, data) {
    try {
      const backendUrl = process.env.NEXT_PUBLIC_BACKEND_URL || 'https://api.Trustfun.xyz';
      const response = await fetch(`${backendUrl}/api/analytics`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          eventType,
          data,
          timestamp: Date.now(),
          sessionId: this.sessionId
        })
      });

      if (!response.ok) {
        console.warn('Analytics send failed:', response.status);
      }
    } catch (error) {
      console.warn('Analytics send error:', error);
    }
  }

  // Start periodic reporting
  startPeriodicReporting() {
    setInterval(() => {
      if (this.events.length > 0) {
        // Send batch of events
        this.sendBatchAnalytics();
      }
    }, 30000); // Every 30 seconds
  }

  // Send batch analytics
  async sendBatchAnalytics() {
    const eventsToSend = [...this.events];
    this.events = []; // Clear events

    try {
      const backendUrl = process.env.NEXT_PUBLIC_BACKEND_URL || 'https://api.Trustfun.xyz';
      const response = await fetch(`${backendUrl}/api/analytics/batch`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          events: eventsToSend,
          sessionId: this.sessionId,
          timestamp: Date.now()
        })
      });

      if (!response.ok) {
        console.warn('Batch analytics send failed:', response.status);
      }
    } catch (error) {
      console.warn('Batch analytics send error:', error);
    }
  }

  // Get analytics summary
  getSummary() {
    return {
      sessionId: this.sessionId,
      startTime: this.startTime,
      duration: Date.now() - this.startTime,
      pageViews: this.pageViews,
      interactions: this.interactions,
      errors: this.errors,
      eventsCount: this.events.length
    };
  }
}

// Create global analytics instance
const analytics = new Analytics();

export default analytics;
