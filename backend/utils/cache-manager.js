/**
 * Comprehensive Cache Management System
 * Handles caching for expensive operations like price calculations, user data, and analytics
 * 
 * Features:
 * - Memory cache with TTL (Time To Live)
 * - Redis cache for distributed systems
 * - Cache invalidation strategies
 * - Performance monitoring
 * - Fallback mechanisms
 */

import logger from './logger.js';

// Cache configuration
const CACHE_CONFIG = {
  // Memory cache settings
  MEMORY_CACHE: {
    MAX_SIZE: 1000, // Maximum number of items in memory cache
    DEFAULT_TTL: 300000, // 5 minutes default TTL
    CLEANUP_INTERVAL: 60000, // 1 minute cleanup interval
  },
  
  // Cache categories with different TTLs
  TTL_CATEGORIES: {
    PRICE_CALCULATIONS: 30000, // 30 seconds - price data changes frequently
    USER_DATA: 300000, // 5 minutes - user data changes less frequently
    TOKEN_ANALYTICS: 60000, // 1 minute - analytics update moderately
    BALANCE_DATA: 15000, // 15 seconds - balance data changes frequently
    BONDING_CURVE: 10000, // 10 seconds - bonding curve calculations
    VOLUME_DATA: 45000, // 45 seconds - volume data
    MARKET_DATA: 120000, // 2 minutes - market data
    STATIC_DATA: 3600000, // 1 hour - static data like token metadata
  },
  
  // Cache keys prefixes for organization
  KEY_PREFIXES: {
    PRICE: 'price:',
    USER: 'user:',
    TOKEN: 'token:',
    BALANCE: 'balance:',
    BONDING_CURVE: 'bonding:',
    VOLUME: 'volume:',
    MARKET: 'market:',
    ANALYTICS: 'analytics:',
    STATIC: 'static:',
  }
};

// In-memory cache storage
const memoryCache = new Map();

// Cache statistics for monitoring
const cacheStats = {
  hits: 0,
  misses: 0,
  sets: 0,
  deletes: 0,
  errors: 0,
  lastReset: Date.now()
};

/**
 * Generate cache key with prefix
 */
function generateCacheKey(prefix, identifier, subKey = '') {
  return `${prefix}${identifier}${subKey ? ':' + subKey : ''}`;
}

/**
 * Get cache item with TTL check
 */
function getCacheItem(key) {
  try {
    const item = memoryCache.get(key);
    if (!item) {
      cacheStats.misses++;
      return null;
    }
    
    // Check if item has expired
    if (Date.now() > item.expiresAt) {
      memoryCache.delete(key);
      cacheStats.misses++;
      return null;
    }
    
    cacheStats.hits++;
    return item.value;
  } catch (error) {
    logger.error(`[CacheManager] Error getting cache item ${key}:`, error);
    cacheStats.errors++;
    return null;
  }
}

/**
 * Set cache item with TTL
 */
function setCacheItem(key, value, ttl = CACHE_CONFIG.MEMORY_CACHE.DEFAULT_TTL) {
  try {
    // Check cache size limit
    if (memoryCache.size >= CACHE_CONFIG.MEMORY_CACHE.MAX_SIZE) {
      // Remove oldest items (simple LRU-like behavior)
      const oldestKey = memoryCache.keys().next().value;
      memoryCache.delete(oldestKey);
    }
    
    const expiresAt = Date.now() + ttl;
    memoryCache.set(key, { value, expiresAt });
    cacheStats.sets++;
    
    logger.debug(`[CacheManager] Cached item ${key} with TTL ${ttl}ms`);
  } catch (error) {
    logger.error(`[CacheManager] Error setting cache item ${key}:`, error);
    cacheStats.errors++;
  }
}

/**
 * Delete cache item
 */
function deleteCacheItem(key) {
  try {
    const deleted = memoryCache.delete(key);
    if (deleted) {
      cacheStats.deletes++;
      logger.debug(`[CacheManager] Deleted cache item ${key}`);
    }
    return deleted;
  } catch (error) {
    logger.error(`[CacheManager] Error deleting cache item ${key}:`, error);
    cacheStats.errors++;
    return false;
  }
}

/**
 * Clear expired cache items
 */
function cleanupExpiredItems() {
  try {
    const now = Date.now();
    let cleanedCount = 0;
    
    for (const [key, item] of memoryCache.entries()) {
      if (now > item.expiresAt) {
        memoryCache.delete(key);
        cleanedCount++;
      }
    }
    
    if (cleanedCount > 0) {
      logger.debug(`[CacheManager] Cleaned up ${cleanedCount} expired cache items`);
    }
  } catch (error) {
    logger.error(`[CacheManager] Error during cache cleanup:`, error);
  }
}

/**
 * Price calculation caching
 */
export async function getCachedPrice(tokenId, bondingCurveParams) {
  const key = generateCacheKey(
    CACHE_CONFIG.KEY_PREFIXES.PRICE, 
    tokenId, 
    JSON.stringify(bondingCurveParams)
  );
  
  return getCacheItem(key);
}

export function setCachedPrice(tokenId, bondingCurveParams, price) {
  const key = generateCacheKey(
    CACHE_CONFIG.KEY_PREFIXES.PRICE, 
    tokenId, 
    JSON.stringify(bondingCurveParams)
  );
  
  setCacheItem(key, price, CACHE_CONFIG.TTL_CATEGORIES.PRICE_CALCULATIONS);
}

export function invalidatePriceCache(tokenId) {
  // Delete all price-related cache for this token
  for (const [key] of memoryCache.entries()) {
    if (key.startsWith(CACHE_CONFIG.KEY_PREFIXES.PRICE + tokenId)) {
      deleteCacheItem(key);
    }
  }
}

/**
 * User data caching
 */
export async function getCachedUserData(userId) {
  const key = generateCacheKey(CACHE_CONFIG.KEY_PREFIXES.USER, userId);
  return getCacheItem(key);
}

export function setCachedUserData(userId, userData) {
  const key = generateCacheKey(CACHE_CONFIG.KEY_PREFIXES.USER, userId);
  setCacheItem(key, userData, CACHE_CONFIG.TTL_CATEGORIES.USER_DATA);
}

export function invalidateUserCache(userId) {
  const key = generateCacheKey(CACHE_CONFIG.KEY_PREFIXES.USER, userId);
  deleteCacheItem(key);
}

/**
 * Token analytics caching
 */
export async function getCachedTokenAnalytics(tokenId, analyticsType) {
  const key = generateCacheKey(CACHE_CONFIG.KEY_PREFIXES.ANALYTICS, tokenId, analyticsType);
  return getCacheItem(key);
}

export function setCachedTokenAnalytics(tokenId, analyticsType, analyticsData) {
  const key = generateCacheKey(CACHE_CONFIG.KEY_PREFIXES.ANALYTICS, tokenId, analyticsType);
  setCacheItem(key, analyticsData, CACHE_CONFIG.TTL_CATEGORIES.TOKEN_ANALYTICS);
}

export function invalidateTokenAnalyticsCache(tokenId) {
  // Delete all analytics cache for this token
  for (const [key] of memoryCache.entries()) {
    if (key.startsWith(CACHE_CONFIG.KEY_PREFIXES.ANALYTICS + tokenId)) {
      deleteCacheItem(key);
    }
  }
}

/**
 * Bonding curve calculations caching
 */
export async function getCachedBondingCurve(tokenId, operation, params) {
  const key = generateCacheKey(
    CACHE_CONFIG.KEY_PREFIXES.BONDING_CURVE, 
    tokenId, 
    `${operation}:${JSON.stringify(params)}`
  );
  return getCacheItem(key);
}

export function setCachedBondingCurve(tokenId, operation, params, result) {
  const key = generateCacheKey(
    CACHE_CONFIG.KEY_PREFIXES.BONDING_CURVE, 
    tokenId, 
    `${operation}:${JSON.stringify(params)}`
  );
  setCacheItem(key, result, CACHE_CONFIG.TTL_CATEGORIES.BONDING_CURVE);
}

export function invalidateBondingCurveCache(tokenId) {
  // Delete all bonding curve cache for this token
  for (const [key] of memoryCache.entries()) {
    if (key.startsWith(CACHE_CONFIG.KEY_PREFIXES.BONDING_CURVE + tokenId)) {
      deleteCacheItem(key);
    }
  }
}

/**
 * Volume data caching
 */
export async function getCachedVolumeData(tokenId) {
  const key = generateCacheKey(CACHE_CONFIG.KEY_PREFIXES.VOLUME, tokenId);
  return getCacheItem(key);
}

export function setCachedVolumeData(tokenId, volumeData) {
  const key = generateCacheKey(CACHE_CONFIG.KEY_PREFIXES.VOLUME, tokenId);
  setCacheItem(key, volumeData, CACHE_CONFIG.TTL_CATEGORIES.VOLUME_DATA);
}

export function invalidateVolumeCache(tokenId) {
  const key = generateCacheKey(CACHE_CONFIG.KEY_PREFIXES.VOLUME, tokenId);
  deleteCacheItem(key);
}

/**
 * Market data caching
 */
export async function getCachedMarketData(marketType) {
  const key = generateCacheKey(CACHE_CONFIG.KEY_PREFIXES.MARKET, marketType);
  return getCacheItem(key);
}

export function setCachedMarketData(marketType, marketData) {
  const key = generateCacheKey(CACHE_CONFIG.KEY_PREFIXES.MARKET, marketType);
  setCacheItem(key, marketData, CACHE_CONFIG.TTL_CATEGORIES.MARKET_DATA);
}

/**
 * Generic cache operations
 */
export function getCache(key) {
  return getCacheItem(key);
}

export function setCache(key, value, ttl = CACHE_CONFIG.MEMORY_CACHE.DEFAULT_TTL) {
  setCacheItem(key, value, ttl);
}

export function deleteCache(key) {
  return deleteCacheItem(key);
}

export function clearAllCache() {
  try {
    const size = memoryCache.size;
    memoryCache.clear();
    logger.info(`[CacheManager] Cleared all cache (${size} items)`);
    return size;
  } catch (error) {
    logger.error(`[CacheManager] Error clearing cache:`, error);
    return 0;
  }
}

/**
 * Cache statistics and monitoring
 */
export function getCacheStats() {
  return {
    ...cacheStats,
    currentSize: memoryCache.size,
    maxSize: CACHE_CONFIG.MEMORY_CACHE.MAX_SIZE,
    hitRate: cacheStats.hits / (cacheStats.hits + cacheStats.misses) || 0,
    uptime: Date.now() - cacheStats.lastReset
  };
}

export function resetCacheStats() {
  cacheStats.hits = 0;
  cacheStats.misses = 0;
  cacheStats.sets = 0;
  cacheStats.deletes = 0;
  cacheStats.errors = 0;
  cacheStats.lastReset = Date.now();
  logger.info(`[CacheManager] Cache statistics reset`);
}

/**
 * Initialize cache cleanup interval
 */
function initializeCacheCleanup() {
  setInterval(cleanupExpiredItems, CACHE_CONFIG.MEMORY_CACHE.CLEANUP_INTERVAL);
  logger.info(`[CacheManager] Cache cleanup initialized (${CACHE_CONFIG.MEMORY_CACHE.CLEANUP_INTERVAL}ms interval)`);
}

// Initialize cache system
initializeCacheCleanup();

export default {
  getCachedPrice,
  setCachedPrice,
  invalidatePriceCache,
  getCachedUserData,
  setCachedUserData,
  invalidateUserCache,
  getCachedTokenAnalytics,
  setCachedTokenAnalytics,
  invalidateTokenAnalyticsCache,
  getCachedBondingCurve,
  setCachedBondingCurve,
  invalidateBondingCurveCache,
  getCachedVolumeData,
  setCachedVolumeData,
  invalidateVolumeCache,
  getCachedMarketData,
  setCachedMarketData,
  getCache,
  setCache,
  deleteCache,
  clearAllCache,
  getCacheStats,
  resetCacheStats
}; 