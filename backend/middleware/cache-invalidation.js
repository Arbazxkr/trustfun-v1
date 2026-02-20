import cacheService from '../services/cache-service.js';

/**
 * Cache Invalidation Middleware
 * 
 * Provides atomic cache invalidation with distributed locks to prevent race conditions
 * and ensure cache consistency across concurrent operations.
 */
class CacheInvalidationMiddleware {
  constructor() {
    this.invalidationQueue = new Map();
    this.processingQueue = false;
  }

  /**
   * Middleware for automatic cache invalidation
   */
  async invalidateCache(req, res, next) {
    const originalSend = res.send;
    const originalJson = res.json;
    
    // Track cache keys to invalidate
    const cacheKeysToInvalidate = new Set();
    
    // Override send method to capture response
    res.send = function(data) {
      // Invalidate cache after successful response
      if (res.statusCode >= 200 && res.statusCode < 300) {
        setTimeout(() => {
          invalidateCacheKeys(Array.from(cacheKeysToInvalidate));
        }, 100); // Small delay to ensure response is sent
      }
      return originalSend.call(this, data);
    };
    
    // Override json method
    res.json = function(data) {
      if (res.statusCode >= 200 && res.statusCode < 300) {
        setTimeout(() => {
          invalidateCacheKeys(Array.from(cacheKeysToInvalidate));
        }, 100);
      }
      return originalJson.call(this, data);
    };
    
    // Add cache invalidation methods to response
    res.invalidateCache = (keys) => {
      if (Array.isArray(keys)) {
        keys.forEach(key => cacheKeysToInvalidate.add(key));
      } else {
        cacheKeysToInvalidate.add(keys);
      }
    };
    
    res.invalidatePattern = (pattern) => {
      setTimeout(() => {
        distributedCacheManager.invalidatePattern(pattern);
      }, 100);
    };
    
    res.smartInvalidate = (changeType, changeData) => {
      setTimeout(() => {
        distributedCacheManager.smartInvalidate(changeType, changeData);
      }, 100);
    };
    
    next();
  }

  /**
   * Atomic cache invalidation with distributed lock
   */
  async atomicInvalidate(operationId, invalidationFn) {
    const lockKey = `cache_invalidation:${operationId}`;
    
    return await distributedCacheManager.executeWithLock(
      lockKey,
      async () => {
        return await invalidationFn();
      },
      { ttl: 15000, retries: 3, retryDelay: 500 }
    );
  }

  /**
   * Batch cache invalidation with atomicity
   */
  async batchInvalidate(keys, operationId = null) {
    if (!operationId) {
      operationId = `batch_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    }
    
    return await this.atomicInvalidate(operationId, async () => {
      return await distributedCacheManager.batchInvalidate(keys);
    });
  }

  /**
   * Smart invalidation based on operation type
   */
  async smartInvalidate(changeType, changeData, operationId = null) {
    if (!operationId) {
      operationId = `smart_${changeType}_${Date.now()}`;
    }
    
    return await this.atomicInvalidate(operationId, async () => {
      return await distributedCacheManager.smartInvalidate(changeType, changeData);
    });
  }

  /**
   * Token-related cache invalidation
   */
  async invalidateTokenCache(tokenId, operationId = null) {
    const keys = [
      `token:detail:${tokenId}`,
      `token:price:${tokenId}`,
      `token:volume:${tokenId}`,
      'tokens:list',
      'tokens:trending'
    ];
    
    return await this.batchInvalidate(keys, operationId);
  }

  /**
   * User-related cache invalidation
   */
  async invalidateUserCache(wallet, operationId = null) {
    const keys = [
      `user:dashboard:${wallet}`,
      `user:earnings:${wallet}`,
      `user:referrals:${wallet}`
    ];
    
    return await this.batchInvalidate(keys, operationId);
  }

  /**
   * Trade-related cache invalidation
   */
  async invalidateTradeCache(tradeData, operationId = null) {
    const { tokenId, buyer, seller } = tradeData;
    
    const keys = [
      `token:price:${tokenId}`,
      `token:volume:${tokenId}`,
      `user:dashboard:${buyer}`,
      `user:earnings:${buyer}`
    ];
    
    if (seller && seller !== buyer) {
      keys.push(`user:dashboard:${seller}`);
      keys.push(`user:earnings:${seller}`);
    }
    
    keys.push('market:stats', 'analytics:counts');
    
    return await this.batchInvalidate(keys, operationId);
  }

  /**
   * Referral-related cache invalidation
   */
  async invalidateReferralCache(referralData, operationId = null) {
    const { referrer, referred } = referralData;
    
    const keys = [
      `user:referrals:${referrer}`,
      `referral:list:${referrer}`,
      `referral:analytics:${referrer}`
    ];
    
    if (referred) {
      keys.push(`user:dashboard:${referred}`);
    }
    
    return await this.batchInvalidate(keys, operationId);
  }

  /**
   * Analytics cache invalidation
   */
  async invalidateAnalyticsCache(operationId = null) {
    const keys = [
      'market:stats',
      'analytics:counts',
      'tokens:trending'
    ];
    
    return await this.batchInvalidate(keys, operationId);
  }

  /**
   * Price-related cache invalidation
   */
  async invalidatePriceCache(operationId = null) {
    const pattern = 'price:*';
    
    if (!operationId) {
      operationId = `price_invalidation_${Date.now()}`;
    }
    
    return await this.atomicInvalidate(operationId, async () => {
      return await distributedCacheManager.invalidatePattern(pattern);
    });
  }

  /**
   * Graduation-related cache invalidation
   */
  async invalidateGraduationCache(operationId = null) {
    const keys = [
      'graduation:eligible',
      'graduation:pending'
    ];
    
    return await this.batchInvalidate(keys, operationId);
  }

  /**
   * Complete cache invalidation (use with caution)
   */
  async invalidateAllCache(operationId = null) {
    if (!operationId) {
      operationId = `full_invalidation_${Date.now()}`;
    }
    
    return await this.atomicInvalidate(operationId, async () => {
      return await distributedCacheManager.invalidatePattern('*');
    });
  }

  /**
   * Cache consistency check
   */
  async checkCacheConsistency(cacheKey, validationFn) {
    return await distributedCacheManager.checkCacheConsistency(cacheKey, validationFn);
  }

  /**
   * Get invalidation statistics
   */
  getInvalidationStats() {
    return {
      queueSize: this.invalidationQueue.size,
      processingQueue: this.processingQueue,
      cacheStats: distributedCacheManager.getStats()
    };
  }
}

// Create singleton instance
const cacheInvalidationMiddleware = new CacheInvalidationMiddleware();

// Helper function for invalidating cache keys
async function invalidateCacheKeys(keys) {
  if (keys.length > 0) {
    try {
      await cacheInvalidationMiddleware.batchInvalidate(keys);
    } catch (error) {
      console.error('❌ Cache invalidation failed:', error);
    }
  }
}

export default cacheInvalidationMiddleware; 