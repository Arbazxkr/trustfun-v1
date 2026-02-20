import { expect } from 'chai';
import sinon from 'sinon';
import stateSynchronizationService from '../services/state-synchronization-service';

/**
 * State Synchronization Service Tests
 * 
 * Tests the comprehensive state synchronization service to ensure proper
 * optimistic updates, rollback mechanisms, and race condition protection.
 */
describe('State Synchronization Service Tests', () => {
  let sandbox;

  beforeEach(() => {
    sandbox = sinon.createSandbox();
    stateSynchronizationService.initialize();
  });

  afterEach(() => {
    sandbox.restore();
    stateSynchronizationService.cleanup();
  });

  describe('Service Initialization', () => {
    it('should initialize successfully', () => {
      expect(stateSynchronizationService.isInitialized).to.be.true;
    });

    it('should setup conflict resolvers', () => {
      expect(stateSynchronizationService.conflictResolvers.size).to.be.greaterThan(0);
      expect(stateSynchronizationService.conflictResolvers.has('wallet_connect')).to.be.true;
      expect(stateSynchronizationService.conflictResolvers.has('token_buy')).to.be.true;
      expect(stateSynchronizationService.conflictResolvers.has('settings_update')).to.be.true;
    });

    it('should start background sync processes', () => {
      expect(stateSynchronizationService.syncIntervals.size).to.be.greaterThan(0);
    });
  });

  describe('Optimistic Updates', () => {
    it('should apply optimistic update immediately', async () => {
      const operationType = 'wallet_connect';
      const operationData = { address: 'test123', chain: 'solana' };
      
      const optimisticUpdate = sandbox.stub().resolves({ connected: true });
      const actualOperation = sandbox.stub().resolves({ success: true });
      
      const result = await stateSynchronizationService.executeWithOptimisticUpdate(
        operationType,
        operationData,
        optimisticUpdate,
        actualOperation
      );

      expect(result.success).to.be.true;
      expect(optimisticUpdate.calledOnce).to.be.true;
      expect(actualOperation.calledOnce).to.be.true;
      expect(result.optimistic).to.be.true;
    });

    it('should handle optimistic update failure', async () => {
      const operationType = 'wallet_connect';
      const operationData = { address: 'test123', chain: 'solana' };
      
      const optimisticUpdate = sandbox.stub().rejects(new Error('Optimistic update failed'));
      const actualOperation = sandbox.stub().resolves({ success: true });
      
      try {
        await stateSynchronizationService.executeWithOptimisticUpdate(
          operationType,
          operationData,
          optimisticUpdate,
          actualOperation
        );
        expect.fail('Should have thrown an error');
      } catch (error) {
        expect(error.message).to.include('Optimistic update failed');
        expect(actualOperation.called).to.be.false;
      }
    });

    it('should handle actual operation failure with rollback', async () => {
      const operationType = 'wallet_connect';
      const operationData = { address: 'test123', chain: 'solana' };
      
      const optimisticUpdate = sandbox.stub().resolves({ connected: true });
      const actualOperation = sandbox.stub().rejects(new Error('Operation failed'));
      const rollbackOperation = sandbox.stub().resolves({ connected: false });
      
      try {
        await stateSynchronizationService.executeWithOptimisticUpdate(
          operationType,
          operationData,
          optimisticUpdate,
          actualOperation,
          rollbackOperation
        );
        expect.fail('Should have thrown an error');
      } catch (error) {
        expect(error.message).to.include('Operation failed');
        expect(rollbackOperation.calledOnce).to.be.true;
      }
    });
  });

  describe('State Snapshots', () => {
    it('should create state snapshot for rollback', async () => {
      const operationType = 'wallet_connect';
      const snapshot = await stateSynchronizationService.createStateSnapshot(operationType);
      
      expect(snapshot).to.have.property('id');
      expect(snapshot).to.have.property('operationType', operationType);
      expect(snapshot).to.have.property('timestamp');
      expect(snapshot).to.have.property('data');
      expect(snapshot.data).to.have.property('wallet');
      expect(snapshot.data).to.have.property('chain');
    });

    it('should restore state from snapshot', async () => {
      const operationType = 'wallet_connect';
      const snapshot = await stateSynchronizationService.createStateSnapshot(operationType);
      
      // Mock the restore functions
      const restoreWalletState = sandbox.stub(stateSynchronizationService, 'restoreWalletState').resolves();
      
      await stateSynchronizationService.restoreStateFromSnapshot(operationType, snapshot);
      
      expect(restoreWalletState.calledOnce).to.be.true;
    });
  });

  describe('Operation Queueing', () => {
    it('should queue operations to prevent conflicts', async () => {
      const operationId = 'test-operation';
      const operation = sandbox.stub().resolves('success');
      
      const result = await stateSynchronizationService.queueOperation(operationId, operation);
      
      expect(result).to.equal('success');
      expect(operation.calledOnce).to.be.true;
    });

    it('should handle concurrent operations properly', async () => {
      const operationId = 'concurrent-operation';
      let operationCount = 0;
      
      const operation = async () => {
        operationCount++;
        await new Promise(resolve => setTimeout(resolve, 100));
        return `result-${operationCount}`;
      };
      
      // Start multiple concurrent operations
      const promises = [
        stateSynchronizationService.queueOperation(operationId, operation),
        stateSynchronizationService.queueOperation(operationId, operation),
        stateSynchronizationService.queueOperation(operationId, operation)
      ];
      
      const results = await Promise.all(promises);
      
      expect(results).to.have.length(3);
      expect(operationCount).to.equal(3);
    });
  });

  describe('Conflict Resolution', () => {
    it('should resolve wallet state conflicts', async () => {
      const currentState = { address: 'old123', timestamp: 1000 };
      const backendState = { address: 'new123', timestamp: 2000 };
      
      const resolvedState = await stateSynchronizationService.resolveWalletStateConflict(
        currentState,
        backendState
      );
      
      expect(resolvedState.address).to.equal('new123');
    });

    it('should merge token states properly', async () => {
      const currentState = { tokens: ['token1'], timestamp: 1000 };
      const backendState = { tokens: ['token2'], timestamp: 2000 };
      
      const resolvedState = await stateSynchronizationService.resolveTokenStateConflict(
        currentState,
        backendState
      );
      
      expect(resolvedState.timestamp).to.equal(2000);
    });

    it('should merge settings properly', async () => {
      const currentSettings = { theme: 'dark', timestamp: 1000 };
      const backendSettings = { language: 'en', timestamp: 2000 };
      
      const resolvedSettings = await stateSynchronizationService.resolveSettingsConflict(
        currentSettings,
        backendSettings
      );
      
      expect(resolvedSettings.theme).to.equal('dark');
      expect(resolvedSettings.language).to.equal('en');
      expect(resolvedSettings.timestamp).to.equal(2000);
    });
  });

  describe('Background Synchronization', () => {
    it('should sync wallet state periodically', async () => {
      const fetchWalletState = sandbox.stub(stateSynchronizationService, 'fetchWalletStateFromBackend').resolves({
        address: 'test123',
        chain: 'solana',
        connected: true,
        timestamp: Date.now()
      });
      
      const updateWalletState = sandbox.stub(stateSynchronizationService, 'updateWalletState').resolves();
      
      // Trigger wallet sync
      await stateSynchronizationService.syncWalletState();
      
      expect(fetchWalletState.calledOnce).to.be.true;
      expect(updateWalletState.calledOnce).to.be.true;
    });

    it('should sync token state periodically', async () => {
      const fetchTokenState = sandbox.stub(stateSynchronizationService, 'fetchTokenStateFromBackend').resolves([]);
      const updateTokenState = sandbox.stub(stateSynchronizationService, 'updateTokenState').resolves();
      
      // Trigger token sync
      await stateSynchronizationService.syncTokenState();
      
      expect(fetchTokenState.calledOnce).to.be.true;
      expect(updateTokenState.calledOnce).to.be.true;
    });

    it('should sync user settings periodically', async () => {
      const fetchUserSettings = sandbox.stub(stateSynchronizationService, 'fetchUserSettingsFromBackend').resolves({
        theme: 'dark',
        language: 'en',
        currency: 'USD',
        timestamp: Date.now()
      });
      
      const updateDisplaySettings = sandbox.stub(stateSynchronizationService, 'updateDisplaySettings').resolves();
      
      // Trigger settings sync
      await stateSynchronizationService.syncUserSettings();
      
      expect(fetchUserSettings.calledOnce).to.be.true;
      expect(updateDisplaySettings.calledOnce).to.be.true;
    });
  });

  describe('Error Handling', () => {
    it('should handle operation failures gracefully', async () => {
      const operationType = 'wallet_connect';
      const operationData = { address: 'test123', chain: 'solana' };
      
      const optimisticUpdate = sandbox.stub().resolves({ connected: true });
      const actualOperation = sandbox.stub().rejects(new Error('Network error'));
      const rollbackOperation = sandbox.stub().resolves({ connected: false });
      
      const notifyErrorHandlers = sandbox.stub(stateSynchronizationService, 'notifyErrorHandlers').resolves();
      
      try {
        await stateSynchronizationService.executeWithOptimisticUpdate(
          operationType,
          operationData,
          optimisticUpdate,
          actualOperation,
          rollbackOperation
        );
        expect.fail('Should have thrown an error');
      } catch (error) {
        expect(error.message).to.include('Network error');
        expect(rollbackOperation.calledOnce).to.be.true;
        expect(notifyErrorHandlers.calledOnce).to.be.true;
      }
    });

    it('should handle rollback failures', async () => {
      const operationType = 'wallet_connect';
      const operationData = { address: 'test123', chain: 'solana' };
      
      const optimisticUpdate = sandbox.stub().resolves({ connected: true });
      const actualOperation = sandbox.stub().rejects(new Error('Operation failed'));
      const rollbackOperation = sandbox.stub().rejects(new Error('Rollback failed'));
      
      const forceStateRecovery = sandbox.stub(stateSynchronizationService, 'forceStateRecovery').resolves();
      
      try {
        await stateSynchronizationService.executeWithOptimisticUpdate(
          operationType,
          operationData,
          optimisticUpdate,
          actualOperation,
          rollbackOperation
        );
        expect.fail('Should have thrown an error');
      } catch (error) {
        expect(error.message).to.include('Operation failed');
        expect(forceStateRecovery.calledOnce).to.be.true;
      }
    });
  });

  describe('State Validation', () => {
    it('should validate operation result consistency', async () => {
      const operationId = 'test-operation';
      const optimisticResult = { status: 'success', data: 'test' };
      const actualResult = { status: 'success', data: 'test' };
      
      const validationResult = await stateSynchronizationService.validateOperationResult(
        operationId,
        actualResult
      );
      
      // This should not throw an error for consistent results
      expect(validationResult).to.be.undefined;
    });

    it('should validate optimistic update validity', async () => {
      const operationId = 'test-operation';
      const optimisticResult = { status: 'success', timestamp: Date.now() };
      const currentState = { status: 'pending' };
      
      const validationResult = await stateSynchronizationService.validateOptimisticUpdateValidity(
        operationId,
        optimisticResult,
        currentState
      );
      
      // This should not throw an error for valid updates
      expect(validationResult).to.be.undefined;
    });
  });

  describe('Service Statistics', () => {
    it('should provide accurate statistics', () => {
      const stats = stateSynchronizationService.getStatistics();
      
      expect(stats).to.have.property('isInitialized');
      expect(stats).to.have.property('pendingOperations');
      expect(stats).to.have.property('optimisticUpdates');
      expect(stats).to.have.property('rollbackStack');
      expect(stats).to.have.property('stateSnapshots');
      expect(stats).to.have.property('syncIntervals');
      
      expect(stats.isInitialized).to.be.true;
      expect(typeof stats.pendingOperations).to.equal('number');
      expect(typeof stats.optimisticUpdates).to.equal('number');
      expect(typeof stats.rollbackStack).to.equal('number');
      expect(typeof stats.stateSnapshots).to.equal('number');
      expect(typeof stats.syncIntervals).to.equal('number');
    });
  });

  describe('Service Cleanup', () => {
    it('should cleanup resources properly', () => {
      stateSynchronizationService.cleanup();
      
      expect(stateSynchronizationService.operationQueue.size).to.equal(0);
      expect(stateSynchronizationService.optimisticUpdates.size).to.equal(0);
      expect(stateSynchronizationService.rollbackStack.size).to.equal(0);
      expect(stateSynchronizationService.stateSnapshots.size).to.equal(0);
      expect(stateSynchronizationService.syncIntervals.size).to.equal(0);
    });
  });

  describe('Race Condition Protection', () => {
    it('should prevent race conditions in concurrent operations', async () => {
      const operationType = 'wallet_connect';
      const operationData = { address: 'test123', chain: 'solana' };
      
      let operationCount = 0;
      const results = [];
      
      const optimisticUpdate = async (data) => {
        operationCount++;
        return { connected: true, count: operationCount };
      };
      
      const actualOperation = async (data) => {
        await new Promise(resolve => setTimeout(resolve, 50));
        return { success: true, count: operationCount };
      };
      
      // Start multiple concurrent operations
      const promises = Array.from({ length: 5 }, () =>
        stateSynchronizationService.executeWithOptimisticUpdate(
          operationType,
          operationData,
          optimisticUpdate,
          actualOperation
        )
      );
      
      const operationResults = await Promise.all(promises);
      
      // All operations should complete successfully
      expect(operationResults).to.have.length(5);
      operationResults.forEach(result => {
        expect(result.success).to.be.true;
        expect(result.optimistic).to.be.true;
      });
      
      // Each operation should have a unique count
      const counts = operationResults.map(r => r.result.count);
      const uniqueCounts = new Set(counts);
      expect(uniqueCounts.size).to.equal(5);
    });

    it('should handle rapid state changes correctly', async () => {
      const operationType = 'settings_update';
      const settingsData = { theme: 'dark' };
      
      const optimisticUpdate = async (data) => {
        return { settings: data.settings, timestamp: Date.now() };
      };
      
      const actualOperation = async (data) => {
        await new Promise(resolve => setTimeout(resolve, 10));
        return { success: true, settings: data.settings };
      };
      
      // Rapidly change settings
      const promises = [
        stateSynchronizationService.executeWithOptimisticUpdate(
          operationType,
          { ...settingsData, theme: 'light' },
          optimisticUpdate,
          actualOperation
        ),
        stateSynchronizationService.executeWithOptimisticUpdate(
          operationType,
          { ...settingsData, theme: 'dark' },
          optimisticUpdate,
          actualOperation
        ),
        stateSynchronizationService.executeWithOptimisticUpdate(
          operationType,
          { ...settingsData, theme: 'auto' },
          optimisticUpdate,
          actualOperation
        )
      ];
      
      const results = await Promise.all(promises);
      
      // All operations should complete
      expect(results).to.have.length(3);
      results.forEach(result => {
        expect(result.success).to.be.true;
      });
    });
  });
}); 