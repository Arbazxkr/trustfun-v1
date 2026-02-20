/**
 * API v1 Routes - Backward compatible API endpoints
 * Provides stable interface for existing frontend clients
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
  launchToken
} from '../../../controllers/token-controller.js';

// Trading controller import removed

import {
  connectWallet,
  getUsername,
  setUsername,
  getEarnings,
  getEarningsHistory
} from '../../../controllers/user-controller.js';

import {
  getReferralStats,
  getLeaderboard,
  trackReferral
} from '../../../controllers/referral-controller.js';

// trust-score-controller import removed

// Import middleware
import {
  validateBuyTrading,
  validateSellTrading,
  validateUsername,
  validateWallet,
  validateTokenId,
  validateTokenCreation,
  sensitiveOperationLimit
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
// const v1Limiter = rateLimit({
//   windowMs: 15 * 60 * 1000, // 15 minutes
//   max: 100, // limit each IP to 100 requests per windowMs
//   message: {
//     success: false,
//     error: 'RATE_LIMIT_EXCEEDED',
//     message: 'Too many requests from this IP, please try again later.'
//   },
//   standardHeaders: true,
//   legacyHeaders: false,
// });

// const v1TradingLimiter = rateLimit({
//   windowMs: 1 * 60 * 1000, // 1 minute
//   max: 15, // limit each IP to 15 trading requests per minute
//   message: {
//     success: false,
//     error: 'TRADING_RATE_LIMIT_EXCEEDED',
//     message: 'Too many trading requests, please slow down.'
//   },
//   standardHeaders: true,
//   legacyHeaders: false,
// });

// Apply rate limiting removed
// router.use(v1Limiter);

// ===== TOKEN ROUTES =====

// Get all tokens
router.get('/tokens', async (req, res) => {
  try {
    const tokens = await getTokens(req.query);
    res.json({
      success: true,
      data: tokens,
      version: 'v1',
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
      version: 'v1',
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    sendErrorResponse(res, ERROR_TYPES.SERVER, 'Failed to fetch token', error);
  }
});

// Launch new token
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

// Buy token
// Buy route removed

// Sell token
// Sell route removed

// Flag token route removed - function no longer exists

// ===== USER ROUTES =====

// Connect wallet
router.post('/users/connect-wallet', validateWallet, async (req, res) => {
  try {
    const result = await connectWallet(req.body);
    res.json({
      success: true,
      data: result,
      version: 'v1',
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    sendErrorResponse(res, ERROR_TYPES.SERVER, 'Failed to connect wallet', error);
  }
});

// Get username
router.get('/users/:wallet/username', validateWallet, async (req, res) => {
  try {
    const username = await getUsername(req.params.wallet);
    res.json({
      success: true,
      data: { username },
      version: 'v1',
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
      version: 'v1',
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    sendErrorResponse(res, ERROR_TYPES.SERVER, 'Failed to set username', error);
  }
});

// Get earnings
router.get('/users/:wallet/earnings', validateWallet, async (req, res) => {
  try {
    const earnings = await getEarnings(req.params.wallet);
    res.json({
      success: true,
      data: earnings,
      version: 'v1',
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    sendErrorResponse(res, ERROR_TYPES.SERVER, 'Failed to get earnings', error);
  }
});

// Get earnings history
router.get('/users/:wallet/earnings/history', validateWallet, async (req, res) => {
  try {
    const history = await getEarningsHistory(req.params.wallet, req.query.period);
    res.json({
      success: true,
      data: history,
      version: 'v1',
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    sendErrorResponse(res, ERROR_TYPES.SERVER, 'Failed to get earnings history', error);
  }
});

// ===== REFERRAL ROUTES =====

// Get referral stats
router.get('/referrals/:wallet/stats', validateWallet, async (req, res) => {
  try {
    const stats = await getReferralStats(req.params.wallet);
    res.json({
      success: true,
      data: stats,
      version: 'v1',
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    sendErrorResponse(res, ERROR_TYPES.SERVER, 'Failed to get referral stats', error);
  }
});

// Get leaderboard
router.get('/referrals/leaderboard', async (req, res) => {
  try {
    const leaderboard = await getLeaderboard();
    res.json({
      success: true,
      data: leaderboard,
      version: 'v1',
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    sendErrorResponse(res, ERROR_TYPES.SERVER, 'Failed to get leaderboard', error);
  }
});

// Track referral
router.post('/referrals/track', async (req, res) => {
  try {
    const result = await trackReferral(req.body);
    res.json({
      success: true,
      data: result,
      version: 'v1',
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    sendErrorResponse(res, ERROR_TYPES.SERVER, 'Failed to track referral', error);
  }
});

// ===== TRUST SCORE ROUTES REMOVED =====

// ===== LEGACY COMPATIBILITY ROUTES =====

// Legacy connect wallet endpoint
router.post('/connect-wallet', validateWallet, async (req, res) => {
  try {
    const result = await connectWallet(req.body);
    res.json({
      success: true,
      user: result.user, // Maintain legacy response format
      version: 'v1',
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    sendErrorResponse(res, ERROR_TYPES.SERVER, 'Failed to connect wallet', error);
  }
});

// Legacy tokens endpoint
router.get('/tokens', async (req, res) => {
  try {
    const tokens = await getTokens(req.query);
    res.json({
      success: true,
      tokens, // Maintain legacy response format
      version: 'v1',
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    sendErrorResponse(res, ERROR_TYPES.SERVER, 'Failed to fetch tokens', error);
  }
});

export default router; 