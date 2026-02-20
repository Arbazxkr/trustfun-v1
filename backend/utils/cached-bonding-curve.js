/**
 * Cached Bonding Curve Calculations
 * Wrapper module that provides cached versions of expensive bonding curve calculations
 * This improves performance by caching frequently accessed calculations
 */

import { 
  calculatePrice,
  calculateTokensForSol,
  calculateSolForTokens,
  calculateBondingCurvePercent,
  calculateBondingCurveProgressFromTokens,
  invalidateBondingCurveCache
} from './bonding-curve.js';
import { 
  getCachedBondingCurve, 
  setCachedBondingCurve,
  getCachedPrice,
  setCachedPrice,
  invalidatePriceCache
} from './cacheManager.js';
import logger from './logger.js';

/**
 * Cached price calculation with automatic cache management
 * @param {number} solInvested - SOL invested in bonding curve
 * @param {string} tokenId - Token ID for cache key
 * @returns {Promise<number>} - Cached price calculation
 */
export async function getCachedPriceCalculation(solInvested, tokenId) {
  try {
    if (!tokenId) {
      // Fallback to non-cached calculation if no tokenId provided
      const priceBN = await calculatePrice(solInvested);
      return priceBN.toNumber() / 1e9; // Convert lamports to SOL
    }

    // Try cache first
    const cachedPrice = await getCachedPrice(tokenId, { solInvested });
    if (cachedPrice !== null) {
      logger.debug(`[CachedBondingCurve] Cache hit for price calculation: ${tokenId}`);
      return cachedPrice;
    }

    // Calculate and cache
    const priceBN = await calculatePrice(solInvested, tokenId);
    const price = priceBN.toNumber() / 1e9; // Convert lamports to SOL
    
    // Cache the result
    setCachedPrice(tokenId, { solInvested }, price);
    
    logger.debug(`[CachedBondingCurve] Calculated and cached price for ${tokenId}: ${price} SOL`);
    return price;
    
  } catch (error) {
    logger.error(`[CachedBondingCurve] Error in price calculation for ${tokenId}:`, error);
    throw error;
  }
}

/**
 * Cached tokens calculation for SOL investment
 * @param {number} solAmount - SOL amount to invest
 * @param {number} currentSolInvested - Current SOL invested
 * @param {string} tokenId - Token ID for cache key
 * @returns {Promise<number>} - Cached tokens calculation
 */
export async function getCachedTokensForSol(solAmount, currentSolInvested, tokenId) {
  try {
    if (!tokenId) {
      // Fallback to non-cached calculation
      const tokensBN = await calculateTokensForSol(solAmount, currentSolInvested);
      return tokensBN.toNumber() / 1e6; // Convert to token units
    }

    // Try cache first
    const cachedTokens = await getCachedBondingCurve(tokenId, 'tokensForSol', { 
      solAmount, 
      currentSolInvested 
    });
    if (cachedTokens !== null) {
      logger.debug(`[CachedBondingCurve] Cache hit for tokens calculation: ${tokenId}`);
      return cachedTokens.toNumber() / 1e6;
    }

    // Calculate and cache
    const tokensBN = await calculateTokensForSol(solAmount, currentSolInvested, tokenId);
    const tokens = tokensBN.toNumber() / 1e6;
    
    logger.debug(`[CachedBondingCurve] Calculated and cached tokens for ${tokenId}: ${tokens}`);
    return tokens;
    
  } catch (error) {
    logger.error(`[CachedBondingCurve] Error in tokens calculation for ${tokenId}:`, error);
    throw error;
  }
}

/**
 * Cached SOL calculation for token sale
 * @param {number} tokenAmount - Token amount to sell
 * @param {number} currentSolInvested - Current SOL invested
 * @param {string} tokenId - Token ID for cache key
 * @returns {Promise<number>} - Cached SOL calculation
 */
export async function getCachedSolForTokens(tokenAmount, currentSolInvested, tokenId) {
  try {
    if (!tokenId) {
      // Fallback to non-cached calculation
      const solBN = await calculateSolForTokens(tokenAmount, currentSolInvested);
      return solBN.toNumber() / 1e9; // Convert lamports to SOL
    }

    // Try cache first
    const cachedSol = await getCachedBondingCurve(tokenId, 'solForTokens', { 
      tokenAmount, 
      currentSolInvested 
    });
    if (cachedSol !== null) {
      logger.debug(`[CachedBondingCurve] Cache hit for SOL calculation: ${tokenId}`);
      return cachedSol.toNumber() / 1e9;
    }

    // Calculate and cache
    const solBN = await calculateSolForTokens(tokenAmount, currentSolInvested, tokenId);
    const sol = solBN.toNumber() / 1e9;
    
    logger.debug(`[CachedBondingCurve] Calculated and cached SOL for ${tokenId}: ${sol}`);
    return sol;
    
  } catch (error) {
    logger.error(`[CachedBondingCurve] Error in SOL calculation for ${tokenId}:`, error);
    throw error;
  }
}

/**
 * Cached bonding curve percentage calculation
 * @param {number} solInvested - SOL invested in bonding curve
 * @param {string} tokenId - Token ID for cache key
 * @returns {Promise<number>} - Cached percentage calculation
 */
export async function getCachedBondingCurvePercent(solInvested, tokenId) {
  try {
    if (!tokenId) {
      // Fallback to non-cached calculation
      return calculateBondingCurvePercent(solInvested);
    }

    // Try cache first
    const cachedPercent = await getCachedBondingCurve(tokenId, 'percent', { solInvested });
    if (cachedPercent !== null) {
      logger.debug(`[CachedBondingCurve] Cache hit for percentage calculation: ${tokenId}`);
      return cachedPercent;
    }

    // Calculate and cache
    const percent = calculateBondingCurvePercent(solInvested);
    setCachedBondingCurve(tokenId, 'percent', { solInvested }, percent);
    
    logger.debug(`[CachedBondingCurve] Calculated and cached percentage for ${tokenId}: ${percent}%`);
    return percent;
    
  } catch (error) {
    logger.error(`[CachedBondingCurve] Error in percentage calculation for ${tokenId}:`, error);
    throw error;
  }
}

/**
 * Cached bonding curve progress calculation
 * @param {number} remainingTokens - Tokens remaining in bonding curve
 * @param {string} tokenId - Token ID for cache key
 * @returns {Promise<number>} - Cached progress calculation
 */
export async function getCachedBondingCurveProgress(remainingTokens, tokenId) {
  try {
    if (!tokenId) {
      // Fallback to non-cached calculation
      return calculateBondingCurveProgressFromTokens(remainingTokens);
    }

    // Try cache first
    const cachedProgress = await getCachedBondingCurve(tokenId, 'progress', { remainingTokens });
    if (cachedProgress !== null) {
      logger.debug(`[CachedBondingCurve] Cache hit for progress calculation: ${tokenId}`);
      return cachedProgress;
    }

    // Calculate and cache
    const progress = calculateBondingCurveProgressFromTokens(remainingTokens);
    setCachedBondingCurve(tokenId, 'progress', { remainingTokens }, progress);
    
    logger.debug(`[CachedBondingCurve] Calculated and cached progress for ${tokenId}: ${progress}%`);
    return progress;
    
  } catch (error) {
    logger.error(`[CachedBondingCurve] Error in progress calculation for ${tokenId}:`, error);
    throw error;
  }
}

/**
 * Invalidate all cache for a specific token
 * @param {string} tokenId - Token ID to invalidate cache for
 */
export function invalidateTokenCache(tokenId) {
  try {
    invalidateBondingCurveCache(tokenId);
    invalidatePriceCache(tokenId);
    logger.info(`[CachedBondingCurve] Invalidated all cache for token: ${tokenId}`);
  } catch (error) {
    logger.error(`[CachedBondingCurve] Error invalidating cache for ${tokenId}:`, error);
  }
}

/**
 * Batch cache invalidation for multiple tokens
 * @param {string[]} tokenIds - Array of token IDs to invalidate
 */
export function invalidateMultipleTokenCaches(tokenIds) {
  try {
    tokenIds.forEach(tokenId => {
      invalidateTokenCache(tokenId);
    });
    logger.info(`[CachedBondingCurve] Invalidated cache for ${tokenIds.length} tokens`);
  } catch (error) {
    logger.error(`[CachedBondingCurve] Error in batch cache invalidation:`, error);
  }
}

export default {
  getCachedPriceCalculation,
  getCachedTokensForSol,
  getCachedSolForTokens,
  getCachedBondingCurvePercent,
  getCachedBondingCurveProgress,
  invalidateTokenCache,
  invalidateMultipleTokenCaches
}; 