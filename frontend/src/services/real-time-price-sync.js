import { EventEmitter } from 'events';
import BN from 'bn.js';
import apiClient from './apiClient.js';
import memoryManager from '../utils/memoryManager.js';

/**
 * Real-Time Price Synchronization Service
 * 
 * Ensures frontend and backend price calculations are always synchronized
 * with real-time validation, automatic correction, and comprehensive monitoring.
 */
class RealTimePriceSyncService extends EventEmitter {
  constructor(config = {}) {
    super();
    
    this.isInitialized = false;
    this.syncInterval = null;
    this.validationInterval = null;
    this.priceCache = new Map();
    this.syncStats = {
      totalSyncs: 0,
      successfulSyncs: 0,
      failedSyncs: 0,
      corrections: 0,
      lastSync: null,
      lastValidation: null
    };
    
    // Configuration
    this.config = {
      syncIntervalMs: 2000, // Sync every 2 seconds
      validationIntervalMs: 5000, // Validate every 5 seconds
      cacheTimeoutMs: 10000, // Cache timeout
      maxRetries: 3,
      retryDelayMs: 1000,
      tolerance: 0.001, // 0.1% tolerance for price differences
      enableAutoCorrection: true,
      enableRealTimeValidation: true,
      ...config
    };
    
    // Current state
    this.currentState = {
      lastBackendPrice: null,
      lastFrontendPrice: null,
      lastSyncTimestamp: null,
      isSynchronized: true,
      lastError: null,
      correctionHistory: []
    };

    // Register cache with memory manager
    this.memoryManagerRefs = {
      timerIds: [],
      cacheId: null
    };
    this.memoryManagerRefs.cacheId = memoryManager.registerCache(this.priceCache, 'price-sync-cache');
  }

  /**
   * Initialize the price synchronization service
   */
  async initialize() {
    if (this.isInitialized) {
      return;
    }

    try {
      console.log('🔄 Initializing Real-Time Price Synchronization Service...');
      
      // Start real-time synchronization
      this.startRealTimeSync();
      
      // Start validation monitoring
      this.startValidationMonitoring();
      
      // Perform initial sync
      await this.performInitialSync();
      
      this.isInitialized = true;
      console.log('✅ Real-Time Price Synchronization Service initialized');
      
      this.emit('initialized');
      
    } catch (error) {
      console.error('❌ Failed to initialize price synchronization service:', error);
      throw error;
    }
  }

  /**
   * Start real-time price synchronization
   */
  startRealTimeSync() {
    if (this.syncInterval) {
      clearInterval(this.syncInterval);
    }

    this.syncInterval = setInterval(async () => {
      try {
        await this.syncPrices();
      } catch (error) {
        console.error('❌ Price sync error:', error);
        this.emit('syncError', error);
      }
    }, this.config.syncIntervalMs);

    // Register timer with memory manager
    const timerId = memoryManager.registerTimer(this.syncInterval, 'price-sync');
    this.memoryManagerRefs.timerIds.push(timerId);

    console.log(`🔄 Real-time price sync started (${this.config.syncIntervalMs}ms interval)`);
  }

  /**
   * Start validation monitoring
   */
  startValidationMonitoring() {
    if (this.validationInterval) {
      clearInterval(this.validationInterval);
    }

    this.validationInterval = setInterval(async () => {
      try {
        await this.validatePriceConsistency();
      } catch (error) {
        console.error('❌ Price validation error:', error);
        this.emit('validationError', error);
      }
    }, this.config.validationIntervalMs);

    // Register timer with memory manager
    const timerId = memoryManager.registerTimer(this.validationInterval, 'price-validation');
    this.memoryManagerRefs.timerIds.push(timerId);

    console.log(`🔍 Price validation monitoring started (${this.config.validationIntervalMs}ms interval)`);
  }

  /**
   * Perform initial price synchronization
   */
  async performInitialSync() {
    console.log('🔄 Performing initial price synchronization...');
    
    try {
      // Fetch current prices from backend
      const backendPrices = await this.fetchBackendPrices();
      
      // Update cache with backend prices
      this.updatePriceCache(backendPrices);
      
      // Validate consistency
      await this.validatePriceConsistency();
      
      console.log('✅ Initial price synchronization completed');
      
    } catch (error) {
      console.error('❌ Initial price sync failed:', error);
      throw error;
    }
  }

  /**
   * Sync prices with backend
   */
  async syncPrices() {
    try {
      this.syncStats.totalSyncs++;
      
      // Fetch latest prices from backend
      const backendPrices = await this.fetchBackendPrices();
      
      // Update current state
      this.currentState.lastBackendPrice = backendPrices;
      this.currentState.lastSyncTimestamp = Date.now();
      
      // Update cache
      this.updatePriceCache(backendPrices);
      
      // Validate consistency
      const validationResult = await this.validatePriceConsistency();
      
      if (validationResult.isConsistent) {
        this.syncStats.successfulSyncs++;
        this.currentState.isSynchronized = true;
        this.currentState.lastError = null;
        
        this.emit('priceSynced', {
          backendPrices,
          timestamp: Date.now(),
          isConsistent: true
        });
        
      } else {
        this.syncStats.failedSyncs++;
        this.currentState.isSynchronized = false;
        this.currentState.lastError = validationResult.difference;
        
        // Auto-correct if enabled
        if (this.config.enableAutoCorrection) {
          await this.autoCorrectPrices(validationResult);
        }
        
        this.emit('priceInconsistent', {
          backendPrices,
          frontendPrices: this.currentState.lastFrontendPrice,
          difference: validationResult.difference,
          timestamp: Date.now()
        });
      }
      
    } catch (error) {
      this.syncStats.failedSyncs++;
      this.currentState.lastError = error.message;
      
      console.error('❌ Price sync failed:', error);
      this.emit('syncError', error);
    }
  }

  /**
   * Fetch prices from backend API
   */
  async fetchBackendPrices() {
    try {
      const response = await apiClient.get('/price-calculation/all', {
        timeout: 5000
      });
      
      if (response.data && response.data.success) {
        return response.data.prices;
      }
      
      throw new Error('Backend price fetch failed');
      
    } catch (error) {
      console.error('❌ Backend price fetch error:', error);
      throw error;
    }
  }

  /**
   * Update price cache with new data
   */
  updatePriceCache(prices) {
    const timestamp = Date.now();
    
    for (const [key, price] of Object.entries(prices)) {
      this.priceCache.set(key, {
        price,
        timestamp,
        source: 'backend'
      });
    }
    
    // Clean expired cache entries
    this.cleanExpiredCache();
  }

  /**
   * Clean expired cache entries
   */
  cleanExpiredCache() {
    const now = Date.now();
    
    for (const [key, entry] of this.priceCache.entries()) {
      if (now - entry.timestamp > this.config.cacheTimeoutMs) {
        this.priceCache.delete(key);
      }
    }
  }

  /**
   * Validate price consistency between frontend and backend
   */
  async validatePriceConsistency() {
    try {
      this.syncStats.lastValidation = Date.now();
      
      // Get current frontend prices
      const frontendPrices = await this.calculateFrontendPrices();
      this.currentState.lastFrontendPrice = frontendPrices;
      
      // Get current backend prices
      const backendPrices = this.currentState.lastBackendPrice;
      
      if (!backendPrices) {
        return {
          isConsistent: false,
          reason: 'No backend prices available',
          difference: null
        };
      }
      
      // Compare prices
      const comparison = this.comparePrices(frontendPrices, backendPrices);
      
      if (comparison.isConsistent) {
        this.emit('pricesConsistent', {
          frontendPrices,
          backendPrices,
          timestamp: Date.now()
        });
      } else {
        this.emit('pricesInconsistent', {
          frontendPrices,
          backendPrices,
          differences: comparison.differences,
          timestamp: Date.now()
        });
      }
      
      return comparison;
      
    } catch (error) {
      console.error('❌ Price validation error:', error);
      return {
        isConsistent: false,
        reason: error.message,
        difference: null
      };
    }
  }

  /**
   * Calculate current frontend prices
   */
  async calculateFrontendPrices() {
    try {
      // Import the price calculation service
      const { calculatePrice, calculateTokensForSol, calculateSolForTokens } = await import('./priceCalculationService.js');
      
      // Calculate prices for different SOL invested amounts
      const testAmounts = [0, 10, 50, 100, 500];
      const prices = {};
      
      for (const solInvested of testAmounts) {
        const price = await calculatePrice(solInvested, false); // Use frontend calculation
        const tokensForSol = await calculateTokensForSol(1, solInvested, false);
        const solForTokens = await calculateSolForTokens(1000000, solInvested, false);
        
        prices[`price_${solInvested}`] = price.toString();
        prices[`tokensForSol_${solInvested}`] = tokensForSol.toString();
        prices[`solForTokens_${solInvested}`] = solForTokens.toString();
      }
      
      return prices;
      
    } catch (error) {
      console.error('❌ Frontend price calculation error:', error);
      throw error;
    }
  }

  /**
   * Compare frontend and backend prices
   */
  comparePrices(frontendPrices, backendPrices) {
    const differences = [];
    let isConsistent = true;
    
    for (const [key, frontendPrice] of Object.entries(frontendPrices)) {
      const backendPrice = backendPrices[key];
      
      if (backendPrice === undefined) {
        differences.push({
          key,
          frontend: frontendPrice,
          backend: 'undefined',
          difference: 'Missing backend price'
        });
        isConsistent = false;
        continue;
      }
      
      // Convert to numbers for comparison
      const frontendNum = parseFloat(frontendPrice);
      const backendNum = parseFloat(backendPrice);
      
      if (isNaN(frontendNum) || isNaN(backendNum)) {
        differences.push({
          key,
          frontend: frontendPrice,
          backend: backendPrice,
          difference: 'Invalid number format'
        });
        isConsistent = false;
        continue;
      }
      
      // Calculate percentage difference
      const difference = Math.abs(frontendNum - backendNum);
      const percentageDiff = (difference / Math.max(frontendNum, backendNum)) * 100;
      
      if (percentageDiff > this.config.tolerance * 100) {
        differences.push({
          key,
          frontend: frontendNum,
          backend: backendNum,
          difference: percentageDiff.toFixed(4) + '%'
        });
        isConsistent = false;
      }
    }
    
    return {
      isConsistent,
      differences,
      tolerance: this.config.tolerance * 100
    };
  }

  /**
   * Auto-correct prices when inconsistencies are detected
   */
  async autoCorrectPrices(validationResult) {
    try {
      console.log('🔧 Auto-correcting price inconsistencies...');
      
      const corrections = [];
      
      for (const diff of validationResult.differences) {
        // Use backend price as the source of truth
        const correctedPrice = this.currentState.lastBackendPrice[diff.key];
        
        // Update cache with corrected price
        this.priceCache.set(diff.key, {
          price: correctedPrice,
          timestamp: Date.now(),
          source: 'backend_corrected'
        });
        
        corrections.push({
          key: diff.key,
          oldPrice: diff.frontend,
          newPrice: correctedPrice,
          difference: diff.difference,
          timestamp: Date.now()
        });
      }
      
      // Update correction history
      this.currentState.correctionHistory.push({
        timestamp: Date.now(),
        corrections,
        validationResult
      });
      
      // Limit correction history size
      if (this.currentState.correctionHistory.length > 100) {
        this.currentState.correctionHistory = this.currentState.correctionHistory.slice(-50);
      }
      
      this.syncStats.corrections += corrections.length;
      
      console.log(`✅ Auto-corrected ${corrections.length} price inconsistencies`);
      
      this.emit('pricesCorrected', {
        corrections,
        timestamp: Date.now()
      });
      
    } catch (error) {
      console.error('❌ Auto-correction failed:', error);
      this.emit('correctionError', error);
    }
  }

  /**
   * Get current synchronized price
   */
  getSynchronizedPrice(solInvested = 0) {
    const cacheKey = `price_${solInvested}`;
    const cached = this.priceCache.get(cacheKey);
    
    if (cached && Date.now() - cached.timestamp < this.config.cacheTimeoutMs) {
      return cached.price;
    }
    
    // Fallback to frontend calculation
    return null;
  }

  /**
   * Get current synchronized tokens for SOL calculation
   */
  getSynchronizedTokensForSol(solAmount, currentSolInvested = 0) {
    const cacheKey = `tokensForSol_${currentSolInvested}`;
    const cached = this.priceCache.get(cacheKey);
    
    if (cached && Date.now() - cached.timestamp < this.config.cacheTimeoutMs) {
      // Calculate tokens based on cached rate
      const rate = parseFloat(cached.price);
      return (solAmount * rate).toString();
    }
    
    return null;
  }

  /**
   * Get current synchronized SOL for tokens calculation
   */
  getSynchronizedSolForTokens(tokenAmount, currentSolInvested = 0) {
    const cacheKey = `solForTokens_${currentSolInvested}`;
    const cached = this.priceCache.get(cacheKey);
    
    if (cached && Date.now() - cached.timestamp < this.config.cacheTimeoutMs) {
      // Calculate SOL based on cached rate
      const rate = parseFloat(cached.price);
      return (tokenAmount / rate).toString();
    }
    
    return null;
  }

  /**
   * Force price synchronization
   */
  async forceSync() {
    console.log('🔄 Forcing price synchronization...');
    
    try {
      await this.syncPrices();
      console.log('✅ Force sync completed');
      
      this.emit('forceSyncCompleted');
      
    } catch (error) {
      console.error('❌ Force sync failed:', error);
      this.emit('forceSyncError', error);
      throw error;
    }
  }

  /**
   * Get synchronization statistics
   */
  getSyncStats() {
    return {
      ...this.syncStats,
      cacheSize: this.priceCache.size,
      isSynchronized: this.currentState.isSynchronized,
      lastError: this.currentState.lastError,
      correctionCount: this.currentState.correctionHistory.length
    };
  }

  /**
   * Get current state
   */
  getCurrentState() {
    return {
      ...this.currentState,
      cacheSize: this.priceCache.size,
      config: this.config
    };
  }

  /**
   * Update configuration
   */
  updateConfig(newConfig) {
    this.config = {
      ...this.config,
      ...newConfig
    };
    
    // Restart intervals if timing changed
    if (newConfig.syncIntervalMs) {
      this.startRealTimeSync();
    }
    
    if (newConfig.validationIntervalMs) {
      this.startValidationMonitoring();
    }
    
    console.log('⚙️ Price sync configuration updated:', newConfig);
    this.emit('configUpdated', this.config);
  }

  /**
   * Clear price cache
   */
  clearCache() {
    this.priceCache.clear();
    console.log('🗑️ Price cache cleared');
    this.emit('cacheCleared');
  }

  /**
   * Stop the service
   */
  stop() {
    if (this.syncInterval) {
      clearInterval(this.syncInterval);
      this.syncInterval = null;
    }
    
    if (this.validationInterval) {
      clearInterval(this.validationInterval);
      this.validationInterval = null;
    }
    
    this.isInitialized = false;
    console.log('🛑 Real-Time Price Synchronization Service stopped');
    this.emit('stopped');
  }

  /**
   * Cleanup resources
   */
  cleanup() {
    this.stop();
    this.priceCache.clear();
    this.removeAllListeners();
    
    // Unregister cache from memory manager
    if (this.memoryManagerRefs.cacheId) {
      memoryManager.unregisterCache(this.memoryManagerRefs.cacheId);
      this.memoryManagerRefs.cacheId = null;
    }
    
    // Unregister timers from memory manager
    this.memoryManagerRefs.timerIds.forEach(timerId => {
      memoryManager.unregisterTimer(timerId);
    });
    this.memoryManagerRefs.timerIds = [];
    
    console.log('🧹 Real-Time Price Synchronization Service cleaned up');
  }
}

// Create singleton instance
const realTimePriceSyncService = new RealTimePriceSyncService();

export default realTimePriceSyncService; 