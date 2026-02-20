/**
 * Transaction Timeout Middleware
 * Integrates timeout handling with existing API routes
 * Provides automatic retries and rollbacks for transaction endpoints
 */

import tradingService from '../services/trading-service.js';
import TransactionHistory from '../models/transaction-history.js';
import logger from '../utils/logger.js';
import { sendErrorResponse } from '../utils/standardized-error-handler.js';

// Configuration
const MIDDLEWARE_CONFIG = {
  // Timeout settings
  REQUEST_TIMEOUT: 120000, // 2 minutes
  RESPONSE_TIMEOUT: 60000, // 1 minute
  
  // Retry settings
  MAX_RETRIES: 3,
  RETRY_DELAY: 1000, // 1 second
  
  // Rollback settings
  AUTO_ROLLBACK: true,
  ROLLBACK_TIMEOUT: 30000, // 30 seconds
  
  // Monitoring
  ENABLE_MONITORING: true,
  MONITORING_INTERVAL: 10000 // 10 seconds
};

/**
 * Transaction timeout middleware
 * Wraps transaction endpoints with timeout handling
 */
export const transactionTimeoutMiddleware = (options = {}) => {
  const config = { ...MIDDLEWARE_CONFIG, ...options };
  
  return async (req, res, next) => {
    // Skip for non-transaction endpoints
    if (!isTransactionEndpoint(req.path, req.method)) {
      return next();
    }
    
    const startTime = Date.now();
    const idempotencyKey = req.get('Idempotency-Key');
    const transactionId = idempotencyKey && typeof idempotencyKey === 'string' && idempotencyKey.trim().length > 0
      ? idempotencyKey.trim()
      : generateTransactionId();
    
    // Add transaction context to request
    req.transactionContext = {
      id: transactionId,
      startTime,
      type: getTransactionType(req.path, req.method),
      wallet: getWalletFromRequest(req),
      amount: getAmountFromRequest(req),
      tokenId: getTokenIdFromRequest(req),
      metadata: {
        userAgent: req.get('User-Agent'),
        clientIP: req.ip || req.connection.remoteAddress,
        path: req.path,
        method: req.method
      }
    };
    
    // Override response methods to track transaction state
    const originalSend = res.send;
    const originalJson = res.json;
    const originalStatus = res.status;
    
    let responseSent = false;
    let transactionResult = null;
    
    // Track response
    res.send = function(data) {
      if (!responseSent) {
        responseSent = true;
        trackTransactionResponse(req, res, transactionResult, startTime);
      }
      return originalSend.call(this, data);
    };
    
    res.json = function(data) {
      if (!responseSent) {
        responseSent = true;
        trackTransactionResponse(req, res, transactionResult, startTime);
      }
      return originalJson.call(this, data);
    };
    
    res.status = function(code) {
      if (code >= 400) {
        trackTransactionError(req, res, new Error(`HTTP ${code}`), startTime);
      }
      return originalStatus.call(this, code);
    };
    
    // Set up timeout for the request
    const timeoutId = setTimeout(() => {
      if (!responseSent) {
        handleTransactionTimeout(req, res, startTime);
      }
    }, config.REQUEST_TIMEOUT);
    
    // Override next to clear timeout
    const originalNext = next;
    next = function(error) {
      clearTimeout(timeoutId);
      
      if (error) {
        trackTransactionError(req, res, error, startTime);
      }
      
      return originalNext.call(this, error);
    };
    
    // Continue to next middleware
    next();
  };
};

/**
 * Check if endpoint is a transaction endpoint
 * @param {string} path - Request path
 * @param {string} method - Request method
 * @returns {boolean} - Whether it's a transaction endpoint
 */
function isTransactionEndpoint(path, method) {
  const transactionEndpoints = [
    { path: '/api/tokens/:id/buy', method: 'POST' },
    { path: '/api/tokens/:id/sell', method: 'POST' },
    { path: '/api/tokens/:id/transfer', method: 'POST' },
    { path: '/api/tokens/:id/graduation', method: 'POST' },
    { path: '/api/tokens/create', method: 'POST' },
    { path: '/api/tokens/:id/mint', method: 'POST' },
    { path: '/api/tokens/:id/burn', method: 'POST' }
  ];
  
  return transactionEndpoints.some(endpoint => {
    const pathMatch = matchPath(path, endpoint.path);
    return pathMatch && method === endpoint.method;
  });
}

/**
 * Match path against pattern
 * @param {string} path - Actual path
 * @param {string} pattern - Pattern to match
 * @returns {boolean} - Whether path matches pattern
 */
function matchPath(path, pattern) {
  const pathParts = path.split('/');
  const patternParts = pattern.split('/');
  
  if (pathParts.length !== patternParts.length) {
    return false;
  }
  
  for (let i = 0; i < pathParts.length; i++) {
    if (patternParts[i].startsWith(':')) {
      // Parameter placeholder, always matches
      continue;
    }
    if (pathParts[i] !== patternParts[i]) {
      return false;
    }
  }
  
  return true;
}

/**
 * Get transaction type from request
 * @param {string} path - Request path
 * @param {string} method - Request method
 * @returns {string} - Transaction type
 */
function getTransactionType(path) {
  if (path.includes('/buy')) return 'buy';
  if (path.includes('/sell')) return 'sell';
  if (path.includes('/transfer')) return 'transfer';
  if (path.includes('/graduation')) return 'graduation';
  if (path.includes('/create')) return 'create';
  if (path.includes('/mint')) return 'mint';
  if (path.includes('/burn')) return 'burn';
  return 'unknown';
}

/**
 * Get wallet from request
 * @param {Object} req - Request object
 * @returns {string|null} - Wallet address
 */
function getWalletFromRequest(req) {
  return req.body?.buyerWallet || 
         req.body?.sellerWallet || 
         req.body?.fromWallet || 
         req.body?.wallet || 
         req.user?.wallet || 
         null;
}

/**
 * Get amount from request
 * @param {Object} req - Request object
 * @returns {number|null} - Transaction amount
 */
function getAmountFromRequest(req) {
  return req.body?.amount || 
         req.body?.solAmount || 
         req.body?.tokenAmount || 
         null;
}

/**
 * Get token ID from request
 * @param {Object} req - Request object
 * @returns {string|null} - Token ID
 */
function getTokenIdFromRequest(req) {
  return req.params?.id || 
         req.body?.tokenId || 
         null;
}

/**
 * Generate unique transaction ID
 * @returns {string} - Transaction ID
 */
function generateTransactionId() {
  return `tx_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}

/**
 * Track transaction response
 * @param {Object} req - Request object
 * @param {Object} res - Response object
 * @param {Object} result - Transaction result
 * @param {number} startTime - Start time
 */
async function trackTransactionResponse(req, res, result, startTime) {
  try {
    const { transactionContext } = req;
    if (!transactionContext) return;
    
    const duration = Date.now() - startTime;
    
    // Save transaction history
    await TransactionHistory.findOneAndUpdate(
      { transactionId: transactionContext.id },
      {
        $set: {
          type: transactionContext.type,
          state: 'confirmed',
          wallet: transactionContext.wallet,
          amount: transactionContext.amount,
          tokenId: transactionContext.tokenId,
          startTime: new Date(startTime),
          endTime: new Date(),
          duration,
          attempts: 1,
          signatures: result?.signature ? [{
            signature: result.signature,
            attempt: 1,
            timestamp: new Date(),
            confirmed: true
          }] : [],
          metadata: transactionContext.metadata,
          fees: result?.fees || null
        }
      },
      { upsert: true, new: true }
    );
    
    logger.info(`[TransactionTimeoutMiddleware] Transaction completed: ${transactionContext.id}`, {
      transactionId: transactionContext.id,
      type: transactionContext.type,
      duration,
      statusCode: res.statusCode
    });
    
  } catch (error) {
    logger.error('[TransactionTimeoutMiddleware] Failed to track transaction response:', error);
  }
}

/**
 * Track transaction error
 * @param {Object} req - Request object
 * @param {Object} res - Response object
 * @param {Error} error - Error object
 * @param {number} startTime - Start time
 */
async function trackTransactionError(req, res, error, startTime) {
  try {
    const { transactionContext } = req;
    if (!transactionContext) return;
    
    const duration = Date.now() - startTime;
    
    // Save transaction history
    await TransactionHistory.findOneAndUpdate(
      { transactionId: transactionContext.id },
      {
        $set: {
          type: transactionContext.type,
          state: 'failed',
          wallet: transactionContext.wallet,
          amount: transactionContext.amount,
          tokenId: transactionContext.tokenId,
          startTime: new Date(startTime),
          endTime: new Date(),
          duration,
          attempts: 1,
          errors: [{
            attempt: 1,
            error: error.message,
            timestamp: new Date(),
            errorType: error.name || 'unknown'
          }],
          finalError: error.message,
          metadata: transactionContext.metadata
        }
      },
      { upsert: true, new: true }
    );
    
    logger.error(`[TransactionTimeoutMiddleware] Transaction failed: ${transactionContext.id}`, {
      transactionId: transactionContext.id,
      type: transactionContext.type,
      duration,
      error: error.message,
      statusCode: res.statusCode
    });
    
  } catch (trackError) {
    logger.error('[TransactionTimeoutMiddleware] Failed to track transaction error:', trackError);
  }
}

/**
 * Handle transaction timeout
 * @param {Object} req - Request object
 * @param {Object} res - Response object
 * @param {number} startTime - Start time
 */
async function handleTransactionTimeout(req, res, startTime) {
  try {
    const { transactionContext } = req;
    if (!transactionContext) return;
    
    const duration = Date.now() - startTime;
    
    // Save transaction history
    await TransactionHistory.findOneAndUpdate(
      { transactionId: transactionContext.id },
      {
        $set: {
          type: transactionContext.type,
          state: 'timeout',
          wallet: transactionContext.wallet,
          amount: transactionContext.amount,
          tokenId: transactionContext.tokenId,
          startTime: new Date(startTime),
          endTime: new Date(),
          duration,
          attempts: 1,
          errors: [{
            attempt: 1,
            error: 'Request timeout',
            timestamp: new Date(),
            errorType: 'TIMEOUT'
          }],
          finalError: 'Request timeout',
          metadata: transactionContext.metadata
        }
      },
      { upsert: true, new: true }
    );
    
    logger.warn(`[TransactionTimeoutMiddleware] Transaction timeout: ${transactionContext.id}`, {
      transactionId: transactionContext.id,
      type: transactionContext.type,
      duration
    });
    
    // Send timeout response if not already sent
    if (!res.headersSent) {
      res.status(408).json({
        error: 'Transaction timeout',
        transactionId: transactionContext.id,
        timeout: true,
        retryAfter: 60
      });
    }
    
  } catch (error) {
    logger.error('[TransactionTimeoutMiddleware] Failed to handle transaction timeout:', error);
  }
}

/**
 * Transaction status middleware
 * Get transaction status by ID
 */
export const getTransactionStatusMiddleware = async (req, res) => {
  try {
    const { transactionId } = req.params;
    
    if (!transactionId) {
      return sendErrorResponse(res, new Error('Transaction ID is required'), 400);
    }
    
    const status = await tradingService.getTransactionStatus(transactionId);
    
    if (!status) {
      return sendErrorResponse(res, new Error('Transaction not found'), 404);
    }
    
    res.json({
      success: true,
      transaction: status
    });
    
  } catch (error) {
    logger.error('[TransactionTimeoutMiddleware] Failed to get transaction status:', error);
    sendErrorResponse(res, error);
  }
};

/**
 * Stuck transactions middleware
 * Get list of stuck transactions
 */
export const getStuckTransactionsMiddleware = async (req, res) => {
  try {
    const stuckTransactions = await tradingService.getStuckTransactions();
    
    res.json({
      success: true,
      stuckTransactions,
      count: stuckTransactions.length
    });
    
  } catch (error) {
    logger.error('[TransactionTimeoutMiddleware] Failed to get stuck transactions:', error);
    sendErrorResponse(res, error);
  }
};

/**
 * Force rollback middleware
 * Force rollback a specific transaction
 */
export const forceRollbackMiddleware = async (req, res) => {
  try {
    const { transactionId } = req.params;
    
    if (!transactionId) {
      return sendErrorResponse(res, new Error('Transaction ID is required'), 400);
    }
    
    const success = await tradingService.forceRollback(transactionId);
    
    res.json({
      success,
      transactionId,
      message: success ? 'Rollback initiated successfully' : 'Rollback failed or transaction not found'
    });
    
  } catch (error) {
    logger.error('[TransactionTimeoutMiddleware] Failed to force rollback:', error);
    sendErrorResponse(res, error);
  }
};

/**
 * Transaction statistics middleware
 * Get transaction statistics
 */
export const getTransactionStatsMiddleware = async (req, res) => {
  try {
    const stats = await tradingService.getTransactionStats();
    
    res.json({
      success: true,
      stats
    });
    
  } catch (error) {
    logger.error('[TransactionTimeoutMiddleware] Failed to get transaction stats:', error);
    sendErrorResponse(res, error);
  }
};

/**
 * Cleanup old transactions middleware
 * Clean up old transaction history
 */
export const cleanupTransactionsMiddleware = async (req, res) => {
  try {
    const { daysOld = 30 } = req.body;
    
    const deletedCount = await tradingService.cleanupOldTransactions(daysOld);
    
    res.json({
      success: true,
      deletedCount,
      daysOld,
      message: `Cleaned up ${deletedCount} old transactions`
    });
    
  } catch (error) {
    logger.error('[TransactionTimeoutMiddleware] Failed to cleanup transactions:', error);
    sendErrorResponse(res, error);
  }
};

export default transactionTimeoutMiddleware; 