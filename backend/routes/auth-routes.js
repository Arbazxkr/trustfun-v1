import express from 'express';
import passport from 'passport';
import mongoose from 'mongoose';
import bs58 from 'bs58';
import nacl from 'tweetnacl';
import { PublicKey, Keypair, Connection, SystemProgram } from '@solana/web3.js';
// CustodialWallet import removed
import User from '../models/User.js';
// kmsService import removed
import { apiKeyAuth, optionalApiKeyAuth } from '../middleware/api-key-auth.js';
import cacheService from '../services/cache-service.js';
import { sendErrorResponse } from '../utils/standardized-error-handler.js';
import logger from '../utils/logger.js';

const router = express.Router();

// ===== OAUTH AUTHENTICATION =====
// Google OAuth login and user management

/**
 * Google OAuth login initiation
 * GET /api/auth/google
 */
router.get('/google', (req, res, next) => {
  const returnTo = (req.query.returnTo || '').toString();
  console.log('🔍 OAuth init - returnTo:', returnTo);

  // Use OAuth state parameter to preserve returnTo across OAuth flow
  // This is more reliable than sessions which can be lost during redirects
  const state = returnTo && /^\//.test(returnTo) ? Buffer.from(returnTo).toString('base64') : '';
  console.log('✅ Encoded returnTo as OAuth state:', state);

  return passport.authenticate('google', {
    scope: ['profile', 'email'],
    prompt: 'select_account',
    state: state  // Pass returnTo as OAuth state parameter
  })(req, res, next);
});

/**
 * Google OAuth callback
 * GET /api/auth/google/callback
 */
router.get(
  '/google/callback',
  passport.authenticate('google', { failureRedirect: (process.env.FRONTEND_URL || 'https://trustfun.xyz') + '/login?error=oauth' }),
  async (req, res) => {
    const frontend = process.env.FRONTEND_URL || 'https://trustfun.xyz';

    // Retrieve returnTo from OAuth state parameter
    const state = req.query.state || '';
    console.log('🔍 OAuth callback - state parameter:', state);

    const safeReturnTo = (() => {
      try {
        // Decode state parameter to get returnTo
        const decoded = state ? Buffer.from(state, 'base64').toString('utf-8') : '';
        console.log('🔍 Decoded returnTo from state:', decoded);

        if (decoded && /^\//.test(decoded)) {
          console.log('✅ Using returnTo:', decoded);
          return decoded;
        }
      } catch (err) {
        console.error('❌ Error decoding state:', err);
      }
      console.log('⚠️ Defaulting to home page');
      return '/'; // Redirect to home page instead of user-dashboard
    })();
    try {
      // Custodial wallet logic removed. User is handled by passport-config.
      // Redirect with success

      // Redirect with success
      res.redirect(`${frontend}${safeReturnTo}?login=success`);

    } catch (error) {
      console.error('OAuth callback error:', error);
      res.redirect(`${frontend}/login?error=server`);
    }
  }
);

/**
 * Get current user info
 * GET /api/auth/whoami
 */
router.get('/whoami', (req, res) => {
  // Since Privy authentication is not fully implemented,
  // return a default "not authenticated" response for now
  if (!req.user) {
    return res.json({
      success: false,
      authenticated: false,
      message: 'User not authenticated',
      user: null
    });
  }

  res.json({
    success: true,
    authenticated: true,
    user: {
      id: req.user._id,
      username: req.user.username,
      email: req.user.email,
      wallet: req.user.wallet,
      googleId: req.user.googleId,
      createdAt: req.user.createdAt
    }
  });
});

/**
 * Get authentication token info
 * GET /api/auth/token
 */
router.get('/token', (req, res) => {
  if (!req.user) {
    return res.status(401).json({
      success: false,
      error: 'Not authenticated'
    });
  }

  res.json({
    success: true,
    token: {
      userId: req.user._id,
      issuedAt: new Date(),
      expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000), // 24 hours
      scopes: ['read', 'write']
    }
  });
});

// ===== API KEY AUTHENTICATION =====
// API key management and authenticated endpoints

/**
 * Get API status (requires API key)
 * GET /api/auth/api/status
 */
router.get('/api/status', apiKeyAuth, (req, res) => {
  res.json({
    success: true,
    data: {
      status: 'online',
      timestamp: new Date().toISOString(),
      apiKeyType: req.apiKeyType
    }
  });
});

/**
 * Get all tokens via API key
 * GET /api/auth/api/tokens
 */
router.get('/api/tokens', apiKeyAuth, async (req, res) => {
  try {
    const Token = (await import('../models/Token.js')).default;
    const { page = 1, limit = 20, status } = req.query;

    const query = status ? { status } : {};
    const tokens = await Token.find(query)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(parseInt(limit))
      .select('name symbol address status createdAt marketCap');

    const total = await Token.countDocuments(query);

    res.json({
      success: true,
      data: {
        tokens,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total,
          pages: Math.ceil(total / limit)
        }
      }
    });
  } catch (error) {
    logger.error('API tokens fetch error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch tokens'
    });
  }
});

/**
 * Get specific token via API key
 * GET /api/auth/api/tokens/:tokenId
 */
router.get('/api/tokens/:tokenId', apiKeyAuth, async (req, res) => {
  try {
    const Token = (await import('../models/Token.js')).default;
    const { tokenId } = req.params;

    const token = await Token.findOne({
      $or: [
        { _id: tokenId },
        { address: tokenId },
        { symbol: tokenId }
      ]
    });

    if (!token) {
      return res.status(404).json({
        success: false,
        error: 'Token not found'
      });
    }

    res.json({
      success: true,
      data: {
        token: {
          id: token._id,
          name: token.name,
          symbol: token.symbol,
          address: token.address,
          status: token.status,
          marketCap: token.marketCap,
          volume24h: token.volume24h,
          holders: token.holders,
          createdAt: token.createdAt
        }
      }
    });
  } catch (error) {
    logger.error('API token fetch error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch token'
    });
  }
});

/**
 * Get price data via API key (optional)
 * GET /api/auth/api/price/:tokenSymbol
 */
router.get('/api/price/:tokenSymbol', optionalApiKeyAuth, async (req, res) => {
  try {
    const { tokenSymbol } = req.params;

    // Try to get from cache first
    const cacheKey = `price:${tokenSymbol}`;
    let priceData = await cacheService.get('price', cacheKey);

    if (!priceData) {
      // Get price from price oracle service
      const priceService = (await import('../services/price-service.js')).default;
      priceData = await priceService.getPrice(tokenSymbol);

      // Cache for 30 seconds
      if (priceData) {
        await cacheService.set('price', cacheKey, priceData, '', 30);
      }
    }

    if (!priceData) {
      return res.status(404).json({
        success: false,
        error: 'Price data not available'
      });
    }

    res.json({
      success: true,
      data: {
        symbol: tokenSymbol,
        price: priceData.price,
        currency: priceData.currency || 'USD',
        source: priceData.source || 'oracle',
        timestamp: new Date().toISOString()
      }
    });
  } catch (error) {
    logger.error('API price fetch error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch price data'
    });
  }
});

/**
 * Test webhook endpoint
 * POST /api/auth/api/webhook/test
 */
router.post('/api/webhook/test', apiKeyAuth, (req, res) => {
  const { payload } = req.body;

  res.json({
    success: true,
    message: 'Webhook test successful',
    received: {
      payload,
      apiKeyType: req.apiKeyType,
      timestamp: new Date().toISOString()
    }
  });
});

/**
 * Get API key usage statistics
 * GET /api/auth/api/usage
 */
router.get('/api/usage', apiKeyAuth, (req, res) => {
  res.json({
    success: true,
    data: {
      apiKeyType: req.apiKeyType,
      usage: {
        requestsToday: 0, // Would track actual usage
        requestsThisMonth: 0,
        rateLimitRemaining: 'unlimited',
        lastRequest: new Date().toISOString()
      }
    }
  });
});

// Custodial endpoints removed

/**
 * Withdraw from wallet (supports both custodial and Phantom) - DISABLED
 * POST /api/auth/wallet/withdraw
 */
// REMOVED: Withdrawal functionality disabled
// router.post('/wallet/withdraw', requireUser, async (req, res) => {
//   try {
//     const userId = req.user._id;
//     const { amount, destinationAddress, walletType } = req.body;

//     if (!amount || !destinationAddress) {
//       return res.status(400).json({
//         success: false,
//         error: 'Amount and destination address required'
//       });
//     }

//     // Validate destination address
//     let destinationPublicKey;
//     try {
//       destinationPublicKey = new PublicKey(destinationAddress);
//     } catch (error) {
//       return res.status(400).json({
//         success: false,
//         error: 'Invalid destination address'
//       });
//     }

//     // Determine wallet type (from request or user record)
//     const walletTypeToUse = walletType || req.user.walletType || 'custodial';

//     if (walletTypeToUse === 'phantom') {
//       // For Phantom wallets, return transaction for user to sign
//       console.log('🔄 Processing Phantom wallet withdrawal for user:', userId);

//       // In a real implementation, this would:
//       // 1. Check user's Phantom wallet balance
//       // 2. Create a Solana transaction for withdrawal
//       // 3. Return the transaction for user to sign in Phantom

//       res.json({
//         success: true,
//         walletType: 'phantom',
//         message: 'Please sign this withdrawal transaction in your Phantom wallet',
//         transaction: {
//           type: 'withdraw',
//           amount: parseFloat(amount),
//           destinationAddress: destinationAddress,
//           // This would contain the actual transaction data in production
//           instructions: 'phantom-withdraw-transaction-data',
//           estimatedFee: 0.000005 // 5000 lamports
//         }
//       });

//     } else {
//       // DEPRECATED: Custodial wallet flow - DO NOT FOCUS ON THIS
//       // This custodial wallet functionality will be deprecated in favor of user-controlled wallets
//       // All development efforts should focus on Phantom/external wallet integrations instead
//       // Default to custodial wallet flow
//       console.log('🔄 Processing custodial wallet withdrawal for user:', userId);

//       // Find user's custodial wallet
//       const wallet = await CustodialWallet.findOne({ userId });
//       if (!wallet) {
//         return res.status(404).json({
//           success: false,
//           error: 'Custodial wallet not found'
//         });
//       }

//       // Decrypt secret key
//       const secretKeyBytes = bs58.decode(await decryptSecret(wallet.encryptedSecret));
//       const keypair = Keypair.fromSecretKey(secretKeyBytes);

//       // In a real implementation, this would:
//       // 1. Check wallet balance
//       // 2. Create and sign the withdrawal transaction
//       // 3. Submit to Solana network

//       res.json({
//         success: true,
//         walletType: 'custodial',
//         message: 'Withdrawal initiated from custodial wallet',
//         transaction: {
//           amount: parseFloat(amount),
//           destination: destinationAddress,
//           status: 'pending',
//           estimatedFee: 0.000005
//         }
//       });
//     }

//   } catch (error) {
//     console.error('❌ Error processing withdrawal for user:', userId, error);
//     res.status(500).json({
//       success: false,
//       error: 'Failed to process withdrawal',
//       details: error.message
//     });
//   }
// });

// ===== AUTHENTICATION HEALTH =====

/**
 * Authentication system health check
 * GET /api/auth/health
 */
router.get('/health', async (req, res) => {
  try {
    const health = {
      status: 'healthy',
      timestamp: new Date().toISOString(),
      services: {
        oauth: true, // OAuth is available
        apiKeys: true, // API keys are available
        custodialWallets: false, // Custodial wallets removed
        database: false, // Would check DB connection
        cache: cacheService.isConnected
      }
    };

    // Check database connectivity
    try {
      await User.findOne().limit(1);
      health.services.database = true;
    } catch (dbError) {
      health.services.database = false;
      health.status = 'degraded';
    }

    // Determine overall health status
    const allHealthy = Object.values(health.services).every(service => service);
    if (!allHealthy) {
      health.status = 'degraded';
    }

    res.status(allHealthy ? 200 : 503).json({
      success: true,
      health
    });

  } catch (error) {
    logger.error('Auth health check error:', error);
    res.status(500).json({
      success: false,
      error: 'Health check failed',
      details: error.message
    });
  }
});

export default router;
