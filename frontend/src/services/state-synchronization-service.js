import { v4 as uuidv4 } from 'uuid';
import memoryManager from '../utils/memoryManager.js';

/**
 * State Synchronization Service
 * 
 * Provides comprehensive state synchronization with:
 * 1. Optimistic updates for immediate UI feedback
 * 2. Rollback mechanisms for failed operations
 * 3. State consistency validation
 * 4. Conflict resolution for concurrent updates
 * 5. Real-time synchronization with backend
 */
class StateSynchronizationService {
  constructor() {
    this.operationQueue = new Map();
    this.optimisticUpdates = new Map();
    this.rollbackStack = new Map();
    this.stateSnapshots = new Map();
    this.conflictResolvers = new Map();
    this.syncIntervals = new Map();
    this.isInitialized = false;
    this.isRunning = false;
    this.syncInterval = null;
    this.memoryManagerRefs = {
      timerIds: [],
      cacheIds: []
    };

    // Register caches with memory manager
    this.memoryManagerRefs.cacheIds.push(
      memoryManager.registerCache(this.operationQueue, 'operation-queue'),
      memoryManager.registerCache(this.optimisticUpdates, 'optimistic-updates'),
      memoryManager.registerCache(this.stateSnapshots, 'state-snapshots'),
      memoryManager.registerCache(this.conflictResolvers, 'conflict-resolvers')
    );
  }

  /**
   * Initialize the synchronization service
   */
  initialize() {
    if (this.isInitialized) {
      return;
    }

    // Set up conflict resolvers for different state types
    this.setupConflictResolvers();

    // Start background sync processes
    this.startBackgroundSync();

    this.isInitialized = true;
    console.log('✅ State Synchronization Service initialized');
  }

  /**
   * Execute operation with optimistic updates and rollback
   * @param {string} operationType - Type of operation
   * @param {Object} operationData - Operation data
   * @param {Function} optimisticUpdate - Function to apply optimistic update
   * @param {Function} actualOperation - Function to perform actual operation
   * @param {Function} rollbackOperation - Function to rollback on failure
   * @returns {Promise<Object>} - Operation result
   */
  async executeWithOptimisticUpdate(
    operationType,
    operationData,
    optimisticUpdate,
    actualOperation,
    rollbackOperation = null
  ) {
    const operationId = uuidv4();
    const startTime = Date.now();

    try {
      // Create operation context
      const operationContext = {
        id: operationId,
        type: operationType,
        data: operationData,
        startTime,
        status: 'pending'
      };

      // Apply optimistic update immediately
      const optimisticResult = await this.applyOptimisticUpdate(
        operationId,
        operationType,
        optimisticUpdate,
        operationData
      );

      // Queue the actual operation
      const operationPromise = this.queueOperation(operationId, async () => {
        try {
          // Perform actual operation
          const result = await actualOperation(operationData);

          // Validate result consistency
          await this.validateOperationResult(operationId, result);

          // Commit optimistic update
          await this.commitOptimisticUpdate(operationId);

          return {
            success: true,
            result,
            optimistic: true,
            operationId
          };

        } catch (error) {
          // Rollback optimistic update on failure
          await this.rollbackOptimisticUpdate(operationId, rollbackOperation);

          throw error;
        }
      });

      // Wait for operation to complete
      const result = await operationPromise;

      // Update operation context
      operationContext.status = 'completed';
      operationContext.duration = Date.now() - startTime;

      return result;

    } catch (error) {
      // Handle operation failure
      await this.handleOperationFailure(operationId, error, rollbackOperation);

      throw error;
    }
  }

  /**
   * Apply optimistic update to state
   * @param {string} operationId - Operation identifier
   * @param {string} operationType - Type of operation
   * @param {Function} optimisticUpdate - Update function
   * @param {Object} operationData - Operation data
   * @returns {Object} - Optimistic update result
   */
  async applyOptimisticUpdate(operationId, operationType, optimisticUpdate, operationData) {
    try {
      // Create snapshot of current state
      const snapshot = await this.createStateSnapshot(operationType);

      // Apply optimistic update
      const updateResult = await optimisticUpdate(operationData);

      // Store optimistic update for potential rollback
      this.optimisticUpdates.set(operationId, {
        operationType,
        snapshot,
        updateResult,
        timestamp: Date.now()
      });

      // Store rollback information
      this.rollbackStack.set(operationId, {
        operationType,
        snapshot,
        rollbackData: operationData,
        timestamp: Date.now()
      });

      console.log(`✅ Optimistic update applied: ${operationType} (${operationId})`);

      return updateResult;

    } catch (error) {
      console.error(`❌ Optimistic update failed: ${operationType} (${operationId})`, error);
      throw error;
    }
  }

  /**
   * Commit optimistic update
   * @param {string} operationId - Operation identifier
   */
  async commitOptimisticUpdate(operationId) {
    const optimisticUpdate = this.optimisticUpdates.get(operationId);
    if (!optimisticUpdate) {
      return;
    }

    try {
      // Validate optimistic update is still valid
      await this.validateOptimisticUpdate(operationId);

      // Remove from optimistic updates (committed)
      this.optimisticUpdates.delete(operationId);

      // Remove from rollback stack (no longer needed)
      this.rollbackStack.delete(operationId);

      console.log(`✅ Optimistic update committed: ${operationId}`);

    } catch (error) {
      console.error(`❌ Optimistic update validation failed: ${operationId}`, error);
      throw error;
    }
  }

  /**
   * Rollback optimistic update
   * @param {string} operationId - Operation identifier
   * @param {Function} rollbackOperation - Custom rollback function
   */
  async rollbackOptimisticUpdate(operationId, rollbackOperation = null) {
    const rollbackInfo = this.rollbackStack.get(operationId);
    if (!rollbackInfo) {
      return;
    }

    try {
      if (rollbackOperation) {
        // Use custom rollback function
        await rollbackOperation(rollbackInfo.rollbackData);
      } else {
        // Use automatic rollback based on snapshot
        await this.restoreStateFromSnapshot(rollbackInfo.operationType, rollbackInfo.snapshot);
      }

      // Remove from optimistic updates and rollback stack
      this.optimisticUpdates.delete(operationId);
      this.rollbackStack.delete(operationId);

      console.log(`✅ Optimistic update rolled back: ${operationId}`);

    } catch (error) {
      console.error(`❌ Rollback failed: ${operationId}`, error);
      throw error;
    }
  }

  /**
   * Queue operation to prevent conflicts
   * @param {string} operationId - Operation identifier
   * @param {Function} operation - Operation function
   * @returns {Promise} - Operation result
   */
  async queueOperation(operationId, operation) {
    // Check if operation is already queued
    if (this.operationQueue.has(operationId)) {
      return this.operationQueue.get(operationId);
    }

    // Create operation promise
    const operationPromise = operation();
    this.operationQueue.set(operationId, operationPromise);

    try {
      const result = await operationPromise;
      return result;
    } finally {
      // Clean up operation queue
      this.operationQueue.delete(operationId);
    }
  }

  /**
   * Create state snapshot for rollback
   * @param {string} operationType - Type of operation
   * @returns {Object} - State snapshot
   */
  async createStateSnapshot(operationType) {
    const snapshot = {
      id: uuidv4(),
      operationType,
      timestamp: Date.now(),
      data: {}
    };

    // Create snapshot based on operation type
    switch (operationType) {
      case 'wallet_connect':
        snapshot.data = {
          wallet: this.getCurrentWalletState(),
          chain: this.getCurrentChainState()
        };
        break;

      case 'token_buy':
      case 'token_sell':
        snapshot.data = {
          tokens: this.getCurrentTokensState(),
          userBalance: this.getCurrentUserBalanceState()
        };
        break;

      case 'token_create':
        snapshot.data = {
          tokens: this.getCurrentTokensState(),
          userTokens: this.getCurrentUserTokensState()
        };
        break;

      case 'settings_update':
        snapshot.data = {
          displaySettings: this.getCurrentDisplaySettingsState(),
          advancedSettings: this.getCurrentAdvancedSettingsState()
        };
        break;

      default:
        // Create full state snapshot for unknown operations
        snapshot.data = this.getCurrentFullState();
    }

    // Store snapshot
    this.stateSnapshots.set(snapshot.id, snapshot);

    return snapshot;
  }

  /**
   * Restore state from snapshot
   * @param {string} operationType - Type of operation
   * @param {Object} snapshot - State snapshot
   */
  async restoreStateFromSnapshot(operationType, snapshot) {
    try {
      // Restore state based on operation type
      switch (operationType) {
        case 'wallet_connect':
          await this.restoreWalletState(snapshot.data);
          break;

        case 'token_buy':
        case 'token_sell':
          await this.restoreTokensState(snapshot.data);
          break;

        case 'token_create':
          await this.restoreUserTokensState(snapshot.data);
          break;

        case 'settings_update':
          await this.restoreSettingsState(snapshot.data);
          break;

        default:
          await this.restoreFullState(snapshot.data);
      }

      console.log(`✅ State restored from snapshot: ${operationType}`);

    } catch (error) {
      console.error(`❌ State restoration failed: ${operationType}`, error);
      throw error;
    }
  }

  /**
   * Validate operation result consistency
   * @param {string} operationId - Operation identifier
   * @param {Object} result - Operation result
   */
  async validateOperationResult(operationId, result) {
    const optimisticUpdate = this.optimisticUpdates.get(operationId);
    if (!optimisticUpdate) {
      return;
    }

    // Validate result consistency with optimistic update
    const validationResult = await this.validateConsistency(
      optimisticUpdate.operationType,
      optimisticUpdate.updateResult,
      result
    );

    if (!validationResult.consistent) {
      throw new Error(`Operation result inconsistent: ${validationResult.reason}`);
    }
  }

  /**
   * Validate optimistic update is still valid
   * @param {string} operationId - Operation identifier
   */
  async validateOptimisticUpdate(operationId) {
    const optimisticUpdate = this.optimisticUpdates.get(operationId);
    if (!optimisticUpdate) {
      return;
    }

    // Check if optimistic update is still valid
    const currentState = await this.getCurrentStateForOperation(optimisticUpdate.operationType);
    const validationResult = await this.validateOptimisticUpdateValidity(
      optimisticUpdate.operationType,
      optimisticUpdate.updateResult,
      currentState
    );

    if (!validationResult.valid) {
      throw new Error(`Optimistic update no longer valid: ${validationResult.reason}`);
    }
  }

  /**
   * Handle operation failure
   * @param {string} operationId - Operation identifier
   * @param {Error} error - Error that occurred
   * @param {Function} rollbackOperation - Custom rollback function
   */
  async handleOperationFailure(operationId, error, rollbackOperation) {
    console.error(`❌ Operation failed: ${operationId}`, error);

    try {
      // Attempt rollback
      await this.rollbackOptimisticUpdate(operationId, rollbackOperation);

      // Notify error handlers
      await this.notifyErrorHandlers(operationId, error);

    } catch (rollbackError) {
      console.error(`❌ Rollback failed for operation: ${operationId}`, rollbackError);

      // Force state recovery
      await this.forceStateRecovery(operationId);
    }
  }

  /**
   * Setup conflict resolvers for different state types
   */
  setupConflictResolvers() {
    // Wallet state conflict resolver
    this.conflictResolvers.set('wallet_connect', async (currentState, newState) => {
      // Prefer the most recent wallet connection
      return newState.timestamp > currentState.timestamp ? newState : currentState;
    });

    // Token state conflict resolver
    this.conflictResolvers.set('token_buy', async (currentState, newState) => {
      // Merge token states, preferring newer data
      return this.mergeTokenStates(currentState, newState);
    });

    // Settings conflict resolver
    this.conflictResolvers.set('settings_update', async (currentState, newState) => {
      // Deep merge settings, preferring newer values
      return this.mergeSettings(currentState, newState);
    });
  }

  /**
   * Start background synchronization
   */
  startBackgroundSync(intervalMs = 5000) {
    if (this.isRunning) return;

    this.isRunning = true;
    this.syncInterval = setInterval(() => {
      this.processQueue();
    }, intervalMs);

    // Register timer with memory manager
    const timerId = memoryManager.registerTimer(this.syncInterval, 'state-sync');
    this.memoryManagerRefs.timerIds.push(timerId);

    console.log('🔄 State synchronization started');
  }

  /**
   * Stop background synchronization
   */
  stopBackgroundSync() {
    if (!this.isRunning) return;

    this.isRunning = false;

    if (this.syncInterval) {
      clearInterval(this.syncInterval);
      this.syncInterval = null;
    }

    // Unregister timers from memory manager
    this.memoryManagerRefs.timerIds.forEach(timerId => {
      memoryManager.unregisterTimer(timerId);
    });
    this.memoryManagerRefs.timerIds = [];

    console.log('🛑 State synchronization stopped');
  }

  /**
   * Sync wallet state with backend
   */
  async syncWalletState() {
    try {
      const currentWallet = this.getCurrentWalletState();
      if (!currentWallet) {
        return;
      }

      // Fetch latest wallet state from backend
      const backendWallet = await this.fetchWalletStateFromBackend(currentWallet.address);

      // Resolve conflicts if any
      const resolvedState = await this.resolveWalletStateConflict(currentWallet, backendWallet);

      // Update state if different
      if (JSON.stringify(resolvedState) !== JSON.stringify(currentWallet)) {
        await this.updateWalletState(resolvedState);
      }

    } catch (error) {
      console.warn('⚠️ Wallet state sync failed:', error.message);
    }
  }

  /**
   * Sync token state with backend
   */
  async syncTokenState() {
    try {
      const currentTokens = this.getCurrentTokensState();

      // Fetch latest token state from backend
      const backendTokens = await this.fetchTokenStateFromBackend();

      // Resolve conflicts if any
      const resolvedState = await this.resolveTokenStateConflict(currentTokens, backendTokens);

      // Update state if different
      if (JSON.stringify(resolvedState) !== JSON.stringify(currentTokens)) {
        await this.updateTokenState(resolvedState);
      }

    } catch (error) {
      console.warn('⚠️ Token state sync failed:', error.message);
    }
  }

  /**
   * Sync user settings with backend
   */
  async syncUserSettings() {
    try {
      const currentSettings = this.getCurrentDisplaySettingsState();

      // Fetch latest settings from backend
      const backendSettings = await this.fetchUserSettingsFromBackend();

      // Resolve conflicts if any
      const resolvedSettings = await this.resolveSettingsConflict(currentSettings, backendSettings);

      // Update settings if different
      if (JSON.stringify(resolvedSettings) !== JSON.stringify(currentSettings)) {
        await this.updateDisplaySettings(resolvedSettings);
      }

    } catch (error) {
      console.warn('⚠️ User settings sync failed:', error.message);
    }
  }

  /**
   * Get current wallet state
   * @returns {Object} - Current wallet state
   */
  getCurrentWalletState() {
    // This would integrate with your Zustand store
    // For now, return a placeholder implementation
    return {
      address: null,
      chain: null,
      connected: false,
      timestamp: Date.now(),
      note: 'Wallet state requires Zustand store integration'
    };
  }

  /**
   * Get current chain state
   * @returns {Object} - Current chain state
   */
  getCurrentChainState() {
    return {
      id: null,
      name: null,
      timestamp: Date.now()
    };
  }

  /**
   * Get current tokens state
   * @returns {Array} - Current tokens state
   */
  getCurrentTokensState() {
    return [];
  }

  /**
   * Get current user balance state
   * @returns {Object} - Current user balance state
   */
  getCurrentUserBalanceState() {
    return {
      sol: 0,
      tokens: {},
      timestamp: Date.now()
    };
  }

  /**
   * Get current user tokens state
   * @returns {Object} - Current user tokens state
   */
  getCurrentUserTokensState() {
    return {
      owned: [],
      created: [],
      favorited: []
    };
  }

  /**
   * Get current display settings state
   * @returns {Object} - Current display settings state
   */
  getCurrentDisplaySettingsState() {
    return {
      theme: 'dark',
      language: 'en',
      currency: 'USD'
    };
  }

  /**
   * Get current advanced settings state
   * @returns {Object} - Current advanced settings state
   */
  getCurrentAdvancedSettingsState() {
    return {
      autoRefresh: true,
      notifications: true,
      analytics: true
    };
  }

  /**
   * Get current full state
   * @returns {Object} - Current full state
   */
  getCurrentFullState() {
    return {
      wallet: this.getCurrentWalletState(),
      tokens: this.getCurrentTokensState(),
      settings: this.getCurrentDisplaySettingsState(),
      timestamp: Date.now()
    };
  }

  /**
   * Get current state for specific operation
   * @param {string} operationType - Type of operation
   * @returns {Object} - Current state for operation
   */
  async getCurrentStateForOperation(operationType) {
    switch (operationType) {
      case 'wallet_connect':
        return this.getCurrentWalletState();
      case 'token_buy':
      case 'token_sell':
        return {
          tokens: this.getCurrentTokensState(),
          balance: this.getCurrentUserBalanceState()
        };
      case 'token_create':
        return {
          tokens: this.getCurrentTokensState(),
          userTokens: this.getCurrentUserTokensState()
        };
      case 'settings_update':
        return {
          display: this.getCurrentDisplaySettingsState(),
          advanced: this.getCurrentAdvancedSettingsState()
        };
      default:
        return this.getCurrentFullState();
    }
  }

  /**
   * Validate consistency between optimistic update and actual result
   * @param {string} operationType - Type of operation
   * @param {Object} optimisticResult - Optimistic update result
   * @param {Object} actualResult - Actual operation result
   * @returns {Object} - Validation result
   */
  async validateConsistency(operationType, optimisticResult, actualResult) {
    // Basic consistency check - can be enhanced based on operation type
    const optimisticKeys = Object.keys(optimisticResult);
    const actualKeys = Object.keys(actualResult);

    if (optimisticKeys.length !== actualKeys.length) {
      return {
        consistent: false,
        reason: 'Result structure mismatch'
      };
    }

    for (const key of optimisticKeys) {
      if (!actualKeys.includes(key)) {
        return {
          consistent: false,
          reason: `Missing key in actual result: ${key}`
        };
      }
    }

    return {
      consistent: true,
      reason: 'Results are consistent'
    };
  }

  /**
   * Validate optimistic update validity
   * @param {string} operationType - Type of operation
   * @param {Object} optimisticResult - Optimistic update result
   * @param {Object} currentState - Current state
   * @returns {Object} - Validation result
   */
  async validateOptimisticUpdateValidity(operationType, optimisticResult, currentState) {
    // Check if optimistic update is still relevant
    const timeDiff = Date.now() - optimisticResult.timestamp;

    if (timeDiff > 30000) { // 30 seconds
      return {
        valid: false,
        reason: 'Optimistic update too old'
      };
    }

    return {
      valid: true,
      reason: 'Optimistic update is valid'
    };
  }

  /**
   * Notify error handlers
   * @param {string} operationId - Operation identifier
   * @param {Error} error - Error that occurred
   */
  async notifyErrorHandlers(operationId, error) {
    // This would integrate with your error handling system
    console.error(`Operation ${operationId} failed:`, error);
  }

  /**
   * Force state recovery
   * @param {string} operationId - Operation identifier
   */
  async forceStateRecovery(operationId) {
    console.warn(`⚠️ Forcing state recovery for operation: ${operationId}`);

    // This would implement a more aggressive state recovery mechanism
    // For now, just log the warning
  }

  /**
   * Merge token states
   * @param {Object} currentState - Current token state
   * @param {Object} newState - New token state
   * @returns {Object} - Merged token state
   */
  mergeTokenStates(currentState, newState) {
    // Implement token state merging logic
    return {
      ...currentState,
      ...newState,
      timestamp: Math.max(currentState.timestamp || 0, newState.timestamp || 0)
    };
  }

  /**
   * Merge settings
   * @param {Object} currentSettings - Current settings
   * @param {Object} newSettings - New settings
   * @returns {Object} - Merged settings
   */
  mergeSettings(currentSettings, newSettings) {
    // Deep merge settings
    return {
      ...currentSettings,
      ...newSettings,
      timestamp: Math.max(currentSettings.timestamp || 0, newSettings.timestamp || 0)
    };
  }

  /**
   * Fetch wallet state from backend
   * @param {string} address - Wallet address
   * @returns {Promise<Object>} - Backend wallet state
   */
  async fetchWalletStateFromBackend(address) {
    try {
      // This would make an API call to fetch wallet state
      const backendUrl = process.env.NEXT_PUBLIC_BACKEND_URL || 'https://api.Trustfun.xyz';
      const response = await fetch(`${backendUrl}/api/user/wallet/${address}`);
      if (response.ok) {
        return await response.json();
      }
      throw new Error('Failed to fetch wallet state');
    } catch (error) {
      console.error('Error fetching wallet state:', error);
      return {
        address,
        chain: 'solana',
        connected: false,
        timestamp: Date.now(),
        error: 'Wallet state fetch failed'
      };
    }
  }

  /**
   * Fetch token state from backend
   * @returns {Promise<Array>} - Backend token state
   */
  async fetchTokenStateFromBackend() {
    try {
      // This would make an API call to fetch token state
      const response = await fetch(`${backendUrl}/api/tokens`);
      if (response.ok) {
        return await response.json();
      }
      throw new Error('Failed to fetch token state');
    } catch (error) {
      console.error('Error fetching token state:', error);
      return [];
    }
  }

  /**
   * Fetch user settings from backend
   * @returns {Promise<Object>} - Backend user settings
   */
  async fetchUserSettingsFromBackend() {
    try {
      // This would make an API call to fetch user settings
      const response = await fetch(`${backendUrl}/api/user/settings`);
      if (response.ok) {
        return await response.json();
      }
      throw new Error('Failed to fetch user settings');
    } catch (error) {
      console.error('Error fetching user settings:', error);
      return {
        theme: 'dark',
        language: 'en',
        currency: 'USD',
        timestamp: Date.now(),
        error: 'Settings fetch failed'
      };
    }
  }

  /**
   * Resolve wallet state conflict
   * @param {Object} currentState - Current wallet state
   * @param {Object} backendState - Backend wallet state
   * @returns {Promise<Object>} - Resolved wallet state
   */
  async resolveWalletStateConflict(currentState, backendState) {
    const resolver = this.conflictResolvers.get('wallet_connect');
    if (resolver) {
      return await resolver(currentState, backendState);
    }

    // Default: prefer backend state
    return backendState;
  }

  /**
   * Resolve token state conflict
   * @param {Array} currentState - Current token state
   * @param {Array} backendState - Backend token state
   * @returns {Promise<Array>} - Resolved token state
   */
  async resolveTokenStateConflict(currentState, backendState) {
    const resolver = this.conflictResolvers.get('token_buy');
    if (resolver) {
      return await resolver(currentState, backendState);
    }

    // Default: merge states
    return this.mergeTokenStates(currentState, backendState);
  }

  /**
   * Resolve settings conflict
   * @param {Object} currentSettings - Current settings
   * @param {Object} backendSettings - Backend settings
   * @returns {Promise<Object>} - Resolved settings
   */
  async resolveSettingsConflict(currentSettings, backendSettings) {
    const resolver = this.conflictResolvers.get('settings_update');
    if (resolver) {
      return await resolver(currentSettings, backendSettings);
    }

    // Default: merge settings
    return this.mergeSettings(currentSettings, backendSettings);
  }

  /**
   * Update wallet state
   * @param {Object} newState - New wallet state
   */
  async updateWalletState(newState) {
    // This would update the Zustand store
    console.log('Updating wallet state:', newState);
  }

  /**
   * Update token state
   * @param {Array} newState - New token state
   */
  async updateTokenState(newState) {
    // This would update the Zustand store
    console.log('Updating token state:', newState);
  }

  /**
   * Update display settings
   * @param {Object} newSettings - New display settings
   */
  async updateDisplaySettings(newSettings) {
    // This would update the Zustand store
    console.log('Updating display settings:', newSettings);
  }

  /**
   * Restore wallet state
   * @param {Object} state - State to restore
   */
  async restoreWalletState(state) {
    await this.updateWalletState(state);
  }

  /**
   * Restore tokens state
   * @param {Object} state - State to restore
   */
  async restoreTokensState(state) {
    await this.updateTokenState(state.tokens);
  }

  /**
   * Restore user tokens state
   * @param {Object} state - State to restore
   */
  async restoreUserTokensState(state) {
    // This would restore user tokens state
    console.log('Restoring user tokens state:', state);
  }

  /**
   * Restore settings state
   * @param {Object} state - State to restore
   */
  async restoreSettingsState(state) {
    await this.updateDisplaySettings(state.displaySettings);
  }

  /**
   * Restore full state
   * @param {Object} state - State to restore
   */
  async restoreFullState(state) {
    await this.updateWalletState(state.wallet);
    await this.updateTokenState(state.tokens);
    await this.updateDisplaySettings(state.settings);
  }

  /**
   * Get service statistics
   * @returns {Object} - Service statistics
   */
  getStatistics() {
    return {
      isInitialized: this.isInitialized,
      pendingOperations: this.operationQueue.size,
      optimisticUpdates: this.optimisticUpdates.size,
      rollbackStack: this.rollbackStack.size,
      stateSnapshots: this.stateSnapshots.size,
      syncIntervals: this.syncIntervals.size
    };
  }

  /**
   * Cleanup service resources
   */
  cleanup() {
    this.stopBackgroundSync();
    this.operationQueue.clear();
    this.optimisticUpdates.clear();
    this.rollbackStack.clear();
    this.stateSnapshots.clear();
    this.conflictResolvers.clear();

    // Unregister caches from memory manager
    this.memoryManagerRefs.cacheIds.forEach(cacheId => {
      memoryManager.unregisterCache(cacheId);
    });
    this.memoryManagerRefs.cacheIds = [];

    console.log('✅ State Synchronization Service cleaned up');
  }
}

// Create singleton instance
const stateSynchronizationService = new StateSynchronizationService();

export default stateSynchronizationService; 