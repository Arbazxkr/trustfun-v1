import cacheService from '../services/cache-service.js';
import crypto from 'crypto';
import logger from '../utils/logger.js';

/**
 * API Cache Middleware
 * Provides intelligent caching for API responses
 */
class APICacheMiddleware {
  constructor() {
    this.cache = cacheService;
    this.stats = {
      requests: 0,
      cacheHits: 0,
      cacheMisses: 0,
      errors: 0,
      lastReset: Date.now()
    };
    
    // Cache configuration for different endpoints
    this.endpointConfig = {
      // Hot data: 15 seconds - frequently changing
      '/api/tokens/:id/price': { ttl: 15, enabled: true, tier: 'HOT' }, // 15 seconds
      '/api/tokens/:id/balance': { ttl: 15, enabled: true, tier: 'HOT' }, // 15 seconds
      '/api/users/:id/balance': { ttl: 15, enabled: true, tier: 'HOT' }, // 15 seconds
      '/api/market/sol-price': { ttl: 15, enabled: true, tier: 'HOT' }, // 15 seconds
      
      // Warm data: 2 minutes - moderately changing
      '/api/tokens': { ttl: 120, enabled: true, tier: 'WARM' }, // 2 minutes
      '/api/tokens/:id': { ttl: 120, enabled: true, tier: 'WARM' }, // 2 minutes
      '/api/tokens/:id/analytics': { ttl: 120, enabled: true, tier: 'WARM' }, // 2 minutes
      '/api/tokens/:id/volume': { ttl: 120, enabled: true, tier: 'WARM' }, // 2 minutes
      '/api/users/:id/profile': { ttl: 120, enabled: true, tier: 'WARM' }, // 2 minutes
      '/api/users/:id/transactions': { ttl: 120, enabled: true, tier: 'WARM' }, // 2 minutes
      '/api/users/:id/tokens': { ttl: 120, enabled: true, tier: 'WARM' }, // 2 minutes
      '/api/market/stats': { ttl: 120, enabled: true, tier: 'WARM' }, // 2 minutes
      '/api/market/trending': { ttl: 120, enabled: true, tier: 'WARM' }, // 2 minutes
      '/api/analytics/overview': { ttl: 120, enabled: true, tier: 'WARM' }, // 2 minutes
      '/api/analytics/tokens': { ttl: 120, enabled: true, tier: 'WARM' }, // 2 minutes
      '/api/raydium/market-info/:tokenAddress': { ttl: 120, enabled: true, tier: 'WARM' }, // 2 minutes
      
      // Cold data: 10 minutes - rarely changing
      '/api/raydium/graduated-tokens': { ttl: 600, enabled: true, tier: 'COLD' }, // 10 minutes
      
      // Default configuration
      'default': { ttl: 120, enabled: true, tier: 'WARM' } // 2 minutes default
    };
  }

  /**
   * Generate cache key for API request
   * @param {Object} req - Express request object
   * @returns {string} - Cache key
   */
  generateCacheKey(req) {
    try {
      const { method, url, params, query } = req; // Removed unused body
      
      // Only cache GET requests
      if (method !== 'GET') {
        return null;
      }
      
      // Create a unique fingerprint for the request
      const requestData = {
        method: method.toUpperCase(),
        url: url.split('?')[0], // Remove query string from URL
        params: params || {},
        query: query || {},
        // Don't include body for GET requests
      };
      
      // Create hash of request data
      const hash = crypto.createHash('md5').update(JSON.stringify(requestData)).digest('hex');
      
      return `api:${hash}`;
      
    } catch (error) {
      logger.error(`[APICache] Error generating cache key:`, error);
      return null;
    }
  }

  /**
   * Get endpoint configuration
   * @param {string} path - Request path
   * @returns {Object} - Endpoint configuration
   */
  getEndpointConfig(path) {
    // Remove query string from path
    const cleanPath = path.split('?')[0];
    
    // Find matching endpoint configuration
    for (const [pattern, config] of Object.entries(this.endpointConfig)) {
      if (pattern === 'default') continue;
      
      // Convert pattern to regex
      const regexPattern = pattern.replace(/:[^/]+/g, '[^/]+');
      const regex = new RegExp(`^${regexPattern}$`);
      
      if (regex.test(cleanPath)) {
        return config;
      }
    }
    
    // Return default configuration
    return this.endpointConfig.default;
  }

  /**
   * Check if request should be cached
   * @param {Object} req - Express request object
   * @returns {boolean} - Whether request should be cached
   */
  shouldCache(req) {
    try {
      // Only cache GET requests
      if (req.method !== 'GET') {
        return false;
      }
      
      // Check if endpoint is configured for caching
      const config = this.getEndpointConfig(req.path);
      if (!config.enabled) {
        return false;
      }
      
      // Don't cache requests with certain headers
      const noCacheHeaders = ['cache-control', 'pragma'];
      for (const header of noCacheHeaders) {
        if (req.headers[header] && req.headers[header].toLowerCase().includes('no-cache')) {
          return false;
        }
      }
      
      // Don't cache authenticated requests (optional)
      if (req.headers.authorization) {
        return false;
      }
      
      return true;
      
    } catch (error) {
      logger.error(`[APICache] Error checking if request should be cached:`, error);
      return false;
    }
  }

  /**
   * Main middleware function
   * @param {Object} req - Express request object
   * @param {Object} res - Express response object
   * @param {Function} next - Express next function
   */
  middleware(req, res, next) {
    try {
      this.stats.requests++;
      
      // Check if request should be cached
      if (!this.shouldCache(req)) {
        return next();
      }
      
      // Generate cache key
      const cacheKey = this.generateCacheKey(req);
      if (!cacheKey) {
        return next();
      }
      
      // Get endpoint configuration
      const config = this.getEndpointConfig(req.path);
      
      // Try to get from cache
      this.getFromCache(cacheKey, req, res, next, config.ttl);
      
    } catch (error) {
      logger.error(`[APICache] Error in middleware:`, error);
      this.stats.errors++;
      next();
    }
  }

  /**
   * Get response from cache
   * @param {string} cacheKey - Cache key
   * @param {Object} req - Express request object
   * @param {Object} res - Express response object
   * @param {Function} next - Express next function
   * @param {number} ttl - Time to live
   */
  async getFromCache(cacheKey, req, res, next, ttl) {
    try {
      // Try to get from cache
      const cached = await this.cache.get('API_RESPONSES', cacheKey);
      
      if (cached !== null) {
        this.stats.cacheHits++;
        
        // Set cache headers
        res.set('X-Cache', 'HIT');
        res.set('X-Cache-Key', cacheKey);
        res.set('X-Cache-TTL', ttl);
        
        logger.debug(`[APICache] Cache hit for: ${req.path}`);
        
        // Return cached response
        return res.status(cached.statusCode).json(cached.data);
      }
      
      this.stats.cacheMisses++;
      
      // Intercept response to cache it
      this.interceptResponse(cacheKey, req, res, next, ttl);
      
    } catch (error) {
      logger.error(`[APICache] Error getting from cache:`, error);
      this.stats.errors++;
      next();
    }
  }

  /**
   * Intercept response to cache it
   * @param {string} cacheKey - Cache key
   * @param {Object} req - Express request object
   * @param {Object} res - Express response object
   * @param {Function} next - Express next function
   * @param {number} ttl - Time to live
   */
  interceptResponse(cacheKey, req, res, next, ttl) {
    try {
      // Store original methods
      const originalSend = res.send;
      const originalJson = res.json;
      const originalStatus = res.status;
      
      let responseData = null;
      let statusCode = 200;
      const self = this; // Store reference to this
      
      // Override status method
      res.status = function(code) {
        statusCode = code;
        return originalStatus.call(this, code);
      };
      
      // Override json method
      res.json = function(data) {
        responseData = data;
        
        // Set cache headers
        res.set('X-Cache', 'MISS');
        res.set('X-Cache-Key', cacheKey);
        res.set('X-Cache-TTL', ttl);
        
        // Cache successful responses
        if (statusCode === 200 && responseData) {
          self.cacheResponse(cacheKey, responseData, statusCode, ttl);
        }
        
        return originalJson.call(this, data);
      };
      
      // Override send method
      res.send = function(data) {
        responseData = data;
        
        // Set cache headers
        res.set('X-Cache', 'MISS');
        res.set('X-Cache-Key', cacheKey);
        res.set('X-Cache-TTL', ttl);
        
        // Try to parse JSON data
        let parsedData = data;
        if (typeof data === 'string') {
          try {
            parsedData = JSON.parse(data);
          } catch (e) {
            // Not JSON data, don't cache
            return originalSend.call(this, data);
          }
        }
        
        // Cache successful responses
        if (statusCode === 200 && parsedData) {
          self.cacheResponse(cacheKey, parsedData, statusCode, ttl);
        }
        
        return originalSend.call(this, data);
      };
      
      next();
      
    } catch (error) {
      logger.error(`[APICache] Error intercepting response:`, error);
      this.stats.errors++;
      next();
    }
  }

  /**
   * Cache response data
   * @param {string} cacheKey - Cache key
   * @param {any} data - Response data
   * @param {number} statusCode - HTTP status code
   * @param {number} ttl - Time to live
   */
  async cacheResponse(cacheKey, data, statusCode, ttl) {
    try {
      const cacheData = {
        data,
        statusCode,
        timestamp: Date.now()
      };
      
      await this.cache.set('API_RESPONSES', cacheKey, cacheData, '', ttl);
      
      logger.debug(`[APICache] Cached response for key: ${cacheKey}`);
      
    } catch (error) {
      logger.error(`[APICache] Error caching response:`, error);
      this.stats.errors++;
    }
  }

  /**
   * Invalidate API cache
   * @param {string} pattern - Cache key pattern to invalidate
   */
  async invalidateCache(pattern = '*') {
    try {
      logger.info(`[APICache] Invalidating cache with pattern: ${pattern}`);
      
      await this.cache.invalidate('API_RESPONSES', pattern);
      
      logger.debug(`[APICache] Cache invalidated for pattern: ${pattern}`);
      
    } catch (error) {
      logger.error(`[APICache] Error invalidating cache:`, error);
      throw error;
    }
  }

  /**
   * Invalidate cache for specific endpoint
   * @param {string} endpoint - Endpoint path
   */
  async invalidateEndpointCache(endpoint) {
    try {
      logger.info(`[APICache] Invalidating cache for endpoint: ${endpoint}`);
      
      // Generate pattern for endpoint
      const pattern = `api:*${endpoint}*`;
      
      await this.invalidateCache(pattern);
      
    } catch (error) {
      logger.error(`[APICache] Error invalidating endpoint cache:`, error);
      throw error;
    }
  }

  /**
   * Get cache statistics
   * @returns {Object} - Cache statistics
   */
  getStats() {
    const totalRequests = this.stats.cacheHits + this.stats.cacheMisses;
    const hitRate = totalRequests > 0 ? (this.stats.cacheHits / totalRequests * 100).toFixed(2) : 0;
    
    return {
      ...this.stats,
      hitRate: `${hitRate}%`,
      totalRequests,
      uptime: Date.now() - this.stats.lastReset
    };
  }

  /**
   * Reset cache statistics
   */
  resetStats() {
    this.stats = {
      requests: 0,
      cacheHits: 0,
      cacheMisses: 0,
      errors: 0,
      lastReset: Date.now()
    };
  }

  /**
   * Clear all API cache
   */
  async clearAllCache() {
    try {
      logger.info(`[APICache] Clearing all API cache`);
      
      await this.cache.invalidate('API_RESPONSES');
      
      logger.debug(`[APICache] All API cache cleared`);
      
    } catch (error) {
      logger.error(`[APICache] Error clearing all cache:`, error);
      throw error;
    }
  }
}

// Create singleton instance
const apiCacheMiddleware = new APICacheMiddleware();

// Export middleware function
export const apiCache = (req, res, next) => {
  apiCacheMiddleware.middleware(req, res, next);
};

// Export utility functions
export const invalidateAPICache = (pattern) => apiCacheMiddleware.invalidateCache(pattern);
export const invalidateEndpointCache = (endpoint) => apiCacheMiddleware.invalidateEndpointCache(endpoint);
export const getAPICacheStats = () => apiCacheMiddleware.getStats();
export const clearAPICache = () => apiCacheMiddleware.clearAllCache();

export default apiCacheMiddleware; 