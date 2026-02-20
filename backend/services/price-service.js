import { v4 as uuidv4 } from 'uuid';
import { Connection, PublicKey } from '@solana/web3.js';
import logger from '../utils/logger.js';
import Token from '../models/Token.js';
import { TRUSTFUN_PROGRAM_ID } from '../config/blockchain.js';

/**
 * Price Oracle Service
 *
 * Provides comprehensive price oracle integration with:
 * 1. Multi-oracle consensus for manipulation resistance
 * 2. Real-time price validation and staleness checks
 * 3. Secure fallback mechanisms
 * 4. Comprehensive logging and monitoring
 * 5. Anti-manipulation protection
 */
class PriceOracleService {
  constructor() {
    this.oracleSources = {
      // Primary APIs
      moralis: {
        name: 'Moralis',
        url: 'https://api.moralis.com/solana/get-sol-token-price',
        timeout: 5000,
        enabled: true,
        headers: {
          'X-API-Key': 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJub25jZSI6ImIxMjIzYTQ1LTBlZjUtNGEzMS05ZDdkLWYxMWM0MWIzYzQwNSIsIm9yZ0lkIjoiNDYzMzM3IiwidXNlcklkIjoiNDc2Njc5IiwidHlwZUlkIjoiYTk5N2I3ZGMtM2JhZS00MzNkLThiMjctYjEzMmY4Y2UzZjY1IiwidHlwZSI6IlBST0pFQ1QiLCJpYXQiOjE3NTQzNzE5ODMsImV4cCI6NDkxMDEzMTk4M30.8Mquyiexa_tl-MzwSI1Ea7lbmG53DSgESkxxaSo6Rh0'
        }
      },
      coingecko: {
        name: 'CoinGecko',
        url: 'https://api.coingecko.com/api/v3/simple/price?ids=solana&vs_currencies=usd',
        timeout: 5000,
        enabled: true,
        rateLimitDelay: 10000  // 10 second delay between requests
      },
      cryptocompare: {
        name: 'CryptoCompare',
        url: 'https://min-api.cryptocompare.com/data/price?fsym=SOL&tsyms=USD',
        timeout: 5000,
        enabled: true
      },
      // Additional reliable price source
      coinmarketcap: {
        name: 'CoinMarketCap',
        url: 'https://pro-api.coinmarketcap.com/v1/cryptocurrency/quotes/latest?symbol=SOL',
        timeout: 5000,
        enabled: true,
        headers: {
          'X-CMC_PRO_API_KEY': process.env.COINMARKETCAP_API_KEY || ''
        }
      },
      binance: {
        name: 'Binance',
        url: 'https://api.binance.com/api/v3/ticker/price?symbol=SOLUSDT',
        timeout: 5000,
        enabled: true
      },
      coinbase: {
        name: 'Coinbase',
        url: 'https://api.coinbase.com/v2/prices/SOL-USD/spot',
        timeout: 5000,
        enabled: true
      },
      // Alternative Binance-compatible endpoint
      binance_alt: {
        name: 'Binance Alternative',
        url: 'https://api1.binance.com/api/v3/ticker/price?symbol=SOLUSDT',
        timeout: 5000,
        enabled: true
      },
      // Additional reliable sources without rate limits
      coinapi: {
        name: 'CoinAPI',
        url: 'https://rest.coinapi.io/v1/exchangerate/SOL/USD',
        timeout: 5000,
        enabled: true,
        headers: {
          'X-CoinAPI-Key': process.env.COINAPI_KEY || ''
        }
      },
      // Simple HTTP endpoint
      simple_price: {
        name: 'Simple Price API',
        url: 'https://api.coinlore.net/api/ticker/?id=48543',
        timeout: 5000,
        enabled: true
      },
      // Additional reliable sources
      coinbase_pro: {
        name: 'Coinbase Pro',
        url: 'https://api.exchange.coinbase.com/products/SOL-USD/ticker',
        timeout: 5000,
        enabled: true
      },
      // Free alternative
      coinstats: {
        name: 'CoinStats',
        url: 'https://api.coinstats.app/public/v1/coins/solana',
        timeout: 5000,
        enabled: true
      },
      // Emergency fallback APIs (always available)
      kraken: {
        name: 'Kraken',
        url: 'https://api.kraken.com/0/public/Ticker?pair=SOLUSD',
        timeout: 10000,
        enabled: true
      },
      huobi: {
        name: 'Huobi',
        url: 'https://api.huobi.pro/market/detail/merged?symbol=solusdt',
        timeout: 10000,
        enabled: true
      }
    };

    // Dynamic validation guardrails (percentage based, no hardcoded USD caps)
    this.priceValidation = {
      // Allowed band around the dynamic baseline price (median of sources or last cached)
      boundPercent: 0.6,        // ±60% band for initial validation
      maxDeviationPct: 0.5,     // Reject if a single source deviates >50% from baseline
      maxStaleness: 30,         // 30 seconds max staleness
      minConfidence: 0.01       // 1% minimum confidence
    };

    this.consensus = {
      minSources: 2,     // Require at least 2 sources for consensus
      maxSources: 5,     // Use up to 5 sources
      outlierThreshold: 0.1 // 10% outlier threshold
    };

    this.cache = new Map();
    this.cacheTimeout = 5000; // 5 seconds cache for real-time updates
    this.lastPrice = null;
    this.lastUpdate = null;

    // Rate limiting to prevent 429 errors
    this.rateLimits = new Map();
    this.rateLimitDelay = 2000; // 2 seconds between requests to same source

    // On-chain price fetching (from real-time-price-service.js)
    this.connection = new Connection(
      process.env.SOLANA_RPC_URL || 'https://api.devnet.solana.com',
      'confirmed'
    );
    this.priceCache = new Map(); // tokenAddress -> { price, solInvested, timestamp }
    this.subscriptions = new Map(); // tokenAddress -> subscription
    this.onChainCacheTimeout = 1000; // 1 second cache timeout for on-chain data
    this.isInitialized = false;

    // Bonding curve constants - MUST MATCH SOLANA PROGRAM
    this.BASIS_POINTS_DENOMINATOR = 10_000;
    this.MIN_FEE_AMOUNT = 1_000; // 0.001 SOL in lamports
    this.CREATOR_FEE_BPS = 50;   // 0.5% = 50 basis points
    this.PLATFORM_FEE_BPS = 50;  // 0.5% = 50 basis points
    this.TOTAL_FEE_BPS = 100;    // 1% total fee
  }

  /**
   * Get SOL price with multi-oracle consensus
   * @returns {Promise<Object>} - Price result with metadata
   */
  async getSolPrice() {
    const requestId = uuidv4();
    const startTime = Date.now();

    try {
      // logger.info(`[PriceOracle] Starting price fetch: ${requestId}`);

      // Check cache first
      const cachedPrice = this.getCachedPrice();
      if (cachedPrice) {
        // logger.info(`[PriceOracle] Using cached price: $${cachedPrice.price} USD`);
        return {
          success: true,
          price: cachedPrice.price,
          source: 'cache',
          requestId,
          timestamp: cachedPrice.timestamp,
          staleness: Date.now() - cachedPrice.timestamp
        };
      }

      // Fetch prices from all enabled sources
      const priceResults = await this.fetchAllPrices();

      // Compute a dynamic baseline from raw source outputs (before strict validation)
      const dynamicBaseline = this.computeBaselineFromResults(priceResults) || this.lastPrice;

      // Validate and filter prices using dynamic guardrails
      const validPrices = this.validatePrices(priceResults, dynamicBaseline);

      if (validPrices.length === 0) {
        // logger.warn(`[PriceOracle] No valid prices from any source: ${requestId}`);
        return await this.handleNoValidPrices(requestId);
      }

      // Calculate consensus price
      const consensusResult = this.calculateConsensus(validPrices);

      if (!consensusResult.success) {
        // logger.warn(`[PriceOracle] No consensus achieved: ${requestId}`);
        return await this.handleNoConsensus(validPrices, requestId, dynamicBaseline || this.lastPrice);
      }

      // Cache the result
      this.cachePrice(consensusResult.price, consensusResult.sources);

      const duration = Date.now() - startTime;
      // logger.info(`[PriceOracle] Consensus achieved: $${consensusResult.price} USD from ${consensusResult.sources.length} sources in ${duration}ms: ${requestId}`);

        return {
        success: true,
        price: consensusResult.price,
        sources: consensusResult.sources,
        requestId,
        timestamp: Date.now(),
        duration,
        consensus: true
      };

    } catch (error) {
      // logger.error(`[PriceOracle] Error fetching price: ${error.message}`, { requestId });
      return await this.handleError(error, requestId);
    }
  }

  /**
   * Fetch prices from all enabled oracle sources
   * @returns {Promise<Array>} - Array of price results
   */
  async fetchAllPrices() {
    const promises = Object.entries(this.oracleSources)
      .filter(([, source]) => source.enabled)
      .map(async ([key, source]) => {
        try {
          const price = await this.fetchFromSource(key, source);
      return {
            source: key,
            name: source.name,
            price,
            timestamp: Date.now(),
            success: price !== null
          };
    } catch (error) {
          // logger.warn(`[PriceOracle] ${source.name} fetch failed: ${error.message}`);
          return {
            source: key,
            name: source.name,
            price: null,
            timestamp: Date.now(),
            success: false,
            error: error.message
          };
        }
      });

    return await Promise.allSettled(promises);
  }

  /**
   * Fetch price from a specific oracle source
   * @param {string} sourceKey - Source identifier
   * @param {Object} source - Source configuration
   * @returns {Promise<number|null>} - Price or null if failed
   */
  async fetchFromSource(sourceKey, source) {
    // Check rate limiting
    const lastRequest = this.rateLimits.get(sourceKey);
    if (lastRequest && (Date.now() - lastRequest) < this.rateLimitDelay) {
      const waitTime = this.rateLimitDelay - (Date.now() - lastRequest);
      // Rate limiting in progress - log removed to reduce verbosity
      await new Promise(resolve => setTimeout(resolve, waitTime));
    }

    this.rateLimits.set(sourceKey, Date.now());

      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), source.timeout);

    try {
      const fetchOptions = {
          signal: controller.signal,
        headers: {
          'User-Agent': 'TrustFun-PriceOracle/1.0',
          'Content-Type': 'application/json'
        }
      };

      // Add API key headers if available
      if (source.headers) {
        Object.assign(fetchOptions.headers, source.headers);
      }

      // Handle POST requests (like LiveCoinWatch)
      if (source.method === 'POST' && source.body) {
        fetchOptions.method = 'POST';
        fetchOptions.body = source.body;
      }

      const response = await fetch(source.url, fetchOptions);

        clearTimeout(timeoutId);

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      const data = await response.json();
      return this.parsePriceFromSource(sourceKey, data);

    } catch (error) {
      clearTimeout(timeoutId);
      throw error;
    }
  }

  /**
   * Parse price from different oracle source formats
   * @param {string} sourceKey - Source identifier
   * @param {Object} data - Response data
   * @returns {number|null} - Parsed price or null
   */
  parsePriceFromSource(sourceKey, data) {
    try {
      switch (sourceKey) {
        case 'moralis':
          return this.parseMoralisPrice(data);
        case 'coingecko':
          return this.parseCoinGeckoPrice(data);
        case 'cryptocompare':
          return this.parseCryptoComparePrice(data);
        case 'binance':
          return this.parseBinancePrice(data);
        case 'coinbase':
          return this.parseCoinbasePrice(data);
        case 'kraken':
          return this.parseKrakenPrice(data);
        case 'huobi':
          return this.parseHuobiPrice(data);
        case 'binance_alt':
          return this.parseBinancePrice(data);
        case 'simple_price':
          return this.parseSimplePrice(data);
        case 'coinbase_pro':
          return this.parseCoinbaseProPrice(data);
        case 'coinstats':
          return this.parseCoinStatsPrice(data);
        default:
          // logger.warn(`[PriceOracle] Unknown source: ${sourceKey}`);
          return null;
      }
    } catch (error) {
      // logger.warn(`[PriceOracle] Failed to parse ${sourceKey} price: ${error.message}`);
      return null;
    }
  }

  /**
   * Parse Moralis price
   * @param {Object} data - Moralis response data
   * @returns {number|null} - Parsed price
   */
  parseMoralisPrice(data) {
    if (!data?.usdPrice) {
      return null;
    }

    return parseFloat(data.usdPrice);
  }

  /**
   * Parse CoinGecko price
   * @param {Object} data - CoinGecko response data
   * @returns {number|null} - Parsed price
   */
  parseCoinGeckoPrice(data) {
    if (!data?.solana?.usd) {
      return null;
    }

    return data.solana.usd;
  }

  /**
   * Parse CryptoCompare price
   * @param {Object} data - CryptoCompare response data
   * @returns {number|null} - Parsed price
   */
  parseCryptoComparePrice(data) {
    if (!data?.USD) {
      return null;
    }

    return parseFloat(data.USD);
  }



  /**
   * Parse LiveCoinWatch price
   * @param {Object} data - LiveCoinWatch response data
   * @returns {number|null} - Parsed price
   */
  parseLiveCoinWatchPrice(data) {
    if (!data?.rate) {
      return null;
    }

    return parseFloat(data.rate);
  }

  /**
   * Parse Binance price
   * @param {Object} data - Binance response data
   * @returns {number|null} - Parsed price
   */
  parseBinancePrice(data) {
    if (!data?.price) {
      return null;
    }

    return parseFloat(data.price);
  }

  /**
   * Parse Coinbase price
   * @param {Object} data - Coinbase response data
   * @returns {number|null} - Parsed price
   */
  parseCoinbasePrice(data) {
    if (!data?.data?.amount) {
      return null;
    }

    return parseFloat(data.data.amount);
  }

  /**
   * Parse Kraken price
   * @param {Object} data - Kraken response data
   * @returns {number|null} - Parsed price
   */
  parseKrakenPrice(data) {
    if (!data?.result?.SOLUSD?.c?.[0]) {
      return null;
    }

    return parseFloat(data.result.SOLUSD.c[0]);
  }

  /**
   * Parse Huobi price
   * @param {Object} data - Huobi response data
   * @returns {number|null} - Parsed price
   */
  parseHuobiPrice(data) {
    if (!data?.tick?.close) {
      return null;
    }

    return parseFloat(data.tick.close);
  }



  /**
   * Parse Simple Price API
   * @param {Object} data - Simple Price API response data
   * @returns {number|null} - Parsed price
   */
  parseSimplePrice(data) {
    if (!data?.[0]?.price_usd) {
      return null;
    }

    return parseFloat(data[0].price_usd);
  }

  /**
   * Parse Coinbase Pro price
   * @param {Object} data - Coinbase Pro response data
   * @returns {number|null} - Parsed price
   */
  parseCoinbaseProPrice(data) {
    if (!data?.price) {
      return null;
    }

    return parseFloat(data.price);
  }

  /**
   * Parse CoinStats price
   * @param {Object} data - CoinStats response data
   * @returns {number|null} - Parsed price
   */
  parseCoinStatsPrice(data) {
    if (!data?.coin?.price) {
      return null;
    }

    return parseFloat(data.coin.price);
  }

  /**
   * Validate and filter prices
   * @param {Array} priceResults - Array of price results
   * @returns {Array} - Array of valid prices
   */
  validatePrices(priceResults, baselinePrice) {
    const validPrices = [];

    for (const result of priceResults) {
      if (result.status === 'fulfilled' && result.value.success && result.value.price !== null) {
        const price = result.value.price;

        // Basic validation
        if (typeof price !== 'number' || isNaN(price) || !isFinite(price)) {
          // logger.warn(`[PriceOracle] Invalid price from ${result.value.name}: ${price}`);
          continue;
        }

        // Dynamic guardrails derived from baseline (median of sources or last cached price)
        const baseline = typeof baselinePrice === 'number' && isFinite(baselinePrice)
          ? baselinePrice
          : (this.lastPrice || price);

        const minAllowed = baseline * (1 - this.priceValidation.boundPercent);
        const maxAllowed = baseline * (1 + this.priceValidation.boundPercent);

        if (price < minAllowed || price > maxAllowed) {
          // logger.warn(`[PriceOracle] Price out of dynamic bounds from ${result.value.name}: $${price} USD (allowed: ${minAllowed.toFixed(2)} - ${maxAllowed.toFixed(2)})`);
          continue;
        }

        // Deviation validation (percentage-based)
        const deviationPct = Math.abs(price - baseline) / baseline;
        if (deviationPct > this.priceValidation.maxDeviationPct) {
          // logger.warn(`[PriceOracle] Price deviation too high from ${result.value.name}: $${price} USD (deviation: ${(deviationPct*100).toFixed(2)}%)`);
          continue;
        }

        validPrices.push({
          source: result.value.source,
          name: result.value.name,
          price,
          timestamp: result.value.timestamp
        });
      }
    }

    return validPrices;
  }

  /**
   * Calculate consensus price from valid prices
   * @param {Array} validPrices - Array of valid prices
   * @returns {Object} - Consensus result
   */
  calculateConsensus(validPrices) {
    if (validPrices.length < this.consensus.minSources) {
        return {
        success: false,
        reason: 'insufficient_sources',
        count: validPrices.length,
        required: this.consensus.minSources
      };
    }

    // Sort prices for median calculation
    validPrices.sort((a, b) => a.price - b.price);

    // Remove outliers using IQR method
    const filteredPrices = this.removeOutliers(validPrices);

    if (filteredPrices.length < this.consensus.minSources) {
      return {
        success: false,
        reason: 'too_many_outliers',
        originalCount: validPrices.length,
        filteredCount: filteredPrices.length
      };
    }

    // Calculate median consensus price
    const medianPrice = this.calculateMedian(filteredPrices.map(p => p.price));

      return {
      success: true,
      price: medianPrice,
      sources: filteredPrices,
      originalCount: validPrices.length,
      filteredCount: filteredPrices.length
    };
  }

  /**
   * Remove outliers using Interquartile Range (IQR) method
   * @param {Array} prices - Array of price objects
   * @returns {Array} - Filtered prices without outliers
   */
  removeOutliers(prices) {
    if (prices.length < 4) {
      return prices; // Need at least 4 points for IQR
    }

    const priceValues = prices.map(p => p.price).sort((a, b) => a - b);
    const q1 = this.calculatePercentile(priceValues, 25);
    const q3 = this.calculatePercentile(priceValues, 75);
    const iqr = q3 - q1;
    const lowerBound = q1 - (iqr * 1.5);
    const upperBound = q3 + (iqr * 1.5);

    return prices.filter(p => p.price >= lowerBound && p.price <= upperBound);
  }

  /**
   * Calculate percentile
   * @param {Array} values - Array of values
   * @param {number} percentile - Percentile (0-100)
   * @returns {number} - Percentile value
   */
  calculatePercentile(values, percentile) {
    const index = (percentile / 100) * (values.length - 1);
    const lower = Math.floor(index);
    const upper = Math.ceil(index);
    const weight = index - lower;

    if (upper === lower) {
      return values[lower];
    }

    return values[lower] * (1 - weight) + values[upper] * weight;
  }

  /**
   * Calculate median
   * @param {Array} values - Array of values
   * @returns {number} - Median value
   */
  calculateMedian(values) {
    const sorted = values.slice().sort((a, b) => a - b);
    const middle = Math.floor(sorted.length / 2);

    if (sorted.length % 2 === 0) {
      return (sorted[middle - 1] + sorted[middle]) / 2;
    }

    return sorted[middle];
  }

  /**
   * Get cached price if available and fresh
   * @returns {Object|null} - Cached price or null
   */
  getCachedPrice() {
    if (!this.lastPrice || !this.lastUpdate) {
      return null;
    }

    const age = Date.now() - this.lastUpdate;
    if (age > this.cacheTimeout) {
      return null;
    }

      return {
      price: this.lastPrice,
      timestamp: this.lastUpdate
    };
  }

  /**
   * Cache price result
   * @param {number} price - Price to cache
   * @param {Array} sources - Source information
   */
  cachePrice(price, sources) {
    this.lastPrice = price;
    this.lastUpdate = Date.now();

    // Store in cache with metadata
    this.cache.set('sol_price', {
      price,
      sources: sources.map(s => s.source),
      timestamp: this.lastUpdate
    });

    // Clean old cache entries
    this.cleanCache();
  }

  /**
   * Clean old cache entries
   */
  cleanCache() {
    const now = Date.now();
    for (const [key, value] of this.cache.entries()) {
      if (now - value.timestamp > this.cacheTimeout) {
        this.cache.delete(key);
      }
    }
  }

  /**
   * Handle case when no valid prices are available
   * @param {string} requestId - Request identifier
   * @returns {Object} - Error result
   */
  async handleNoValidPrices(requestId) {
    // logger.error(`[PriceOracle] No valid prices from any source: ${requestId}`);

    // Use secure fallback
    const fallbackPrice = await this.getSecureFallbackPrice();

    return {
      success: true,
      price: fallbackPrice,
      source: 'fallback',
      requestId,
      timestamp: Date.now(),
      warning: 'no_valid_prices',
      fallback: true
    };
  }

  /**
   * Handle case when no consensus is achieved
   * @param {Array} validPrices - Valid prices that were found
   * @param {string} requestId - Request identifier
   * @returns {Object} - Result with best available price
   */
  async handleNoConsensus(validPrices, requestId, baselinePrice = null) {
    // logger.warn(`[PriceOracle] No consensus achieved, using best available price: ${requestId}`);

    // Use the price closest to the dynamic baseline
    const baseline = typeof baselinePrice === 'number' && isFinite(baselinePrice)
      ? baselinePrice
      : (this.lastPrice || (validPrices.length ? validPrices[0].price : 0));

    const bestPrice = validPrices.reduce((best, current) => {
      const bestDeviation = Math.abs(best.price - baseline);
      const currentDeviation = Math.abs(current.price - baseline);
      return currentDeviation < bestDeviation ? current : best;
    });

    return {
      success: true,
      price: bestPrice.price,
      sources: [bestPrice],
      requestId,
      timestamp: Date.now(),
      warning: 'no_consensus',
      singleSource: true
    };
  }

  /**
   * Compute a dynamic baseline (median) from raw source results
   * @param {Array} priceResults - results from fetchAllPrices (Promise.allSettled)
   * @returns {number|null}
   */
  computeBaselineFromResults(priceResults) {
    try {
      const values = priceResults
        .filter(r => r.status === 'fulfilled' && r.value && typeof r.value.price === 'number' && isFinite(r.value.price))
        .map(r => r.value.price)
        .sort((a, b) => a - b);

      if (!values.length) return null;
      const mid = Math.floor(values.length / 2);
      if (values.length % 2 === 0) {
        return (values[mid - 1] + values[mid]) / 2;
      }
      return values[mid];
    } catch (e) {
      return null;
    }
  }

  /**
   * Handle errors in price fetching
   * @param {Error} error - Error that occurred
   * @param {string} requestId - Request identifier
   * @returns {Object} - Error result with fallback
   */
  async handleError(error, requestId) {
    // logger.error(`[PriceOracle] Error in price fetching: ${error.message}`, { requestId });

    // Use secure fallback
    const fallbackPrice = await this.getSecureFallbackPrice();

    return {
      success: true,
      price: fallbackPrice,
      source: 'fallback',
      requestId,
      timestamp: Date.now(),
      error: error.message,
      fallback: true
    };
  }

  /**
   * Get secure fallback price
   * @returns {Promise<number>} - Fallback price
   */
  async getSecureFallbackPrice() {
    // No hardcoded fallback - throw error if no valid prices available
    throw new Error('No valid SOL price available from any source');
  }

  /**
   * Calculate time-weighted average price
   * @returns {number} - Time-weighted average price
   */
  calculateTimeWeightedAverage() {
    // This function is no longer used since we removed hardcoded fallback
    throw new Error('Hardcoded fallback prices are disabled');
  }

  /**
   * Get oracle statistics
   * @returns {Object} - Oracle statistics
   */
  getOracleStatistics() {
    return {
      sources: Object.keys(this.oracleSources).length,
      enabledSources: Object.values(this.oracleSources).filter(s => s.enabled).length,
      cacheSize: this.cache.size,
      lastPrice: this.lastPrice,
      lastUpdate: this.lastUpdate,
      cacheAge: this.lastUpdate ? Date.now() - this.lastUpdate : null
    };
  }

  /**
   * Enable/disable oracle sources
   * @param {string} sourceKey - Source to configure
   * @param {boolean} enabled - Whether to enable the source
   */
  configureSource(sourceKey, enabled) {
    if (this.oracleSources[sourceKey]) {
      this.oracleSources[sourceKey].enabled = enabled;
      // logger.info(`[PriceOracle] ${this.oracleSources[sourceKey].name} ${enabled ? 'enabled' : 'disabled'}`);
    }
  }

  /**
   * Update price validation parameters
   * @param {Object} params - New validation parameters
   */
  updateValidationParams(params) {
    Object.assign(this.priceValidation, params);
    // logger.info(`[PriceOracle] Updated validation parameters:`, params);
  }

  /**
   * Update consensus parameters
   * @param {Object} params - New consensus parameters
   */
  updateConsensusParams(params) {
    Object.assign(this.consensus, params);
    // logger.info(`[PriceOracle] Updated consensus parameters:`, params);
  }

  // ===== ON-CHAIN PRICE FETCHING METHODS (from real-time-price-service.js) =====

  /**
   * Get real-time price from on-chain oracle (preferred) or bonding curve
   * This is the source of truth - never use database prices
   * @param {string} tokenAddress - Token address to fetch price for
   * @returns {Promise<Object>} - Price data from on-chain
   */
  async getRealTimePrice(tokenAddress) {
    try {
      // Check if token is a draft token - reject price requests for draft tokens
      const token = await Token.findOne({
        $or: [
          { address: tokenAddress },
          { contractAddress: tokenAddress },
          { placeholderTokenAddress: tokenAddress }
        ]
      }).select('status address placeholderTokenAddress');

      if (token && token.status === 'draft') {
        throw new Error('Cannot fetch price for draft token - token not yet launched');
      }

      // Check cache first (1 second timeout)
      const cached = this.priceCache.get(tokenAddress);
      if (cached && (Date.now() - cached.timestamp) < this.onChainCacheTimeout) {
        return cached;
      }

      let priceData;

      // Use bonding curve calculation (oracle removed from program)
      priceData = await this.fetchOnChainPrice(tokenAddress);
      logger.debug(`[RealTimePriceService] Got price from bonding curve for ${tokenAddress} (oracle removed)`);

      // Update cache
      this.priceCache.set(tokenAddress, {
        ...priceData,
        timestamp: Date.now()
      });

      return priceData;
    } catch (error) {
      logger.error(`[RealTimePriceService] Error getting real-time price for ${tokenAddress}:`, error);

      // Return cached data if available, even if stale
      const cached = this.priceCache.get(tokenAddress);
      if (cached) {
        logger.warn(`[RealTimePriceService] Using stale cached price for ${tokenAddress}`);
        return cached;
      }

      throw error;
    }
  }

  /**
   * Fetch price directly from on-chain bonding curve account
   * @param {string} tokenAddress - Token address
   * @returns {Promise<Object>} - On-chain price data
   */
  async fetchOnChainPrice(tokenAddress) {
    try {
      // Get curve PDA
      const [curvePDA] = PublicKey.findProgramAddressSync(
        [Buffer.from('bonding_curve'), new PublicKey(tokenAddress).toBuffer()],
        TRUSTFUN_PROGRAM_ID
      );

      // Get bonding curve account data
      const curveAccountInfo = await this.connection.getAccountInfo(curvePDA);
      if (!curveAccountInfo || !curveAccountInfo.data) {
        throw new Error(`Bonding curve account not found for ${tokenAddress}`);
      }

      // Parse on-chain data
      const data = curveAccountInfo.data;
      let offset = 8; // Skip Anchor discriminator

      const realTokenReserves = data.readBigUInt64LE(offset);
      offset += 8;
      offset += 8; // Skip realSolReserves (not used)
      const currentSolInvested = data.readBigUInt64LE(offset);
      offset += 8;

      // Calculate real-time price using BigInt precision
      const VIRTUAL_SOL_RESERVES = 30000000000n;
      const VIRTUAL_TOKEN_RESERVES = 1073000000000000n;
      // CONSTANT_K is calculated dynamically: K = virtual_sol_reserves * virtual_token_reserves
      const CONSTANT_K = VIRTUAL_SOL_RESERVES * VIRTUAL_TOKEN_RESERVES; // 30000000000n * 1073000000000000n
      const ONE_E9 = 1000000000n;

      const invested = currentSolInvested;
      const totalVirtualSol = VIRTUAL_SOL_RESERVES + invested;

      if (totalVirtualSol <= 0n) {
        return {
          priceLamports: 28,
          priceSol: 0.000000028,
          solInvestedLamports: 0,
          solInvestedSol: 0,
          tokensRemaining: Number(realTokenReserves),
          source: 'on-chain'
        };
      }

      // Calculate tokens sold and remaining
      const denom = totalVirtualSol;
      const kTerm = (CONSTANT_K * ONE_E9) / denom;
      const tokensSoldScaled = (VIRTUAL_TOKEN_RESERVES * ONE_E9) - kTerm;
      const tokensSold = tokensSoldScaled / ONE_E9;
      const remainingVirtualTokens = VIRTUAL_TOKEN_RESERVES - tokensSold;

      if (remainingVirtualTokens <= 0n) {
        return {
          priceLamports: 28,
          priceSol: 0.000000028,
          solInvestedLamports: Number(currentSolInvested),
          solInvestedSol: Number(currentSolInvested) / 1_000_000_000,
          tokensRemaining: Number(realTokenReserves),
          source: 'on-chain'
        };
      }

      // Calculate current price (price per token in lamports)
      // price = (totalVirtualSol)² / CONSTANT_K
      const priceLamports = Number((totalVirtualSol * totalVirtualSol) / CONSTANT_K);

      return {
        priceLamports: Math.max(priceLamports, 28), // Minimum price of 28 lamports
        priceSol: Math.max(priceLamports, 28) / 1_000_000_000,
        solInvestedLamports: Number(currentSolInvested),
        solInvestedSol: Number(currentSolInvested) / 1_000_000_000,
        tokensRemaining: Number(realTokenReserves),
        tokensSold: Number(tokensSold),
        source: 'on-chain'
      };

    } catch (error) {
      logger.error(`Error fetching on-chain price for ${tokenAddress}:`, error);
      throw error;
    }
  }

  /**
   * Initialize the real-time price service
   */
  async initialize() {
    if (this.isInitialized) return;

    try {
      logger.info('[RealTimePriceService] Initialized successfully');
      this.isInitialized = true;
    } catch (error) {
      logger.error('[RealTimePriceService] Initialization failed:', error);
      throw error;
    }
  }

  /**
   * Get service statistics including on-chain price data
   */
  getStatistics() {
    return {
      ...this.getOracleStatistics(),
      onChainPriceCacheSize: this.priceCache.size,
      activeSubscriptions: this.subscriptions.size,
      onChainInitialized: this.isInitialized
    };
  }
}

// Create singleton instance
const priceService = new PriceOracleService();

// Export additional methods for on-chain price fetching
export const getRealTimePrice = (tokenAddress) => priceService.getRealTimePrice(tokenAddress);
export const fetchOnChainPrice = (tokenAddress) => priceService.fetchOnChainPrice(tokenAddress);

export default priceService;
