/**
 * Cached User Data Operations
 * Provides cached versions of expensive user data operations
 * Improves performance by caching frequently accessed user data
 */

import { 
  getCachedUserData, 
  setCachedUserData, 
  invalidateUserCache,
  getCachedTokenAnalytics,
  setCachedTokenAnalytics,
  invalidateTokenAnalyticsCache,
  getCachedVolumeData as getCachedVolumeDataFromManager,
  setCachedVolumeData,
  invalidateVolumeCache
} from './cacheManager.js';
import logger from './logger.js';

/**
 * Cached user profile data
 * @param {string} userId - User ID
 * @param {Function} fetchFunction - Function to fetch user data if not cached
 * @returns {Promise<Object>} - Cached user profile data
 */
export async function getCachedUserProfile(userId, fetchFunction) {
  try {
    if (!userId) {
      throw new Error('User ID is required for caching');
    }

    // Try cache first
    const cachedData = await getCachedUserData(userId);
    if (cachedData !== null) {
      logger.debug(`[CachedUserData] Cache hit for user profile: ${userId}`);
      return cachedData;
    }

    // Fetch fresh data
    const userData = await fetchFunction(userId);
    
    // Cache the result
    setCachedUserData(userId, userData);
    
    logger.debug(`[CachedUserData] Fetched and cached user profile for ${userId}`);
    return userData;
    
  } catch (error) {
    logger.error(`[CachedUserData] Error in user profile caching for ${userId}:`, error);
    throw error;
  }
}

/**
 * Cached user balance data
 * @param {string} userId - User ID
 * @param {Function} fetchFunction - Function to fetch balance data if not cached
 * @returns {Promise<Object>} - Cached user balance data
 */
export async function getCachedUserBalance(userId, fetchFunction) {
  try {
    if (!userId) {
      throw new Error('User ID is required for caching');
    }

    // Try cache first
    const cachedData = await getCachedUserData(userId);
    if (cachedData && cachedData.balance) {
      logger.debug(`[CachedUserData] Cache hit for user balance: ${userId}`);
      return cachedData.balance;
    }

    // Fetch fresh data
    const balanceData = await fetchFunction(userId);
    
    // Update cached user data with balance
    const userData = cachedData || {};
    userData.balance = balanceData;
    setCachedUserData(userId, userData);
    
    logger.debug(`[CachedUserData] Fetched and cached user balance for ${userId}`);
    return balanceData;
    
  } catch (error) {
    logger.error(`[CachedUserData] Error in user balance caching for ${userId}:`, error);
    throw error;
  }
}

/**
 * Cached user transaction history
 * @param {string} userId - User ID
 * @param {Function} fetchFunction - Function to fetch transaction history if not cached
 * @returns {Promise<Array>} - Cached user transaction history
 */
export async function getCachedUserTransactions(userId, fetchFunction) {
  try {
    if (!userId) {
      throw new Error('User ID is required for caching');
    }

    // Try cache first
    const cachedData = await getCachedUserData(userId);
    if (cachedData && cachedData.transactions) {
      logger.debug(`[CachedUserData] Cache hit for user transactions: ${userId}`);
      return cachedData.transactions;
    }

    // Fetch fresh data
    const transactions = await fetchFunction(userId);
    
    // Update cached user data with transactions
    const userData = cachedData || {};
    userData.transactions = transactions;
    setCachedUserData(userId, userData);
    
    logger.debug(`[CachedUserData] Fetched and cached user transactions for ${userId}`);
    return transactions;
    
  } catch (error) {
    logger.error(`[CachedUserData] Error in user transactions caching for ${userId}:`, error);
    throw error;
  }
}

/**
 * Cached token analytics data
 * @param {string} tokenId - Token ID
 * @param {string} analyticsType - Type of analytics (e.g., 'volume', 'holders', 'price')
 * @param {Function} fetchFunction - Function to fetch analytics if not cached
 * @returns {Promise<Object>} - Cached token analytics data
 */
export async function getCachedTokenAnalyticsData(tokenId, analyticsType, fetchFunction) {
  try {
    if (!tokenId || !analyticsType) {
      throw new Error('Token ID and analytics type are required for caching');
    }

    // Try cache first
    const cachedData = await getCachedTokenAnalytics(tokenId, analyticsType);
    if (cachedData !== null) {
      logger.debug(`[CachedUserData] Cache hit for token analytics: ${tokenId} - ${analyticsType}`);
      return cachedData;
    }

    // Fetch fresh data
    const analyticsData = await fetchFunction(tokenId, analyticsType);
    
    // Cache the result
    setCachedTokenAnalytics(tokenId, analyticsType, analyticsData);
    
    logger.debug(`[CachedUserData] Fetched and cached token analytics for ${tokenId} - ${analyticsType}`);
    return analyticsData;
    
  } catch (error) {
    logger.error(`[CachedUserData] Error in token analytics caching for ${tokenId}:`, error);
    throw error;
  }
}

/**
 * Cached volume data
 * @param {string} tokenId - Token ID
 * @param {Function} fetchFunction - Function to fetch volume data if not cached
 * @returns {Promise<Object>} - Cached volume data
 */
export async function getCachedVolumeData(tokenId, fetchFunction) {
  try {
    if (!tokenId) {
      throw new Error('Token ID is required for caching');
    }

    // Try cache first
    const cachedData = await getCachedVolumeDataFromManager(tokenId);
    if (cachedData !== null) {
      logger.debug(`[CachedUserData] Cache hit for volume data: ${tokenId}`);
      return cachedData;
    }

    // Fetch fresh data
    const volumeData = await fetchFunction(tokenId);
    
    // Cache the result
    setCachedVolumeData(tokenId, volumeData);
    
    logger.debug(`[CachedUserData] Fetched and cached volume data for ${tokenId}`);
    return volumeData;
    
  } catch (error) {
    logger.error(`[CachedUserData] Error in volume data caching for ${tokenId}:`, error);
    throw error;
  }
}

/**
 * Cached user token holdings
 * @param {string} userId - User ID
 * @param {string} tokenId - Token ID
 * @param {Function} fetchFunction - Function to fetch holdings if not cached
 * @returns {Promise<Object>} - Cached user token holdings
 */
export async function getCachedUserTokenHoldings(userId, tokenId, fetchFunction) {
  try {
    if (!userId || !tokenId) {
      throw new Error('User ID and Token ID are required for caching');
    }

    // Try cache first
    const cachedData = await getCachedUserData(userId);
    if (cachedData && cachedData.holdings && cachedData.holdings[tokenId]) {
      logger.debug(`[CachedUserData] Cache hit for user token holdings: ${userId} - ${tokenId}`);
      return cachedData.holdings[tokenId];
    }

    // Fetch fresh data
    const holdings = await fetchFunction(userId, tokenId);
    
    // Update cached user data with holdings
    const userData = cachedData || {};
    userData.holdings = userData.holdings || {};
    userData.holdings[tokenId] = holdings;
    setCachedUserData(userId, userData);
    
    logger.debug(`[CachedUserData] Fetched and cached user token holdings for ${userId} - ${tokenId}`);
    return holdings;
    
  } catch (error) {
    logger.error(`[CachedUserData] Error in user token holdings caching for ${userId}:`, error);
    throw error;
  }
}

/**
 * Invalidate user cache
 * @param {string} userId - User ID to invalidate cache for
 */
export function invalidateUserDataCache(userId) {
  try {
    invalidateUserCache(userId);
    logger.info(`[CachedUserData] Invalidated user data cache for: ${userId}`);
  } catch (error) {
    logger.error(`[CachedUserData] Error invalidating user cache for ${userId}:`, error);
  }
}

/**
 * Invalidate token analytics cache
 * @param {string} tokenId - Token ID to invalidate analytics cache for
 */
export function invalidateTokenAnalyticsDataCache(tokenId) {
  try {
    invalidateTokenAnalyticsCache(tokenId);
    logger.info(`[CachedUserData] Invalidated token analytics cache for: ${tokenId}`);
  } catch (error) {
    logger.error(`[CachedUserData] Error invalidating token analytics cache for ${tokenId}:`, error);
  }
}

/**
 * Invalidate volume data cache
 * @param {string} tokenId - Token ID to invalidate volume cache for
 */
export function invalidateVolumeDataCache(tokenId) {
  try {
    invalidateVolumeCache(tokenId);
    logger.info(`[CachedUserData] Invalidated volume data cache for: ${tokenId}`);
  } catch (error) {
    logger.error(`[CachedUserData] Error invalidating volume cache for ${tokenId}:`, error);
  }
}

/**
 * Batch cache invalidation for multiple users
 * @param {string[]} userIds - Array of user IDs to invalidate
 */
export function invalidateMultipleUserCaches(userIds) {
  try {
    userIds.forEach(userId => {
      invalidateUserDataCache(userId);
    });
    logger.info(`[CachedUserData] Invalidated cache for ${userIds.length} users`);
  } catch (error) {
    logger.error(`[CachedUserData] Error in batch user cache invalidation:`, error);
  }
}

/**
 * Batch cache invalidation for multiple tokens
 * @param {string[]} tokenIds - Array of token IDs to invalidate
 */
export function invalidateMultipleTokenDataCaches(tokenIds) {
  try {
    tokenIds.forEach(tokenId => {
      invalidateTokenAnalyticsDataCache(tokenId);
      invalidateVolumeDataCache(tokenId);
    });
    logger.info(`[CachedUserData] Invalidated data cache for ${tokenIds.length} tokens`);
  } catch (error) {
    logger.error(`[CachedUserData] Error in batch token data cache invalidation:`, error);
  }
}

export default {
  getCachedUserProfile,
  getCachedUserBalance,
  getCachedUserTransactions,
  getCachedTokenAnalyticsData,
  getCachedVolumeData,
  getCachedUserTokenHoldings,
  invalidateUserDataCache,
  invalidateTokenAnalyticsDataCache,
  invalidateVolumeDataCache,
  invalidateMultipleUserCaches,
  invalidateMultipleTokenDataCaches
}; 