/**
 * API Cache - Caching layer for API Gateway
 * Provides response caching to improve performance
 */

class APICache {
  constructor() {
    this.cache = new Map();
    this.isInitialized = false;
    this.config = {
      defaultTTL: 5 * 60 * 1000, // 5 minutes
      maxSize: 1000, // Maximum number of cached items
      cleanupInterval: 60 * 1000, // 1 minute
      enableCompression: true
    };
  }

  /**
   * Initialize cache
   */
  async initialize() {
    if (this.isInitialized) return;

    // Start cache cleanup
    this.startCleanup();
    
    this.isInitialized = true;
  }

  /**
   * Get cached response
   */
  get(key) {
    try {
      const cached = this.cache.get(key);
      
      if (!cached) {
        return null;
      }

      // Check if expired
      if (Date.now() > cached.expiresAt) {
        this.cache.delete(key);
        return null;
      }

      // Update access time
      cached.lastAccessed = Date.now();
      cached.accessCount++;

      return cached.data;
      
    } catch (error) {
      console.warn('Cache get error:', error);
      return null;
    }
  }

  /**
   * Set cache entry
   */
  set(key, data, ttl = this.config.defaultTTL) {
    try {
      // Check cache size limit
      if (this.cache.size >= this.config.maxSize) {
        this.evictLRU();
      }

      const cacheEntry = {
        data,
        expiresAt: Date.now() + ttl,
        createdAt: Date.now(),
        lastAccessed: Date.now(),
        accessCount: 0,
        ttl
      };

      this.cache.set(key, cacheEntry);
      
    } catch (error) {
      console.warn('Cache set error:', error);
    }
  }

  /**
   * Delete cache entry
   */
  delete(key) {
    try {
      return this.cache.delete(key);
    } catch (error) {
      console.warn('Cache delete error:', error);
      return false;
    }
  }

  /**
   * Clear all cache
   */
  clear() {
    try {
      this.cache.clear();
    } catch (error) {
      console.warn('Cache clear error:', error);
    }
  }

  /**
   * Generate cache key
   */
  generateKey(method, url, params = {}) {
    try {
      const keyData = {
        method: method.toUpperCase(),
        url,
        params: this.sortObject(params)
      };
      
      return this.hashObject(keyData);
      
    } catch (error) {
      console.warn('Cache key generation error:', error);
      return `${method}_${url}_${Date.now()}`;
    }
  }

  /**
   * Sort object for consistent key generation
   */
  sortObject(obj) {
    if (obj === null || typeof obj !== 'object') {
      return obj;
    }

    if (Array.isArray(obj)) {
      return obj.map(item => this.sortObject(item));
    }

    const sorted = {};
    Object.keys(obj).sort().forEach(key => {
      sorted[key] = this.sortObject(obj[key]);
    });

    return sorted;
  }

  /**
   * Hash object to string
   */
  hashObject(obj) {
    try {
      const str = JSON.stringify(obj);
      let hash = 0;
      
      for (let i = 0; i < str.length; i++) {
        const char = str.charCodeAt(i);
        hash = ((hash << 5) - hash) + char;
        hash = hash & hash; // Convert to 32-bit integer
      }
      
      return `cache_${Math.abs(hash)}`;
      
    } catch (error) {
      console.warn('Hash generation error:', error);
      return `cache_${Date.now()}_${Math.random()}`;
    }
  }

  /**
   * Evict least recently used items
   */
  evictLRU() {
    try {
      const entries = Array.from(this.cache.entries());
      
      // Sort by last accessed time
      entries.sort((a, b) => a[1].lastAccessed - b[1].lastAccessed);
      
      // Remove 10% of oldest entries
      const toRemove = Math.ceil(entries.length * 0.1);
      
      for (let i = 0; i < toRemove; i++) {
        this.cache.delete(entries[i][0]);
      }
      
      
    } catch (error) {
      console.warn('LRU eviction error:', error);
    }
  }

  /**
   * Start cache cleanup
   */
  startCleanup() {
    setInterval(() => {
      this.cleanup();
    }, this.config.cleanupInterval);
  }

  /**
   * Cleanup expired entries
   */
  cleanup() {
    try {
      const now = Date.now();
      let expiredCount = 0;
      
      for (const [key, entry] of this.cache.entries()) {
        if (now > entry.expiresAt) {
          this.cache.delete(key);
          expiredCount++;
        }
      }
      
      if (expiredCount > 0) {
      }
      
    } catch (error) {
      console.warn('Cache cleanup error:', error);
    }
  }

  /**
   * Get cache statistics
   */
  getStats() {
    try {
      const entries = Array.from(this.cache.values());
      const now = Date.now();
      
      const stats = {
        totalEntries: this.cache.size,
        expiredEntries: entries.filter(entry => now > entry.expiresAt).length,
        averageAccessCount: entries.length > 0 
          ? entries.reduce((sum, entry) => sum + entry.accessCount, 0) / entries.length 
          : 0,
        oldestEntry: entries.length > 0 
          ? Math.min(...entries.map(entry => entry.createdAt))
          : null,
        newestEntry: entries.length > 0 
          ? Math.max(...entries.map(entry => entry.createdAt))
          : null,
        memoryUsage: this.estimateMemoryUsage()
      };
      
      return stats;
      
    } catch (error) {
      console.warn('Cache stats error:', error);
      return {
        totalEntries: 0,
        error: error.message
      };
    }
  }

  /**
   * Estimate memory usage
   */
  estimateMemoryUsage() {
    try {
      let totalSize = 0;
      
      for (const [key, entry] of this.cache.entries()) {
        // Rough estimation: key + data + metadata
        totalSize += key.length * 2; // UTF-16
        totalSize += JSON.stringify(entry.data).length * 2;
        totalSize += 100; // Metadata overhead
      }
      
      return {
        bytes: totalSize,
        kilobytes: (totalSize / 1024).toFixed(2),
        megabytes: (totalSize / 1024 / 1024).toFixed(2)
      };
      
    } catch (error) {
      return { bytes: 0, error: error.message };
    }
  }

  /**
   * Get cache status
   */
  getStatus() {
    return {
      isInitialized: this.isInitialized,
      size: this.cache.size,
      maxSize: this.config.maxSize,
      stats: this.getStats()
    };
  }

  /**
   * Cache middleware for Express
   */
  middleware(ttl = this.config.defaultTTL) {
    return (req, res, next) => {
      // Skip caching for non-GET requests
      if (req.method !== 'GET') {
        return next();
      }

      // Skip caching for certain endpoints
      if (this.shouldSkipCaching(req.path)) {
        return next();
      }

      const key = this.generateKey(req.method, req.path, req.query);
      const cached = this.get(key);

      if (cached) {
        // Return cached response
        res.json(cached);
        return;
      }

      // Store original send method
      const originalSend = res.send;

      // Override send method to cache response
      res.send = function(data) {
        try {
          // Only cache successful responses
          if (res.statusCode === 200) {
            let responseData;
            
            try {
              responseData = JSON.parse(data);
            } catch {
              responseData = data;
            }

            this.set(key, responseData, ttl);
          }
        } catch (error) {
          console.warn('Cache middleware error:', error);
        }

        // Call original send method
        return originalSend.call(this, data);
      }.bind(this);

      next();
    };
  }

  /**
   * Check if endpoint should skip caching
   */
  shouldSkipCaching(path) {
    const skipPatterns = [
      '/health',
      '/metrics',
      '/admin',
      '/auth',
      '/webhook'
    ];

    return skipPatterns.some(pattern => path.startsWith(pattern));
  }

  /**
   * Invalidate cache by pattern
   */
  invalidateByPattern(pattern) {
    try {
      let invalidatedCount = 0;
      
      for (const key of this.cache.keys()) {
        if (key.includes(pattern)) {
          this.cache.delete(key);
          invalidatedCount++;
        }
      }
      
      return invalidatedCount;
      
    } catch (error) {
      console.warn('Cache invalidation error:', error);
      return 0;
    }
  }

  /**
   * Shutdown cache
   */
  async shutdown() {
    
    try {
      // Final cleanup
      this.cleanup();
      
      // Clear cache
      this.clear();
      
    } catch (error) {
      console.error('❌ Error during API Cache shutdown:', error);
    }
  }
}

export { APICache }; 