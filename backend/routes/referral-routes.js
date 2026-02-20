import express from 'express';
import User from '../models/User.js';
import Referral from '../models/Referral.js';
import ReferralBalances from '../models/ReferralBalances.js';
import ReferralRewards from '../models/ReferralRewards.js';
import ReferralPayouts from '../models/ReferralPayouts.js';
import { validateWallet, validateWalletParam, validateWalletQuery } from '../middleware/validation.js';
import referralService from '../services/referral-service.js';

const router = express.Router();

// ===== REFERRAL BALANCE & CLAIMS =====

// Get referral balance for wallet
router.get('/balance/:wallet', validateWallet, async (req, res) => {
  try {
    const balance = await referralService.getReferralBalance(req.params.wallet);

    // If no balance record exists, return default values
    if (!balance) {
      return res.json({
        success: true,
        balance: {
          wallet: req.params.wallet,
          accrued: 0,
          claimed: 0,
          claimable: 0,
          available: 0,
          lastUpdated: new Date(),
          lastClaimed: null
        }
      });
    }

    res.json({
      success: true,
      balance: {
        wallet: balance.wallet,
        accrued: balance.accrued || 0,
        claimed: balance.claimed || 0,
        claimable: balance.claimable || 0,
        available: (balance.accrued || 0) - (balance.claimed || 0),
        lastUpdated: balance.lastUpdated,
        lastClaimed: balance.lastClaimed
      }
    });
  } catch (error) {
    console.error('Error fetching referral balance:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch referral balance',
      details: error.message
    });
  }
});

// Claim referral rewards
router.post('/claim', async (req, res) => {
  try {
    const { wallet, amount } = req.body;

    if (!wallet) {
      return res.status(400).json({
        success: false,
        error: 'Wallet address is required'
      });
    }

    const result = await referralService.claimReferralRewards(wallet, amount);

    res.json({
      success: true,
      message: 'Referral rewards claimed successfully',
      claimed: result.claimed,
      remaining: result.remaining,
      transactionId: result.transactionId
    });

  } catch (error) {
    console.error('Error claiming referral rewards:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to claim referral rewards',
      details: error.message
    });
  }
});

// Get claim history for wallet
router.get('/claims/:wallet', validateWallet, async (req, res) => {
  try {
    const { page = 1, limit = 20 } = req.query;
    const result = await referralService.getReferralHistory(req.params.wallet, parseInt(page), parseInt(limit));

    res.json({
      success: true,
      claims: result.history,
      pagination: result.pagination
    });

  } catch (error) {
    console.error('Error fetching claim history:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch claim history',
      details: error.message
    });
  }
});

// ===== BASIC REFERRAL MANAGEMENT =====

// Create referral code for a wallet
router.post('/create-code', async (req, res) => {
  const { wallet } = req.body;
  if (!wallet) return res.status(400).json({ success: false, error: 'Wallet required' });

  try {
    let user = await User.findOne({ wallet });
    if (user && user.referralCode) return res.json({ code: user.referralCode });

    const code = (wallet.slice(0, 6) + '-AAAA').toUpperCase();
    user = await User.findOneAndUpdate(
      { wallet },
      { wallet, referralCode: code },
      { upsert: true, new: true }
    );
    res.json({ code });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Get user referral code
router.post('/user-code', async (req, res) => {
  try {
    const { wallet } = req.body;
    if (!wallet) {
      return res.status(400).json({
        success: false,
        error: 'Wallet address is required'
      });
    }

    let user = await User.findOne({ wallet });

    if (!user) {
      const referralCode = (wallet.slice(0, 6) + '-BBBB').toUpperCase();
      user = new User({
        wallet,
        referralCode,
        createdAt: new Date(),
        lastActivity: new Date()
      });
      await user.save();
    }

    res.json({
      success: true,
      referralCode: user.referralCode,
      wallet: user.wallet,
      createdAt: user.createdAt
    });

  } catch (error) {
    console.error('Error in user-code endpoint:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get or create referral code',
      details: error.message
    });
  }
});

// ===== LEADERBOARD =====

// Get referral leaderboard
router.get('/leaderboard', async (req, res) => {
  try {
    const result = await referralService.getReferralLeaderboard();

    res.json({
      success: true,
      leaderboard: result.leaderboard,
      total: result.total
    });

  } catch (error) {
    console.error('Error fetching referral leaderboard:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch referral leaderboard',
      details: error.message
    });
  }
});







// ===== FROM referrals.ts =====

// Generate referral link
router.post('/generate', async (req, res) => {
  try {
    const { referrerWallet } = req.body;

    if (!referrerWallet) {
      return res.status(400).json({
        success: false,
        error: 'Referrer wallet is required'
      });
    }

    // Generate unique referral code
    const crypto = await import('crypto');
    const referralCode = crypto.default.randomBytes(8).toString('hex');

    const ReferralModel = await import('../models/Referral.js').then(m => m.default);
    const referral = new ReferralModel({
      referrerWallet,
      referralCode,
      totalVolume: 0,
      totalRewards: 0,
      referrals: [],
      createdAt: new Date()
    });

    await referral.save();

    res.json({
      success: true,
      referralCode,
      referralLink: `${process.env.FRONTEND_URL || 'https://trustfun.xyz'}/ref/${referralCode}`,
      message: 'Referral link generated successfully'
    });
  } catch (error) {
    console.error('Error generating referral link:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// Track referral usage
router.post('/track', async (req, res) => {
  try {
    const { referralCode, referredWallet, volume } = req.body;

    if (!referralCode || !referredWallet || !volume) {
      return res.status(400).json({
        success: false,
        error: 'Referral code, referred wallet, and volume are required'
      });
    }

    const ReferralModel = await import('../models/Referral.js').then(m => m.default);
    const referral = await ReferralModel.findOne({ referralCode });
    if (!referral) {
      return res.status(404).json({
        success: false,
        message: 'Invalid referral code'
      });
    }

    // Check if wallet already used this referral
    if (referral.referrals.includes(referredWallet)) {
      return res.status(400).json({
        success: false,
        message: 'Wallet already used this referral'
      });
    }

    // Calculate reward (2-3% of volume)
    const rewardRate = 0.025; // 2.5%
    const reward = volume * rewardRate;

    // Update referral stats
    referral.totalVolume += volume;
    referral.totalRewards += reward;
    referral.referrals.push(referredWallet);
    await referral.save();

    // Update user stats
    const UserModel = await import('../models/User.js').then(m => m.default);
    await UserModel.findOneAndUpdate(
      { wallet: referral.referrerWallet },
      {
        $inc: {
          totalReferralVolume: volume,
          totalReferralRewards: reward,
          referralCount: 1
        }
      }
    );

    res.json({
      success: true,
      reward,
      message: 'Referral tracked successfully'
    });
  } catch (error) {
    console.error('Error tracking referral:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});









// Get session details
router.get('/session/:sessionId', async (req, res) => {
  try {
    const { sessionId } = req.params;

    const ReferralSessionModel = await import('../models/referral-session.js').then(m => m.default);
    const session = await ReferralSessionModel.getActiveSession(sessionId);

    if (!session) {
      return res.status(404).json({
        success: false,
        message: 'Session not found or expired'
      });
    }

    res.json({
      success: true,
      session: {
        sessionId: session.sessionId,
        referralCode: session.referralCode,
        referrerUsername: session.referrerUsername,
        walletConnected: session.walletConnected,
        connectedWallet: session.connectedWallet,
        tradesCompleted: session.tradesCompleted,
        totalVolume: session.totalVolume,
        referralEstablished: session.referralEstablished,
        createdAt: session.createdAt,
        expiresAt: session.expiresAt,
        fraudScore: session.fraudScore,
        isBlocked: session.isBlocked
      }
    });

  } catch (error) {
    console.error('❌ Error getting session details:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get session details',
      error: error.message
    });
  }
});

// Update session activity
router.post('/session/update-activity', async (req, res) => {
  try {
    const { sessionId } = req.body;

    if (!sessionId) {
      return res.status(400).json({
        success: false,
        message: 'Session ID is required'
      });
    }

    const ReferralSessionModel = await import('../models/referral-session.js').then(m => m.default);
    const session = await ReferralSessionModel.getActiveSession(sessionId);

    if (!session) {
      return res.status(404).json({
        success: false,
        message: 'Session not found or expired'
      });
    }

    await session.updateActivity();

    res.json({
      success: true,
      message: 'Activity updated'
    });

  } catch (error) {
    console.error('❌ Error updating session activity:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update activity',
      error: error.message
    });
  }
});

// Clean up expired sessions (admin endpoint)
router.post('/cleanup', async (req, res) => {
  try {
    const deletedCount = await referralService.cleanupExpiredSessions();

    res.json({
      success: true,
      deletedCount,
      message: `Cleaned up ${deletedCount} expired sessions`
    });

  } catch (error) {
    console.error('❌ Error cleaning up sessions:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to cleanup sessions',
      error: error.message
    });
  }
});

// ===== FROM referral-claim-routes.js =====

// Get payout history for wallet
router.get('/payouts/:wallet', validateWallet, async (req, res) => {
  try {
    const { page = 1, limit = 20 } = req.query;
    const result = await referralService.getPayoutHistory(req.params.wallet, parseInt(page), parseInt(limit));

    res.json({
      success: true,
      payouts: result.payouts,
      pagination: result.pagination
    });
  } catch (error) {
    console.error('Error fetching payout history:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch payout history',
      details: error.message
    });
  }
});

// Get referral mapping
router.get('/mapping/:wallet', validateWallet, async (req, res) => {
  try {
    const referrer = await referralService.getReferrer(req.params.wallet);
    res.json({
      success: true,
      referrer: referrer
    });
  } catch (error) {
    console.error('Error fetching referral mapping:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch referral mapping',
      details: error.message
    });
  }
});

// Health check endpoint
router.get('/health', (req, res) => {
  res.json({
    success: true,
    message: 'Referral system is healthy',
    timestamp: new Date(),
    stats: referralService.getStats()
  });
});

// ===== FROM referral-leaderboard-routes.js =====

// Get global referral statistics
router.get('/stats/global', async (req, res) => {
  try {
    const stats = await referralService.getReferralStatistics();

    res.json({
      success: true,
      stats
    });

  } catch (error) {
    console.error('Error fetching global referral stats:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch global referral statistics',
      details: error.message
    });
  }
});

// Get top referrers
router.get('/top', async (req, res) => {
  try {
    const { limit = 10, sortBy = 'accrued' } = req.query;
    const result = await referralService.getReferralLeaderboard({
      limit: parseInt(limit),
      sortBy
    });

    res.json({
      success: true,
      topReferrers: result.leaderboard,
      total: result.total
    });

  } catch (error) {
    console.error('Error fetching top referrers:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch top referrers',
      details: error.message
    });
  }
});

// Get top creators
router.get('/top-creators', async (req, res) => {
  try {
    const { limit = 10 } = req.query;

    // Get users with highest creator earnings (simplified - would need creator earnings tracking)
    const UserModel = await import('../models/User.js').then(m => m.default);
    const topCreators = await UserModel.find({})
      .sort({ totalCreatorEarnings: -1 })
      .limit(parseInt(limit))
      .select('username wallet totalCreatorEarnings createdAt');

    res.json({
      success: true,
      topCreators: topCreators.map(creator => ({
        username: creator.username,
        wallet: creator.wallet,
        earnings: creator.totalCreatorEarnings || 0,
        createdAt: creator.createdAt
      }))
    });

  } catch (error) {
    console.error('Error fetching top creators:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch top creators',
      details: error.message
    });
  }
});

// ===== FROM referral.js =====

// Lock referral code for wallet
router.post('/lock-code', async (req, res) => {
  const { wallet, code } = req.body;
  const ip = req.ip;
  const userAgent = req.get('User-Agent');

  if (!wallet || !code) {
    return res.status(400).json({
      success: false,
      error: 'Wallet and code required'
    });
  }

  try {
    const UserModel = await import('../models/User.js').then(m => m.default);
    const ReferralModel = await import('../models/Referral.js').then(m => m.default);

    // Check IP limit
    const sameIpCount = await UserModel.countDocuments({ ip });
    if (sameIpCount > 2) {
      return res.status(400).json({
        success: false,
        error: 'Too many referrals from this IP'
      });
    }

    let user = await UserModel.findOne({ wallet });
    if (user && user.lockedReferrer) {
      return res.status(400).json({
        success: false,
        error: 'Referrer already locked'
      });
    }

    const referrer = await UserModel.findOne({ referralCode: code });
    if (!referrer || referrer.wallet === wallet) {
      return res.status(400).json({
        success: false,
        error: 'Invalid code'
      });
    }

    user = await UserModel.findOneAndUpdate(
      { wallet },
      { referredBy: code, ip, userAgent, lockedReferrer: true },
      { upsert: true, new: true }
    );

    await ReferralModel.findOneAndUpdate(
      { referrer: referrer.wallet, referredUser: wallet },
      { referrer: referrer.wallet, referredUser: wallet, ip, userAgent },
      { upsert: true }
    );

    res.json({ success: true });
  } catch (error) {
    console.error('Error locking referral code:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// Track trade event (detailed version)
router.post('/track-trade', async (req, res) => {
  const { buyerWallet, tokenId, amount_in_sol, sol_price_usd } = req.body;

  if (!buyerWallet || !tokenId || !amount_in_sol || !sol_price_usd) {
    return res.status(400).json({
      success: false,
      error: 'Missing fields: buyerWallet, tokenId, amount_in_sol, sol_price_usd'
    });
  }

  try {
    const UserModel = await import('../models/User.js').then(m => m.default);
    const ReferralModel = await import('../models/Referral.js').then(m => m.default);
    // TradeEvent removed

    const user = await UserModel.findOne({ wallet: buyerWallet });
    if (!user || !user.referredBy) {
      return res.json({ tracked: false, message: 'No referrer found for this wallet' });
    }

    const usdValue = amount_in_sol * sol_price_usd;
    if (usdValue < 10) {
      return res.json({ tracked: false, message: 'Trade value too small for referral tracking' });
    }

    const referral = await ReferralModel.findOne({ referredUser: buyerWallet });
    if (!referral || referral.validTradeCount >= 10) {
      return res.json({ tracked: false, message: 'Referral already completed or not found' });
    }

    // TradeEvent tracking removed (model deleted)

    referral.validTradeCount += 1;
    if (referral.validTradeCount === 10 && !referral.qualified) {
      referral.qualified = true;
      referral.rewardGiven = false;
      const referrer = await UserModel.findOne({ wallet: referral.referrer });
      if (referrer) {
        referrer.pendingRewards += 0.002;
        referrer.qualifiedReferrals += 1;
        await referrer.save();
      }
    }
    await referral.save();

    res.json({ tracked: true, tradeCount: referral.validTradeCount });
  } catch (error) {
    console.error('Error tracking trade:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// Get referral summary for wallet
router.get('/referral-summary/:wallet', async (req, res) => {
  try {
    const { wallet } = req.params;

    const UserModel = await import('../models/User.js').then(m => m.default);
    const ReferralModel = await import('../models/Referral.js').then(m => m.default);

    const user = await UserModel.findOne({ wallet });
    if (!user) {
      return res.status(404).json({
        success: false,
        error: 'User not found'
      });
    }

    const totalReferrals = await ReferralModel.countDocuments({ referrer: wallet });
    const qualifiedReferrals = await ReferralModel.countDocuments({ referrer: wallet, qualified: true });

    res.json({
      totalReferrals,
      qualifiedReferrals,
      solEarned: user.totalRewards || 0,
      withdrawable: user.pendingRewards || 0,
      referralCode: user.referralCode
    });
  } catch (error) {
    console.error('Error getting referral summary:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

export default router;
