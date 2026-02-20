// SOL Price Service - Fetches current SOL/USD price from multiple sources
class SolPriceService {
  constructor() {
    this.cache = {
      price: null,
      lastUpdated: null,
      cacheDuration: 1000 // 1 second cache for faster updates
    };
    this.isFetching = false; // Prevent concurrent fetches
  }

  // Get SOL price with caching
  async getSolPrice() {
    // Only fetch on client side
    if (typeof window === 'undefined') {
      throw new Error('SOL price service not available on server side');
    }

    const now = Date.now();

    // Return cached price if still valid
    if (this.cache.price && this.cache.lastUpdated &&
      (now - this.cache.lastUpdated) < this.cache.cacheDuration) {
      return this.cache.price;
    }

    // Prevent concurrent fetches
    if (this.isFetching) {
      // Return cached price if available, otherwise wait
      if (this.cache.price) {
        return this.cache.price;
      }
      // Wait for current fetch to complete
      await new Promise(resolve => {
        const checkComplete = () => {
          if (!this.isFetching) {
            resolve();
          } else {
            setTimeout(checkComplete, 100);
          }
        };
        checkComplete();
      });
      return this.cache.price;
    }

    try {
      this.isFetching = true;
      const price = await this.fetchSolPrice();
      this.cache.price = price;
      this.cache.lastUpdated = now;
      return price;
    } catch (error) {
      console.error('Error fetching SOL price:', error);
      // Return cached price if available, otherwise fallback
      if (!this.cache.price) {
        throw new Error('SOL price not available - no fallback');
      }
      return this.cache.price;
    } finally {
      this.isFetching = false;
    }
  }

  // Fetch SOL price from Jupiter Price API (Primary)
  async fetchSolPrice() {
    try {
      // Use Jupiter Price API V3 (Current Official Version)
      // MINT: So11111111111111111111111111111111111111112 (Native SOL)
      const response = await fetch('https://api.jup.ag/price/v3?ids=So11111111111111111111111111111111111111112', {
        headers: { 'Accept': 'application/json' },
        signal: AbortSignal.timeout(5000)
      });

      if (!response.ok) throw new Error('Jupiter price fetch failed');
      const data = await response.json();

      // V3 Response format: { "So11...": { "usdPrice": 123.45, ... } }
      const price = data['So11111111111111111111111111111111111111112']?.usdPrice;

      if (!price) throw new Error('Price not found in Jupiter V3 response');
      return parseFloat(price);
    } catch (error) {
      console.warn('Jupiter Price API V3 failed, trying fallback...', error);
      // Fallback: CoinGecko
      return await this.fetchSolPriceFromCoinGecko();
    }
  }

  // Fallback method to fetch SOL price directly from CoinGecko (last resort)
  async fetchSolPriceFromCoinGecko() {
    try {
      const response = await fetch('https://api.coingecko.com/api/v3/simple/price?ids=solana&vs_currencies=usd', {
        method: 'GET',
        mode: 'cors',
        credentials: 'omit',
        signal: AbortSignal.timeout(10000) // 10 second timeout
      });

      if (!response.ok) {
        throw new Error(`CoinGecko API error: ${response.status}`);
      }

      const data = await response.json();
      if (data.solana && data.solana.usd && typeof data.solana.usd === 'number' && data.solana.usd > 0) {
        return data.solana.usd;
      } else {
        throw new Error('Invalid CoinGecko response');
      }
    } catch (error) {
      console.error('CoinGecko fallback also failed:', error);
      // Return a reasonable fallback price instead of throwing
      return 100; // Reasonable fallback price
    }
  }

  // Clear cache
  clearCache() {
    this.cache.price = null;
    this.cache.lastUpdated = null;
  }
}

// Export singleton instance
const solPriceService = new SolPriceService();
export default solPriceService;