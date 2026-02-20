import logger from '../utils/logger.js';

/**
 * Mock CacheService
 * Replaces the original Redis-based CacheService.
 * All operations are no-ops or return null/defaults to ensure application stability
 * without requiring a Redis connection.
 */
class CacheService {
    constructor() {
        this.isConnected = false;
        this.client = null;
    }

    async initialize() {
        logger.info('✅ CacheService (Mock) initialized');
        this.isConnected = false; // Mock service doesn't connect
        return true;
    }

    async connect() {
        return true;
    }

    async disconnect() {
        return true;
    }

    // Basic cache operations
    async get(namespace, key, subkey = null) {
        return null;
    }

    async set(namespace, key, value, subkey = null, ttl = 0) {
        return true;
    }

    async delete(namespace, key) {
        return true;
    }

    async clearAll() {
        return true;
    }

    // Stats
    getStats() {
        return {
            memory: { totalItems: 0, memoryUsage: 0 },
            hits: 0,
            misses: 0,
            performance: { hitRate: 0, compressionRatio: 0 },
            uptime: 0,
            isConnected: false,
            fallbackMode: true,
            lastReset: Date.now()
        };
    }

    resetStats() { }

    // App-specific methods
    async invalidateTokenCache(tokenId) {
        return true;
    }

    async getCachedUserProfile(wallet) { return null; }
    async getCachedUserTokens(wallet) { return null; }
    async setCachedUserTokens(wallet, tokens) { return true; }
    async getCachedUserAnalytics(wallet, type) { return null; }
    async setCachedUserAnalytics(wallet, type, data) { return true; }

    async getCachedSolPrice() { return null; }
    async setCachedSolPrice(price) { return true; }

    async cachedQuery(key, queryData, queryFunction, ttl = 60) {
        // Execute function directly without caching
        if (typeof queryFunction === 'function') {
            return await queryFunction();
        }
        return null;
    }

    // Optimized trading system methods
    async atomicUpdate() { return null; }
}

// Create and export singleton
const cacheService = new CacheService();
export default cacheService;
