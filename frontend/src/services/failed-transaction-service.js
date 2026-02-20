/**
 * Failed Transaction Service (Frontend)
 * 
 * Handles failed transactions on the frontend side and ensures
 * state consistency with the backend.
 * 
 * Features:
 * 1. Transaction failure detection and handling
 * 2. State reconciliation with backend
 * 3. User notification and recovery options
 * 4. Automatic retry mechanisms
 * 5. Error reporting and analytics
 */

import apiClient from './apiClient.js';
import { stateSynchronizationService } from './state-synchronization-service.js';
import { realTimePriceSyncService } from './real-time-price-sync.js';

// Transaction failure types (matching backend)
export const FAILURE_TYPES = {
  NETWORK_TIMEOUT: 'network_timeout',
  INSUFFICIENT_FUNDS: 'insufficient_funds',
  INVALID_SIGNATURE: 'invalid_signature',
  CONTRACT_ERROR: 'contract_error',
  RPC_ERROR: 'rpc_error',
  STATE_INCONSISTENCY: 'state_inconsistency',
  USER_CANCELLED: 'user_cancelled',
  UNKNOWN: 'unknown'
};

// Recovery strategies (matching backend)
export const RECOVERY_STRATEGIES = {
  AUTOMATIC_RETRY: 'automatic_retry',
  MANUAL_ROLLBACK: 'manual_rollback',
  STATE_RECONCILIATION: 'state_reconciliation',
  USER_INTERVENTION: 'user_intervention',
  ADMIN_INTERVENTION: 'admin_intervention'
};

class FailedTransactionService {
  constructor() {
    this.failedTransactions = new Map();
    this.retryQueue = new Map();
    this.stateReconciliationQueue = new Map();
    this.userNotifications = new Map();
    this.isProcessing = false;
  }

  /**
   * Handle a failed transaction on the frontend
   * @param {Object} transactionData - Original transaction data
   * @param {Error} error - Error that caused failure
   * @param {Object} context - Additional context
   * @returns {Promise<Object>} - Recovery result
   */
  async handleFailedTransaction(transactionData, error, context = {}) {
    const failureId = this.generateFailureId();
    const startTime = Date.now();

    // Classify the failure
    const failureType = this.classifyFailure(error, context);
    
    // Create failure record
    const failureRecord = {
      id: failureId,
      transactionData,
      error,
      failureType,
      context,
      startTime,
      state: 'analyzing',
      recoveryAttempts: 0,
      maxRecoveryAttempts: 3,
      auditTrail: []
    };

    this.failedTransactions.set(failureId, failureRecord);

    try {
      console.error(`[FailedTransactionService] Handling failed transaction: ${failureId}`, {
        failureId,
        failureType,
        error: error.message,
        transactionType: transactionData.type,
        wallet: transactionData.wallet
      });

      // Analyze the failure
      const analysis = await this.analyzeFailure(failureRecord);
      failureRecord.analysis = analysis;
      failureRecord.state = 'analyzed';

      // Determine recovery strategy
      const recoveryStrategy = this.determineRecoveryStrategy(failureRecord);
      failureRecord.recoveryStrategy = recoveryStrategy;
      failureRecord.state = 'recovering';

      // Execute recovery
      const recoveryResult = await this.executeRecovery(failureRecord);
      failureRecord.recoveryResult = recoveryResult;
      failureRecord.state = 'recovered';

      // Reconcile state
      await this.reconcileState(failureRecord);

      // Notify user
      await this.notifyUser(failureRecord);

      console.log(`[FailedTransactionService] Transaction failure handled: ${failureId}`, {
        failureId,
        recoveryStrategy,
        success: recoveryResult.success,
        duration: Date.now() - startTime
      });

      return {
        failureId,
        success: recoveryResult.success,
        recoveryStrategy,
        userAction: recoveryResult.userAction,
        duration: Date.now() - startTime
      };

    } catch (recoveryError) {
      // Handle recovery failure
      await this.handleRecoveryFailure(failureRecord, recoveryError);
      throw recoveryError;
    }
  }

  /**
   * Classify the type of failure
   * @param {Error} error - Error that occurred
   * @param {Object} context - Additional context
   * @returns {string} - Failure type
   */
  classifyFailure(error, context) {
    const errorMessage = error.message.toLowerCase();
    const errorName = error.name;

    // Network and timeout errors
    if (errorMessage.includes('timeout') || errorMessage.includes('network') || 
        errorName === 'TimeoutError' || errorName === 'NetworkError') {
      return FAILURE_TYPES.NETWORK_TIMEOUT;
    }

    // Insufficient funds
    if (errorMessage.includes('insufficient') || errorMessage.includes('balance') ||
        errorMessage.includes('funds')) {
      return FAILURE_TYPES.INSUFFICIENT_FUNDS;
    }

    // Invalid signature
    if (errorMessage.includes('signature') || errorMessage.includes('invalid signature') ||
        errorMessage.includes('unauthorized')) {
      return FAILURE_TYPES.INVALID_SIGNATURE;
    }

    // Contract errors
    if (errorMessage.includes('contract') || errorMessage.includes('program') ||
        errorMessage.includes('instruction')) {
      return FAILURE_TYPES.CONTRACT_ERROR;
    }

    // RPC errors
    if (errorMessage.includes('rpc') || errorMessage.includes('connection') ||
        errorMessage.includes('endpoint')) {
      return FAILURE_TYPES.RPC_ERROR;
    }

    // State inconsistency
    if (errorMessage.includes('state') || errorMessage.includes('inconsistent') ||
        errorMessage.includes('mismatch')) {
      return FAILURE_TYPES.STATE_INCONSISTENCY;
    }

    // User cancelled
    if (errorMessage.includes('cancelled') || errorMessage.includes('user') ||
        errorMessage.includes('rejected')) {
      return FAILURE_TYPES.USER_CANCELLED;
    }

    return FAILURE_TYPES.UNKNOWN;
  }

  /**
   * Analyze the failure to understand impact and recovery options
   * @param {Object} failureRecord - Failure record
   * @returns {Promise<Object>} - Analysis result
   */
  async analyzeFailure(failureRecord) {
    const { transactionData, error, failureType } = failureRecord;

    try {
      // Check if transaction was partially executed
      const partialExecution = await this.checkPartialExecution(transactionData);
      
      // Check current state consistency
      const stateConsistency = await this.checkStateConsistency(transactionData);
      
      // Determine impact level
      const impactLevel = this.determineImpactLevel(transactionData, partialExecution, stateConsistency);
      
      // Check if funds are at risk
      const fundsAtRisk = await this.checkFundsAtRisk(transactionData, partialExecution);
      
      // Determine if automatic recovery is possible
      const canAutoRecover = this.canAutoRecover(failureType, partialExecution, stateConsistency);

      const analysis = {
        partialExecution,
        stateConsistency,
        impactLevel,
        fundsAtRisk,
        canAutoRecover,
        timestamp: new Date()
      };

      failureRecord.auditTrail.push({
        step: 'failure_analysis',
        timestamp: new Date(),
        analysis
      });

      return analysis;

    } catch (analysisError) {
      console.error(`[FailedTransactionService] Failure analysis error:`, analysisError);
      
      // Return conservative analysis
      return {
        partialExecution: { detected: false, details: 'Analysis failed' },
        stateConsistency: { consistent: false, details: 'Analysis failed' },
        impactLevel: 'high',
        fundsAtRisk: true,
        canAutoRecover: false,
        timestamp: new Date()
      };
    }
  }

  /**
   * Check if transaction was partially executed
   * @param {Object} transactionData - Transaction data
   * @returns {Promise<Object>} - Partial execution analysis
   */
  async checkPartialExecution(transactionData) {
    try {
      const { type, tokenId, wallet, amount } = transactionData;

      // Check if we have any cached transaction data
      const cachedTransaction = localStorage.getItem(`transaction_${transactionData.transactionId}`);
      
      // Check if there are any pending state changes
      const pendingChanges = stateSynchronizationService.getPendingOperations();
      
      // Check if price sync shows inconsistencies
      const priceInconsistency = await this.checkPriceInconsistency(transactionData);

      const partialExecution = {
        detected: !!(cachedTransaction || pendingChanges.length > 0 || priceInconsistency),
        details: {
          cachedTransaction: !!cachedTransaction,
          pendingChanges: pendingChanges.length,
          priceInconsistency
        }
      };

      return {
        detected: partialExecution.detected,
        details: partialExecution.details,
        timestamp: new Date()
      };

    } catch (error) {
      console.error(`[FailedTransactionService] Partial execution check failed:`, error);
      return {
        detected: false,
        details: 'Check failed',
        error: error.message,
        timestamp: new Date()
      };
    }
  }

  /**
   * Check state consistency between frontend and backend
   * @param {Object} transactionData - Transaction data
   * @returns {Promise<Object>} - State consistency analysis
   */
  async checkStateConsistency(transactionData) {
    try {
      const { tokenId, wallet } = transactionData;

      // Get frontend state
      const frontendState = this.getFrontendState(transactionData);
      
      // Get backend state via API
      const backendState = await this.getBackendState(transactionData);
      
      // Compare states
      const consistency = this.compareStates(frontendState, backendState);

      return {
        consistent: consistency.consistent,
        differences: consistency.differences,
        frontendState,
        backendState,
        timestamp: new Date()
      };

    } catch (error) {
      console.error(`[FailedTransactionService] State consistency check failed:`, error);
      return {
        consistent: false,
        differences: ['Check failed'],
        error: error.message,
        timestamp: new Date()
      };
    }
  }

  /**
   * Determine recovery strategy based on failure analysis
   * @param {Object} failureRecord - Failure record
   * @returns {string} - Recovery strategy
   */
  determineRecoveryStrategy(failureRecord) {
    const { failureType, analysis } = failureRecord;
    const { partialExecution, stateConsistency, impactLevel, canAutoRecover } = analysis;

    // High impact failures require immediate attention
    if (impactLevel === 'high' && partialExecution.detected) {
      return RECOVERY_STRATEGIES.ADMIN_INTERVENTION;
    }

    // State inconsistencies require reconciliation
    if (!stateConsistency.consistent) {
      return RECOVERY_STRATEGIES.STATE_RECONCILIATION;
    }

    // Network timeouts can be retried
    if (failureType === FAILURE_TYPES.NETWORK_TIMEOUT && canAutoRecover) {
      return RECOVERY_STRATEGIES.AUTOMATIC_RETRY;
    }

    // Insufficient funds require user intervention
    if (failureType === FAILURE_TYPES.INSUFFICIENT_FUNDS) {
      return RECOVERY_STRATEGIES.USER_INTERVENTION;
    }

    // Contract errors may require manual rollback
    if (failureType === FAILURE_TYPES.CONTRACT_ERROR && partialExecution.detected) {
      return RECOVERY_STRATEGIES.MANUAL_ROLLBACK;
    }

    // Default to user intervention
    return RECOVERY_STRATEGIES.USER_INTERVENTION;
  }

  /**
   * Execute recovery based on determined strategy
   * @param {Object} failureRecord - Failure record
   * @returns {Promise<Object>} - Recovery result
   */
  async executeRecovery(failureRecord) {
    const { recoveryStrategy, transactionData, analysis } = failureRecord;

    failureRecord.recoveryAttempts += 1;
    const startTime = Date.now();

    try {
      let recoveryResult;

      switch (recoveryStrategy) {
        case RECOVERY_STRATEGIES.AUTOMATIC_RETRY:
          recoveryResult = await this.executeAutomaticRetry(failureRecord);
          break;

        case RECOVERY_STRATEGIES.MANUAL_ROLLBACK:
          recoveryResult = await this.executeManualRollback(failureRecord);
          break;

        case RECOVERY_STRATEGIES.STATE_RECONCILIATION:
          recoveryResult = await this.executeStateReconciliation(failureRecord);
          break;

        case RECOVERY_STRATEGIES.USER_INTERVENTION:
          recoveryResult = await this.executeUserIntervention(failureRecord);
          break;

        case RECOVERY_STRATEGIES.ADMIN_INTERVENTION:
          recoveryResult = await this.executeAdminIntervention(failureRecord);
          break;

        default:
          throw new Error(`Unknown recovery strategy: ${recoveryStrategy}`);
      }

      recoveryResult.duration = Date.now() - startTime;
      recoveryResult.attempt = failureRecord.recoveryAttempts;

      failureRecord.auditTrail.push({
        step: 'recovery_executed',
        timestamp: new Date(),
        strategy: recoveryStrategy,
        result: recoveryResult
      });

      return recoveryResult;

    } catch (error) {
      console.error(`[FailedTransactionService] Recovery execution failed:`, error);
      
      const recoveryResult = {
        success: false,
        error: error.message,
        strategy: recoveryStrategy,
        duration: Date.now() - startTime,
        attempt: failureRecord.recoveryAttempts
      };

      failureRecord.auditTrail.push({
        step: 'recovery_failed',
        timestamp: new Date(),
        strategy: recoveryStrategy,
        error: error.message
      });

      return recoveryResult;
    }
  }

  /**
   * Execute automatic retry
   * @param {Object} failureRecord - Failure record
   * @returns {Promise<Object>} - Retry result
   */
  async executeAutomaticRetry(failureRecord) {
    const { transactionData } = failureRecord;
    
    console.log(`[FailedTransactionService] Executing automatic retry for transaction: ${transactionData.type}`);

    // Implement retry logic with exponential backoff
    const maxRetries = 3;
    const baseDelay = 1000; // 1 second

    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      try {
        // Wait before retry
        if (attempt > 1) {
          const delay = baseDelay * Math.pow(2, attempt - 1);
          await new Promise(resolve => setTimeout(resolve, delay));
        }

        // Retry the transaction
        const result = await this.retryTransaction(transactionData, attempt);
        
        return {
          success: true,
          retryAttempt: attempt,
          result
        };

      } catch (retryError) {
        console.warn(`[FailedTransactionService] Retry attempt ${attempt} failed:`, retryError);
        
        if (attempt === maxRetries) {
          throw retryError;
        }
      }
    }
  }

  /**
   * Execute manual rollback
   * @param {Object} failureRecord - Failure record
   * @returns {Promise<Object>} - Rollback result
   */
  async executeManualRollback(failureRecord) {
    const { transactionData, analysis } = failureRecord;
    
    console.log(`[FailedTransactionService] Executing manual rollback for transaction: ${transactionData.type}`);

    try {
      // Rollback any optimistic updates
      await stateSynchronizationService.rollbackOptimisticUpdate(transactionData.transactionId);
      
      // Clear any cached transaction data
      localStorage.removeItem(`transaction_${transactionData.transactionId}`);
      
      // Reset any pending state changes
      stateSynchronizationService.clearPendingOperations();
      
      return {
        success: true,
        userAction: 'rollback_completed'
      };

    } catch (error) {
      console.error(`[FailedTransactionService] Manual rollback failed:`, error);
      
      return {
        success: false,
        error: error.message,
        userAction: 'admin_intervention_required'
      };
    }
  }

  /**
   * Execute state reconciliation
   * @param {Object} failureRecord - Failure record
   * @returns {Promise<Object>} - Reconciliation result
   */
  async executeStateReconciliation(failureRecord) {
    const { transactionData, analysis } = failureRecord;
    
    console.log(`[FailedTransactionService] Executing state reconciliation for transaction: ${transactionData.type}`);

    try {
      // Get current states
      const frontendState = this.getFrontendState(transactionData);
      const backendState = await this.getBackendState(transactionData);
      
      // Determine correct state
      const correctState = await this.determineCorrectState(frontendState, backendState);
      
      // Reconcile states
      const reconciliationResult = await this.reconcileStates(frontendState, backendState, correctState);
      
      return {
        success: reconciliationResult.success,
        frontendState,
        backendState,
        correctState,
        reconciliationResult,
        userAction: 'state_reconciled'
      };

    } catch (error) {
      console.error(`[FailedTransactionService] State reconciliation failed:`, error);
      
      return {
        success: false,
        error: error.message,
        userAction: 'manual_reconciliation_required'
      };
    }
  }

  /**
   * Execute user intervention
   * @param {Object} failureRecord - Failure record
   * @returns {Promise<Object>} - User intervention result
   */
  async executeUserIntervention(failureRecord) {
    const { transactionData, failureType } = failureRecord;
    
    console.log(`[FailedTransactionService] Executing user intervention for transaction: ${transactionData.type}`);

    // Create user notification
    const notification = this.createUserNotification(failureRecord);
    
    // Store notification for user
    this.userNotifications.set(failureRecord.id, notification);
    
    // Return user action required
    return {
      success: true,
      notification,
      userAction: this.getUserAction(failureType),
      requiresUserInput: true
    };
  }

  /**
   * Execute admin intervention
   * @param {Object} failureRecord - Failure record
   * @returns {Promise<Object>} - Admin intervention result
   */
  async executeAdminIntervention(failureRecord) {
    const { transactionData } = failureRecord;
    
    console.warn(`[FailedTransactionService] Admin intervention required for transaction: ${transactionData.type}`);

    // Create admin alert
    const adminAlert = this.createAdminAlert(failureRecord);
    
    // Add to admin queue
    this.retryQueue.set(failureRecord.id, {
      failureRecord,
      adminAlert,
      timestamp: new Date(),
      priority: 'high'
    });
    
    return {
      success: true,
      adminAlert,
      userAction: 'admin_intervention_required',
      estimatedResolution: '24_hours'
    };
  }

  /**
   * Reconcile state after recovery
   * @param {Object} failureRecord - Failure record
   * @returns {Promise<void>}
   */
  async reconcileState(failureRecord) {
    const { recoveryResult, transactionData } = failureRecord;
    
    if (recoveryResult.success) {
      try {
        // Update local storage with reconciled state
        if (recoveryResult.correctState) {
          localStorage.setItem(
            `frontend_state_${transactionData.wallet}`,
            JSON.stringify(recoveryResult.correctState)
          );
        }
        
        // Clear any cached transaction data
        localStorage.removeItem(`transaction_${transactionData.transactionId}`);
        
        // Reset state synchronization
        stateSynchronizationService.clearPendingOperations();
        
        console.log(`[FailedTransactionService] State reconciled for transaction: ${transactionData.type}`);
        
      } catch (error) {
        console.error(`[FailedTransactionService] State reconciliation failed:`, error);
      }
    }
  }

  /**
   * Notify user about transaction failure and recovery
   * @param {Object} failureRecord - Failure record
   * @returns {Promise<void>}
   */
  async notifyUser(failureRecord) {
    const { transactionData, failureType, recoveryResult } = failureRecord;
    
    try {
      // Create user-friendly notification
      const notification = {
        type: 'transaction_failure',
        severity: this.getNotificationSeverity(failureType),
        title: this.getNotificationTitle(failureType),
        message: this.getNotificationMessage(failureType, recoveryResult),
        action: recoveryResult.userAction,
        transactionId: failureRecord.id,
        timestamp: new Date()
      };
      
      // Store notification for user retrieval
      localStorage.setItem(
        `user_notification_${transactionData.wallet}_${failureRecord.id}`,
        JSON.stringify(notification)
      );
      
      // Dispatch custom event for UI components
      window.dispatchEvent(new CustomEvent('transactionFailure', {
        detail: notification
      }));
      
      console.log(`[FailedTransactionService] User notified about transaction failure: ${failureRecord.id}`);
      
    } catch (error) {
      console.error(`[FailedTransactionService] User notification failed:`, error);
    }
  }

  /**
   * Handle recovery failure
   * @param {Object} failureRecord - Failure record
   * @param {Error} recoveryError - Recovery error
   * @returns {Promise<void>}
   */
  async handleRecoveryFailure(failureRecord, recoveryError) {
    failureRecord.state = 'recovery_failed';
    failureRecord.finalError = recoveryError.message;
    
    console.error(`[FailedTransactionService] Recovery failed for transaction: ${failureRecord.id}`, {
      failureId: failureRecord.id,
      error: recoveryError.message,
      recoveryAttempts: failureRecord.recoveryAttempts
    });
    
    // Add to recovery queue for manual intervention
    this.retryQueue.set(failureRecord.id, {
      failureRecord,
      recoveryError: recoveryError.message,
      timestamp: new Date(),
      priority: 'critical'
    });
    
    // Save failure record to local storage
    this.saveFailureRecord(failureRecord);
  }

  // Helper methods
  generateFailureId() {
    return `failure_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  getFrontendState(transactionData) {
    const { wallet } = transactionData;
    const state = localStorage.getItem(`frontend_state_${wallet}`);
    return state ? JSON.parse(state) : null;
  }

  async getBackendState(transactionData) {
    try {
      const response = await apiClient.get(`/api/transaction/state/${transactionData.transactionId}`);
      return response.data;
    } catch (error) {
      console.error(`[FailedTransactionService] Failed to get backend state:`, error);
      return null;
    }
  }

  async checkPriceInconsistency(transactionData) {
    try {
      const priceSync = await realTimePriceSyncService.validatePrices();
      return !priceSync.consistent;
    } catch (error) {
      return false;
    }
  }

  compareStates(frontendState, backendState) {
    if (!frontendState || !backendState) {
      return { consistent: false, differences: ['Missing state data'] };
    }
    
    const differences = [];
    
    // Compare key fields
    if (frontendState.balance !== backendState.balance) {
      differences.push('Balance mismatch');
    }
    
    if (frontendState.tokens !== backendState.tokens) {
      differences.push('Token balance mismatch');
    }
    
    return {
      consistent: differences.length === 0,
      differences
    };
  }

  determineImpactLevel(transactionData, partialExecution, stateConsistency) {
    if (partialExecution.detected) return 'high';
    if (!stateConsistency.consistent) return 'medium';
    return 'low';
  }

  async checkFundsAtRisk(transactionData, partialExecution) {
    return partialExecution.detected;
  }

  canAutoRecover(failureType, partialExecution, stateConsistency) {
    return failureType === FAILURE_TYPES.NETWORK_TIMEOUT && 
           !partialExecution.detected && 
           stateConsistency.consistent;
  }

  async retryTransaction(transactionData, attempt) {
    // Implementation would retry the transaction
    throw new Error('Retry not implemented');
  }

  async determineCorrectState(frontendState, backendState) {
    // Prefer backend state as source of truth
    return backendState || frontendState;
  }

  async reconcileStates(frontendState, backendState, correctState) {
    // Update frontend state to match correct state
    if (correctState) {
      localStorage.setItem(`frontend_state_${correctState.wallet}`, JSON.stringify(correctState));
    }
    
    return { success: true };
  }

  createUserNotification(failureRecord) {
    return {
      id: failureRecord.id,
      type: 'transaction_failure',
      message: `Transaction failed: ${failureRecord.error.message}`,
      timestamp: new Date()
    };
  }

  createAdminAlert(failureRecord) {
    return {
      id: failureRecord.id,
      type: 'admin_intervention_required',
      severity: 'high',
      message: `Critical transaction failure requires admin intervention`,
      timestamp: new Date()
    };
  }

  getNotificationSeverity(failureType) {
    const severityMap = {
      [FAILURE_TYPES.NETWORK_TIMEOUT]: 'warning',
      [FAILURE_TYPES.INSUFFICIENT_FUNDS]: 'info',
      [FAILURE_TYPES.INVALID_SIGNATURE]: 'error',
      [FAILURE_TYPES.CONTRACT_ERROR]: 'error',
      [FAILURE_TYPES.RPC_ERROR]: 'warning',
      [FAILURE_TYPES.STATE_INCONSISTENCY]: 'error',
      [FAILURE_TYPES.USER_CANCELLED]: 'info',
      [FAILURE_TYPES.UNKNOWN]: 'error'
    };
    return severityMap[failureType] || 'error';
  }

  getNotificationTitle(failureType) {
    const titleMap = {
      [FAILURE_TYPES.NETWORK_TIMEOUT]: 'Transaction Timeout',
      [FAILURE_TYPES.INSUFFICIENT_FUNDS]: 'Insufficient Funds',
      [FAILURE_TYPES.INVALID_SIGNATURE]: 'Transaction Failed',
      [FAILURE_TYPES.CONTRACT_ERROR]: 'Contract Error',
      [FAILURE_TYPES.RPC_ERROR]: 'Network Error',
      [FAILURE_TYPES.STATE_INCONSISTENCY]: 'State Error',
      [FAILURE_TYPES.USER_CANCELLED]: 'Transaction Cancelled',
      [FAILURE_TYPES.UNKNOWN]: 'Transaction Error'
    };
    return titleMap[failureType] || 'Transaction Error';
  }

  getNotificationMessage(failureType, recoveryResult) {
    if (recoveryResult.success) {
      return 'Your transaction has been automatically recovered.';
    }
    
    const messageMap = {
      [FAILURE_TYPES.NETWORK_TIMEOUT]: 'Network timeout occurred. Please try again.',
      [FAILURE_TYPES.INSUFFICIENT_FUNDS]: 'Insufficient funds for this transaction.',
      [FAILURE_TYPES.INVALID_SIGNATURE]: 'Transaction signature is invalid.',
      [FAILURE_TYPES.CONTRACT_ERROR]: 'Smart contract error occurred.',
      [FAILURE_TYPES.RPC_ERROR]: 'Network connection error.',
      [FAILURE_TYPES.STATE_INCONSISTENCY]: 'State inconsistency detected.',
      [FAILURE_TYPES.USER_CANCELLED]: 'Transaction was cancelled by user.',
      [FAILURE_TYPES.UNKNOWN]: 'An unknown error occurred.'
    };
    return messageMap[failureType] || 'An error occurred with your transaction.';
  }

  getUserAction(failureType) {
    const actionMap = {
      [FAILURE_TYPES.NETWORK_TIMEOUT]: 'retry_transaction',
      [FAILURE_TYPES.INSUFFICIENT_FUNDS]: 'add_funds',
      [FAILURE_TYPES.INVALID_SIGNATURE]: 'reconnect_wallet',
      [FAILURE_TYPES.CONTRACT_ERROR]: 'contact_support',
      [FAILURE_TYPES.RPC_ERROR]: 'retry_transaction',
      [FAILURE_TYPES.STATE_INCONSISTENCY]: 'refresh_page',
      [FAILURE_TYPES.USER_CANCELLED]: 'none',
      [FAILURE_TYPES.UNKNOWN]: 'contact_support'
    };
    return actionMap[failureType] || 'contact_support';
  }

  saveFailureRecord(failureRecord) {
    try {
      const failures = JSON.parse(localStorage.getItem('failed_transactions') || '[]');
      failures.push({
        id: failureRecord.id,
        timestamp: failureRecord.startTime,
        type: failureRecord.transactionData.type,
        error: failureRecord.error.message,
        state: failureRecord.state
      });
      
      // Keep only last 50 failures
      if (failures.length > 50) {
        failures.splice(0, failures.length - 50);
      }
      
      localStorage.setItem('failed_transactions', JSON.stringify(failures));
    } catch (error) {
      console.error(`[FailedTransactionService] Failed to save failure record:`, error);
    }
  }

  /**
   * Get failed transaction by ID
   * @param {string} failureId - Failure ID
   * @returns {Object|null} - Failure record
   */
  getFailedTransaction(failureId) {
    return this.failedTransactions.get(failureId) || null;
  }

  /**
   * Get user notifications
   * @param {string} wallet - User wallet
   * @returns {Array} - User notifications
   */
  async getUserNotifications(wallet) {
    const notifications = [];
    
    // Get notifications from localStorage
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key && key.startsWith(`user_notification_${wallet}_`)) {
        try {
          const notification = JSON.parse(localStorage.getItem(key));
          notifications.push(notification);
        } catch (error) {
          console.error(`[FailedTransactionService] Failed to parse notification:`, error);
        }
      }
    }
    
    return notifications;
  }

  /**
   * Get retry queue (for admin)
   * @returns {Array} - Retry queue
   */
  getRetryQueue() {
    return Array.from(this.retryQueue.values());
  }

  /**
   * Clear old notifications
   * @param {number} maxAge - Maximum age in milliseconds
   */
  clearOldNotifications(maxAge = 24 * 60 * 60 * 1000) { // 24 hours
    const cutoff = Date.now() - maxAge;
    
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key && key.startsWith('user_notification_')) {
        try {
          const notification = JSON.parse(localStorage.getItem(key));
          if (notification.timestamp < cutoff) {
            localStorage.removeItem(key);
          }
        } catch (error) {
          // Remove invalid notifications
          localStorage.removeItem(key);
        }
      }
    }
  }
}

export default new FailedTransactionService(); 