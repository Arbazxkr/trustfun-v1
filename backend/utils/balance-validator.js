/**
 * Comprehensive Balance Validation System
 * Prevents negative balances and ensures sufficient funds before transactions
 * 
 * This module provides robust balance validation for:
 * - SOL balance checks before buy transactions
 * - Token balance checks before sell transactions  
 * - Negative balance protection
 * - Transaction cost estimation
 * - Balance caching and rate limiting
 */

import { Connection, PublicKey } from '@solana/web3.js';
// import BN from 'bn.js'; // Removed unused import
import logger from './logger.js';

// Configuration
const BALANCE_VALIDATION_CONFIG = {
  // Minimum SOL balance required for transactions (in SOL)
  MIN_SOL_BALANCE: 0.001,
  
  // Safety margin for transaction fees (in SOL)
  TRANSACTION_FEE_MARGIN: 0.0005,
  
  // Maximum transaction value without additional validation (in SOL)
  MAX_TRANSACTION_VALUE: 100,
  
  // Cache duration for balance checks (in milliseconds)
  CACHE_DURATION: 30000, // 30 seconds
  
  // Rate limiting removed for unlimited high-frequency trading
  // RATE_LIMIT_PER_MINUTE: 60,
  
  // RPC endpoints with fallback - using devnet for now
  RPC_ENDPOINTS: [
    process.env.SOLANA_RPC_URL || 'https://api.devnet.solana.com',
    'https://api.devnet.solana.com'
  ]
};

// Balance cache to reduce RPC calls
const balanceCache = new Map(); // wallet -> { balance, timestamp, expiresAt }

// Rate limiting removed for unlimited high-frequency trading
// const rateLimitMap = new Map(); // wallet -> { count, resetTime }

/**
 * Get Solana connection with fallback
 */
function getSolanaConnection() {
  // let triedFallbacks = 0; // Removed unused variable
  
  const tryConnection = (endpoint) => {
    try {
      return new Connection(endpoint, 'confirmed');
    } catch (error) {
      logger.error(`[BalanceValidator] Failed to create connection to ${endpoint}:`, error);
      return null;
    }
  };
  
  const connection = tryConnection(BALANCE_VALIDATION_CONFIG.RPC_ENDPOINTS[0]);
  if (connection) return connection;
  
  // Try fallback endpoints
  for (let i = 1; i < BALANCE_VALIDATION_CONFIG.RPC_ENDPOINTS.length; i++) {
    const fallbackConnection = tryConnection(BALANCE_VALIDATION_CONFIG.RPC_ENDPOINTS[i]);
    if (fallbackConnection) {
      logger.warn(`[BalanceValidator] Using fallback RPC endpoint: ${BALANCE_VALIDATION_CONFIG.RPC_ENDPOINTS[i]}`);
      return fallbackConnection;
    }
  }
  
  throw new Error('All RPC endpoints failed');
}

/**
 * Rate limiting removed for unlimited high-frequency trading
 */
function checkRateLimit(wallet) {
  // Rate limiting completely removed
  return true;
}

/**
 * Get cached balance or fetch from blockchain
 */
async function getCachedBalance(wallet) {
  const now = Date.now();
  const cached = balanceCache.get(wallet);
  
  // Return cached balance if still valid
  if (cached && now < cached.expiresAt) {
    logger.debug(`[BalanceValidator] Using cached balance for ${wallet}: ${cached.balance} SOL`);
    return cached.balance;
  }
  
  // Check rate limiting
  checkRateLimit(wallet);
  
  // Fetch fresh balance
  try {
    const connection = getSolanaConnection();
    const publicKey = new PublicKey(wallet);
    const balanceLamports = await connection.getBalance(publicKey);
    const balanceSOL = balanceLamports / 1e9;
    
    // Cache the balance
    balanceCache.set(wallet, {
      balance: balanceSOL,
      timestamp: now,
      expiresAt: now + BALANCE_VALIDATION_CONFIG.CACHE_DURATION
    });
    
    logger.debug(`[BalanceValidator] Fetched fresh balance for ${wallet}: ${balanceSOL} SOL`);
    return balanceSOL;
    
  } catch (error) {
    logger.error(`[BalanceValidator] Failed to fetch balance for ${wallet}:`, error);
    
    // Return cached balance if available (even if expired)
    if (cached) {
      logger.warn(`[BalanceValidator] Using expired cached balance for ${wallet}: ${cached.balance} SOL`);
      return cached.balance;
    }
    
    throw new Error(`Failed to fetch wallet balance: ${error.message}`);
  }
}

/**
 * Clear balance cache for a wallet (useful after transactions)
 */
export function clearBalanceCache(wallet) {
  balanceCache.delete(wallet);
  logger.debug(`[BalanceValidator] Cleared balance cache for ${wallet}`);
}

/**
 * Clear all balance caches
 */
export function clearAllBalanceCaches() {
  balanceCache.clear();
  logger.info(`[BalanceValidator] Cleared all balance caches`);
}

/**
 * Validate SOL balance for buy transaction
 * @param {string} wallet - Wallet address
 * @param {number} transactionAmount - Transaction amount in SOL
 * @param {number} estimatedFees - Estimated transaction fees in SOL
 * @returns {Object} - Validation result
 */
export async function validateSolBalanceForBuy(wallet, transactionAmount, estimatedFees = 0) {
  try {
    logger.info(`[BalanceValidator] Validating SOL balance for buy: ${wallet}, amount: ${transactionAmount} SOL`);
    
    // Input validation
    if (!wallet || !isValidSolanaPublicKey(wallet)) {
      return {
        valid: false,
        error: 'Invalid wallet address',
        code: 'INVALID_WALLET'
      };
    }
    
    if (transactionAmount <= 0) {
      return {
        valid: false,
        error: 'Transaction amount must be positive',
        code: 'INVALID_AMOUNT'
      };
    }
    
    // Get current balance
    const currentBalance = await getCachedBalance(wallet);
    
    // Calculate total required amount
    const totalRequired = transactionAmount + estimatedFees + BALANCE_VALIDATION_CONFIG.TRANSACTION_FEE_MARGIN;
    
    // Check if balance is sufficient
    if (currentBalance < totalRequired) {
      return {
        valid: false,
        error: `Insufficient SOL balance. Required: ${totalRequired.toFixed(6)} SOL, Available: ${currentBalance.toFixed(6)} SOL`,
        code: 'INSUFFICIENT_BALANCE',
        details: {
          currentBalance,
          transactionAmount,
          estimatedFees,
          totalRequired,
          shortfall: totalRequired - currentBalance
        }
      };
    }
    
    // Check minimum balance requirement
    const remainingBalance = currentBalance - totalRequired;
    if (remainingBalance < BALANCE_VALIDATION_CONFIG.MIN_SOL_BALANCE) {
      return {
        valid: false,
        error: `Transaction would leave insufficient balance. Remaining: ${remainingBalance.toFixed(6)} SOL, Minimum required: ${BALANCE_VALIDATION_CONFIG.MIN_SOL_BALANCE} SOL`,
        code: 'INSUFFICIENT_REMAINING_BALANCE',
        details: {
          currentBalance,
          transactionAmount,
          estimatedFees,
          totalRequired,
          remainingBalance,
          minimumRequired: BALANCE_VALIDATION_CONFIG.MIN_SOL_BALANCE
        }
      };
    }
    
    logger.info(`[BalanceValidator] SOL balance validation passed for ${wallet}`);
    return {
      valid: true,
      currentBalance,
      totalRequired,
      remainingBalance,
      details: {
        transactionAmount,
        estimatedFees,
        feeMargin: BALANCE_VALIDATION_CONFIG.TRANSACTION_FEE_MARGIN
      }
    };
    
  } catch (error) {
    logger.error(`[BalanceValidator] Error validating SOL balance for ${wallet}:`, error);
    return {
      valid: false,
      error: `Balance validation failed: ${error.message}`,
      code: 'VALIDATION_ERROR'
    };
  }
}

/**
 * Validate token balance for sell transaction
 * @param {string} wallet - Wallet address
 * @param {string} tokenMint - Token mint address
 * @param {number} tokenAmount - Token amount to sell
 * @returns {Object} - Validation result
 */
export async function validateTokenBalanceForSell(wallet, tokenMint, tokenAmount) {
  try {
    logger.info(`[BalanceValidator] Validating token balance for sell: ${wallet}, token: ${tokenMint}, amount: ${tokenAmount}`);
    
    // Input validation
    if (!wallet || !isValidSolanaPublicKey(wallet)) {
      return {
        valid: false,
        error: 'Invalid wallet address',
        code: 'INVALID_WALLET'
      };
    }
    
    if (!tokenMint || !isValidSolanaPublicKey(tokenMint)) {
      return {
        valid: false,
        error: 'Invalid token mint address',
        code: 'INVALID_TOKEN_MINT'
      };
    }
    
    if (tokenAmount <= 0) {
      return {
        valid: false,
        error: 'Token amount must be positive',
        code: 'INVALID_AMOUNT'
      };
    }
    
    // Get token balance with error handling
    let currentTokenBalance;
    try {
      currentTokenBalance = await getTokenBalance(wallet, tokenMint);

      // Ensure we have a valid number
      if (typeof currentTokenBalance !== 'number' || isNaN(currentTokenBalance)) {
        logger.warn(`[BalanceValidator] Invalid balance returned for ${wallet}: ${currentTokenBalance}, defaulting to 0`);
        currentTokenBalance = 0;
      }
    } catch (balanceError) {
      logger.warn(`[BalanceValidator] Failed to get token balance for ${wallet}: ${balanceError.message}, defaulting to 0`);
      currentTokenBalance = 0;
    }

    // Check if token balance is sufficient
    if (currentTokenBalance < tokenAmount) {
      return {
        valid: false,
        error: `Insufficient token balance. Required: ${tokenAmount}, Available: ${currentTokenBalance}`,
        code: 'INSUFFICIENT_TOKEN_BALANCE',
        details: {
          currentTokenBalance,
          requestedAmount: tokenAmount,
          shortfall: tokenAmount - currentTokenBalance
        }
      };
    }

    logger.info(`[BalanceValidator] Token balance validation passed for ${wallet}: ${currentTokenBalance} >= ${tokenAmount}`);
    return {
      valid: true,
      currentTokenBalance,
      requestedAmount: tokenAmount,
      remainingBalance: currentTokenBalance - tokenAmount
    };
    
  } catch (error) {
    logger.error(`[BalanceValidator] Error validating token balance for ${wallet}:`, error);
    return {
      valid: false,
      error: `Token balance validation failed: ${error.message}`,
      code: 'VALIDATION_ERROR'
    };
  }
}

/**
 * Get token balance for a wallet
 * @param {string} wallet - Wallet address
 * @param {string} tokenMint - Token mint address
 * @returns {number} - Token balance
 */
async function getTokenBalance(wallet, tokenMint) {
  try {
    const connection = getSolanaConnection();
    const walletPubkey = new PublicKey(wallet);
    const mintPubkey = new PublicKey(tokenMint);

    // Get associated token account
    const { getAssociatedTokenAddress } = await import('@solana/spl-token');
    const tokenAccount = await getAssociatedTokenAddress(mintPubkey, walletPubkey);

    // Get token account info with timeout protection
    const { getAccount } = await import('@solana/spl-token');

    // Add timeout to prevent hanging on slow RPC calls
    const timeoutPromise = new Promise((_, reject) => {
      setTimeout(() => reject(new Error('Token balance check timeout')), 5000); // 5 second timeout
    });

    const accountPromise = getAccount(connection, tokenAccount);
    const account = await Promise.race([accountPromise, timeoutPromise]);

    // Handle BigInt values properly - convert to string first for logging
    const amountStr = typeof account.amount === 'bigint' ? account.amount.toString() : String(account.amount);
    logger.debug(`[BalanceValidator] Account amount: ${amountStr}, decimals: ${account.decimals}`);

    // Use the already-parsed UI amount if available (for newer @solana/spl-token versions)
    if (account.data && account.data.parsed && account.data.parsed.info && account.data.parsed.info.tokenAmount) {
      const uiAmount = account.data.parsed.info.tokenAmount.uiAmount;
      if (typeof uiAmount === 'number' && !isNaN(uiAmount)) {
        logger.debug(`[BalanceValidator] Using parsed UI amount: ${uiAmount}`);
        return uiAmount;
      }
    }

    // Fallback: manually convert using raw amount and decimals
    const rawAmount = account.amount;
    const decimals = account.decimals || 0;

    if (typeof rawAmount === 'bigint') {
      return Number(rawAmount) / Math.pow(10, decimals);
    } else if (typeof rawAmount === 'string') {
      return parseFloat(rawAmount) / Math.pow(10, decimals);
    } else if (typeof rawAmount === 'number') {
      return rawAmount / Math.pow(10, decimals);
    } else {
      logger.warn(`[BalanceValidator] Unexpected amount type: ${typeof rawAmount}, value: ${rawAmount}`);
      return 0;
    }

  } catch (error) {
    // Handle various error cases for bonding curve tokens
    if (error.message.includes('TokenAccountNotFoundError') ||
        error.message.includes('Token balance check timeout') ||
        error.message.includes('Account does not exist') ||
        error.message.includes('Invalid account owner')) {
      logger.warn(`[BalanceValidator] Token account not found or timeout for ${wallet}: ${error.message}`);
      return 0; // For bonding curve tokens, assume balance is 0 if account doesn't exist
    }

    // For other network/rpc errors, also return 0 to allow transaction to proceed
    logger.warn(`[BalanceValidator] Network error getting token balance for ${wallet}: ${error.message}`);
    return 0;
  }
}

/**
 * Estimate transaction fees for a buy transaction
 * @param {number} transactionAmount - Transaction amount in SOL
 * @returns {number} - Estimated fees in SOL
 */
export function estimateTransactionFees(transactionAmount) {
  // Base fee for Solana transaction
  const baseFee = 0.000005; // 5000 lamports
  
  // Additional fee based on transaction size
  const sizeFee = Math.min(transactionAmount * 0.001, 0.01); // 0.1% up to 0.01 SOL
  
  return baseFee + sizeFee;
}

/**
 * Comprehensive transaction validation
 * @param {Object} params - Validation parameters
 * @param {string} params.wallet - Wallet address
 * @param {string} params.operation - 'buy' or 'sell'
 * @param {number} params.amount - Transaction amount
 * @param {string} params.tokenMint - Token mint address (for sell operations)
 * @returns {Object} - Validation result
 */
export async function validateTransaction(params) {
  const { wallet, operation, amount, tokenMint } = params;
  
  try {
    logger.info(`[BalanceValidator] Validating transaction: ${operation} for ${wallet}, amount: ${amount}`);
    
    if (operation === 'buy') {
      const estimatedFees = estimateTransactionFees(amount);
      return await validateSolBalanceForBuy(wallet, amount, estimatedFees);
      
    } else if (operation === 'sell') {
      if (!tokenMint) {
        return {
          valid: false,
          error: 'Token mint address required for sell operations',
          code: 'MISSING_TOKEN_MINT'
        };
      }
      return await validateTokenBalanceForSell(wallet, tokenMint, amount);
      
    } else {
      return {
        valid: false,
        error: 'Invalid operation. Must be "buy" or "sell"',
        code: 'INVALID_OPERATION'
      };
    }
    
  } catch (error) {
    logger.error(`[BalanceValidator] Error validating transaction:`, error);
    return {
      valid: false,
      error: `Transaction validation failed: ${error.message}`,
      code: 'VALIDATION_ERROR'
    };
  }
}

/**
 * Validate Solana public key format
 * @param {string} address - Address to validate
 * @returns {boolean} - True if valid
 */
function isValidSolanaPublicKey(address) {
  try {
    new PublicKey(address);
    return true;
  } catch {
    return false;
  }
}

/**
 * Get balance validation statistics
 * @returns {Object} - Statistics
 */
export function getBalanceValidationStats() {
  return {
    cacheSize: balanceCache.size,
    // rateLimitMapSize: rateLimitMap.size, // Rate limiting removed
    config: BALANCE_VALIDATION_CONFIG
  };
}

export default {
  validateSolBalanceForBuy,
  validateTokenBalanceForSell,
  validateTransaction,
  estimateTransactionFees,
  clearBalanceCache,
  clearAllBalanceCaches,
  getBalanceValidationStats
}; 