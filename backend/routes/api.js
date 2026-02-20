import express from 'express';
import { PublicKey } from '@solana/web3.js';
// Rate limiting removed for unlimited high-frequency trading
// import { rateLimit } from 'express-rate-limit';
// global-state-service import removed
// getTokens import removed
// token-trading-controller import removed
// getTokenRating import removed
import { getUsername, setUsername } from '../controllers/referral-controller.js';
// connectWallet import removed - function defined inline in routes


import { calculatePrice as calculateBondingCurvePrice } from '../utils/bonding-curve.js';
import adminRoutes from './admin-routes.js';
import tokenRoutes from './token-routes.js';
import referralRoutes from './referral-routes.js';
// trustRoutes import removed

// walletRoutes import removed - simplified API
// Milestone routes removed - simplified API
// REMOVED: analyticsRoutes - users never need analytics


import Token from '../models/Token.js';
import User from '../models/User.js';
// UserEarnings import removed
import imageService from '../services/image-service.js';

// Import comprehensive validation middleware
import { sendErrorResponse, standardizedErrorHandler } from '../utils/standardized-error-handler.js'; // Removed unused ERROR_TYPES
import session from 'express-session';
import {
  sanitizeInput,
  validateWallet,
  validateBuyTrading,
  validateSellTrading,
  validateUsername,
  validateQuery,
  validateWalletParam,
  validateTokenId,
  validateEarnings,
  validateAnalytics,
  validateTokenParam
} from '../middleware/validation.js'; // Removed unused: validateTrading, sensitiveOperationLimit

// Import authentication middleware
// Remove authentication import since we're simplifying like trustfun

// import { authenticateSessionOrJWT as authenticateJWT, requireAdmin } from '../middleware/auth.js';

// Rate limiting removed for unlimited high-frequency trading
// import { 
//   tradingRateLimit,
//   getRateLimitStatus
// } from '../middleware/rate-limiting.js';

// Import comprehensive input sanitization
import {
  comprehensiveSanitization
} from '../middleware/input-sanitization.js'; // Removed unused: sanitizeTokenInput, sanitizeSearchInput

// cacheService import removed
// tradingService import removed

// Create cache service aliases for backward compatibility
// cache aliases removed

import logger from '../utils/logger.js';

const router = express.Router();

// Get atomic trades for monitoring (optimized with caching)
// Atomic trades route removed

// Rate limiting removed for unlimited high-frequency trading
// const apiLimiter = rateLimit({
//   windowMs: 15 * 60 * 1000, // 15 minutes
//   max: 1000, // limit each IP to 1000 requests per windowMs (perfect for general API usage)
//   message: 'Too many requests from this IP, please try again later.',
//   standardHeaders: true,
//   legacyHeaders: false,
// });

// Removed unused tradingLimiter variable

// Middleware to preserve critical fields that might be stripped by sanitizer
router.use((req, res, next) => {
  if (req.path === '/connect-wallet' && req.method === 'POST') {
    // PRESERVE CRITICAL FIELDS that might be stripped by sanitizer
    if (req.body) {
      if (req.body.referralCode) req.preservedReferralCode = req.body.referralCode;
      if (req.body.referrerWallet) req.preservedReferrerWallet = req.body.referrerWallet;
    }
  }
  next();
});

// Apply comprehensive sanitization only (rate limiting removed)
router.use(comprehensiveSanitization);
// router.use(apiLimiter);
// Session is managed at the API Gateway; avoid duplicating here to preserve gateway cookie context

// ===== PUBLIC ROUTES =====

// Token routes - moved to token-routes.js to avoid conflicts

// Special-case preview slug to avoid token lookup noise when frontend shows live preview
router.get('/Preview', (req, res) => {
  try {
    return res.status(204).end(); // No content; prevents DB lookups/log noise
  } catch {
    return res.status(204).end();
  }
});

// State hash endpoint for token updates
router.get('/state-hash', validateQuery, async (req, res) => {
  try {
    const { tokenId } = req.query;

    if (!tokenId) {
      return res.status(400).json({
        success: false,
        message: 'Token ID is required',
        code: 'MISSING_TOKEN_ID'
      });
    }

    // For now, return a simple state hash
    // In a real implementation, this would track token state changes
    const stateHash = {
      tokenId: tokenId,
      lastUpdated: new Date().toISOString(),
      hash: `hash_${tokenId}_${Date.now()}`,
      version: 1
    };

    res.json(stateHash);

  } catch (error) {
    console.error('Error fetching state hash:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching state hash',
      error: error.message
    });
  }
});

// Token state endpoint for full token data
router.get('/token-state/:tokenId', validateTokenId, async (req, res) => {
  try {
    const { tokenId } = req.params;
    let token;
    try {
      // Search by address fields instead of _id to handle Solana addresses
      token = await Token.findOne({
        $or: [
          { address: tokenId },
          { contractAddress: tokenId },
          { tokenMintAddress: tokenId },
          { mintAddress: tokenId },
          { placeholderTokenAddress: tokenId }
        ]
      });
    } catch (err) {
      console.error('Mongoose findOne error:', err);
      return res.status(500).json({
        success: false,
        message: 'Database error fetching token',
        error: err.message
      });
    }
    if (!token || typeof token !== 'object') {
      console.error('Token not found or invalid type:', token);
      return res.status(404).json({
        success: false,
        message: 'Token not found or invalid',
        code: 'TOKEN_NOT_FOUND_OR_INVALID'
      });
    }
    // Return full token state as a plain object
    res.json(token.toObject ? token.toObject() : token);
  } catch (error) {
    console.error('Error fetching token state:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching token state',
      error: error.message
    });
  }
});

// Mount token routes for /tokens endpoints
router.use('/tokens', tokenRoutes);

// Wallet routes removed - simplified API

// CRITICAL: Add comprehensive validation to all trading routes
// Trading routes removed



// Trust score routes removed

// User routes with validation
router.get('/username/:wallet', validateWalletParam, getUsername);
router.post('/username', validateUsername, setUsername);

// Update user avatar (stores a URL, typically an IPFS gateway URL)
router.post('/user/avatar', async (req, res) => {
  try {
    const { wallet, avatarUrl } = req.body || {};

    if (!wallet || typeof wallet !== 'string') {
      return res.status(400).json({ success: false, message: 'Wallet is required' });
    }

    if (!avatarUrl || typeof avatarUrl !== 'string') {
      return res.status(400).json({ success: false, message: 'avatarUrl is required' });
    }

    // Basic URL allowlist check
    const allowedPrefixes = [
      'https://',
      'http://',
      'ipfs://'
    ];
    const hasAllowedPrefix = allowedPrefixes.some((p) => avatarUrl.startsWith(p));
    if (!hasAllowedPrefix) {
      return res.status(400).json({ success: false, message: 'Invalid avatar URL' });
    }

    // Determine previous CID, if exists
    const existingUser = await User.findOne({ wallet }).select('avatar');
    let previousCid = null;
    if (existingUser?.avatar) {
      const match = existingUser.avatar.match(/\/ipfs\/([^/?#]+)/);
      if (match && match[1]) previousCid = match[1];
    }

    const updated = await User.findOneAndUpdate(
      { wallet },
      { avatar: avatarUrl },
      { upsert: true, new: true }
    ).select('wallet username avatar');

    // Best-effort unpin of previous avatar
    try {
      if (previousCid) {
        if (!imageService.isAvailable()) {
          await imageService.init();
        }
        await imageService.unpin(previousCid);
      }
    } catch (e) {
      console.warn('Avatar unpin warning:', e?.message || e);
    }

    return res.json({ success: true, data: { wallet: updated.wallet, username: updated.username, avatar: updated.avatar } });
  } catch (error) {
    console.error('Failed to update avatar:', error);
    return res.status(500).json({ success: false, message: 'Internal server error' });
  }
});

// Update User Profile (Bio, Username, Avatar)
router.post('/user/update-profile', sanitizeInput, async (req, res) => {
  try {
    const { wallet, bio, username, avatar } = req.body;

    // Validate wallet address is provided and is a valid Solana public key
    if (!wallet || typeof wallet !== 'string') {
      return res.status(400).json({ success: false, message: 'Wallet address is required' });
    }
    try {
      new PublicKey(wallet);
    } catch {
      return res.status(400).json({ success: false, message: 'Invalid Solana wallet address' });
    }

    // Find user
    let user = await User.findOne({ wallet });
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    // Update Bio
    if (bio !== undefined) {
      if (bio.length > 500) return res.status(400).json({ success: false, message: 'Bio too long (max 500 chars)' });
      user.bio = bio;
    }

    // Update Username (if provided and different)
    if (username && username !== user.username) {
      // Validate format
      if (!/^[a-zA-Z0-9_-]{3,20}$/.test(username)) {
        return res.status(400).json({ success: false, message: 'Invalid username format' });
      }
      // Check uniqueness
      const existing = await User.findOne({ username });
      if (existing) return res.status(409).json({ success: false, message: 'Username taken' });
      user.username = username;
    }

    // Update Avatar (if provided)
    if (avatar) {
      // If updating to a new avatar, try to unpin the old one from Pinata/IPFS to save storage
      if (user.avatar && user.avatar !== avatar) {
        try {
          // Extract CID from old avatar URL
          const match = user.avatar.match(/\/ipfs\/([^/?#]+)/);
          if (match && match[1]) {
            const oldCid = match[1];
            // Initialize imageService if needed
            await imageService.init();
            await imageService.unpin(oldCid);
            console.log(`🗑️ Unpinned old avatar: ${oldCid}`);
          }
        } catch (err) {
          console.warn('⚠️ Failed to unpin old avatar during profile update:', err.message);
          // Non-blocking error - continue with update
        }
      }
      user.avatar = avatar;
    }

    await user.save();

    return res.json({
      success: true,
      data: {
        wallet: user.wallet,
        username: user.username,
        bio: user.bio,
        avatar: user.avatar
      }
    });

  } catch (error) {
    console.error('Profile update error:', error);
    res.status(500).json({ success: false, message: 'Failed to update profile' });
  }
});

// Creator dashboard route with validation and caching
router.get('/user/:wallet', validateWalletParam, async (req, res) => {
  try {
    const { wallet } = req.params;

    // Try to get cached user profile first
    let userProfile;
    try {
      // userProfile = await userDataCache.getCachedUserProfile(wallet);
      logger.debug(`[API] Using cached user profile for: ${wallet}`);
    } catch (cacheError) {
      logger.warn(`[API] Cache error, fetching user profile from database: ${cacheError.message}`);
    }

    // If no cached profile, get from database
    if (!userProfile) {
      try {
        const user = await User.findOne({ wallet }).select('-password');

        if (!user) {
          return res.status(404).json({
            success: false,
            message: 'User not found'
          });
        }

        userProfile = user.toObject();
      } catch (dbError) {
        logger.error(`[API] Database error fetching user profile: ${dbError.message}`);
        return res.status(500).json({
          success: false,
          message: 'Error fetching user profile'
        });
      }
    }

    // Try to get cached user tokens
    let tokens;
    try {
      // tokens = await userDataCache.getCachedUserTokens(wallet);
      logger.debug(`[API] Using cached user tokens for: ${wallet}`);
    } catch (cacheError) {
      logger.warn(`[API] Cache error, fetching user tokens from database: ${cacheError.message}`);
    }

    // If no cached tokens, get from database
    if (!tokens) {
      try {
        tokens = await Token.find({ creatorWallet: wallet })
          .select('name symbol address status createdAt')
          .sort({ createdAt: -1 })
          .limit(10);

        // Cache the tokens for future requests
        // await userDataCache.setCachedUserTokens(wallet, tokens);
        logger.debug(`[API] Cached user tokens for: ${wallet}`);
      } catch (dbError) {
        logger.error(`[API] Database error fetching user tokens: ${dbError.message}`);
        tokens = [];
      }
    }

    // User earnings cache removed (UserEarnings model deleted)
    let earningsData = {
      totalEarnings: 0,
      referralEarnings: 0,
      creatorEarnings: 0
    };

    // UserEarnings model removed — return defaults
    if (!earningsData) {
      earningsData = {
        totalEarnings: 0,
        referralEarnings: 0,
        creatorEarnings: 0
      };
    }

    res.json({
      success: true,
      data: {
        user: {
          wallet: userProfile.wallet,
          username: userProfile.username,
          avatar: userProfile.avatar || null,
          bio: userProfile.bio || null,
          joinedAt: userProfile.createdAt,
          isActive: userProfile.isActive
        },
        tokens: tokens,
        earnings: earningsData,
        stats: {
          totalTokens: tokens.length,
          activeTokens: tokens.length
        }
      },
      cached: false
    });

  } catch (error) {
    logger.error('Error fetching creator dashboard:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching dashboard data',
      error: error.message
    });
  }
});

// Referrals routes with validation (moved to referralRoutes.js to avoid conflicts)
// router.get('/referrals/username/:wallet', validateWalletParam, getUsername);
// router.post('/referrals/set-username', validateUsername, setUsername);

// Wallet connection endpoint (defined inline)
router.post('/connect-wallet', validateWallet, async (req, res) => {
  try {
    const { walletAddress, chain } = req.body;
    // Use preserved value if sanitizer stripped it
    const referralCode = req.body.referralCode || req.preservedReferralCode;
    const clientIP = req.ip || req.connection.remoteAddress;
    const userAgent = req.get('User-Agent');

    console.log('🔗 Connect wallet request:', {
      walletAddress,
      chain,
      referralCode: referralCode // Log the resolved value
    });

    // Helper: generate a unique username from wallet (used for Phantom signup)
    const generateUniqueUsername = async (_wallet) => {
      const prefixes = ["0x", "Sol", "Big", "Lil", "Dr", "Mr", "Pro", "Top", "The", "Real", "Super", "Cyber", "Meta", "Hyper", "Ultra", "Mega", "Giga", "Based", "Anon", "Degen"];
      const nouns = ["Boss", "Don", "King", "Lord", "God", "Hero", "Star", "Legend", "Player", "Gamer", "Trader", "Hunter", "Killer", "Rider", "Lover", "007", "99", "777", "Max", "Op"];
      const normalize = (s) => String(s).replace(/[^a-zA-Z0-9]/g, '').slice(0, 30);

      let attempt = 0;
      while (attempt < 15) {
        const rand = Math.floor(Math.random() * 999);
        const candidate = normalize(
          prefixes[Math.floor(Math.random() * prefixes.length)] +
          nouns[Math.floor(Math.random() * nouns.length)] +
          rand
        );
        if (candidate.length >= 3) {
          const existing = await User.findOne({ username: candidate });
          if (!existing) return candidate;
        }
        attempt += 1;
      }
      // Final fallback: trustfun + timestamp tail
      const fallback = normalize(`TrustfunUser${Date.now().toString().slice(-6)}`);
      return fallback.length >= 3 ? fallback : `Trustfun${Math.floor(Math.random() * 1000)}`;
    };

    let user = await User.findOne({ wallet: walletAddress });

    // BACKFILL REFERRER: If user exists but has no referrer, and a code is provided
    if (user && !user.referredBy && (referralCode || req.preservedReferrerWallet || req.body.referrerWallet)) {
      const referrerWallet = req.preservedReferrerWallet || req.body.referrerWallet;
      console.log('🎯 Backfilling referrer for existing user:', walletAddress, 'code:', referralCode);

      try {
        let referrer = referralCode ? await User.findOne({ username: referralCode }) : null;
        if (!referrer && referrerWallet) {
          referrer = await User.findOne({ wallet: referrerWallet });
        }

        if (referrer && referrer.wallet !== walletAddress) {
          const { validateReferralChain } = await import('../utils/referral-validation.js');
          const validation = await validateReferralChain(referrer.wallet, walletAddress);

          if (validation.isValid) {
            user.referredBy = referrer._id;
            user.referredAt = new Date();
            await user.save();
            console.log('✅ Backfilled referrer successfully');
          }
        }
      } catch (error) {
        console.error('❌ Error backfilling referrer:', error);
      }
    }

    if (!user) {
      // Handle referral if provided
      const referrerWallet = req.preservedReferrerWallet || req.body.referrerWallet;
      if (referralCode || referrerWallet) {
        console.log('🎯 Processing referral for new user:', walletAddress, 'referral code:', referralCode, 'referrer wallet:', referrerWallet);
        try {
          // Try username first, then fallback to wallet (handles username changes)
          let referrer = referralCode ? await User.findOne({ username: referralCode }) : null;
          if (!referrer && referrerWallet) {
            referrer = await User.findOne({ wallet: referrerWallet });
          }
          if (referrer && referrer.wallet !== walletAddress) {
            // Validate referral chain
            const { validateReferralChain } = await import('../utils/referral-validation.js');
            const validation = await validateReferralChain(referrer.wallet, walletAddress);
            if (validation.isValid) {
              const username = await generateUniqueUsername(walletAddress);
              user = new User({
                wallet: walletAddress,
                username,
                referredBy: referrer._id,
                referredAt: new Date(),
                joinedAt: new Date(),
                ip: clientIP,
                userAgent: userAgent
              });
              await user.save();
            }
          }
        } catch (error) {
          console.error('❌ Error processing referral:', error);
        }
      }

      // Create user if not already created by referral
      if (!user) {
        const username = await generateUniqueUsername(walletAddress);
        user = new User({
          wallet: walletAddress,
          username,
          joinedAt: new Date(),
          ip: clientIP,
          userAgent: userAgent
        });
        await user.save();
      }
    }

    // Generate JWT token
    const { generateToken } = await import('../middleware/auth.js');
    const token = generateToken(user);

    res.json({
      success: true,
      token,
      user: {
        _id: user._id,
        wallet: user.wallet,
        username: user.username,
        referredBy: user.referredBy,
        referredAt: user.referredAt,
        joinedAt: user.joinedAt
      }
    });

  } catch (error) {
    // Handle Race Condition (Duplicate Key Error)
    if (error.code === 11000 && error.keyPattern && error.keyPattern.wallet) {
      console.warn('⚠️ User creation race condition detected. Fetching existing user.');
      try {
        const existingUser = await User.findOne({ wallet: req.body.walletAddress });
        if (existingUser) {
          const { generateToken } = await import('../middleware/auth.js');
          const token = generateToken(existingUser);
          return res.json({
            success: true,
            token,
            user: {
              _id: existingUser._id,
              wallet: existingUser.wallet,
              username: existingUser.username,
              referredBy: existingUser.referredBy,
              referredAt: existingUser.referredAt,
              joinedAt: existingUser.joinedAt
            }
          });
        }
      } catch (e) {
        console.error('Failed to recover from race condition:', e);
      }
    }

    console.error('❌ Connect wallet error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to connect wallet',
      message: error.message
    });
  }
});

// Lock a referrer for a user (one-time, irreversible)
router.post('/referral/lock', async (req, res) => {
  try {
    const { wallet, referralCode } = req.body || {};
    if (!wallet || !referralCode) {
      return res.status(400).json({ success: false, message: 'Wallet and referralCode are required' });
    }

    const user = await User.findOne({ wallet });
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });
    if (user.referredBy) return res.status(409).json({ success: false, message: 'Referrer already locked' });

    const referrer = await User.findOne({ username: referralCode });
    if (!referrer) return res.status(404).json({ success: false, message: 'Invalid referral code' });
    if (referrer.wallet === wallet) return res.status(400).json({ success: false, message: 'Cannot refer yourself' });

    user.referredBy = referrer._id;
    user.referredAt = new Date();
    await user.save();

    // minimal referrer stats bump
    if (!referrer.referralStats) {
      referrer.referralStats = { totalReferrals: 0, totalVolume: 0, totalEarnings: 0, referrals: [] };
    }
    referrer.referralStats.totalReferrals += 1;
    referrer.referralStats.referrals.push({ wallet, referredAt: new Date(), status: 'active' });
    await referrer.save();

    return res.json({ success: true, message: 'Referrer locked', data: { referrer: referrer.username } });
  } catch (e) {
    console.error('Failed to lock referrer:', e);
    return res.status(500).json({ success: false, message: 'Internal server error' });
  }
});
// Token connect-wallet alias removed - simplified API


// Bonding curve calculation route with validation
router.get('/bonding-curve/price', validateQuery, (req, res) => {
  try {
    const { solInvested } = req.query;
    const solInvestedNum = parseFloat(solInvested) || 0;
    const price = calculateBondingCurvePrice(solInvestedNum);
    res.json({ price });
  } catch (error) {
    console.error('Error calculating bonding curve price:', error);
    sendErrorResponse(new Error('Failed to calculate price'), req, res);
  }
});

// Health check route
router.get('/health', (req, res) => {
  res.json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    version: process.env.npm_package_version || '1.0.0'
  });
});

// Global authority quick check
router.get('/healthz/global-authority', async (req, res) => {
  try {
    const state = await getGlobalAuthority();
    res.json({ ok: true, global: state });
  } catch (e) {
    res.status(500).json({ ok: false, error: e.message });
  }
});

// Root endpoint for health checks and monitoring
router.get('/', (req, res) => {
  res.json({
    status: 'ok',
    message: 'TrustFUN API is running',
    timestamp: new Date().toISOString(),
    version: process.env.npm_package_version || '1.0.0'
  });
});

// Handle HEAD requests to root (for health checks)
router.head('/', (req, res) => {
  res.status(200).end();
});

// ===== ADMIN ROUTES =====

// Mount admin routes with /admin prefix
router.use('/admin', adminRoutes);

// ===== ADDITIONAL ROUTE MOUNTS =====

// Mount referral routes
router.use('/referrals', referralRoutes);

// REMOVED: Advanced referral routes - deprecated
// REMOVED: Referral leaderboard routes - deprecated

// Mount trust routes
// trustRoutes usage removed



// Wallet routes removed - simplified API

// REMOVED: Graduation routes - deprecated
// Milestone routes removed - simplified API
// REMOVED: Solscan routes - deprecated
// REMOVED: Sniper detection routes - deprecated
// REMOVED: Chart routes - deprecated (charts are in analytics)
// REMOVED: Batch trading routes - deprecated

// Mount analytics routes (on-demand loading)
// REMOVED: router.use('/analytics', analyticsRoutes); - users never need analytics





// Missing endpoints that frontend expects
// Route /tokens/earnings/:wallet removed (UserEarnings deleted)

// Route /tokens/earnings/:wallet/history removed (UserEarnings deleted)

// Route /wallets/:wallet/trades removed (TradeEvent deleted)

router.get('/wallets/:wallet/relationships', validateWalletParam, sanitizeInput, async (req, res) => {
  try {
    // const { walletAddress } = req.params; // Removed unused variable
    // Placeholder - implement wallet relationships logic
    res.json({
      success: true,
      data: []
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching wallet relationships',
      error: error.message
    });
  }
});

router.get('/referrals/leaderboard', async (req, res) => {
  try {
    // Placeholder - implement leaderboard logic
    res.json({
      success: true,
      data: []
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching leaderboard',
      error: error.message
    });
  }
});







router.get('/analytics/:address/patterns', validateAnalytics, sanitizeInput, async (req, res) => {
  try {
    // const { address } = req.params; // Removed unused variable
    // const { timeframe = '30d' } = req.query; // Removed unused variable
    // Placeholder - implement patterns analytics
    res.json({
      success: true,
      data: []
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching patterns data',
      error: error.message
    });
  }
});

router.get('/analytics/:address/security-audit', validateAnalytics, sanitizeInput, async (req, res) => {
  try {
    // const { address } = req.params; // Removed unused variable
    // Placeholder - implement security audit
    res.json({
      success: true,
      data: {
        riskScore: 0,
        vulnerabilities: [],
        recommendations: []
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching security audit',
      error: error.message
    });
  }
});

// Utility endpoints
router.post('/utility/email', async (req, res) => {
  try {
    // const { to, subject, body } = req.body; // Removed unused variables
    // Placeholder - implement email sending
    res.json({
      success: true,
      message: 'Email sent successfully'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error sending email',
      error: error.message
    });
  }
});

router.post('/utility/push', async (req, res) => {
  try {
    // const { to, title, message } = req.body; // Removed unused variables
    // Placeholder - implement push notification
    res.json({
      success: true,
      message: 'Push notification sent successfully'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error sending push notification',
      error: error.message
    });
  }
});

router.get('/utility/faqs', async (req, res) => {
  try {
    // Placeholder - implement FAQs
    res.json({
      success: true,
      data: []
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching FAQs',
      error: error.message
    });
  }
});

router.post('/utility/monitoring/:address', async (req, res) => {
  try {
    // const { address } = req.params; // Removed unused variable
    // const { alerts = {}, webhooks = [] } = req.body; // Removed unused variables
    // Placeholder - implement monitoring setup
    res.json({
      success: true,
      message: 'Monitoring setup successfully'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error setting up monitoring',
      error: error.message
    });
  }
});

router.get('/utility/monitoring/:address/status', async (req, res) => {
  try {
    // const { address } = req.params; // Removed unused variable
    // Placeholder - implement monitoring status
    res.json({
      success: true,
      data: {
        isActive: false,
        alerts: [],
        webhooks: []
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching monitoring status',
      error: error.message
    });
  }
});

// Admin endpoints
router.get('/admin/arbitration/queue', async (req, res) => {
  try {
    // Placeholder - implement arbitration queue
    res.json({
      success: true,
      data: []
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching arbitration queue',
      error: error.message
    });
  }
});

router.post('/admin/arbitration/vote', async (req, res) => {
  try {
    // const { disputeId, voter, vote } = req.body; // Removed unused variables
    // Placeholder - implement arbitration voting
    res.json({
      success: true,
      message: 'Vote recorded successfully'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error recording vote',
      error: error.message
    });
  }
});

router.get('/admin/ipf/refunds', async (req, res) => {
  try {
    // Placeholder - implement IPF refunds
    res.json({
      success: true,
      data: []
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching IPF refunds',
      error: error.message
    });
  }
});

router.post('/admin/ipf/claim', async (req, res) => {
  try {
    // const { tokenId, claimant, amount } = req.body; // Removed unused variables
    // Placeholder - implement IPF claim
    res.json({
      success: true,
      message: 'IPF claim processed successfully'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error processing IPF claim',
      error: error.message
    });
  }
});

// Escrow endpoints
router.post('/escrow/:milestoneId/release', async (req, res) => {
  try {
    // const { milestoneId } = req.params; // Removed unused variable
    res.json({ success: true, message: 'Escrow release endpoint' });
  } catch (error) {
    console.error('Escrow release error:', error);
    res.status(500).json({ success: false, error: 'Escrow release failed' });
  }
});

router.post('/escrow/:milestoneId/approve', async (req, res) => {
  try {
    // const { milestoneId } = req.params; // Removed unused variable
    res.json({ success: true, message: 'Escrow approve endpoint' });
  } catch (error) {
    console.error('Escrow approve error:', error);
    res.status(500).json({ success: false, error: 'Escrow approve failed' });
  }
});

// Rate limit status endpoint removed (no rate limiting)
// router.get('/rate-limits', getRateLimitStatus);

// Error handling middleware
router.use(standardizedErrorHandler);

// Get token market data with caching
// Route /tokens/:tokenAddress/market-data removed (TradeEvent deleted)


// Get SOL price from oracle
router.get('/oracle/sol-price', async (req, res) => {
  try {
    const priceOracleService = await import('../services/price-service.js').then(m => m.default);
    const result = await priceOracleService.getSolPrice();

    if (result.success) {
      res.json({
        success: true,
        price: result.price,
        source: result.source,
        timestamp: result.timestamp,
        staleness: result.staleness
      });
    } else {
      res.status(500).json({
        success: false,
        message: 'Failed to fetch SOL price from oracle',
        error: result.error
      });
    }
  } catch (error) {
    console.error('Oracle SOL price endpoint error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch SOL price',
      error: error.message
    });
  }
});

export default router; 