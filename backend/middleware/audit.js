import logger from '../utils/logger.js';

/**
 * DeFi Security Audit Logging
 * Tracks critical financial operations for security and compliance
 * @param {string} action - The action being audited
 * @returns {Function} Express middleware function
 */
export function auditLog(action) {
  return (req, res, next) => {
    try {
      const timestamp = new Date().toISOString();
      const userId = req.user?.id || 'anonymous';
      const wallet = req.user?.wallet || req.body?.wallet || 'unknown';
      const ip = req.ip || req.connection.remoteAddress;
      const method = req.method;
      const path = req.path;
      
      // Extract financial data for DeFi auditing
      const amount = req.body?.amount || req.body?.solAmount || req.body?.tokenAmount;
      const tokenAddress = req.body?.tokenAddress || req.params?.tokenAddress;
      const transactionType = getTransactionType(path, method);
      
      // Log DeFi audit event
      logger.info(`[DEFI_AUDIT] ${action}`, {
        timestamp,
        userId,
        wallet,
        ip,
        method: `${method} ${path}`,
        transactionType,
        amount,
        tokenAddress,
        action
      });
      
    } catch (error) {
      logger.error('[AUDIT] Error in audit logging:', error);
    }
    next();
  };
}

/**
 * High-Value Transaction Audit
 * Enhanced logging for transactions above certain thresholds
 * @param {string} action - The action being audited
 * @param {number} threshold - SOL amount threshold for enhanced logging
 * @returns {Function} Express middleware function
 */
export function highValueAudit(action, threshold = 10) {
  return (req, res, next) => {
    try {
      const amount = parseFloat(req.body?.amount || req.body?.solAmount || 0);
      
      if (amount >= threshold) {
        const timestamp = new Date().toISOString();
        const userId = req.user?.id || 'anonymous';
        const wallet = req.user?.wallet || req.body?.wallet || 'unknown';
        const ip = req.ip || req.connection.remoteAddress;
        const userAgent = req.get('User-Agent') || 'unknown';
        
        // Enhanced logging for high-value transactions
        logger.warn(`[HIGH_VALUE_AUDIT] ${action}`, {
          timestamp,
          userId,
          wallet,
          ip,
          userAgent,
          amount,
          threshold,
          action,
          riskLevel: 'HIGH'
        });
      }
      
    } catch (error) {
      logger.error('[HIGH_VALUE_AUDIT] Error in high value audit logging:', error);
    }
    next();
  };
}

/**
 * Security Event Audit
 * Logs security-related events for threat detection
 * @param {string} action - The security action being audited
 * @returns {Function} Express middleware function
 */
export function securityAudit(action) {
  return (req, res, next) => {
    try {
      const timestamp = new Date().toISOString();
      const userId = req.user?.id || 'anonymous';
      const wallet = req.user?.wallet || req.body?.wallet || 'unknown';
      const ip = req.ip || req.connection.remoteAddress;
      const userAgent = req.get('User-Agent') || 'unknown';
      const method = req.method;
      const path = req.path;
      
      // Log security audit event
      logger.warn(`[SECURITY_AUDIT] ${action}`, {
        timestamp,
        userId,
        wallet,
        ip,
        userAgent,
        method: `${method} ${path}`,
        action,
        riskLevel: 'SECURITY'
      });
      
    } catch (error) {
      logger.error('[SECURITY_AUDIT] Error in security audit logging:', error);
    }
    next();
  };
}

/**
 * Admin Action Audit
 * Tracks all admin actions for accountability
 * @param {string} action - The admin action being audited
 * @returns {Function} Express middleware function
 */
export function adminAudit(action) {
  return (req, res, next) => {
    try {
      const timestamp = new Date().toISOString();
      const adminId = req.user?.id || 'unknown';
      const adminWallet = req.user?.wallet || 'unknown';
      const ip = req.ip || req.connection.remoteAddress;
      const method = req.method;
      const path = req.path;
      const adminAction = req.body?.action || req.body?.reason || action;
      
      // Log admin audit event
      logger.warn(`[ADMIN_AUDIT] ${action}`, {
        timestamp,
        adminId,
        adminWallet,
        ip,
        method: `${method} ${path}`,
        adminAction,
        action,
        riskLevel: 'ADMIN'
      });
      
    } catch (error) {
      logger.error('[ADMIN_AUDIT] Error in admin audit logging:', error);
    }
    next();
  };
}

/**
 * Liquidity Event Audit
 * Tracks liquidity-related events for monitoring
 * @param {string} action - The liquidity action being audited
 * @returns {Function} Express middleware function
 */
export function liquidityAudit(action) {
  return (req, res, next) => {
    try {
      const timestamp = new Date().toISOString();
      const userId = req.user?.id || 'anonymous';
      const wallet = req.user?.wallet || req.body?.wallet || 'unknown';
      const amount = req.body?.amount || req.body?.solAmount || req.body?.tokenAmount;
      const tokenAddress = req.body?.tokenAddress || req.params?.tokenAddress;
      const liquidityType = getLiquidityType(req.path);
      
      // Log liquidity audit event
      logger.info(`[LIQUIDITY_AUDIT] ${action}`, {
        timestamp,
        userId,
        wallet,
        amount,
        tokenAddress,
        liquidityType,
        action
      });
      
    } catch (error) {
      logger.error('[LIQUIDITY_AUDIT] Error in liquidity audit logging:', error);
    }
    next();
  };
}


/**
 * Helper function to determine transaction type from path
 * @param {string} path - Request path
 * @param {string} method - HTTP method
 * @returns {string} Transaction type
 */
function getTransactionType(path) {
  if (path.includes('/buy') || path.includes('/purchase')) return 'BUY';
  if (path.includes('/sell') || path.includes('/sale')) return 'SELL';
  if (path.includes('/transfer')) return 'TRANSFER';
  if (path.includes('/mint')) return 'MINT';
  if (path.includes('/burn')) return 'BURN';
  if (path.includes('/stake')) return 'STAKE';
  if (path.includes('/unstake')) return 'UNSTAKE';
  if (path.includes('/withdraw')) return 'WITHDRAW';
  if (path.includes('/deposit')) return 'DEPOSIT';
  return 'OTHER';
}

/**
 * Helper function to determine liquidity type from path
 * @param {string} path - Request path
 * @returns {string} Liquidity type
 */
function getLiquidityType(path) {
  if (path.includes('/add-liquidity')) return 'ADD_LIQUIDITY';
  if (path.includes('/remove-liquidity')) return 'REMOVE_LIQUIDITY';
  if (path.includes('/swap')) return 'SWAP';
  if (path.includes('/bonding-curve')) return 'BONDING_CURVE';
  if (path.includes('/amm')) return 'AMM';
  return 'OTHER';
}

export default {
  auditLog,
  highValueAudit,
  securityAudit,
  adminAudit,
  liquidityAudit
}; 