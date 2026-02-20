/**
 * API Metrics - Monitoring and analytics for API Gateway
 * Tracks performance, errors, and usage patterns
 */

class APIMetrics {
  constructor() {
    this.metrics = {
      requests: {
        total: 0,
        byMethod: {},
        byEndpoint: {},
        byVersion: {},
        byStatus: {}
      },
      performance: {
        responseTimes: [],
        averageResponseTime: 0,
        slowestEndpoints: []
      },
      errors: {
        total: 0,
        byType: {},
        byEndpoint: {},
        recent: []
      },
      users: {
        active: new Set(),
        total: 0
      },
      cache: {
        hits: 0,
        misses: 0,
        hitRate: 0
      }
    };
    
    this.isInitialized = false;
    this.startTime = null;
  }

  /**
   * Initialize metrics collection
   */
  async initialize() {
    if (this.isInitialized) return;

    this.startTime = Date.now();
    this.isInitialized = true;
    
    // Start periodic metrics aggregation
    this.startPeriodicAggregation();
    
  }

  /**
   * Log incoming request
   */
  logRequest(message) {
    try {
      // Parse log message to extract metrics
      const parsed = this.parseLogMessage(message);
      if (parsed) {
        this.trackRequest(parsed);
      }
    } catch (error) {
      console.warn('Failed to log request metrics:', error);
    }
  }

  /**
   * Track API response
   */
  trackResponse(req, res, duration) {
    try {
      const endpoint = req.path;
      const method = req.method;
      const status = res.statusCode;
      const version = req.apiVersion || 'v1';
      // const userAgent = req.headers['user-agent'] || 'unknown'; // Removed unused variable

      // Update request counts
      this.metrics.requests.total++;
      this.metrics.requests.byMethod[method] = (this.metrics.requests.byMethod[method] || 0) + 1;
      this.metrics.requests.byEndpoint[endpoint] = (this.metrics.requests.byEndpoint[endpoint] || 0) + 1;
      this.metrics.requests.byVersion[version] = (this.metrics.requests.byVersion[version] || 0) + 1;
      this.metrics.requests.byStatus[status] = (this.metrics.requests.byStatus[status] || 0) + 1;

      // Track performance
      this.metrics.performance.responseTimes.push(duration);
      this.updateAverageResponseTime();

      // Track slow endpoints
      if (duration > 1000) { // Over 1 second
        this.trackSlowEndpoint(endpoint, duration);
      }

      // Track errors
      if (status >= 400) {
        this.trackError(endpoint, status, req);
      }

      // Track active users
      if (req.headers.authorization) {
        this.trackActiveUser(req.headers.authorization);
      }

    } catch (error) {
      console.warn('Failed to track response metrics:', error);
    }
  }

  /**
   * Track error occurrence
   */
  trackError(endpoint, status, req) {
    this.metrics.errors.total++;
    
    // Track by status code
    this.metrics.errors.byType[status] = (this.metrics.errors.byType[status] || 0) + 1;
    
    // Track by endpoint
    this.metrics.errors.byEndpoint[endpoint] = (this.metrics.errors.byEndpoint[endpoint] || 0) + 1;
    
    // Track recent errors
    const error = {
      timestamp: new Date().toISOString(),
      endpoint,
      status,
      method: req.method,
      userAgent: req.headers['user-agent'],
      ip: req.ip
    };
    
    this.metrics.errors.recent.unshift(error);
    
    // Keep only last 100 errors
    if (this.metrics.errors.recent.length > 100) {
      this.metrics.errors.recent = this.metrics.errors.recent.slice(0, 100);
    }
  }

  /**
   * Track slow endpoint
   */
  trackSlowEndpoint(endpoint, duration) {
    const slowEndpoint = {
      endpoint,
      duration,
      timestamp: new Date().toISOString()
    };
    
    this.metrics.performance.slowestEndpoints.push(slowEndpoint);
    
    // Sort by duration and keep top 10
    this.metrics.performance.slowestEndpoints.sort((a, b) => b.duration - a.duration);
    this.metrics.performance.slowestEndpoints = this.metrics.performance.slowestEndpoints.slice(0, 10);
  }

  /**
   * Track active user
   */
  trackActiveUser(authorization) {
    // Extract user identifier from authorization header
    const userId = this.extractUserId(authorization);
    if (userId) {
      this.metrics.users.active.add(userId);
      this.metrics.users.total = this.metrics.users.active.size;
    }
  }

  /**
   * Track cache performance
   */
  trackCacheHit() {
    this.metrics.cache.hits++;
    this.updateCacheHitRate();
  }

  trackCacheMiss() {
    this.metrics.cache.misses++;
    this.updateCacheHitRate();
  }

  /**
   * Update average response time
   */
  updateAverageResponseTime() {
    const times = this.metrics.performance.responseTimes;
    if (times.length > 0) {
      const sum = times.reduce((acc, time) => acc + time, 0);
      this.metrics.performance.averageResponseTime = sum / times.length;
    }
    
    // Keep only last 1000 response times
    if (times.length > 1000) {
      this.metrics.performance.responseTimes = times.slice(-1000);
    }
  }

  /**
   * Update cache hit rate
   */
  updateCacheHitRate() {
    const total = this.metrics.cache.hits + this.metrics.cache.misses;
    if (total > 0) {
      this.metrics.cache.hitRate = (this.metrics.cache.hits / total) * 100;
    }
  }

  /**
   * Parse log message
   */
  parseLogMessage(message) {
    try {
      // Simple log parsing - can be enhanced based on actual log format
      if (message.includes('GET') || message.includes('POST') || message.includes('PUT') || message.includes('DELETE')) {
        return {
          method: message.split(' ')[0],
          endpoint: message.split(' ')[1],
          status: parseInt(message.split(' ')[2]) || 200,
          timestamp: new Date().toISOString()
        };
      }
      return null;
    } catch (error) {
      return null;
    }
  }

  /**
   * Extract user ID from authorization header
   */
  extractUserId(authorization) {
    try {
      // Simple extraction - can be enhanced based on actual auth format
      return authorization.split(' ')[1] || null;
    } catch (error) {
      return null;
    }
  }

  /**
   * Start periodic metrics aggregation
   */
  startPeriodicAggregation() {
    // Aggregate metrics every 5 minutes
    setInterval(() => {
      this.aggregateMetrics();
    }, 5 * 60 * 1000);
  }

  /**
   * Aggregate metrics
   */
  aggregateMetrics() {
    try {
      // Calculate additional metrics
      const uptime = Date.now() - this.startTime;
      const requestsPerMinute = (this.metrics.requests.total / (uptime / 60000)).toFixed(2);
      
      // Log aggregated metrics
        uptime: `${(uptime / 1000 / 60).toFixed(2)} minutes`,
        totalRequests: this.metrics.requests.total,
        requestsPerMinute,
        averageResponseTime: `${this.metrics.performance.averageResponseTime.toFixed(2)}ms`,
        errorRate: `${((this.metrics.errors.total / this.metrics.requests.total) * 100).toFixed(2)}%`,
        activeUsers: this.metrics.users.total,
        cacheHitRate: `${this.metrics.cache.hitRate.toFixed(2)}%`
      });
      
    } catch (error) {
      console.warn('Failed to aggregate metrics:', error);
    }
  }

  /**
   * Get metrics status
   */
  getStatus() {
    return {
      isInitialized: this.isInitialized,
      uptime: this.startTime ? Date.now() - this.startTime : 0,
      metrics: {
        ...this.metrics,
        users: {
          ...this.metrics.users,
          active: this.metrics.users.active.size
        }
      }
    };
  }

  /**
   * Get metrics for specific time period
   */
  getMetricsForPeriod(/* startTime, endTime */) {
    // Filter metrics for specific time period
    const filteredMetrics = {
      requests: {
        total: 0,
        byMethod: {},
        byEndpoint: {},
        byVersion: {},
        byStatus: {}
      },
      errors: {
        total: 0,
        byType: {},
        byEndpoint: {}
      },
      performance: {
        averageResponseTime: 0,
        responseTimes: []
      }
    };

    // Filter response times
    const filteredResponseTimes = this.metrics.performance.responseTimes.filter(() => {
      // This is a simplified filter - in real implementation, you'd store timestamps
      return true; // For now, return all
    });

    filteredMetrics.performance.responseTimes = filteredResponseTimes;
    filteredMetrics.performance.averageResponseTime = 
      filteredResponseTimes.length > 0 
        ? filteredResponseTimes.reduce((sum, time) => sum + time, 0) / filteredResponseTimes.length 
        : 0;

    return filteredMetrics;
  }

  /**
   * Reset metrics
   */
  resetMetrics() {
    this.metrics = {
      requests: {
        total: 0,
        byMethod: {},
        byEndpoint: {},
        byVersion: {},
        byStatus: {}
      },
      performance: {
        responseTimes: [],
        averageResponseTime: 0,
        slowestEndpoints: []
      },
      errors: {
        total: 0,
        byType: {},
        byEndpoint: {},
        recent: []
      },
      users: {
        active: new Set(),
        total: 0
      },
      cache: {
        hits: 0,
        misses: 0,
        hitRate: 0
      }
    };
    
    this.startTime = Date.now();
  }

  /**
   * Shutdown metrics collection
   */
  async shutdown() {
    
    try {
      // Final metrics aggregation
      this.aggregateMetrics();
      
    } catch (error) {
      console.error('❌ Error during API Metrics shutdown:', error);
    }
  }
}

export { APIMetrics }; 