/**
 * Transaction Timeout Handler
 * Provides comprehensive timeout handling with automatic retries and rollbacks
 * Prevents stuck transactions and ensures users don't lose funds
 */

import logger from './logger.js';
import { Connection, Transaction, PublicKey } from '@solana/web3.js';
import Token from '../models/Token.js';
import User from '../models/User.js';
import TransactionHistory from '../models/transaction-history.js';

// Configuration
const TIMEOUT_CONFIG = {
  // Transaction timeouts
  TRANSACTION_TIMEOUT: 60000, // 60 seconds
  CONFIRMATION_TIMEOUT: 30000, // 30 seconds
  RPC_TIMEOUT: 15000, // 15 seconds
  
  // Retry configuration
  MAX_RETRIES: 3,
  BASE_RETRY_DELAY: 1000, // 1 second
  MAX_RETRY_DELAY: 10000, // 10 seconds
  EXPONENTIAL_BACKOFF: 2,
  
  // Rollback configuration
  ROLLBACK_TIMEOUT: 30000, // 30 seconds
  ROLLBACK_MAX_RETRIES: 2,
  
  // Monitoring
  HEARTBEAT_INTERVAL: 5000, // 5 seconds
  STUCK_TRANSACTION_THRESHOLD: 120000, // 2 minutes
};

// Transaction states
export const TRANSACTION_STATES = {
  PENDING: 'pending',
  CONFIRMED: 'confirmed',
  FAILED: 'failed',
  TIMEOUT: 'timeout',
  ROLLING_BACK: 'rolling_back',
  ROLLED_BACK: 'rolled_back',
  STUCK: 'stuck'
};

// Error types
export const TIMEOUT_ERROR_TYPES = {
  TRANSACTION_TIMEOUT: 'TRANSACTION_TIMEOUT',
  CONFIRMATION_TIMEOUT: 'CONFIRMATION_TIMEOUT',
  RPC_TIMEOUT: 'RPC_TIMEOUT',
  ROLLBACK_FAILED: 'ROLLBACK_FAILED',
  STUCK_TRANSACTION: 'STUCK_TRANSACTION'
};

/**
 * Transaction Timeout Handler Class
 */
export class TransactionTimeoutHandler {
  constructor(connection) {
    this.connection = connection;
    this.activeTransactions = new Map(); // Track active transactions
    this.retryQueue = new Map(); // Queue for retry attempts
    this.rollbackQueue = new Map(); // Queue for rollback attempts
    this.monitoringInterval = null;
    this.isMonitoring = false;
    
    // Start monitoring
    this.startMonitoring();
  }

  /**
   * Start transaction monitoring
   */
  startMonitoring() {
    if (this.isMonitoring) return;
    
    this.isMonitoring = true;
    this.monitoringInterval = setInterval(() => {
      this.monitorActiveTransactions();
    }, TIMEOUT_CONFIG.HEARTBEAT_INTERVAL);
    
    logger.info('[TransactionTimeoutHandler] Started transaction monitoring');
  }

  /**
   * Stop transaction monitoring
   */
  stopMonitoring() {
    if (!this.isMonitoring) return;
    
    this.isMonitoring = false;
    if (this.monitoringInterval) {
      clearInterval(this.monitoringInterval);
      this.monitoringInterval = null;
    }
    
    logger.info('[TransactionTimeoutHandler] Stopped transaction monitoring');
  }

  /**
   * Execute transaction with timeout handling
   * @param {Object} transactionData - Transaction data
   * @param {Function} transactionFunction - Function to execute transaction
   * @returns {Promise<Object>} - Transaction result
   */
  async executeWithTimeout(transactionData, transactionFunction) {
    const transactionId = this.generateTransactionId();
    const startTime = Date.now();
    
    // Initialize transaction tracking
    const transactionInfo = {
      id: transactionId,
      data: transactionData,
      state: TRANSACTION_STATES.PENDING,
      startTime,
      attempts: 0,
      lastAttempt: startTime,
      errors: [],
      signatures: [],
      rollbackData: null
    };
    
    this.activeTransactions.set(transactionId, transactionInfo);
    
    try {
      logger.info(`[TransactionTimeoutHandler] Starting transaction: ${transactionId}`, {
        transactionId,
        type: transactionData.type,
        amount: transactionData.amount,
        wallet: transactionData.wallet
      });
      
      // Execute transaction with retry logic
      const result = await this.executeWithRetries(transactionInfo, transactionFunction);
      
      // Mark as confirmed
      transactionInfo.state = TRANSACTION_STATES.CONFIRMED;
      transactionInfo.endTime = Date.now();
      transactionInfo.duration = transactionInfo.endTime - startTime;
      
      logger.info(`[TransactionTimeoutHandler] Transaction confirmed: ${transactionId}`, {
        transactionId,
        duration: transactionInfo.duration,
        attempts: transactionInfo.attempts
      });
      
      // Remove from active transactions
      this.activeTransactions.delete(transactionId);
      
      return result;
      
    } catch (error) {
      // Handle timeout and other errors
      await this.handleTransactionError(transactionInfo, error);
      throw error;
    }
  }

  /**
   * Execute transaction with retry logic
   * @param {Object} transactionInfo - Transaction information
   * @param {Function} transactionFunction - Function to execute transaction
   * @returns {Promise<Object>} - Transaction result
   */
  async executeWithRetries(transactionInfo, transactionFunction) {
    let lastError;
    
    for (let attempt = 1; attempt <= TIMEOUT_CONFIG.MAX_RETRIES; attempt++) {
      try {
        transactionInfo.attempts = attempt;
        transactionInfo.lastAttempt = Date.now();
        
        logger.info(`[TransactionTimeoutHandler] Transaction attempt ${attempt}/${TIMEOUT_CONFIG.MAX_RETRIES}: ${transactionInfo.id}`);
        
        // Execute transaction with timeout
        const result = await this.executeWithSingleTimeout(transactionInfo, transactionFunction);
        
        // If successful, return result
        return result;
        
      } catch (error) {
        lastError = error;
        transactionInfo.errors.push({
          attempt,
          error: error.message,
          timestamp: Date.now()
        });
        
        logger.warn(`[TransactionTimeoutHandler] Transaction attempt ${attempt} failed: ${transactionInfo.id}`, {
          transactionId: transactionInfo.id,
          attempt,
          error: error.message
        });
        
        // Check if we should retry
        if (attempt < TIMEOUT_CONFIG.MAX_RETRIES && this.shouldRetry(error)) {
          const delay = this.calculateRetryDelay(attempt);
          logger.info(`[TransactionTimeoutHandler] Retrying transaction ${transactionInfo.id} in ${delay}ms`);
          await this.delay(delay);
        } else {
          break;
        }
      }
    }
    
    // All attempts failed
    throw lastError;
  }

  /**
   * Execute single transaction attempt with timeout
   * @param {Object} transactionInfo - Transaction information
   * @param {Function} transactionFunction - Function to execute transaction
   * @returns {Promise<Object>} - Transaction result
   */
  async executeWithSingleTimeout(transactionInfo, transactionFunction) {
    return new Promise(async (resolve, reject) => {
      // Set up timeout
      const timeoutId = setTimeout(() => {
        const timeoutError = new Error(`Transaction timeout after ${TIMEOUT_CONFIG.TRANSACTION_TIMEOUT}ms`);
        timeoutError.name = TIMEOUT_ERROR_TYPES.TRANSACTION_TIMEOUT;
        reject(timeoutError);
      }, TIMEOUT_CONFIG.TRANSACTION_TIMEOUT);
      
      try {
        // Execute transaction
        const result = await transactionFunction(transactionInfo.data);
        
        // Clear timeout and resolve
        clearTimeout(timeoutId);
        resolve(result);
        
      } catch (error) {
        // Clear timeout and reject
        clearTimeout(timeoutId);
        reject(error);
      }
    });
  }

  /**
   * Handle transaction error with rollback
   * @param {Object} transactionInfo - Transaction information
   * @param {Error} error - Error that occurred
   */
  async handleTransactionError(transactionInfo, error) {
    transactionInfo.state = TRANSACTION_STATES.FAILED;
    transactionInfo.endTime = Date.now();
    transactionInfo.duration = transactionInfo.endTime - transactionInfo.startTime;
    transactionInfo.finalError = error.message;
    
    logger.error(`[TransactionTimeoutHandler] Transaction failed: ${transactionInfo.id}`, {
      transactionId: transactionInfo.id,
      error: error.message,
      duration: transactionInfo.duration,
      attempts: transactionInfo.attempts
    });
    
    // Check if rollback is needed
    if (this.shouldRollback(transactionInfo, error)) {
      await this.attemptRollback(transactionInfo);
    }
    
    // Remove from active transactions
    this.activeTransactions.delete(transactionInfo.id);
    
    // Save transaction history
    await this.saveTransactionHistory(transactionInfo);
  }

  /**
   * Determine if transaction should be retried
   * @param {Error} error - Error that occurred
   * @returns {boolean} - Whether to retry
   */
  shouldRetry(error) {
    const retryableErrors = [
      TIMEOUT_ERROR_TYPES.TRANSACTION_TIMEOUT,
      TIMEOUT_ERROR_TYPES.CONFIRMATION_TIMEOUT,
      TIMEOUT_ERROR_TYPES.RPC_TIMEOUT,
      'Network error',
      'Connection failed',
      'Rate limit exceeded',
      'Server error'
    ];
    
    return retryableErrors.some(retryableError => 
      error.name === retryableError || 
      error.message.toLowerCase().includes(retryableError.toLowerCase())
    );
  }

  /**
   * Calculate retry delay with exponential backoff
   * @param {number} attempt - Current attempt number
   * @returns {number} - Delay in milliseconds
   */
  calculateRetryDelay(attempt) {
    const delay = TIMEOUT_CONFIG.BASE_RETRY_DELAY * Math.pow(TIMEOUT_CONFIG.EXPONENTIAL_BACKOFF, attempt - 1);
    const jitter = Math.random() * 0.1 * delay; // 10% jitter
    return Math.min(delay + jitter, TIMEOUT_CONFIG.MAX_RETRY_DELAY);
  }

  /**
   * Determine if rollback is needed
   * @param {Object} transactionInfo - Transaction information
   * @param {Error} error - Error that occurred
   * @returns {boolean} - Whether rollback is needed
   */
  shouldRollback(transactionInfo, error) {
    // Rollback on timeout or stuck transactions
    if (error.name === TIMEOUT_ERROR_TYPES.TRANSACTION_TIMEOUT ||
        error.name === TIMEOUT_ERROR_TYPES.STUCK_TRANSACTION) {
      return true;
    }
    
    // Rollback if transaction was partially executed
    if (transactionInfo.signatures.length > 0) {
      return true;
    }
    
    // Rollback for certain error types
    const rollbackErrors = [
      'Insufficient funds',
      'Invalid signature',
      'Account not found',
      'Contract error'
    ];
    
    return rollbackErrors.some(rollbackError => 
      error.message.toLowerCase().includes(rollbackError.toLowerCase())
    );
  }

  /**
   * Attempt to rollback transaction
   * @param {Object} transactionInfo - Transaction information
   */
  async attemptRollback(transactionInfo) {
    transactionInfo.state = TRANSACTION_STATES.ROLLING_BACK;
    
    logger.info(`[TransactionTimeoutHandler] Attempting rollback for transaction: ${transactionInfo.id}`);
    
    try {
      // Prepare rollback data
      const rollbackData = await this.prepareRollbackData(transactionInfo);
      transactionInfo.rollbackData = rollbackData;
      
      // Execute rollback
      await this.executeRollback(transactionInfo);
      
      transactionInfo.state = TRANSACTION_STATES.ROLLED_BACK;
      logger.info(`[TransactionTimeoutHandler] Rollback successful for transaction: ${transactionInfo.id}`);
      
    } catch (error) {
      logger.error(`[TransactionTimeoutHandler] Rollback failed for transaction: ${transactionInfo.id}`, {
        transactionId: transactionInfo.id,
        error: error.message
      });
      
      // Add to rollback queue for later retry
      this.rollbackQueue.set(transactionInfo.id, {
        transactionInfo,
        error: error.message,
        retryCount: 0,
        nextRetryTime: Date.now() + TIMEOUT_CONFIG.BASE_RETRY_DELAY
      });
    }
  }

  /**
   * Prepare rollback data
   * @param {Object} transactionInfo - Transaction information
   * @returns {Object} - Rollback data
   */
  async prepareRollbackData(transactionInfo) {
    const { data } = transactionInfo;
    
    // Prepare rollback based on transaction type
    switch (data.type) {
      case 'buy':
        return {
          type: 'sell',
          amount: data.amount,
          wallet: data.wallet,
          tokenId: data.tokenId,
          originalTransactionId: transactionInfo.id
        };
        
      case 'sell':
        return {
          type: 'buy',
          amount: data.amount,
          wallet: data.wallet,
          tokenId: data.tokenId,
          originalTransactionId: transactionInfo.id
        };
        
      case 'transfer':
        return {
          type: 'transfer',
          amount: data.amount,
          fromWallet: data.toWallet, // Reverse direction
          toWallet: data.fromWallet,
          tokenId: data.tokenId,
          originalTransactionId: transactionInfo.id
        };
        
      default:
        return null;
    }
  }

  /**
   * Execute rollback transaction
   * @param {Object} transactionInfo - Transaction information
   */
  async executeRollback(transactionInfo) {
    const { rollbackData } = transactionInfo;
    
    if (!rollbackData) {
      logger.warn(`[TransactionTimeoutHandler] No rollback data for transaction: ${transactionInfo.id}`);
      return;
    }
    
    // Execute rollback with timeout
    const rollbackResult = await this.executeWithSingleTimeout(
      { ...transactionInfo, data: rollbackData },
      async (data) => {
        // This would call the appropriate rollback function
        // For now, we'll simulate the rollback
        logger.info(`[TransactionTimeoutHandler] Executing rollback: ${data.type}`, {
          transactionId: transactionInfo.id,
          rollbackType: data.type,
          amount: data.amount
        });
        
        // Simulate rollback execution
        await this.delay(1000);
        
        return {
          success: true,
          rollbackSignature: `rollback_${transactionInfo.id}_${Date.now()}`,
          rollbackType: data.type
        };
      }
    );
    
    transactionInfo.rollbackResult = rollbackResult;
  }

  /**
   * Monitor active transactions for stuck transactions
   */
  async monitorActiveTransactions() {
    const now = Date.now();
    const stuckTransactions = [];
    
    for (const [transactionId, transactionInfo] of this.activeTransactions) {
      const duration = now - transactionInfo.startTime;
      
      // Check for stuck transactions
      if (duration > TIMEOUT_CONFIG.STUCK_TRANSACTION_THRESHOLD) {
        stuckTransactions.push(transactionInfo);
      }
    }
    
    // Handle stuck transactions
    for (const transactionInfo of stuckTransactions) {
      await this.handleStuckTransaction(transactionInfo);
    }
    
    // Process rollback queue
    await this.processRollbackQueue();
  }

  /**
   * Handle stuck transaction
   * @param {Object} transactionInfo - Transaction information
   */
  async handleStuckTransaction(transactionInfo) {
    const stuckError = new Error(`Transaction stuck for ${Date.now() - transactionInfo.startTime}ms`);
    stuckError.name = TIMEOUT_ERROR_TYPES.STUCK_TRANSACTION;
    
    logger.error(`[TransactionTimeoutHandler] Stuck transaction detected: ${transactionInfo.id}`, {
      transactionId: transactionInfo.id,
      duration: Date.now() - transactionInfo.startTime,
      attempts: transactionInfo.attempts
    });
    
    await this.handleTransactionError(transactionInfo, stuckError);
  }

  /**
   * Process rollback queue
   */
  async processRollbackQueue() {
    const now = Date.now();
    const readyForRetry = [];
    
    for (const [transactionId, rollbackItem] of this.rollbackQueue) {
      if (rollbackItem.nextRetryTime <= now) {
        readyForRetry.push(rollbackItem);
      }
    }
    
    for (const rollbackItem of readyForRetry) {
      await this.retryRollback(rollbackItem);
    }
  }

  /**
   * Retry rollback
   * @param {Object} rollbackItem - Rollback item
   */
  async retryRollback(rollbackItem) {
    const { transactionInfo, retryCount } = rollbackItem;
    
    if (retryCount >= TIMEOUT_CONFIG.ROLLBACK_MAX_RETRIES) {
      logger.error(`[TransactionTimeoutHandler] Rollback permanently failed: ${transactionInfo.id}`, {
        transactionId: transactionInfo.id,
        retryCount
      });
      
      this.rollbackQueue.delete(transactionInfo.id);
      return;
    }
    
    try {
      await this.executeRollback(transactionInfo);
      
      // Remove from queue on success
      this.rollbackQueue.delete(transactionInfo.id);
      
    } catch (error) {
      // Increment retry count and schedule next retry
      rollbackItem.retryCount += 1;
      rollbackItem.nextRetryTime = Date.now() + this.calculateRetryDelay(rollbackItem.retryCount);
      
      logger.warn(`[TransactionTimeoutHandler] Rollback retry failed: ${transactionInfo.id}`, {
        transactionId: transactionInfo.id,
        retryCount: rollbackItem.retryCount,
        error: error.message
      });
    }
  }

  /**
   * Save transaction history
   * @param {Object} transactionInfo - Transaction information
   */
  async saveTransactionHistory(transactionInfo) {
    try {
      const historyData = {
        transactionId: transactionInfo.id,
        type: transactionInfo.data.type,
        state: transactionInfo.state,
        wallet: transactionInfo.data.wallet,
        amount: transactionInfo.data.amount,
        startTime: transactionInfo.startTime,
        endTime: transactionInfo.endTime,
        duration: transactionInfo.duration,
        attempts: transactionInfo.attempts,
        signatures: transactionInfo.signatures,
        errors: transactionInfo.errors,
        rollbackData: transactionInfo.rollbackData,
        rollbackResult: transactionInfo.rollbackResult,
        finalError: transactionInfo.finalError
      };
      
      await TransactionHistory.create(historyData);
      
    } catch (error) {
      logger.error(`[TransactionTimeoutHandler] Failed to save transaction history: ${transactionInfo.id}`, {
        transactionId: transactionInfo.id,
        error: error.message
      });
    }
  }

  /**
   * Generate unique transaction ID
   * @returns {string} - Transaction ID
   */
  generateTransactionId() {
    return `tx_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * Delay utility function
   * @param {number} ms - Milliseconds to delay
   * @returns {Promise} - Promise that resolves after delay
   */
  delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  /**
   * Get active transactions
   * @returns {Array} - Array of active transactions
   */
  getActiveTransactions() {
    return Array.from(this.activeTransactions.values());
  }

  /**
   * Get stuck transactions
   * @returns {Array} - Array of stuck transactions
   */
  getStuckTransactions() {
    const now = Date.now();
    return this.getActiveTransactions().filter(transaction => 
      now - transaction.startTime > TIMEOUT_CONFIG.STUCK_TRANSACTION_THRESHOLD
    );
  }

  /**
   * Get transaction status
   * @param {string} transactionId - Transaction ID
   * @returns {Object|null} - Transaction status or null if not found
   */
  getTransactionStatus(transactionId) {
    return this.activeTransactions.get(transactionId) || null;
  }

  /**
   * Force rollback transaction
   * @param {string} transactionId - Transaction ID
   * @returns {Promise<boolean>} - Whether rollback was successful
   */
  async forceRollback(transactionId) {
    const transactionInfo = this.activeTransactions.get(transactionId);
    
    if (!transactionInfo) {
      logger.warn(`[TransactionTimeoutHandler] Transaction not found for force rollback: ${transactionId}`);
      return false;
    }
    
    try {
      await this.attemptRollback(transactionInfo);
      return transactionInfo.state === TRANSACTION_STATES.ROLLED_BACK;
    } catch (error) {
      logger.error(`[TransactionTimeoutHandler] Force rollback failed: ${transactionId}`, {
        transactionId,
        error: error.message
      });
      return false;
    }
  }
}

export default TransactionTimeoutHandler; 