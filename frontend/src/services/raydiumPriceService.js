import apiClient from './apiClient';

/**
 * Raydium Price Service
 * Fetches real-time prices for graduated tokens trading on Raydium DEX
 */
class RaydiumPriceService {
  constructor() {
    this.cache = new Map();
    this.cacheDuration = 10000; // 10 seconds cache
  }

  /**
   * Get Raydium price for a graduated token
   * @param {string} tokenAddress - Token mint address
   * @returns {Promise<Object>} Price data
   */
  async getRaydiumPrice(tokenAddress) {
    const cacheKey = `raydium_${tokenAddress}`;
    const now = Date.now();

    // Check cache first
    if (this.cache.has(cacheKey)) {
      const cached = this.cache.get(cacheKey);
      if (now - cached.timestamp < this.cacheDuration) {
        return cached.data;
      }
    }

    try {
      // Call backend Raydium API
      const response = await apiClient.get(`/raydium/price/${tokenAddress}`);
      
      if (response && response.success) {
        const priceData = {
          price: response.data.price,
          priceInUSD: response.data.priceInUSD,
          volume24h: response.data.volume24h,
          marketCap: response.data.marketCap,
          priceChange24h: response.data.priceChange24h,
          liquidity: response.data.liquidity,
          timestamp: now
        };

        // Cache the result
        this.cache.set(cacheKey, {
          data: priceData,
          timestamp: now
        });

        return priceData;
      }

      throw new Error('Failed to fetch Raydium price');
    } catch (error) {
      console.error('Error fetching Raydium price:', error);
      
      // Return fallback data if API fails
      return {
        price: 0,
        priceInUSD: 0,
        volume24h: 0,
        marketCap: 0,
        priceChange24h: 0,
        liquidity: 0,
        timestamp: now,
        error: error.message
      };
    }
  }

  /**
   * Get Raydium market info for a token
   * @param {string} tokenAddress - Token mint address
   * @returns {Promise<Object>} Market data
   */
  async getRaydiumMarketInfo(tokenAddress) {
    try {
      const response = await apiClient.get(`/raydium/market-info/${tokenAddress}`);
      
      if (response && response.success) {
        return response.data.marketInfo;
      }

      throw new Error('Failed to fetch Raydium market info');
    } catch (error) {
      console.error('Error fetching Raydium market info:', error);
      return null;
    }
  }

  /**
   * Clear cache for a specific token or all tokens
   * @param {string} tokenAddress - Optional token address to clear specific cache
   */
  clearCache(tokenAddress = null) {
    if (tokenAddress) {
      this.cache.delete(`raydium_${tokenAddress}`);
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
const raydiumPriceService = new RaydiumPriceService();
export default raydiumPriceService; 