/**
 * API v2 Routes - Enhanced API endpoints with improved features
 * Provides advanced functionality for modern frontend clients
 */

import express from 'express';
// Rate limiting removed for unlimited high-frequency trading
// import { rateLimit } from 'express-rate-limit';
// Remove authentication import since we're simplifying like trustfun
// import { authenticateSessionOrJWT } from '../../../middleware/auth.js';

// Import controllers
import {
  getTokens,
  getToken,
  createToken as launchToken
} from '../../../controllers/token-controller.js';

// Trading controller import removed

import {
  connectWallet,
  getUsername,
  setUsername,
  getEarnings,
  getEarningsHistory,
  getUserDashboard,
  getUserTokenTrades,
  getWalletScore,
  getWalletRelationships
} from '../../../controllers/user-controller.js';

import {
  getReferralStats,
  getLeaderboard,
  trackReferral,
  getSuccessfulReferrals,
  getFailedReferrals,
  getReferralAnalytics
} from '../../../controllers/referral-controller.js';

// trust-score-controller import removed

import {
  getArbitrationQueue,
  arbitrationVote,
  getIPFRefunds,
  claimIPFRefund
} from '../../../controllers/admin-controller.js';

// Import middleware
import {
  validateBuyTrading,
  validateSellTrading,
  validateUsername,
  validateWallet,
  validateTokenId,
  validateTokenCreation,
  sensitiveOperationLimit,
  validateQuery
} from '../../../middleware/validation.js';

// validateTokenForTrading import removed

import { sendErrorResponse, ERROR_TYPES } from '../../../utils/standardized-error-handler.js';
import Joi from 'joi';

const router = express.Router();

// Custom validation for token creation that handles both JSON and multipart data
function validateTokenCreationData(req) {
  try {
    // Extract data from either JSON body or multipart form data
    let tokenData = req.body || {};

    // For multipart data, express-fileupload should populate req.body with text fields
    // But we need to ensure we have all required fields

    console.log('🔍 Validating token creation data:', {
      hasBody: !!req.body,
      bodyKeys: req.body ? Object.keys(req.body) : [],
      hasFiles: !!req.files,
      fileKeys: req.files ? Object.keys(req.files) : []
    });

    // Basic validation schema (simplified version)
    const schema = Joi.object({
      name: Joi.string().required().min(1).max(50),
      symbol: Joi.string().required().min(1).max(10),
      description: Joi.string().optional().max(500),
      image: Joi.any().optional(), // Can be file, base64, or URL
      twitterHandle: Joi.string().optional(),
      telegramHandle: Joi.string().optional(),
      websiteUrl: Joi.string().optional()
    });

    const { error, value } = schema.validate(tokenData, { abortEarly: false });

    if (error) {
      return {
        isValid: false,
        message: 'Validation failed',
        details: error.details.map(detail => ({
          field: detail.path.join('.'),
          message: detail.message
        }))
      };
    }

    return {
      isValid: true,
      data: value
    };

  } catch (validationError) {
    console.error('❌ Token creation validation error:', validationError);
    return {
      isValid: false,
      message: 'Validation error occurred',
      details: [validationError.message]
    };
  }
}

// Rate limiting removed for unlimited high-frequency trading
// const v2Limiter = rateLimit({
//   windowMs: 15 * 60 * 1000, // 15 minutes
//   max: 200, // Increased limit for v2
//   message: {
//     success: false,
//     error: 'RATE_LIMIT_EXCEEDED',
//     message: 'Too many requests from this IP, please try again later.',
//     retryAfter: 900 // 15 minutes in seconds
//   },
//   standardHeaders: true,
//   legacyHeaders: false,
// });

// const v2TradingLimiter = rateLimit({
//   windowMs: 1 * 60 * 1000, // 1 minute
//   max: 15, // limit each IP to 15 trading requests per minute
//   message: {
//     success: false,
//     error: 'TRADING_RATE_LIMIT_EXCEEDED',
//     message: 'Too many trading requests, please slow down.',
//     retryAfter: 60 // 1 minute in seconds
//   },
//   standardHeaders: true,
//   legacyHeaders: false,
// });

// Apply rate limiting removed
// router.use(v2Limiter);

// ===== TOKEN ROUTES (Enhanced) =====

// Get all tokens with enhanced filtering
router.get('/tokens', validateQuery, async (req, res) => {
  try {
    const tokens = await getTokens(req.query);
    res.json({
      success: true,
      data: tokens,
      meta: {
        total: tokens.length,
        page: parseInt(req.query.page) || 1,
        limit: parseInt(req.query.limit) || 50,
        hasMore: tokens.length === (parseInt(req.query.limit) || 50)
      },
      version: 'v2',
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    sendErrorResponse(res, ERROR_TYPES.SERVER, 'Failed to fetch tokens', error);
  }
});

// Get specific token
router.get('/tokens/:tokenId', validateTokenId, async (req, res) => {
  try {
    const token = await getToken(req.params.tokenId);

    res.json({
      success: true,
      data: token,
      version: 'v2',
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    sendErrorResponse(res, ERROR_TYPES.SERVER, 'Failed to fetch token', error);
  }
});

// Launch new token with enhanced validation
router.post('/tokens', sensitiveOperationLimit, async (req, res) => {
  try {
    // Validate token creation data (handle both JSON and multipart)
    const validationResult = validateTokenCreationData(req);
    if (!validationResult.isValid) {
      return res.status(400).json({
        success: false,
        error: 'VALIDATION_FAILED',
        message: validationResult.message,
        details: validationResult.details
      });
    }

    // Call createToken with proper req/res parameters
    await launchToken(req, res);
  } catch (error) {
    sendErrorResponse(res, ERROR_TYPES.SERVER, 'Failed to launch token', error);
  }
});

// Buy token with enhanced response
// Buy route removed

// Sell token with enhanced response
// Sell route removed

// OHLCV route removed - function no longer exists

// Get trending tokens
router.get('/tokens/trending', async (req, res) => {
  try {
    const { timeframe = '24h', sortBy = 'volume24h' } = req.query;
    const trending = await getTrendingTokens(timeframe, sortBy);
    res.json({
      success: true,
      data: trending,
      meta: {
        timeframe,
        sortBy,
        count: trending.length
      },
      version: 'v2',
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    sendErrorResponse(res, ERROR_TYPES.SERVER, 'Failed to fetch trending tokens', error);
  }
});

// Flag token route removed - function no longer exists

// ===== USER ROUTES (Enhanced) =====

// Connect wallet with enhanced response
router.post('/users/connect-wallet', validateWallet, async (req, res) => {
  try {
    const result = await connectWallet(req.body);
    res.json({
      success: true,
      data: result,
      meta: {
        isNewUser: result.isNewUser,
        hasReferrer: !!result.user.referredBy,

      },
      version: 'v2',
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    sendErrorResponse(res, ERROR_TYPES.SERVER, 'Failed to connect wallet', error);
  }
});

// Get user dashboard
router.get('/users/:wallet/dashboard', validateWallet, async (req, res) => {
  try {
    const dashboard = await getUserDashboard(req.params.wallet);
    res.json({
      success: true,
      data: dashboard,
      version: 'v2',
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    sendErrorResponse(res, ERROR_TYPES.SERVER, 'Failed to get user dashboard', error);
  }
});

// Get username
router.get('/users/:wallet/username', validateWallet, async (req, res) => {
  try {
    const username = await getUsername(req.params.wallet);
    res.json({
      success: true,
      data: { username },
      version: 'v2',
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    sendErrorResponse(res, ERROR_TYPES.SERVER, 'Failed to get username', error);
  }
});

// Set username
router.post('/users/:wallet/username', validateWallet, validateUsername, async (req, res) => {
  try {
    const result = await setUsername(req.params.wallet, req.body.username);
    res.json({
      success: true,
      data: result,
      version: 'v2',
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    sendErrorResponse(res, ERROR_TYPES.SERVER, 'Failed to set username', error);
  }
});

// Get earnings with enhanced analytics
router.get('/users/:wallet/earnings', validateWallet, async (req, res) => {
  try {
    const earnings = await getEarnings(req.params.wallet);
    res.json({
      success: true,
      data: earnings,
      meta: {
        totalEarnings: earnings.totalEarnings,
        period: req.query.period || 'all',
        currency: 'SOL'
      },
      version: 'v2',
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    sendErrorResponse(res, ERROR_TYPES.SERVER, 'Failed to get earnings', error);
  }
});

// Get earnings history with pagination
router.get('/users/:wallet/earnings/history', validateWallet, async (req, res) => {
  try {
    const history = await getEarningsHistory(req.params.wallet, req.query.period);
    res.json({
      success: true,
      data: history,
      meta: {
        total: history.length,
        period: req.query.period || '30d',
        currency: 'SOL'
      },
      version: 'v2',
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    sendErrorResponse(res, ERROR_TYPES.SERVER, 'Failed to get earnings history', error);
  }
});

// Get user token trades
router.get('/users/:wallet/trades', validateWallet, async (req, res) => {
  try {
    const trades = await getUserTokenTrades(req.params.wallet, req.query.tokenId);
    res.json({
      success: true,
      data: trades,
      meta: {
        total: trades.length,
        tokenId: req.query.tokenId || 'all'
      },
      version: 'v2',
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    sendErrorResponse(res, ERROR_TYPES.SERVER, 'Failed to get user trades', error);
  }
});

// Get wallet score
router.get('/users/:wallet/score', validateWallet, async (req, res) => {
  try {
    const score = await getWalletScore(req.params.wallet);
    res.json({
      success: true,
      data: score,
      version: 'v2',
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    sendErrorResponse(res, ERROR_TYPES.SERVER, 'Failed to get wallet score', error);
  }
});

// Get wallet relationships
router.get('/users/:wallet/relationships', validateWallet, async (req, res) => {
  try {
    const relationships = await getWalletRelationships(req.params.wallet);
    res.json({
      success: true,
      data: relationships,
      version: 'v2',
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    sendErrorResponse(res, ERROR_TYPES.SERVER, 'Failed to get wallet relationships', error);
  }
});

// ===== REFERRAL ROUTES (Enhanced) =====

// Get referral stats with enhanced analytics
router.get('/referrals/:wallet/stats', validateWallet, async (req, res) => {
  try {
    const stats = await getReferralStats(req.params.wallet);
    res.json({
      success: true,
      data: stats,
      meta: {
        totalReferrals: stats.totalReferrals,
        totalEarnings: stats.totalEarnings,
        successRate: stats.successRate
      },
      version: 'v2',
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    sendErrorResponse(res, ERROR_TYPES.SERVER, 'Failed to get referral stats', error);
  }
});

// Get successful referrals
router.get('/referrals/:wallet/successful', validateWallet, async (req, res) => {
  try {
    const referrals = await getSuccessfulReferrals(req.params.wallet);
    res.json({
      success: true,
      data: referrals,
      meta: {
        total: referrals.length,
        totalEarnings: referrals.reduce((sum, ref) => sum + ref.earnings, 0)
      },
      version: 'v2',
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    sendErrorResponse(res, ERROR_TYPES.SERVER, 'Failed to get successful referrals', error);
  }
});

// Get failed referrals
router.get('/referrals/:wallet/failed', validateWallet, async (req, res) => {
  try {
    const referrals = await getFailedReferrals(req.params.wallet);
    res.json({
      success: true,
      data: referrals,
      meta: {
        total: referrals.length,
        reasons: referrals.map(ref => ref.reason)
      },
      version: 'v2',
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    sendErrorResponse(res, ERROR_TYPES.SERVER, 'Failed to get failed referrals', error);
  }
});

// Get referral analytics
router.get('/referrals/:wallet/analytics', validateWallet, async (req, res) => {
  try {
    const analytics = await getReferralAnalytics(req.params.wallet);
    res.json({
      success: true,
      data: analytics,
      version: 'v2',
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    sendErrorResponse(res, ERROR_TYPES.SERVER, 'Failed to get referral analytics', error);
  }
});

// Get leaderboard with enhanced data
router.get('/referrals/leaderboard', async (req, res) => {
  try {
    const leaderboard = await getLeaderboard();
    res.json({
      success: true,
      data: leaderboard,
      meta: {
        total: leaderboard.length,
        period: req.query.period || 'all',
        currency: 'SOL'
      },
      version: 'v2',
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    sendErrorResponse(res, ERROR_TYPES.SERVER, 'Failed to get leaderboard', error);
  }
});

// Track referral with enhanced validation
router.post('/referrals/track', async (req, res) => {
  try {
    const result = await trackReferral(req.body);
    res.json({
      success: true,
      data: result,
      meta: {
        referralId: result.referralId,
        status: result.status
      },
      version: 'v2',
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    sendErrorResponse(res, ERROR_TYPES.SERVER, 'Failed to track referral', error);
  }
});

// ===== TRUST SCORE ROUTES REMOVED =====



export default router; 