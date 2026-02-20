import apiClient from './apiClient';

/**
 * TrustX Price Service
 * Fetches real-time prices for graduated tokens trading on TrustX DEX
 */
class TrustXPriceService {
  constructor() {
    this.cache = new Map();
    this.cacheDuration = 10000; // 10 seconds cache
  }

  /**
   * Get TrustX price for a graduated token
   * @param {string} tokenAddress - Token mint address
   * @returns {Promise<Object>} Price data
   */
  async getPrice(tokenAddress) {
    const cacheKey = `trustx_${tokenAddress}`;
    const now = Date.now();

    // Check cache first
    if (this.cache.has(cacheKey)) {
      const cached = this.cache.get(cacheKey);
      if (now - cached.timestamp < this.cacheDuration) {
        return cached.data;
      }
    }

    try {
      // Call backend TrustX API for real-time pool data
      const response = await apiClient.get(`/external/trustx/price/${tokenAddress}`);
      
      if (response && response.success && response.data) {
        const priceData = {
          price: response.data.price,
          priceInUSD: response.data.priceInUSD,
          volume24h: response.data.volume24h,
          marketCap: response.data.marketCap,
          priceChange24h: response.data.priceChange24h,
          liquidity: response.data.liquidity,
          poolAddress: response.data.poolAddress,
          timestamp: response.data.timestamp || now,
          source: response.data.source || 'trustx_observations',
          observationPrice: response.data.observationPrice,
          fallbackUsed: response.data.fallbackUsed || false
        };

        // Cache the result
        this.cache.set(cacheKey, {
          data: priceData,
          timestamp: now
        });

        return priceData;
      }

      throw new Error('Failed to fetch TrustX price');
    } catch (error) {
      console.error('Error fetching TrustX price:', error);
      
      // Return fallback data if API fails
      return {
        price: 0,
        priceInUSD: 0,
        volume24h: 0,
        marketCap: 0,
        priceChange24h: 0,
        liquidity: 0,
        timestamp: now,
        error: error.message,
        source: 'trustx_fallback'
      };
    }
  }

  /**
   * Get TrustX market info for a token
   * @param {string} tokenAddress - Token mint address
   * @returns {Promise<Object>} Market data
   */
  async getMarketInfo(tokenAddress) {
    try {
      const response = await apiClient.get(`/external/trustx/market-info/${tokenAddress}`);

      if (response && response.success) {
        return response.data.marketInfo;
      }

      throw new Error('Failed to fetch TrustX market info');
    } catch (error) {
      console.error('Error fetching TrustX market info:', error);
      return null;
    }
  }

  /**
   * Clear cache for a specific token or all tokens
   * @param {string} tokenAddress - Optional token address to clear specific cache
   */
  clearCache(tokenAddress = null) {
    if (tokenAddress) {
      this.cache.delete(`trustx_${tokenAddress}`);
    } else {
      this.cache.clear();
    }
  }

  /**
   * Get cache statistics
   * @returns {Object} Cache stats
   */
  getCacheStats() {
    return {
      size: this.cache.size,
      keys: Array.from(this.cache.keys())
    };
  }
}

// Export singleton instance
const trustxPriceService = new TrustXPriceService();
export default trustxPriceService; 