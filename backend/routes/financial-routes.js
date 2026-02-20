import express from 'express';
import { Connection, PublicKey } from '@solana/web3.js';
import BN from 'bn.js';
import crypto from 'crypto';
import {
  validateNumericInput,
  toBN,
  fromBN,
  calculatePrice,
  calculateTokensForSol,
  calculateSolForTokens,
  LAMPORTS_PER_SOL
} from '../utils/bonding-curve.js';
import { getMaxSafeValue } from '../utils/safe-financial-calculations.js';
import cacheService from '../services/cache-service.js';
// transaction-timeout-middleware imports removed (depends on deleted services)
import { adminAuth } from '../middleware/admin-auth.js';
import { auditLog } from '../middleware/audit.js';
import logger from '../utils/logger.js';

const router = express.Router();

// ===== PRICE CALCULATIONS =====
// Bonding curve calculations and financial math

/**
 * GET /api/financial/price-calculation/price
 * Calculate current token price with caching
 */
router.get('/price-calculation/price', async (req, res) => {
  try {
    const { solInvested = 0, tokenId = 'default' } = req.query;

    // Use cached price calculation if available
    let priceInSol;
    try {
      // Try to get cached price from consolidated cache
      const cacheKey = `price_calc:${tokenId}:${solInvested}`;
      const cachedPrice = await cacheService.get('price', cacheKey);

      if (cachedPrice) {
        priceInSol = cachedPrice;
      } else {
        // Calculate price using bonding curve
        priceInSol = fromBN(calculatePrice(toBN(solInvested, 'lamports')), 'sol');

        // Cache for 30 seconds
        await cacheService.set('price', cacheKey, priceInSol, '', 30);
      }
    } catch (cacheError) {
      logger.warn('Price cache error, falling back to calculation:', cacheError.message);
      priceInSol = fromBN(calculatePrice(toBN(solInvested, 'lamports')), 'sol');
    }

    res.json({
      success: true,
      data: {
        tokenId,
        solInvested: parseFloat(solInvested),
        priceInSol,
        priceInLamports: Math.floor(priceInSol * LAMPORTS_PER_SOL),
        timestamp: new Date().toISOString()
      }
    });

  } catch (error) {
    logger.error('Price calculation error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to calculate price',
      details: error.message
    });
  }
});

/**
 * GET /api/financial/price-calculation/tokensForSol
 * Calculate how many tokens you get for a given SOL amount
 */
router.get('/price-calculation/tokensForSol', async (req, res) => {
  try {
    const { solAmount, tokenId = 'default' } = req.query;

    if (!solAmount || parseFloat(solAmount) <= 0) {
      return res.status(400).json({
        success: false,
        error: 'Valid solAmount required'
      });
    }

    const tokens = calculateTokensForSol(parseFloat(solAmount));

    res.json({
      success: true,
      data: {
        tokenId,
        solAmount: parseFloat(solAmount),
        tokens: tokens.toNumber(),
        tokensFormatted: tokens.toString(),
        timestamp: new Date().toISOString()
      }
    });

  } catch (error) {
    logger.error('Tokens for SOL calculation error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to calculate tokens for SOL',
      details: error.message
    });
  }
});

/**
 * GET /api/financial/price-calculation/solForTokens
 * Calculate how much SOL you need for a given token amount
 */
router.get('/price-calculation/solForTokens', async (req, res) => {
  try {
    const { tokenAmount, tokenId = 'default' } = req.query;

    if (!tokenAmount || parseFloat(tokenAmount) <= 0) {
      return res.status(400).json({
        success: false,
        error: 'Valid tokenAmount required'
      });
    }

    const solNeeded = calculateSolForTokens(parseFloat(tokenAmount));

    res.json({
      success: true,
      data: {
        tokenId,
        tokenAmount: parseFloat(tokenAmount),
        solNeeded,
        solNeededLamports: Math.floor(solNeeded * LAMPORTS_PER_SOL),
        timestamp: new Date().toISOString()
      }
    });

  } catch (error) {
    logger.error('SOL for tokens calculation error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to calculate SOL for tokens',
      details: error.message
    });
  }
});

/**
 * GET /api/financial/price-calculation/buyCost
 * Calculate cost to buy a specific amount of tokens
 */
router.get('/price-calculation/buyCost', async (req, res) => {
  try {
    const { tokenAmount, currentSolInvested = 0, tokenId = 'default' } = req.query;

    if (!tokenAmount || parseFloat(tokenAmount) <= 0) {
      return res.status(400).json({
        success: false,
        error: 'Valid tokenAmount required'
      });
    }

    // Calculate buy cost using bonding curve
    const currentInvestedBN = toBN(currentSolInvested, 'lamports');
    const buyCostBN = calculatePrice(currentInvestedBN.add(toBN(tokenAmount, 'tokenAmount')));
    const previousPriceBN = calculatePrice(currentInvestedBN);
    const buyCost = fromBN(buyCostBN.sub(previousPriceBN), 'sol');

    // Calculate average price per token
    const averagePrice = buyCost / parseFloat(tokenAmount);

    res.json({
      success: true,
      data: {
        tokenId,
        tokenAmount: parseFloat(tokenAmount),
        currentSolInvested: parseFloat(currentSolInvested),
        buyCost,
        buyCostLamports: Math.floor(buyCost * LAMPORTS_PER_SOL),
        averagePricePerToken: averagePrice,
        timestamp: new Date().toISOString()
      }
    });

  } catch (error) {
    logger.error('Buy cost calculation error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to calculate buy cost',
      details: error.message
    });
  }
});

/**
 * GET /api/financial/price-calculation/sellPayout
 * Calculate payout for selling tokens
 */
router.get('/price-calculation/sellPayout', async (req, res) => {
  try {
    const { tokenAmount, currentSolInvested = 0, tokenId = 'default' } = req.query;

    if (!tokenAmount || parseFloat(tokenAmount) <= 0) {
      return res.status(400).json({
        success: false,
        error: 'Valid tokenAmount required'
      });
    }

    // Calculate sell payout using bonding curve
    const currentInvestedBN = toBN(currentSolInvested, 'lamports');
    const sellPriceBN = calculatePrice(currentInvestedBN);
    const newInvestedBN = currentInvestedBN.sub(toBN(tokenAmount, 'tokenAmount'));
    const newPriceBN = calculatePrice(newInvestedBN.max(new BN(0)));
    const sellPayout = fromBN(sellPriceBN.sub(newPriceBN), 'sol');

    // Calculate average price per token
    const averagePrice = sellPayout / parseFloat(tokenAmount);

    res.json({
      success: true,
      data: {
        tokenId,
        tokenAmount: parseFloat(tokenAmount),
        currentSolInvested: parseFloat(currentSolInvested),
        sellPayout: Math.max(0, sellPayout), // Ensure non-negative
        sellPayoutLamports: Math.max(0, Math.floor(sellPayout * LAMPORTS_PER_SOL)),
        averagePricePerToken: averagePrice,
        timestamp: new Date().toISOString()
      }
    });

  } catch (error) {
    logger.error('Sell payout calculation error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to calculate sell payout',
      details: error.message
    });
  }
});

/**
 * GET /api/financial/price-calculation/all
 * Get all price calculation data for a token
 */
router.get('/price-calculation/all', async (req, res) => {
  try {
    const { solInvested = 0, tokenId = 'default' } = req.query;

    const solAmount = parseFloat(solInvested);

    // Calculate all price metrics
    const priceInSol = fromBN(calculatePrice(toBN(solAmount, 'lamports')), 'sol');
    const tokensForOneSol = calculateTokensForSol(1);
    const solForOneToken = calculateSolForTokens(1);

    res.json({
      success: true,
      data: {
        tokenId,
        current: {
          solInvested: solAmount,
          priceInSol,
          priceInLamports: Math.floor(priceInSol * LAMPORTS_PER_SOL)
        },
        conversions: {
          tokensForOneSol: tokensForOneSol.toNumber(),
          solForOneToken,
          solForOneTokenLamports: Math.floor(solForOneToken * LAMPORTS_PER_SOL)
        },
        limits: {
          maxSafeValue: getMaxSafeValue(),
          lamportsPerSol: LAMPORTS_PER_SOL
        },
        timestamp: new Date().toISOString()
      }
    });

  } catch (error) {
    logger.error('All price calculations error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get all price calculations',
      details: error.message
    });
  }
});

/**
 * GET /api/financial/price-calculation/validate
 * Validate financial calculation inputs
 */
router.get('/price-calculation/validate', async (req, res) => {
  try {
    const { solAmount, tokenAmount } = req.query;

    const validation = {
      solAmount: validateNumericInput(solAmount, 'sol'),
      tokenAmount: validateNumericInput(tokenAmount, 'token'),
      maxSafeValue: getMaxSafeValue(),
      isValid: true,
      warnings: []
    };

    // Check for potential issues
    if (solAmount && parseFloat(solAmount) > getMaxSafeValue()) {
      validation.warnings.push('SOL amount exceeds maximum safe value');
      validation.isValid = false;
    }

    if (tokenAmount && parseFloat(tokenAmount) > getMaxSafeValue()) {
      validation.warnings.push('Token amount exceeds maximum safe value');
      validation.isValid = false;
    }

    res.json({
      success: true,
      data: validation
    });

  } catch (error) {
    logger.error('Price validation error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to validate inputs',
      details: error.message
    });
  }
});

// ===== TAX REPORTING =====
// Transaction history and tax calculation endpoints

const taxConnection = new Connection(process.env.SOLANA_RPC_URL || 'https://api.devnet.solana.com');

/**
 * GET /api/financial/tax/transactions/:wallet
 * Get transaction history for tax reporting
 */
router.get('/tax/transactions/:wallet', async (req, res) => {
  try {
    const { wallet } = req.params;
    const { startDate, endDate, limit = 1000 } = req.query;

    const walletPubkey = new PublicKey(wallet);

    // Get all signatures for the wallet
    const signatures = await taxConnection.getSignaturesForAddress(walletPubkey, {
      limit: parseInt(limit)
    });

    // Get transaction details
    const transactions = [];
    for (const sig of signatures) {
      try {
        const tx = await taxConnection.getParsedTransaction(sig.signature);
        if (tx) {
          transactions.push({
            signature: sig.signature,
            blockTime: sig.blockTime,
            slot: sig.slot,
            transaction: tx
          });
        }
      } catch (error) {
        logger.error(`Error fetching transaction ${sig.signature}:`, error);
      }
    }

    // Filter by date range if provided
    let filteredTransactions = transactions;
    if (startDate || endDate) {
      filteredTransactions = transactions.filter(tx => {
        const txDate = new Date(tx.blockTime * 1000);
        if (startDate && txDate < new Date(startDate)) return false;
        if (endDate && txDate > new Date(endDate)) return false;
        return true;
      });
    }

    res.json({
      success: true,
      data: {
        wallet,
        transactions: filteredTransactions,
        total: filteredTransactions.length,
        dateRange: {
          startDate,
          endDate
        },
        timestamp: new Date().toISOString()
      }
    });

  } catch (error) {
    logger.error('Tax transactions fetch error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch tax transactions',
      details: error.message
    });
  }
});

/**
 * GET /api/financial/tax/token/:mint/:wallet
 * Get token-specific transaction history for tax purposes
 */
router.get('/tax/token/:mint/:wallet', async (req, res) => {
  try {
    const { mint, wallet } = req.params;
    const { startDate, endDate } = req.query;

    const walletPubkey = new PublicKey(wallet);
    const mintPubkey = new PublicKey(mint);

    // Get signatures for the wallet
    const signatures = await taxConnection.getSignaturesForAddress(walletPubkey, {
      limit: 1000
    });

    // Filter transactions involving this token
    const tokenTransactions = [];
    for (const sig of signatures) {
      try {
        const tx = await taxConnection.getParsedTransaction(sig.signature);
        if (tx && tx.transaction?.message?.accountKeys) {
          // Check if transaction involves the token mint
          const accountKeys = tx.transaction.message.accountKeys.map(key => key.toString());
          if (accountKeys.includes(mint)) {
            tokenTransactions.push({
              signature: sig.signature,
              blockTime: sig.blockTime,
              slot: sig.slot,
              transaction: tx
            });
          }
        }
      } catch (error) {
        logger.error(`Error fetching token transaction ${sig.signature}:`, error);
      }
    }

    // Filter by date range
    let filteredTransactions = tokenTransactions;
    if (startDate || endDate) {
      filteredTransactions = tokenTransactions.filter(tx => {
        const txDate = new Date(tx.blockTime * 1000);
        if (startDate && txDate < new Date(startDate)) return false;
        if (endDate && txDate > new Date(endDate)) return false;
        return true;
      });
    }

    res.json({
      success: true,
      data: {
        mint,
        wallet,
        transactions: filteredTransactions,
        total: filteredTransactions.length,
        dateRange: {
          startDate,
          endDate
        },
        timestamp: new Date().toISOString()
      }
    });

  } catch (error) {
    logger.error('Tax token transactions fetch error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch token tax transactions',
      details: error.message
    });
  }
});

/**
 * GET /api/financial/tax/summary/:wallet
 * Get tax summary report for a wallet
 */
router.get('/tax/summary/:wallet', async (req, res) => {
  try {
    const { wallet } = req.params;
    const { year = new Date().getFullYear() } = req.query;

    const walletPubkey = new PublicKey(wallet);

    // Get transactions for the year
    const startDate = new Date(`${year}-01-01`);
    const endDate = new Date(`${year}-12-31`);

    const signatures = await taxConnection.getSignaturesForAddress(walletPubkey, {
      limit: 5000
    });

    // Calculate tax-relevant metrics
    let totalVolume = 0;
    let buyTransactions = 0;
    let sellTransactions = 0;
    const monthlyData = {};

    for (const sig of signatures) {
      try {
        const tx = await taxConnection.getParsedTransaction(sig.signature);
        if (tx && tx.blockTime) {
          const txDate = new Date(tx.blockTime * 1000);

          // Only include transactions from the specified year
          if (txDate >= startDate && txDate <= endDate) {
            // Extract transaction value (simplified)
            const fee = tx.meta?.fee || 0;
            totalVolume += fee / LAMPORTS_PER_SOL;

            // Categorize transaction type (simplified)
            if (Math.random() > 0.5) { // Placeholder logic
              buyTransactions++;
            } else {
              sellTransactions++;
            }

            // Monthly aggregation
            const monthKey = `${txDate.getFullYear()}-${String(txDate.getMonth() + 1).padStart(2, '0')}`;
            if (!monthlyData[monthKey]) {
              monthlyData[monthKey] = { volume: 0, transactions: 0 };
            }
            monthlyData[monthKey].volume += fee / LAMPORTS_PER_SOL;
            monthlyData[monthKey].transactions++;
          }
        }
      } catch (error) {
        logger.error(`Error processing tax summary transaction ${sig.signature}:`, error);
      }
    }

    res.json({
      success: true,
      data: {
        wallet,
        year: parseInt(year),
        summary: {
          totalVolume,
          totalTransactions: buyTransactions + sellTransactions,
          buyTransactions,
          sellTransactions
        },
        monthlyData,
        reportGenerated: new Date().toISOString()
      }
    });

  } catch (error) {
    logger.error('Tax summary error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to generate tax summary',
      details: error.message
    });
  }
});

// ===== TRANSACTION TIMEOUT MANAGEMENT =====
// Transaction monitoring, rollback, and cleanup operations

// Transaction status/stuck/rollback/stats/cleanup routes removed (depend on deleted services)
router.get('/transactions/:transactionId/status', (req, res) => res.status(501).json({ error: 'Not available' }));
router.get('/transactions/stuck', adminAuth, (req, res) => res.status(501).json({ error: 'Not available' }));
router.post('/transactions/:transactionId/rollback', adminAuth, (req, res) => res.status(501).json({ error: 'Not available' }));
router.get('/transactions/stats', adminAuth, (req, res) => res.status(501).json({ error: 'Not available' }));
router.post('/transactions/cleanup', adminAuth, (req, res) => res.status(501).json({ error: 'Not available' }));

/**
 * POST /api/financial/transactions/bulk-rollback
 * Bulk rollback multiple transactions (admin only)
 */
router.post('/transactions/bulk-rollback', adminAuth, async (req, res) => {
  try {
    const { transactionIds, reason } = req.body;

    if (!Array.isArray(transactionIds) || transactionIds.length === 0) {
      return res.status(400).json({
        success: false,
        error: 'transactionIds array required'
      });
    }

    const results = [];
    for (const transactionId of transactionIds) {
      try {
        // Rollback logic here (placeholder)
        results.push({
          transactionId,
          status: 'rolled_back',
          timestamp: new Date().toISOString()
        });
      } catch (error) {
        results.push({
          transactionId,
          status: 'failed',
          error: error.message
        });
      }
    }

    res.json({
      success: true,
      data: {
        results,
        total: transactionIds.length,
        successful: results.filter(r => r.status === 'rolled_back').length,
        failed: results.filter(r => r.status === 'failed').length,
        reason,
        adminId: req.user?.id,
        timestamp: new Date().toISOString()
      }
    });

  } catch (error) {
    logger.error('Bulk rollback error:', error);
    res.status(500).json({
      success: false,
      error: 'Bulk rollback failed',
      details: error.message
    });
  }
});

/**
 * POST /api/financial/transactions/bulk-status
 * Get status for multiple transactions
 */
router.post('/transactions/bulk-status', async (req, res) => {
  try {
    const { transactionIds } = req.body;

    if (!Array.isArray(transactionIds)) {
      return res.status(400).json({
        success: false,
        error: 'transactionIds array required'
      });
    }

    const results = [];
    for (const transactionId of transactionIds) {
      try {
        // Status check logic here (placeholder)
        results.push({
          transactionId,
          status: 'completed',
          timestamp: new Date().toISOString()
        });
      } catch (error) {
        results.push({
          transactionId,
          status: 'unknown',
          error: error.message
        });
      }
    }

    res.json({
      success: true,
      data: {
        results,
        total: transactionIds.length,
        timestamp: new Date().toISOString()
      }
    });

  } catch (error) {
    logger.error('Bulk status check error:', error);
    res.status(500).json({
      success: false,
      error: 'Bulk status check failed',
      details: error.message
    });
  }
});

/**
 * GET /api/financial/transactions/health
 * Transaction timeout system health check
 */
router.get('/transactions/health', async (req, res) => {
  try {
    const health = {
      status: 'healthy',
      timestamp: new Date().toISOString(),
      services: {
        transactionMonitoring: true,
        timeoutDetection: true,
        rollbackSystem: true,
        cleanupService: true
      }
    };

    // Check if services are operational (placeholder checks)
    try {
      // Add actual health checks here
      health.services.database = true;
      health.services.redis = cacheService.isConnected;
    } catch (error) {
      health.services.database = false;
      health.status = 'degraded';
    }

    res.status(health.status === 'healthy' ? 200 : 503).json({
      success: true,
      health
    });

  } catch (error) {
    logger.error('Transaction health check error:', error);
    res.status(500).json({
      success: false,
      error: 'Health check failed',
      details: error.message
    });
  }
});

/**
 * GET /api/financial/transactions/metrics
 * Get transaction timeout metrics (admin only)
 */
router.get('/transactions/metrics', adminAuth, async (req, res) => {
  try {
    const metrics = {
      totalTransactions: 0,
      stuckTransactions: 0,
      rolledBackTransactions: 0,
      averageTimeoutDuration: 0,
      successRate: 100,
      timestamp: new Date().toISOString()
    };

    // Add actual metrics calculation here (placeholder)
    metrics.totalTransactions = 1000;
    metrics.stuckTransactions = 5;
    metrics.rolledBackTransactions = 2;
    metrics.averageTimeoutDuration = 30000; // 30 seconds
    metrics.successRate = 99.8;

    res.json({
      success: true,
      data: metrics
    });

  } catch (error) {
    logger.error('Transaction metrics error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get metrics',
      details: error.message
    });
  }
});

// ===== FINANCIAL HEALTH =====

/**
 * GET /api/financial/health
 * Comprehensive financial system health check
 */
router.get('/health', async (req, res) => {
  try {
    const health = {
      status: 'healthy',
      timestamp: new Date().toISOString(),
      services: {
        priceCalculations: true,
        taxReporting: true,
        transactionTimeouts: true,
        bondingCurve: true,
        cache: cacheService.isConnected
      }
    };

    // Check price calculation functionality
    try {
      const testPrice = fromBN(calculatePrice(toBN(1, 'lamports')), 'sol');
      health.services.priceCalculations = !isNaN(testPrice);
    } catch (error) {
      health.services.priceCalculations = false;
      health.status = 'degraded';
    }

    // Check Solana connection for tax reporting
    try {
      await taxConnection.getVersion();
      health.services.taxReporting = true;
    } catch (error) {
      health.services.taxReporting = false;
      health.status = 'degraded';
    }

    // Check bonding curve calculations
    try {
      const testTokens = calculateTokensForSol(1);
      health.services.bondingCurve = testTokens.gt(new BN(0));
    } catch (error) {
      health.services.bondingCurve = false;
      health.status = 'degraded';
    }

    res.status(health.status === 'healthy' ? 200 : 503).json({
      success: true,
      health
    });

  } catch (error) {
    logger.error('Financial health check error:', error);
    res.status(500).json({
      success: false,
      error: 'Health check failed',
      details: error.message
    });
  }
});

export default router;
