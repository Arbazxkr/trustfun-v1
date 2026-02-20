import { useCallback, useRef, useEffect } from 'react';
import stateSynchronizationService from '../services/state-synchronization-service';

/**
 * Custom hook for state synchronization with optimistic updates
 * 
 * Provides a simple interface for executing operations with:
 * - Optimistic updates for immediate UI feedback
 * - Automatic rollback on failure
 * - State consistency validation
 * - Conflict resolution
 */
export const useStateSynchronization = () => {
  const operationRefs = useRef(new Map());

  // Initialize service on mount
  useEffect(() => {
    stateSynchronizationService.initialize();
    
    return () => {
      // Cleanup on unmount
      stateSynchronizationService.cleanup();
    };
  }, []);

  /**
   * Execute operation with optimistic update
   * @param {string} operationType - Type of operation
   * @param {Object} operationData - Operation data
   * @param {Function} optimisticUpdate - Function to apply optimistic update
   * @param {Function} actualOperation - Function to perform actual operation
   * @param {Function} rollbackOperation - Function to rollback on failure
   * @returns {Promise<Object>} - Operation result
   */
  const executeWithOptimisticUpdate = useCallback(async (
    operationType,
    operationData,
    optimisticUpdate,
    actualOperation,
    rollbackOperation = null
  ) => {
    try {
      const result = await stateSynchronizationService.executeWithOptimisticUpdate(
        operationType,
        operationData,
        optimisticUpdate,
        actualOperation,
        rollbackOperation
      );
      
      return result;
    } catch (error) {
      console.error(`Operation failed: ${operationType}`, error);
      throw error;
    }
  }, []);

  /**
   * Execute wallet connection with optimistic update
   * @param {string} address - Wallet address
   * @param {string} chain - Chain identifier
   * @param {Function} actualConnect - Actual wallet connection function
   * @returns {Promise<Object>} - Connection result
   */
  const connectWalletOptimistic = useCallback(async (address, chain, actualConnect) => {
    return executeWithOptimisticUpdate(
      'wallet_connect',
      { address, chain },
      // Optimistic update
      async (data) => {
        // Immediately update UI to show connected state
        return { connected: true, address: data.address, chain: data.chain };
      },
      // Actual operation
      async (data) => {
        return await actualConnect(data.address, data.chain);
      },
      // Rollback operation
      async (data) => {
        // Revert to disconnected state
        return { connected: false, address: null, chain: null };
      }
    );
  }, [executeWithOptimisticUpdate]);

  /**
   * Execute token purchase with optimistic update
   * @param {Object} purchaseData - Purchase data
   * @param {Function} actualPurchase - Actual purchase function
   * @returns {Promise<Object>} - Purchase result
   */
  const buyTokenOptimistic = useCallback(async (purchaseData, actualPurchase) => {
    return executeWithOptimisticUpdate(
      'token_buy',
      purchaseData,
      // Optimistic update
      async (data) => {
        // Immediately update UI to show purchase in progress
        return {
          status: 'processing',
          tokenId: data.tokenId,
          amount: data.amount,
          estimatedCost: data.estimatedCost
        };
      },
      // Actual operation
      async (data) => {
        return await actualPurchase(data);
      },
      // Rollback operation
      async (data) => {
        // Revert to previous state
        return {
          status: 'failed',
          tokenId: data.tokenId,
          error: 'Purchase failed'
        };
      }
    );
  }, [executeWithOptimisticUpdate]);

  /**
   * Execute token sale with optimistic update
   * @param {Object} saleData - Sale data
   * @param {Function} actualSale - Actual sale function
   * @returns {Promise<Object>} - Sale result
   */
  const sellTokenOptimistic = useCallback(async (saleData, actualSale) => {
    return executeWithOptimisticUpdate(
      'token_sell',
      saleData,
      // Optimistic update
      async (data) => {
        // Immediately update UI to show sale in progress
        return {
          status: 'processing',
          tokenId: data.tokenId,
          amount: data.amount,
          estimatedReturn: data.estimatedReturn
        };
      },
      // Actual operation
      async (data) => {
        return await actualSale(data);
      },
      // Rollback operation
      async (data) => {
        // Revert to previous state
        return {
          status: 'failed',
          tokenId: data.tokenId,
          error: 'Sale failed'
        };
      }
    );
  }, [executeWithOptimisticUpdate]);

  /**
   * Execute token creation with optimistic update
   * @param {Object} creationData - Token creation data
   * @param {Function} actualCreation - Actual creation function
   * @returns {Promise<Object>} - Creation result
   */
  const createTokenOptimistic = useCallback(async (creationData, actualCreation) => {
    return executeWithOptimisticUpdate(
      'token_create',
      creationData,
      // Optimistic update
      async (data) => {
        // Immediately update UI to show creation in progress
        return {
          status: 'creating',
          name: data.name,
          symbol: data.symbol,
          description: data.description
        };
      },
      // Actual operation
      async (data) => {
        return await actualCreation(data);
      },
      // Rollback operation
      async (data) => {
        // Revert to previous state
        return {
          status: 'failed',
          name: data.name,
          symbol: data.symbol,
          error: 'Token creation failed'
        };
      }
    );
  }, [executeWithOptimisticUpdate]);

  /**
   * Execute settings update with optimistic update
   * @param {Object} settingsData - Settings data
   * @param {Function} actualUpdate - Actual update function
   * @returns {Promise<Object>} - Update result
   */
  const updateSettingsOptimistic = useCallback(async (settingsData, actualUpdate) => {
    return executeWithOptimisticUpdate(
      'settings_update',
      settingsData,
      // Optimistic update
      async (data) => {
        // Immediately update UI to show new settings
        return {
          status: 'updated',
          settings: data.settings
        };
      },
      // Actual operation
      async (data) => {
        return await actualUpdate(data);
      },
      // Rollback operation
      async (data) => {
        // Revert to previous settings
        return {
          status: 'failed',
          settings: data.previousSettings,
          error: 'Settings update failed'
        };
      }
    );
  }, [executeWithOptimisticUpdate]);

  /**
   * Get service statistics
   * @returns {Object} - Service statistics
   */
  const getStatistics = useCallback(() => {
    return stateSynchronizationService.getStatistics();
  }, []);

  /**
   * Force state recovery
   * @param {string} operationId - Operation identifier
   */
  const forceStateRecovery = useCallback(async (operationId) => {
    await stateSynchronizationService.forceStateRecovery(operationId);
  }, []);

  return {
    // Core function
    executeWithOptimisticUpdate,
    
    // Pre-built optimistic operations
    connectWalletOptimistic,
    buyTokenOptimistic,
    sellTokenOptimistic,
    createTokenOptimistic,
    updateSettingsOptimistic,
    
    // Utility functions
    getStatistics,
    forceStateRecovery
  };
};

/**
 * Custom hook for wallet state synchronization
 */
export const useWalletSynchronization = () => {
  const { connectWalletOptimistic } = useStateSynchronization();

  const connectWallet = useCallback(async (address, chain, actualConnect) => {
    return connectWalletOptimistic(address, chain, actualConnect);
  }, [connectWalletOptimistic]);

  const disconnectWallet = useCallback(async (actualDisconnect) => {
    // For disconnect, we can use optimistic update to immediately show disconnected state
    return executeWithOptimisticUpdate(
      'wallet_disconnect',
      {},
      // Optimistic update
      async () => {
        return { connected: false, address: null, chain: null };
      },
      // Actual operation
      async () => {
        return await actualDisconnect();
      }
    );
  }, []);

  return {
    connectWallet,
    disconnectWallet
  };
};

/**
 * Custom hook for token state synchronization
 */
export const useTokenSynchronization = () => {
  const { buyTokenOptimistic, sellTokenOptimistic, createTokenOptimistic } = useStateSynchronization();

  return {
    buyToken: buyTokenOptimistic,
    sellToken: sellTokenOptimistic,
    createToken: createTokenOptimistic
  };
};

/**
 * Custom hook for settings state synchronization
 */
export const useSettingsSynchronization = () => {
  const { updateSettingsOptimistic } = useStateSynchronization();

  return {
    updateSettings: updateSettingsOptimistic
  };
}; 