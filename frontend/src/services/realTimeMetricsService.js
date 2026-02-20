import { Connection, PublicKey, LAMPORTS_PER_SOL } from '@solana/web3.js';
import { getBondingCurveData } from './bondingCurveService.js';
import raydiumPriceService from './raydiumPriceService.js';
import apiClient from './apiClient.js';

// Cache for metrics data
const metricsCache = new Map();
const CACHE_DURATION = 10000; // 10 seconds

class RealTimeMetricsService {
  constructor() {
    this.connection = null;
    this.solPrice = 100; // Default fallback price
    this.isInitialized = false;
  }

  async initialize(rpcUrl = null) {
    if (this.isInitialized) return;
    
    try {
      const envRpc = typeof import.meta !== 'undefined' ? (import.meta.env?.VITE_SOLANA_RPC_URL) : null;
    const defaultRpc = (process.env.NEXT_PUBLIC_SOLANA_RPC_URL || 'https://api.devnet.solana.com');
    const resolvedRpc = rpcUrl || envRpc || defaultRpc;
      this.connection = new Connection(resolvedRpc, 'confirmed');
      
      // Use default SOL price - will be updated by centralized store
      this.solPrice = 100;
      
      this.isInitialized = true;
      console.log('✅ RealTimeMetricsService initialized');
    } catch (error) {
      console.error('❌ Failed to initialize RealTimeMetricsService:', error);
    }
  }

  // Update SOL price from centralized store
  updateSolPrice(solPrice) {
    if (solPrice && typeof solPrice === 'number' && solPrice > 0) {
      this.solPrice = solPrice;
    }
  }

  async getTokenMetrics(tokenMintAddress, tokenData = {}) {
    if (!this.isInitialized) {
      await this.initialize();
    }

    const cacheKey = tokenMintAddress;
    const cached = metricsCache.get(cacheKey);
    
    if (cached && Date.now() - cached.timestamp < CACHE_DURATION) {
      return cached.data;
    }

    try {
      const metrics = await this.fetchRealTimeMetrics(tokenMintAddress, tokenData);
      
      metricsCache.set(cacheKey, {
        data: metrics,
        timestamp: Date.now()
      });

      return metrics;
    } catch (error) {
      console.error('Error fetching real-time metrics for', tokenMintAddress, error);
      return this.getFallbackMetrics(tokenData);
    }
  }

  async fetchRealTimeMetrics(tokenMintAddress, tokenData) {
    // Helper: detect placeholder/invalid pubkey (draft tokens) to avoid RPC calls
    const isPlaceholder = (addr) => {
      if (!addr || typeof addr !== 'string') return true;
      return addr.endsWith('fun') || addr.endsWith('FUN');
    };
    const isValidPubkey = (addr) => {
      try { new PublicKey(addr); return true; } catch { return false; }
    };
    const validPubkey = isValidPubkey(tokenMintAddress);
    
    // Get bonding curve data for active tokens
    let bondingCurveData = null;
    if ((tokenData.status === 'active' || !tokenData.status) && validPubkey) {
      try {
        bondingCurveData = await getBondingCurveData(tokenMintAddress, null, this.solPrice);
      } catch (error) {
        console.log('No bonding curve data for', tokenMintAddress);
      }
    }

    // Get Raydium data for graduated tokens
    let raydiumData = null;
    if ((tokenData.status === 'graduated' || tokenData.graduated) && validPubkey) {
      try {
        raydiumData = await raydiumPriceService.getRaydiumMarketInfo(tokenMintAddress);
      } catch (error) {
        console.log('No Raydium data for', tokenMintAddress);
      }
    }

    // If draft or invalid/placeholder address: return computed draft metrics without chain calls
    if ((tokenData.status === 'draft') || (!validPubkey) || isPlaceholder(tokenMintAddress)) {
      const draftMarketCap = await this.calculateRealTimeMarketCap(
        tokenMintAddress,
        { status: 'draft' },
        null,
        null
      );
      return {
        marketCap: draftMarketCap || 0,
        volume: 0,
        txCount: 0,
        holderCount: 0,
        bundlerPercentage: 0,
        lastUpdated: Date.now()
      };
    }

    // Calculate real-time market cap
    const marketCap = await this.calculateRealTimeMarketCap(
      tokenMintAddress,
      tokenData,
      bondingCurveData,
      raydiumData
    );

    // Calculate real-time volume
    const volume = await this.calculateRealTimeVolume(
      tokenMintAddress,
      tokenData,
      bondingCurveData,
      raydiumData
    );

    // Get transaction count
    const txCount = await this.getTransactionCount(tokenMintAddress);

    // Get holder count
    const holderCount = await this.getHolderCount(tokenMintAddress);

    // Get bundler percentage
    const bundlerPercentage = await this.getBundlerPercentage(tokenMintAddress);

    return {
      marketCap,
      volume,
      txCount,
      holderCount,
      bundlerPercentage,
      lastUpdated: Date.now()
    };
  }

  async calculateRealTimeMarketCap(tokenMintAddress, tokenData, bondingCurveData, raydiumData) {
    // For graduated tokens, use Raydium market cap
    if (raydiumData && raydiumData.marketCap > 0) {
      return raydiumData.marketCap;
    }

    // For active tokens on bonding curve
    if (bondingCurveData && bondingCurveData.priceInUSD > 0) {
      const totalSupply = tokenData.totalSupply || 1_000_000_000; // 1B tokens
      const marketCap = bondingCurveData.priceInUSD * (totalSupply / 1_000_000); // Convert to whole tokens
      return marketCap;
    }

    // For draft tokens, compute using the same curve assumptions as live tokens
    if (tokenData.status === 'draft') {
      // Analytic marginal price at x = 0 SOL (matches on-chain initial)
      const A = 32190005730.0;
      const x0 = 0.0;
      let priceInSol = ((30.0 + x0) * (30.0 + x0)) / A; // dx/dy = (30+x)^2 / A
      const priceInUSD = (this.solPrice || 0) * priceInSol;
      const totalSupplyWhole = 1_000_000_000_000_000_000 / 1_000_000; // convert 6dp
      return priceInUSD * totalSupplyWhole;
    }

    // Only return live data, no fallbacks
    return null;
  }

  async calculateRealTimeVolume(tokenMintAddress, tokenData, bondingCurveData, raydiumData) {
    // For graduated tokens, use Raydium volume
    if (raydiumData && raydiumData.volume24h > 0) {
      return raydiumData.volume24h;
    }

    // For active tokens, use bonding curve volume
    if (bondingCurveData && bondingCurveData.volume > 0) {
      return bondingCurveData.volume * this.solPrice; // Convert SOL volume to USD
    }

    // Only return live data, no fallbacks
    return null;
  }

  async getTransactionCount(tokenMintAddress) {
    try {
      const publicKey = new PublicKey(tokenMintAddress);
      
      // Get recent signatures (last 24 hours)
      const signatures = await this.connection.getSignaturesForAddress(
        publicKey,
        { limit: 1000 }
      );

      // Filter for last 24 hours
      const oneDayAgo = Date.now() - (24 * 60 * 60 * 1000);
      const recentTxs = signatures.filter(sig => 
        sig.blockTime && sig.blockTime * 1000 > oneDayAgo
      );

      return recentTxs.length;
    } catch (error) {
      // Don't log errors for invalid addresses to reduce console spam
      if (error.message && (error.message.includes('could not find') || error.message.includes('Invalid param'))) {
        return 0;
      }
      console.error('Error fetching transaction count:', error);
      return 0;
    }
  }

  async getHolderCount(tokenMintAddress) {
    try {
      const publicKey = new PublicKey(tokenMintAddress);
      
      // Get token accounts for this mint
      const tokenAccounts = await this.connection.getTokenAccountsByOwner(
        publicKey,
        { mint: publicKey }
      );

      return tokenAccounts.value.length;
    } catch (error) {
      // Don't log errors for invalid mint addresses to reduce console spam
      if (error.message && error.message.includes('could not find mint')) {
        return 0;
      }
      console.error('Error fetching holder count:', error);
      return 0;
    }
  }

  async getBundlerPercentage(tokenMintAddress) {
    try {
      // For now, return a placeholder value
      // This can be enhanced later with actual bundler detection logic
      return 0;
    } catch (error) {
      console.error('Error fetching bundler percentage:', error);
      return 0;
    }
  }

  getFallbackMetrics(tokenData) {
    return {
      marketCap: null,
      volume: null,
      txCount: null,
      holderCount: null,
      lastUpdated: Date.now()
    };
  }

  clearCache() {
    metricsCache.clear();
  }

  getCacheStats() {
    return {
      size: metricsCache.size,
      entries: Array.from(metricsCache.entries()).map(([key, value]) => ({
        key,
        age: Date.now() - value.timestamp
      }))
    };
  }
}

const realTimeMetricsService = new RealTimeMetricsService();
export default realTimeMetricsService; 