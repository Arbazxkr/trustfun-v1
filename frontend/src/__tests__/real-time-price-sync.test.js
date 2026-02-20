import { expect } from 'chai';
import sinon from 'sinon';
import realTimePriceSyncService from '../services/real-time-price-sync.js';

/**
 * Real-Time Price Synchronization Service Tests
 * 
 * Tests the comprehensive real-time price synchronization service to ensure
 * frontend and backend price calculations are always synchronized.
 */
describe('Real-Time Price Synchronization Service Tests', () => {
  let sandbox;

  beforeEach(() => {
    sandbox = sinon.createSandbox();
  });

  afterEach(() => {
    sandbox.restore();
    realTimePriceSyncService.cleanup();
  });

  describe('Service Initialization', () => {
    it('should initialize successfully', async () => {
      const initializeStub = sandbox.stub(realTimePriceSyncService, 'initialize').resolves();
      
      await realTimePriceSyncService.initialize();
      
      expect(initializeStub.calledOnce).to.be.true;
      expect(realTimePriceSyncService.isInitialized).to.be.true;
    });

    it('should start real-time sync and validation monitoring', async () => {
      const startRealTimeSyncStub = sandbox.stub(realTimePriceSyncService, 'startRealTimeSync');
      const startValidationMonitoringStub = sandbox.stub(realTimePriceSyncService, 'startValidationMonitoring');
      const performInitialSyncStub = sandbox.stub(realTimePriceSyncService, 'performInitialSync').resolves();
      
      await realTimePriceSyncService.initialize();
      
      expect(startRealTimeSyncStub.calledOnce).to.be.true;
      expect(startValidationMonitoringStub.calledOnce).to.be.true;
      expect(performInitialSyncStub.calledOnce).to.be.true;
    });
  });

  describe('Price Synchronization', () => {
    it('should sync prices with backend successfully', async () => {
      const mockBackendPrices = {
        'price_0': '0.000000028',
        'price_10': '0.000000035',
        'tokensForSol_0': '35714285.714285714',
        'solForTokens_0': '0.000000028'
      };

      const fetchBackendPricesStub = sandbox.stub(realTimePriceSyncService, 'fetchBackendPrices').resolves(mockBackendPrices);
      const validatePriceConsistencyStub = sandbox.stub(realTimePriceSyncService, 'validatePriceConsistency').resolves({
        isConsistent: true,
        differences: []
      });

      await realTimePriceSyncService.syncPrices();

      expect(fetchBackendPricesStub.calledOnce).to.be.true;
      expect(validatePriceConsistencyStub.calledOnce).to.be.true;
      expect(realTimePriceSyncService.syncStats.successfulSyncs).to.equal(1);
    });

    it('should handle sync failures gracefully', async () => {
      const fetchBackendPricesStub = sandbox.stub(realTimePriceSyncService, 'fetchBackendPrices').rejects(new Error('Network error'));

      await realTimePriceSyncService.syncPrices();

      expect(fetchBackendPricesStub.calledOnce).to.be.true;
      expect(realTimePriceSyncService.syncStats.failedSyncs).to.equal(1);
      expect(realTimePriceSyncService.currentState.lastError).to.include('Network error');
    });

    it('should detect price inconsistencies', async () => {
      const mockBackendPrices = {
        'price_0': '0.000000028',
        'price_10': '0.000000035'
      };

      const fetchBackendPricesStub = sandbox.stub(realTimePriceSyncService, 'fetchBackendPrices').resolves(mockBackendPrices);
      const validatePriceConsistencyStub = sandbox.stub(realTimePriceSyncService, 'validatePriceConsistency').resolves({
        isConsistent: false,
        differences: [
          {
            key: 'price_0',
            backend: 0.000000028,
            frontend: 0.000000030,
            difference: '7.14%'
          }
        ]
      });

      await realTimePriceSyncService.syncPrices();

      expect(realTimePriceSyncService.syncStats.failedSyncs).to.equal(1);
      expect(realTimePriceSyncService.currentState.isSynchronized).to.be.false;
    });
  });

  describe('Price Validation', () => {
    it('should validate price consistency correctly', async () => {
      const mockFrontendPrices = {
        'price_0': '0.000000028',
        'price_10': '0.000000035'
      };

      const mockBackendPrices = {
        'price_0': '0.000000028',
        'price_10': '0.000000035'
      };

      const calculateFrontendPricesStub = sandbox.stub(realTimePriceSyncService, 'calculateFrontendPrices').resolves(mockFrontendPrices);
      realTimePriceSyncService.currentState.lastBackendPrice = mockBackendPrices;

      const result = await realTimePriceSyncService.validatePriceConsistency();

      expect(calculateFrontendPricesStub.calledOnce).to.be.true;
      expect(result.isConsistent).to.be.true;
      expect(result.differences).to.have.length(0);
    });

    it('should detect price differences above tolerance', async () => {
      const mockFrontendPrices = {
        'price_0': '0.000000030' // Different from backend
      };

      const mockBackendPrices = {
        'price_0': '0.000000028'
      };

      const calculateFrontendPricesStub = sandbox.stub(realTimePriceSyncService, 'calculateFrontendPrices').resolves(mockFrontendPrices);
      realTimePriceSyncService.currentState.lastBackendPrice = mockBackendPrices;

      const result = await realTimePriceSyncService.validatePriceConsistency();

      expect(result.isConsistent).to.be.false;
      expect(result.differences).to.have.length(1);
      expect(result.differences[0].key).to.equal('price_0');
    });

    it('should handle missing backend prices', async () => {
      const mockFrontendPrices = {
        'price_0': '0.000000028'
      };

      const calculateFrontendPricesStub = sandbox.stub(realTimePriceSyncService, 'calculateFrontendPrices').resolves(mockFrontendPrices);
      realTimePriceSyncService.currentState.lastBackendPrice = null;

      const result = await realTimePriceSyncService.validatePriceConsistency();

      expect(result.isConsistent).to.be.false;
      expect(result.reason).to.include('No backend prices available');
    });
  });

  describe('Auto-Correction', () => {
    it('should auto-correct price inconsistencies', async () => {
      const mockBackendPrices = {
        'price_0': '0.000000028',
        'price_10': '0.000000035'
      };

      const validationResult = {
        isConsistent: false,
        differences: [
          {
            key: 'price_0',
            backend: 0.000000028,
            frontend: 0.000000030,
            difference: '7.14%'
          }
        ]
      };

      realTimePriceSyncService.currentState.lastBackendPrice = mockBackendPrices;
      realTimePriceSyncService.config.enableAutoCorrection = true;

      await realTimePriceSyncService.autoCorrectPrices(validationResult);

      expect(realTimePriceSyncService.syncStats.corrections).to.equal(1);
      expect(realTimePriceSyncService.currentState.correctionHistory).to.have.length(1);
    });

    it('should not auto-correct when disabled', async () => {
      const validationResult = {
        isConsistent: false,
        differences: [
          {
            key: 'price_0',
            backend: 0.000000028,
            frontend: 0.000000030,
            difference: '7.14%'
          }
        ]
      };

      realTimePriceSyncService.config.enableAutoCorrection = false;
      const initialCorrections = realTimePriceSyncService.syncStats.corrections;

      await realTimePriceSyncService.autoCorrectPrices(validationResult);

      expect(realTimePriceSyncService.syncStats.corrections).to.equal(initialCorrections);
    });
  });

  describe('Price Retrieval', () => {
    it('should get synchronized price from cache', () => {
      const mockPrice = '0.000000028';
      const cacheKey = 'price_0';
      
      realTimePriceSyncService.priceCache.set(cacheKey, {
        price: mockPrice,
        timestamp: Date.now(),
        source: 'backend'
      });

      const result = realTimePriceSyncService.getSynchronizedPrice(0);

      expect(result).to.equal(mockPrice);
    });

    it('should return null for expired cache entries', () => {
      const cacheKey = 'price_0';
      
      realTimePriceSyncService.priceCache.set(cacheKey, {
        price: '0.000000028',
        timestamp: Date.now() - 15000, // Expired
        source: 'backend'
      });

      const result = realTimePriceSyncService.getSynchronizedPrice(0);

      expect(result).to.be.null;
    });

    it('should get synchronized tokens for SOL calculation', () => {
      const mockRate = '35714285.714285714';
      const cacheKey = 'tokensForSol_0';
      
      realTimePriceSyncService.priceCache.set(cacheKey, {
        price: mockRate,
        timestamp: Date.now(),
        source: 'backend'
      });

      const result = realTimePriceSyncService.getSynchronizedTokensForSol(1, 0);

      expect(result).to.not.be.null;
      expect(parseFloat(result)).to.be.greaterThan(0);
    });

    it('should get synchronized SOL for tokens calculation', () => {
      const mockRate = '0.000000028';
      const cacheKey = 'solForTokens_0';
      
      realTimePriceSyncService.priceCache.set(cacheKey, {
        price: mockRate,
        timestamp: Date.now(),
        source: 'backend'
      });

      const result = realTimePriceSyncService.getSynchronizedSolForTokens(1000000, 0);

      expect(result).to.not.be.null;
      expect(parseFloat(result)).to.be.greaterThan(0);
    });
  });

  describe('Cache Management', () => {
    it('should clean expired cache entries', () => {
      // Add valid cache entry
      realTimePriceSyncService.priceCache.set('valid_key', {
        price: '0.000000028',
        timestamp: Date.now(),
        source: 'backend'
      });

      // Add expired cache entry
      realTimePriceSyncService.priceCache.set('expired_key', {
        price: '0.000000028',
        timestamp: Date.now() - 15000, // Expired
        source: 'backend'
      });

      const initialSize = realTimePriceSyncService.priceCache.size;

      realTimePriceSyncService.cleanExpiredCache();

      expect(realTimePriceSyncService.priceCache.size).to.be.lessThan(initialSize);
      expect(realTimePriceSyncService.priceCache.has('expired_key')).to.be.false;
      expect(realTimePriceSyncService.priceCache.has('valid_key')).to.be.true;
    });

    it('should clear cache completely', () => {
      realTimePriceSyncService.priceCache.set('test_key', {
        price: '0.000000028',
        timestamp: Date.now(),
        source: 'backend'
      });

      expect(realTimePriceSyncService.priceCache.size).to.be.greaterThan(0);

      realTimePriceSyncService.clearCache();

      expect(realTimePriceSyncService.priceCache.size).to.equal(0);
    });
  });

  describe('Configuration Management', () => {
    it('should update configuration correctly', () => {
      const newConfig = {
        syncIntervalMs: 5000,
        tolerance: 0.002
      };

      const initialConfig = { ...realTimePriceSyncService.config };

      realTimePriceSyncService.updateConfig(newConfig);

      expect(realTimePriceSyncService.config.syncIntervalMs).to.equal(5000);
      expect(realTimePriceSyncService.config.tolerance).to.equal(0.002);
      expect(realTimePriceSyncService.config.validationIntervalMs).to.equal(initialConfig.validationIntervalMs);
    });

    it('should restart intervals when timing config changes', () => {
      const startRealTimeSyncStub = sandbox.stub(realTimePriceSyncService, 'startRealTimeSync');
      const startValidationMonitoringStub = sandbox.stub(realTimePriceSyncService, 'startValidationMonitoring');

      realTimePriceSyncService.updateConfig({ syncIntervalMs: 3000 });

      expect(startRealTimeSyncStub.calledOnce).to.be.true;
      expect(startValidationMonitoringStub.called).to.be.false; // Not called because validation interval didn't change
    });
  });

  describe('Statistics and Monitoring', () => {
    it('should provide accurate sync statistics', () => {
      const stats = realTimePriceSyncService.getSyncStats();

      expect(stats).to.have.property('totalSyncs');
      expect(stats).to.have.property('successfulSyncs');
      expect(stats).to.have.property('failedSyncs');
      expect(stats).to.have.property('corrections');
      expect(stats).to.have.property('cacheSize');
      expect(stats).to.have.property('isSynchronized');
      expect(stats).to.have.property('lastError');
      expect(stats).to.have.property('correctionCount');

      expect(typeof stats.totalSyncs).to.equal('number');
      expect(typeof stats.cacheSize).to.equal('number');
      expect(typeof stats.isSynchronized).to.equal('boolean');
    });

    it('should provide current state information', () => {
      const state = realTimePriceSyncService.getCurrentState();

      expect(state).to.have.property('lastBackendPrice');
      expect(state).to.have.property('lastFrontendPrice');
      expect(state).to.have.property('lastSyncTimestamp');
      expect(state).to.have.property('isSynchronized');
      expect(state).to.have.property('lastError');
      expect(state).to.have.property('correctionHistory');
      expect(state).to.have.property('cacheSize');
      expect(state).to.have.property('config');
    });
  });

  describe('Force Synchronization', () => {
    it('should force price synchronization', async () => {
      const syncPricesStub = sandbox.stub(realTimePriceSyncService, 'syncPrices').resolves();

      await realTimePriceSyncService.forceSync();

      expect(syncPricesStub.calledOnce).to.be.true;
    });

    it('should handle force sync errors', async () => {
      const syncPricesStub = sandbox.stub(realTimePriceSyncService, 'syncPrices').rejects(new Error('Force sync failed'));

      try {
        await realTimePriceSyncService.forceSync();
        expect.fail('Should have thrown an error');
      } catch (error) {
        expect(error.message).to.include('Force sync failed');
        expect(syncPricesStub.calledOnce).to.be.true;
      }
    });
  });

  describe('Service Lifecycle', () => {
    it('should stop service correctly', () => {
      // Mock intervals
      realTimePriceSyncService.syncInterval = setInterval(() => {}, 1000);
      realTimePriceSyncService.validationInterval = setInterval(() => {}, 1000);

      const clearIntervalSpy = sandbox.spy(global, 'clearInterval');

      realTimePriceSyncService.stop();

      expect(clearIntervalSpy.calledTwice).to.be.true;
      expect(realTimePriceSyncService.isInitialized).to.be.false;
      expect(realTimePriceSyncService.syncInterval).to.be.null;
      expect(realTimePriceSyncService.validationInterval).to.be.null;
    });

    it('should cleanup resources completely', () => {
      // Mock intervals and cache
      realTimePriceSyncService.syncInterval = setInterval(() => {}, 1000);
      realTimePriceSyncService.validationInterval = setInterval(() => {}, 1000);
      realTimePriceSyncService.priceCache.set('test', { price: 'test' });

      const clearIntervalSpy = sandbox.spy(global, 'clearInterval');
      const removeAllListenersSpy = sandbox.spy(realTimePriceSyncService, 'removeAllListeners');

      realTimePriceSyncService.cleanup();

      expect(clearIntervalSpy.calledTwice).to.be.true;
      expect(removeAllListenersSpy.calledOnce).to.be.true;
      expect(realTimePriceSyncService.priceCache.size).to.equal(0);
      expect(realTimePriceSyncService.isInitialized).to.be.false;
    });
  });

  describe('Error Handling', () => {
    it('should handle network errors gracefully', async () => {
      const fetchBackendPricesStub = sandbox.stub(realTimePriceSyncService, 'fetchBackendPrices').rejects(new Error('Network timeout'));

      await realTimePriceSyncService.syncPrices();

      expect(realTimePriceSyncService.currentState.lastError).to.include('Network timeout');
      expect(realTimePriceSyncService.syncStats.failedSyncs).to.equal(1);
    });

    it('should handle validation errors gracefully', async () => {
      const calculateFrontendPricesStub = sandbox.stub(realTimePriceSyncService, 'calculateFrontendPrices').rejects(new Error('Calculation error'));

      const result = await realTimePriceSyncService.validatePriceConsistency();

      expect(result.isConsistent).to.be.false;
      expect(result.reason).to.include('Calculation error');
    });

    it('should handle auto-correction errors gracefully', async () => {
      const validationResult = {
        isConsistent: false,
        differences: [
          {
            key: 'price_0',
            backend: 0.000000028,
            frontend: 0.000000030,
            difference: '7.14%'
          }
        ]
      };

      // Mock an error during auto-correction
      sandbox.stub(realTimePriceSyncService, 'updatePriceCache').throws(new Error('Cache error'));

      try {
        await realTimePriceSyncService.autoCorrectPrices(validationResult);
        expect.fail('Should have thrown an error');
      } catch (error) {
        expect(error.message).to.include('Cache error');
      }
    });
  });

  describe('Performance and Scalability', () => {
    it('should handle multiple rapid sync requests', async () => {
      const mockBackendPrices = {
        'price_0': '0.000000028',
        'price_10': '0.000000035'
      };

      const fetchBackendPricesStub = sandbox.stub(realTimePriceSyncService, 'fetchBackendPrices').resolves(mockBackendPrices);
      const validatePriceConsistencyStub = sandbox.stub(realTimePriceSyncService, 'validatePriceConsistency').resolves({
        isConsistent: true,
        differences: []
      });

      // Perform multiple rapid syncs
      const promises = Array.from({ length: 5 }, () => realTimePriceSyncService.syncPrices());
      await Promise.all(promises);

      expect(fetchBackendPricesStub.callCount).to.equal(5);
      expect(validatePriceConsistencyStub.callCount).to.equal(5);
      expect(realTimePriceSyncService.syncStats.totalSyncs).to.equal(5);
    });

    it('should maintain cache performance with large datasets', () => {
      // Add many cache entries
      for (let i = 0; i < 1000; i++) {
        realTimePriceSyncService.priceCache.set(`key_${i}`, {
          price: `0.0000000${i}`,
          timestamp: Date.now(),
          source: 'backend'
        });
      }

      expect(realTimePriceSyncService.priceCache.size).to.equal(1000);

      // Clean expired entries
      const startTime = Date.now();
      realTimePriceSyncService.cleanExpiredCache();
      const endTime = Date.now();

      // Should complete quickly (less than 100ms)
      expect(endTime - startTime).to.be.lessThan(100);
    });
  });
}); 