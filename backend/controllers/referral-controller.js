import Referral from '../models/Referral.js';
import User from '../models/User.js';
import { validateReferralChain } from '../utils/referral-validation.js';
// Removed unused imports: Token, crypto, sendErrorResponse, ERROR_TYPES


/**
 * Generate unique referral code for user
 */
const generateReferralCode = async (req, res) => {
  try {
    const { wallet } = req.body;

    if (!wallet) {
      return res.status(400).json({
        success: false,
        message: 'Wallet address is required'
      });
    }

    // Check if user already has a referral code
    let user = await Referral.findOne({ wallet });
    if (!user) {
      user = new Referral({ wallet });
    }

    if (user.referralCode) {
      return res.json({
        success: true,
        referralCode: user.referralCode,
        message: 'Referral code already exists'
      });
    }

    // Generate unique referral code
    const referralCode = generateUniqueCode();
    user.referralCode = referralCode;
    user.referralStats = {
      totalReferrals: 0,
      totalVolume: 0,
      totalEarnings: 0,
      referrals: []
    };

    await user.save();

    res.json({
      success: true,
      referralCode,
      message: 'Referral code generated successfully'
    });

  } catch (error) {
    console.error('Error generating referral code:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

/**
 * Track referral when new user signs up - ENHANCED ANTI-ABUSE
 */
const trackReferral = async (req, res) => {
  try {
    const { referralCode, newUserWallet } = req.body;
    const clientIP = req.ip || req.connection.remoteAddress;
    const userAgent = req.get('User-Agent');

    if (!referralCode || !newUserWallet) {
      return res.status(400).json({
        success: false,
        message: 'Referral code and new user wallet are required'
      });
    }

    // Find referrer
    const referrer = await Referral.findOne({ referralCode });
    if (!referrer) {
      return res.status(404).json({
        success: false,
        message: 'Invalid referral code'
      });
    }

    // === ENHANCED ANTI-ABUSE CHECKS ===

    // 1. Allow adding referrer after registration (removed blockage)
    // Users can now add a referrer even after initial registration

    // 2. Enhanced referral chain validation (prevents multi-account self-referral chains)
    const referralValidation = await validateReferralChain(referrer.wallet, newUserWallet, clientIP);
    
    if (!referralValidation.isValid) {
      return res.status(403).json({
        success: false,
        message: referralValidation.message,
        abuseDetected: true,
        reason: referralValidation.reason,
        chainDepth: referralValidation.chainDepth,
        abuseScore: referralValidation.abuseScore
      });
    }

    // 3. Wallet relationship analysis removed for simplicity
    // On-chain anti-abuse check has been removed

    // === VALIDATION PASSED - PROCESS REFERRAL ===

    // Update referrer stats
    referrer.referralStats.totalReferrals += 1;
    referrer.referralStats.referrals.push({
      wallet: newUserWallet,
      referredAt: new Date(),
      status: 'active',
      // Abuse analysis removed for simplicity
    });

    await referrer.save();

    // Update new user
    if (existingUser) {
      existingUser.referredBy = referrer.wallet;
      existingUser.referredAt = new Date();
      // IP tracking removed for privacy
      await existingUser.save();
    } else {
      const newUser = new Referral({
        wallet: newUserWallet,
        referredBy: referrer.wallet,
        referredAt: new Date(),
        // IP tracking removed for privacy
      });
      await newUser.save();
    }

    res.json({
      success: true,
      message: 'Referral tracked successfully',
      referrer: referrer.wallet,
      referredUser: newUserWallet
    });

  } catch (error) {
    console.error('Error tracking referral:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

/**
 * Track referral volume when referred user trades
 */
const trackReferralVolume = async (req, res) => {
  try {
    const { userWallet, volume } = req.body;

    if (!userWallet || !volume) {
      return res.status(400).json({
        success: false,
        message: 'User wallet and volume are required'
      });
    }

    // Find user and their referrer
    const user = await Referral.findOne({ wallet: userWallet });
    if (!user || !user.referredBy) {
      return res.status(404).json({
        success: false,
        message: 'User not found or not referred'
      });
    }

    // Find referrer
    const referrer = await Referral.findOne({ wallet: user.referredBy });
    if (!referrer) {
      return res.status(404).json({
        success: false,
        message: 'Referrer not found'
      });
    }

    // Calculate referral earnings (1% of volume)
    const earnings = volume * 0.01;

    // Update referrer stats
    referrer.referralStats.totalVolume += volume;
    referrer.referralStats.totalEarnings += earnings;

    // Users get paid directly to their wallets when trades happen

    // Update specific referral record
    const referralIndex = referrer.referralStats.referrals.findIndex(
      ref => ref.wallet === userWallet
    );

    if (referralIndex !== -1) {
      referrer.referralStats.referrals[referralIndex].totalVolume = 
        (referrer.referralStats.referrals[referralIndex].totalVolume || 0) + volume;
      referrer.referralStats.referrals[referralIndex].totalEarnings = 
        (referrer.referralStats.referrals[referralIndex].totalEarnings || 0) + earnings;
      referrer.referralStats.referrals[referralIndex].lastTrade = new Date();
    }

    await referrer.save();

    res.json({
      success: true,
      message: 'Referral volume tracked successfully',
      earnings,
      totalVolume: referrer.referralStats.totalVolume,
      totalEarnings: referrer.referralStats.totalEarnings
    });

  } catch (error) {
    console.error('Error tracking referral volume:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

/**
 * Get referral leaderboard
 */
const getReferralLeaderboard = async (req, res) => {
  try {
    const { period = 'all', limit = 50 } = req.query;

    const leaderboard = await Referral.aggregate([
      { $match: { referralCode: { $exists: true, $ne: null } } },
      {
        $addFields: {
          periodReferrals: {
            $size: {
              $filter: {
                input: '$referralStats.referrals',
                cond: { $gte: ['$$this.referredAt', new Date(Date.now() - (period === '7d' ? 7 : 30) * 24 * 60 * 60 * 1000)] }
              }
            }
          },
          periodVolume: {
            $sum: {
              $map: {
                input: {
                  $filter: {
                    input: '$referralStats.referrals',
                    cond: { $gte: ['$$this.referredAt', new Date(Date.now() - (period === '7d' ? 7 : 30) * 24 * 60 * 60 * 1000)] }
                  }
                },
                as: 'ref',
                in: '$$ref.volume'
              }
            }
          }
        }
      },
      {
        $project: {
          wallet: 1,
          referralCode: 1,
          totalReferrals: '$referralStats.totalReferrals',
          totalVolume: '$referralStats.totalVolume',
          totalEarnings: '$referralStats.totalEarnings',
          periodReferrals: 1,
          periodVolume: 1,
          rank: 1
        }
      },
      { $sort: { totalVolume: -1 } },
      { $limit: parseInt(limit) }
    ]);

    // Add rank
    leaderboard.forEach((user, index) => {
      user.rank = index + 1;
    });

    res.json({
      success: true,
      leaderboard,
      period
    });

  } catch (error) {
    console.error('Error getting referral leaderboard:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

/**
 * Get user's referral stats
 */
const getUserReferralStats = async (req, res) => {
  try {
    const { wallet } = req.params;

    const user = await Referral.findOne({ wallet });
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    if (!user.referralCode) {
      return res.json({
        success: true,
        hasReferralCode: false,
        message: 'No referral code generated'
      });
    }

    // Get recent referrals (last 30 days)
    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const recentReferrals = user.referralStats.referrals.filter(
      ref => ref.referredAt >= thirtyDaysAgo
    );

    // Calculate daily stats for chart
    const dailyStats = await calculateDailyReferralStats(user.wallet);

    res.json({
      success: true,
      hasReferralCode: true,
      referralCode: user.referralCode,
      stats: {
        totalReferrals: user.referralStats.totalReferrals,
        totalVolume: user.referralStats.totalVolume,
        totalEarnings: user.referralStats.totalEarnings,
        recentReferrals: recentReferrals.length,
        referrals: user.referralStats.referrals
      },
      dailyStats
    });

  } catch (error) {
    console.error('Error getting user referral stats:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

/**
 * Set username for a wallet
 */
export const setUsername = async (req, res) => {
  try {
    const { wallet, username } = req.body;
    
    if (!wallet || !username) {
      return res.status(400).json({ success: false, message: 'Wallet and username are required' });
    }
    
    if (!/^[a-zA-Z0-9_-]{3,20}$/.test(username)) {
      return res.status(400).json({ success: false, message: 'Username must be 3-20 characters (letters, numbers, _ or -)' });
    }
    
    const existing = await User.findOne({ username });
    if (existing && existing.wallet !== wallet) {
      return res.status(409).json({ success: false, message: 'Username already taken' });
    }
    
    const user = await User.findOneAndUpdate(
      { wallet },
      { username },
      { upsert: true, new: true }
    );
    
    res.json({ success: true, username });
  } catch (error) {
    console.error('❌ [DEBUG] setUsername error:', error);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

/**
 * Get username for a wallet
 */
export const getUsername = async (req, res) => {
  try {
    const { wallet } = req.params;
    if (!wallet) return res.status(400).json({ username: null });
    const user = await User.findOne({ wallet });
    if (!user || !user.username || user.username === "") {
      return res.json({ username: null });
    }
    res.json({ username: user.username });
  } catch (error) {
    console.error('[getUsername] Error:', error);
    res.status(500).json({ username: null });
  }
};

/**
 * Generate unique referral code
 */
const generateUniqueCode = () => {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let code = '';
  
  for (let i = 0; i < 8; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  
  return code;
};

/**
 * Calculate daily referral stats for charts
 */
const calculateDailyReferralStats = async (wallet) => {
  try {
    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    
    const dailyStats = await Referral.aggregate([
      { $match: { wallet } },
      { $unwind: '$referralStats.referrals' },
      { $match: { 'referralStats.referrals.referredAt': { $gte: thirtyDaysAgo } } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$referralStats.referrals.referredAt' } },
          referrals: { $sum: 1 },
          volume: { $sum: '$referralStats.referrals.volume' },
          earnings: { $sum: '$referralStats.referrals.earnings' }
        }
      },
      { $sort: { _id: 1 } }
    ]);

    return dailyStats;
  } catch (error) {
    console.error('Error calculating daily stats:', error);
    return [];
  }
};

export default {
  generateReferralCode,
  trackReferral,
  trackReferralVolume,
  getReferralLeaderboard,
  getUserReferralStats,
  setUsername,
  getUsername
}; 