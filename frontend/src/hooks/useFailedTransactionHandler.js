/**
 * useFailedTransactionHandler Hook
 * 
 * React hook for handling failed transactions and providing
 * user-friendly error handling and recovery options.
 * 
 * Features:
 * 1. Automatic transaction failure detection
 * 2. User-friendly error messages
 * 3. Recovery action suggestions
 * 4. State reconciliation
 * 5. Notification management
 */

import { useState, useEffect, useCallback, useRef } from 'react';
import failedTransactionService, { FAILURE_TYPES, RECOVERY_STRATEGIES } from '../services/failed-transaction-service.js';

export const useFailedTransactionHandler = (wallet) => {
  const [failedTransactions, setFailedTransactions] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [lastError, setLastError] = useState(null);
  const processingRef = useRef(false);

  // Load failed transactions and notifications on mount
  useEffect(() => {
    if (wallet) {
      loadFailedTransactions();
      loadNotifications();
      setupEventListeners();
    }

    return () => {
      cleanupEventListeners();
    };
  }, [wallet]);

  // Clear old notifications periodically
  useEffect(() => {
    const interval = setInterval(() => {
      failedTransactionService.clearOldNotifications();
      loadNotifications();
    }, 60000); // Every minute

    return () => clearInterval(interval);
  }, []);

  /**
   * Handle a failed transaction
   * @param {Object} transactionData - Transaction data
   * @param {Error} error - Error that occurred
   * @param {Object} context - Additional context
   * @returns {Promise<Object>} - Recovery result
   */
  const handleFailedTransaction = useCallback(async (transactionData, error, context = {}) => {
    if (processingRef.current) {
      console.warn('[useFailedTransactionHandler] Already processing a failure, skipping');
      return null;
    }

    processingRef.current = true;
    setIsProcessing(true);
    setLastError(null);

    try {
      console.log('[useFailedTransactionHandler] Handling failed transaction:', {
        type: transactionData.type,
        error: error.message
      });

      // Add wallet to transaction data if not present
      const enrichedTransactionData = {
        ...transactionData,
        wallet: transactionData.wallet || wallet
      };

      // Handle the failure
      const result = await failedTransactionService.handleFailedTransaction(
        enrichedTransactionData,
        error,
        context
      );

      // Update local state
      await loadFailedTransactions();
      await loadNotifications();

      // Set last error for UI display
      setLastError({
        message: error.message,
        type: result.failureType,
        userAction: result.userAction,
        timestamp: new Date()
      });

      // Show user-friendly notification
      showUserNotification(result);

      return result;

    } catch (handlingError) {
      console.error('[useFailedTransactionHandler] Failed to handle transaction failure:', handlingError);

      setLastError({
        message: 'Failed to handle transaction error. Please contact support.',
        type: FAILURE_TYPES.UNKNOWN,
        userAction: 'contact_support',
        timestamp: new Date()
      });

      return null;
    } finally {
      processingRef.current = false;
      setIsProcessing(false);
    }
  }, [wallet]);

  /**
   * Retry a failed transaction
   * @param {string} failureId - Failure ID
   * @param {Function} retryFunction - Function to retry the transaction
   * @returns {Promise<Object>} - Retry result
   */
  const retryTransaction = useCallback(async (failureId, retryFunction) => {
    if (!retryFunction || typeof retryFunction !== 'function') {
      throw new Error('Retry function is required');
    }

    setIsProcessing(true);

    try {
      console.log('[useFailedTransactionHandler] Retrying transaction:', failureId);

      // Execute retry function
      const result = await retryFunction();

      // Remove from failed transactions if successful
      if (result.success) {
        await loadFailedTransactions();
        await loadNotifications();
      }

      return result;

    } catch (error) {
      console.error('[useFailedTransactionHandler] Retry failed:', error);

      // Handle the retry failure
      await handleFailedTransaction(
        { type: 'retry', failureId },
        error,
        { isRetry: true }
      );

      throw error;
    } finally {
      setIsProcessing(false);
    }
  }, [handleFailedTransaction]);

  /**
   * Dismiss a notification
   * @param {string} notificationId - Notification ID
   */
  const dismissNotification = useCallback(async (notificationId) => {
    try {
      // Remove from localStorage
      const key = `user_notification_${wallet}_${notificationId}`;
      localStorage.removeItem(key);

      // Update local state
      await loadNotifications();

    } catch (error) {
      console.error('[useFailedTransactionHandler] Failed to dismiss notification:', error);
    }
  }, [wallet]);

  /**
   * Clear all notifications
   */
  const clearAllNotifications = useCallback(async () => {
    try {
      // Clear all notifications for this wallet
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key && key.startsWith(`user_notification_${wallet}_`)) {
          localStorage.removeItem(key);
        }
      }

      // Update local state
      setNotifications([]);

    } catch (error) {
      console.error('[useFailedTransactionHandler] Failed to clear notifications:', error);
    }
  }, [wallet]);

  /**
   * Get recovery suggestions for a failure type
   * @param {string} failureType - Failure type
   * @returns {Array} - Recovery suggestions
   */
  const getRecoverySuggestions = useCallback((failureType) => {
    const suggestions = {
      [FAILURE_TYPES.NETWORK_TIMEOUT]: [
        'Check your internet connection',
        'Try again in a few moments',
        'Switch to a different network if possible'
      ],
      [FAILURE_TYPES.INSUFFICIENT_FUNDS]: [
        'Add more SOL to your wallet',
        'Check your wallet balance',
        'Reduce the transaction amount'
      ],
      [FAILURE_TYPES.INVALID_SIGNATURE]: [
        'Reconnect your wallet',
        'Try signing the transaction again',
        'Check if your wallet is unlocked'
      ],
      [FAILURE_TYPES.CONTRACT_ERROR]: [
        'Contact support for assistance',
        'Check if the token is still available',
        'Try a smaller transaction amount'
      ],
      [FAILURE_TYPES.RPC_ERROR]: [
        'Try again in a few moments',
        'Refresh the page',
        'Contact support if the issue persists'
      ],
      [FAILURE_TYPES.STATE_INCONSISTENCY]: [
        'Refresh the page to sync state',
        'Clear your browser cache',
        'Contact support if the issue persists'
      ],
      [FAILURE_TYPES.USER_CANCELLED]: [
        'No action required',
        'You can try the transaction again'
      ],
      [FAILURE_TYPES.UNKNOWN]: [
        'Contact support for assistance',
        'Try refreshing the page',
        'Check your wallet connection'
      ]
    };

    return suggestions[failureType] || suggestions[FAILURE_TYPES.UNKNOWN];
  }, []);

  /**
   * Execute a user action
   * @param {string} userAction - User action to execute
   * @param {Object} context - Additional context
   */
  const executeUserAction = useCallback(async (userAction, context = {}) => {
    try {
      console.log('[useFailedTransactionHandler] Executing user action:', userAction);

      switch (userAction) {
        case 'retry_transaction':
          // This would be handled by the calling component
          break;

        case 'add_funds':
          // Redirect to wallet or show fund addition UI
          window.open('https://solana.com/ecosystem/wallets', '_blank');
          break;

        case 'reconnect_wallet':
          // Trigger wallet reconnection
          window.dispatchEvent(new CustomEvent('reconnectWallet'));
          break;

        case 'refresh_page':
          window.location.reload();
          break;

        case 'contact_support':
          // Open support chat or email
          window.open('mailto:support@Trustfun.com', '_blank');
          break;

        case 'admin_intervention_required':
          // Show admin intervention message
          alert('This issue requires admin intervention. Please contact support.');
          break;

        default:
          console.warn('[useFailedTransactionHandler] Unknown user action:', userAction);
      }

    } catch (error) {
      console.error('[useFailedTransactionHandler] Failed to execute user action:', error);
    }
  }, []);

  // Helper functions
  const loadFailedTransactions = useCallback(async () => {
    try {
      const failures = JSON.parse(localStorage.getItem('failed_transactions') || '[]');
      setFailedTransactions(failures);
    } catch (error) {
      console.error('[useFailedTransactionHandler] Failed to load failed transactions:', error);
      setFailedTransactions([]);
    }
  }, []);

  const loadNotifications = useCallback(async () => {
    try {
      if (wallet) {
        const userNotifications = await failedTransactionService.getUserNotifications(wallet);
        setNotifications(userNotifications);
      }
    } catch (error) {
      console.error('[useFailedTransactionHandler] Failed to load notifications:', error);
      setNotifications([]);
    }
  }, [wallet]);

  const setupEventListeners = useCallback(() => {
    const handleTransactionFailure = (event) => {
      const { detail } = event;
      setNotifications(prev => [...prev, detail]);
    };

    window.addEventListener('transactionFailure', handleTransactionFailure);

    return () => {
      window.removeEventListener('transactionFailure', handleTransactionFailure);
    };
  }, []);

  const cleanupEventListeners = useCallback(() => {
    // Event listeners are cleaned up in the useEffect cleanup
  }, []);

  const showUserNotification = useCallback((result) => {
    const { userAction, recoveryStrategy } = result;

    // Create user-friendly message
    let message = 'Transaction failed. ';

    switch (recoveryStrategy) {
      case RECOVERY_STRATEGIES.AUTOMATIC_RETRY:
        message += 'Retrying automatically...';
        break;
      case RECOVERY_STRATEGIES.MANUAL_ROLLBACK:
        message += 'Your funds are being returned.';
        break;
      case RECOVERY_STRATEGIES.STATE_RECONCILIATION:
        message += 'State is being reconciled.';
        break;
      case RECOVERY_STRATEGIES.USER_INTERVENTION:
        message += 'Please check your wallet and try again.';
        break;
      case RECOVERY_STRATEGIES.ADMIN_INTERVENTION:
        message += 'Our team has been notified.';
        break;
      default:
        message += 'Please try again.';
    }

    // Show notification (you can customize this based on your UI)
    if (typeof window !== 'undefined' && window.showNotification) {
      window.showNotification(message, 'error');
    } else {
      console.log('[useFailedTransactionHandler] Notification:', message);
    }
  }, []);

  return {
    // State
    failedTransactions,
    notifications,
    isProcessing,
    lastError,

    // Actions
    handleFailedTransaction,
    retryTransaction,
    dismissNotification,
    clearAllNotifications,
    executeUserAction,

    // Utilities
    getRecoverySuggestions,
    FAILURE_TYPES,
    RECOVERY_STRATEGIES
  };
};

export default useFailedTransactionHandler; 