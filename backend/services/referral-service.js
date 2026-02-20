import Referral from '../models/Referral.js';
import ReferralSession from '../models/referral-session.js';
import FailedReferral from '../models/failed-referral.js';
import ReferralBalances from '../models/ReferralBalances.js';
import ReferralRewards from '../models/ReferralRewards.js';
import ReferralPayouts from '../models/ReferralPayouts.js';
import User from '../models/User.js';
import { PublicKey, Transaction, SystemProgram, sendAndConfirmTransaction, Keypair } from '@solana/web3.js';
import { getConnection } from '../config/blockchain.js';
import bs58 from 'bs58';
import envConfig from '../config/env.js';
import { getReferralPayerWallet } from '../config/fee-destinations.js';
import logger from '../utils/logger.js';
import crypto from 'crypto';

/**
 * Consolidated Referral Service
 * Unified service for all referral operations:
 * - Referral tracking and sessions (from referral-service.js)
 * - Claim processing and validation (from referral-claim-service.js)
 * - Payout execution and treasury (from referral-payout-service.js)
 * - Trade event listening and processing (from referral-trade-listener.js)
 */
class ConsolidatedReferralService {
  constructor() {
    this.initialized = false;
    this.connection = null;
    this.treasuryWallet = null;
    this.platformKeypair = null;
    this.isListening = false;
    this.io = null; // WebSocket instance

    // Referral configuration - ORIGINAL: 0.4% (0.004)
    this.referralLevels = {
      level1: { percentage: 0.004, maxReward: 100_000_000_000 } // 0.4% up to 100 SOL - ONLY direct referrals
    };

    // Statistics
    this.stats = {
      sessionsCreated: 0,
      referralsEstablished: 0,
      rewardsProcessed: 0,
      claimsProcessed: 0,
      payoutsExecuted: 0,
      tradeEventsProcessed: 0,
      errors: 0,
      lastActivity: null
    };
  }

  /**
   * Initialize all referral service components
   */
  async init() {
    if (this.initialized) return;

    try {

      // Initialize treasury wallet for payouts
      this.initializeTreasury();

      // Initialize Solana connection
      this.connection = getConnection();

      this.initialized = true;
      this._updateStats();

    } catch (error) {
      console.error('❌ Consolidated Referral Service initialization failed:', error.message);
      throw error;
    }
  }

  /**
   * Initialize treasury wallet from environment
   */
  initializeTreasury() {
    try {
      // Prefer dedicated referral treasury; fall back to platform treasury for backward compatibility
      const treasuryPrivateKey = envConfig.getReferralTreasuryPrivateKey();
      if (treasuryPrivateKey) {
        // Decode base58 private key
        const privateKeyBytes = bs58.decode(treasuryPrivateKey);
        this.platformKeypair = Keypair.fromSecretKey(privateKeyBytes);
        this.treasuryWallet = this.platformKeypair.publicKey;

        // Validate that the treasury wallet matches the expected referral payer wallet
        const expectedReferralPayerWallet = getReferralPayerWallet();
        if (this.treasuryWallet.toString() !== expectedReferralPayerWallet) {
          console.error('❌ Treasury wallet mismatch!');
          console.error('   Expected:', expectedReferralPayerWallet);
          console.error('   Actual:', this.treasuryWallet.toString());
          throw new Error('Treasury wallet does not match expected referral payer wallet');
        }

      } else {
        console.warn('⚠️ PLATFORM_TREASURY_PRIVATE_KEY not found in environment variables');
      }
    } catch (error) {
      console.error('❌ Error initializing treasury wallet:', error);
    }
  }

  /**
   * Update service statistics
   */
  _updateStats() {
    this.stats.lastActivity = new Date();
  }

  // ===== REFERRAL TRACKING METHODS (from referral-service.js) =====

  /**
   * Create referral session for tracking
   */
  async createReferralSession(referralCode, visitorIP, visitorUserAgent, visitorFingerprint = null) {
    try {
      await this.init();

      const referrer = await User.findOne({ username: referralCode });
      if (!referrer) {
        throw new Error('Invalid referral code');
      }

      if (!visitorFingerprint) {
        visitorFingerprint = this.generateVisitorFingerprint(visitorIP, visitorUserAgent);
      }

      const existingSession = await ReferralSession.findOne({
        visitorIP,
        visitorFingerprint,
        referralCode,
        expiresAt: { $gt: new Date() },
        isBlocked: false
      });

      if (existingSession) {
        await existingSession.updateActivity();
        return { success: true, sessionId: existingSession.sessionId, isExisting: true };
      }

      const session = await ReferralSession.createSession(
        referralCode,
        referrer.username,
        referrer.wallet,
        visitorIP,
        visitorUserAgent,
        visitorFingerprint
      );

      this.stats.sessionsCreated++;
      this._updateStats();

      return { success: true, sessionId: session.sessionId, isExisting: false };

    } catch (error) {
      console.error('Create referral session error:', error);
      this.stats.errors++;
      this._updateStats();
      throw error;
    }
  }

  /**
   * Track wallet connection to referral session
   */
  async trackWalletConnection(sessionId, walletAddress) {
    try {
      await this.init();

      const session = await ReferralSession.findOne({ sessionId });
      if (!session) {
        throw new Error('Session not found');
      }

      if (session.walletAddress) {
        // Already connected, just update activity
        await session.updateActivity();
        return { success: true, alreadyConnected: true };
      }

      // Check if wallet is already referred
      const existingReferral = await Referral.findOne({ referredWallet: walletAddress });
      if (existingReferral) {
        // Log failed referral
        await this.logFailedReferral(existingReferral.referrerWallet, walletAddress, 'wallet_already_referred');
        return { success: false, error: 'Wallet already referred' };
      }

      // Update session with wallet
      session.walletAddress = walletAddress;
      await session.updateActivity();
      await session.save();

      // Establish referral relationship
      const referral = await this.establishReferralRelationship(session);

      return { success: true, referralId: referral._id };

    } catch (error) {
      console.error('Track wallet connection error:', error);
      this.stats.errors++;
      this._updateStats();
      throw error;
    }
  }

  /**
   * Track trade activity for referral rewards
   */
  async trackTrade(sessionId, volume) {
    try {
      await this.init();

      const session = await ReferralSession.findOne({ sessionId });
      if (!session) {
        throw new Error('Session not found');
      }

      session.totalVolume += volume;
      session.tradeCount += 1;
      await session.updateActivity();
      await session.save();

      return { success: true, totalVolume: session.totalVolume, tradeCount: session.tradeCount };

    } catch (error) {
      console.error('Track trade error:', error);
      this.stats.errors++;
      this._updateStats();
      throw error;
    }
  }

  /**
   * Establish referral relationship
   */
  async establishReferralRelationship(session) {
    try {
      const referral = new Referral({
        referrerWallet: session.referrerWallet,
        referrerUsername: session.referrerUsername,
        referredWallet: session.walletAddress,
        referralCode: session.referralCode,
        sessionId: session.sessionId,
        source: 'session',
        status: 'active',
        createdAt: new Date()
      });

      await referral.save();
      this.stats.referralsEstablished++;
      this._updateStats();

      // Update session
      session.referralId = referral._id;
      session.status = 'converted';
      await session.save();

      return referral;

    } catch (error) {
      console.error('Establish referral relationship error:', error);
      throw error;
    }
  }

  /**
   * Generate visitor fingerprint for tracking
   */
  generateVisitorFingerprint(ip, userAgent) {
    const data = `${ip}:${userAgent}:${Date.now()}`;
    return crypto.createHash('sha256').update(data).digest('hex').substring(0, 32);
  }

  /**
   * Process referral reward from trade
   */
  async processReferralReward(traderWallet, tokenMint, tradeAmount, tradeType) {
    try {
      await this.init();

      // Find referrer
      const referrer = await this.getDirectReferrer(traderWallet);
      if (!referrer) {
        return { success: false, message: 'No referrer found' };
      }

      // Calculate reward
      const rewardAmount = Math.floor(tradeAmount * this.referralLevels.level1.percentage);
      const cappedReward = Math.min(rewardAmount, this.referralLevels.level1.maxReward);

      if (cappedReward <= 0) {
        return { success: false, message: 'Reward amount too small' };
      }

      // Create reward record
      const reward = new ReferralRewards({
        referrerWallet: referrer.referrerWallet,
        traderWallet,
        tokenMint,
        tradeAmount,
        rewardAmount: cappedReward,
        level: 1,
        tradeType,
        status: 'pending',
        createdAt: new Date()
      });

      await reward.save();

      // Update referrer balance
      await this.updateReferrerBalance(referrer.referrerWallet, cappedReward);

      // Log referral trade
      await this.logReferralTrade(traderWallet, tokenMint, tradeAmount, tradeType);

      this.stats.rewardsProcessed++;
      this._updateStats();

      return {
        success: true,
        rewardId: reward._id,
        rewardAmount: cappedReward,
        referrerWallet: referrer.referrerWallet
      };

    } catch (error) {
      console.error('Process referral reward error:', error);
      this.stats.errors++;
      this._updateStats();
      throw error;
    }
  }

  /**
   * Get direct referrer for wallet
   */
  async getDirectReferrer(wallet) {
    try {
      return await Referral.findOne({
        referredWallet: wallet,
        status: 'active'
      }).select('referrerWallet referrerUsername referralCode');
    } catch (error) {
      console.error('Get direct referrer error:', error);
      return null;
    }
  }

  /**
   * Update referrer balance
   */
  async updateReferrerBalance(referrerWallet, rewardAmount) {
    try {
      let balance = await ReferralBalances.findOne({ wallet: referrerWallet });

      if (!balance) {
        balance = new ReferralBalances({
          wallet: referrerWallet,
          accrued: 0,
          claimable: 0,
          claimed: 0,
          pendingRewards: 0,
          createdAt: new Date()
        });
      }

      balance.accrued += rewardAmount;
      balance.claimable += rewardAmount;
      balance.pendingRewards += rewardAmount;
      balance.lastUpdated = new Date();

      await balance.save();

      return balance;

    } catch (error) {
      console.error('Update referrer balance error:', error);
      throw error;
    }
  }

  /**
   * Log referral trade
   */
  async logReferralTrade(traderWallet, tokenMint, tradeAmount, tradeType) {
    try {
      // This is already handled in processReferralReward
      logger.info(`Referral trade logged: ${traderWallet} -> ${tradeAmount} ${tradeType} for token ${tokenMint}`);
    } catch (error) {
      console.error('Log referral trade error:', error);
    }
  }

  /**
   * Get referral leaderboard
   */
  async getReferralLeaderboard(options = {}) {
    try {
      await this.init();

      const {
        limit = 50,
        sortBy = 'accrued',
        sortOrder = 'desc',
        timeframe = 'all'
      } = options;

      let query = {};
      if (timeframe !== 'all') {
        const days = timeframe === 'week' ? 7 : timeframe === 'month' ? 30 : 1;
        query.createdAt = { $gte: new Date(Date.now() - days * 24 * 60 * 60 * 1000) };
      }

      const leaderboard = await ReferralBalances
        .find(query)
        .sort({ [sortBy]: sortOrder === 'desc' ? -1 : 1 })
        .limit(limit)
        .populate('user', 'username')
        .select('wallet accrued claimable claimed createdAt');

      return {
        success: true,
        leaderboard: leaderboard.map((entry, index) => ({
          rank: index + 1,
          wallet: entry.wallet,
          username: entry.user?.username,
          accrued: entry.accrued,
          claimable: entry.claimable,
          claimed: entry.claimed,
          createdAt: entry.createdAt
        })),
        total: leaderboard.length
      };

    } catch (error) {
      console.error('Get referral leaderboard error:', error);
      this.stats.errors++;
      this._updateStats();
      throw error;
    }
  }

  // ===== CLAIM PROCESSING METHODS (from referral-claim-service.js) =====

  /**
   * Process referral reward claim
   */
  async processClaim(wallet, claimAmount) {
    try {
      await this.init();

      // Validate claim
      const validation = await this.validateClaim(wallet, claimAmount);
      if (!validation.valid) {
        throw new Error(validation.error);
      }

      // Get claimable rewards
      const claimableRewards = await this.getClaimableRewards(wallet, claimAmount);

      if (claimableRewards.length === 0) {
        throw new Error('No claimable rewards found');
      }

      // Create payout record
      const payout = new ReferralPayouts({
        wallet: wallet,
        amount: claimAmount,
        txHash: '', // Will be filled after transaction
        status: 'pending',
        rewardIds: claimableRewards.map(r => r._id)
      });

      await payout.save();

      // Process SOL transfer
      const transferResult = await this.claimReferralRewards(wallet, claimAmount);

      // Update payout record
      payout.txHash = transferResult.signature;
      payout.status = 'completed';
      payout.completedAt = new Date();
      await payout.save();

      // Mark rewards as claimed
      await ReferralRewards.updateMany(
        { _id: { $in: claimableRewards.map(r => r._id) } },
        {
          status: 'claimed',
          claimedAt: new Date(),
          claimTx: transferResult.signature
        }
      );

      // Update balance
      await ReferralBalances.findOneAndUpdate(
        { wallet },
        {
          $inc: { claimable: -claimAmount, claimed: claimAmount },
          lastUpdated: new Date()
        }
      );

      this.stats.claimsProcessed++;
      this._updateStats();

      return {
        success: true,
        payoutId: payout._id,
        txHash: transferResult.signature,
        amount: claimAmount,
        status: 'completed'
      };

    } catch (error) {
      console.error('Process claim error:', error);
      this.stats.errors++;
      this._updateStats();
      throw error;
    }
  }

  /**
   * Validate claim request
   */
  async validateClaim(wallet, claimAmount) {
    try {
      if (!wallet || !claimAmount || claimAmount <= 0) {
        return { valid: false, error: 'Invalid claim parameters' };
      }

      const balance = await this.getReferralBalance(wallet);
      if (!balance || balance.claimable < claimAmount) {
        return { valid: false, error: 'Insufficient available balance' };
      }

      // Check treasury balance
      const treasuryBalance = await this.getTreasuryBalance();
      if (treasuryBalance < claimAmount) {
        return { valid: false, error: 'Treasury balance insufficient' };
      }

      return { valid: true };

    } catch (error) {
      console.error('Validate claim error:', error);
      return { valid: false, error: 'Validation failed' };
    }
  }

  /**
   * Get claimable rewards for wallet
   */
  async getClaimableRewards(wallet, amount) {
    try {
      const rewards = await ReferralRewards.find({
        referrerWallet: wallet,
        status: 'pending'
      }).sort({ createdAt: 1 });

      let totalAvailable = 0;
      const claimable = [];

      for (const reward of rewards) {
        if (totalAvailable >= amount) break;
        const remaining = amount - totalAvailable;
        const claimAmount = Math.min(reward.rewardAmount, remaining);

        claimable.push({
          ...reward.toObject(),
          claimAmount
        });

        totalAvailable += claimAmount;
      }

      return claimable;

    } catch (error) {
      console.error('Get claimable rewards error:', error);
      return [];
    }
  }

  /**
   * Get referral balance for wallet
   */
  async getReferralBalance(wallet) {
    try {
      let balance = await ReferralBalances.findOne({ wallet });

      if (!balance) {
        balance = {
          wallet,
          accrued: 0,
          claimable: 0,
          claimedAmount: 0,
          pendingRewards: 0
        };
      }

      return balance;

    } catch (error) {
      console.error('Get referral balance error:', error);
      return null;
    }
  }

  // ===== PAYOUT EXECUTION METHODS (from referral-payout-service.js) =====

  /**
   * Get treasury balance
   */
  async getTreasuryBalance() {
    try {
      if (!this.treasuryWallet) {
        throw new Error('Treasury wallet not initialized');
      }

      const balance = await this.connection.getBalance(this.treasuryWallet);
      const solBalance = balance / 1e9; // Convert lamports to SOL

      return {
        balance: solBalance,
        lamports: balance,
        wallet: this.treasuryWallet.toString()
      };
    } catch (error) {
      console.error('Get treasury balance error:', error);
      return {
        balance: 0,
        lamports: 0,
        wallet: this.treasuryWallet?.toString() || 'unknown'
      };
    }
  }

  /**
   * Execute referral reward claim (SOL transfer)
   */
  async claimReferralRewards(userWallet, amount) {
    try {
      if (!this.platformKeypair || !this.treasuryWallet) {
        throw new Error('Treasury wallet not initialized');
      }

      const recipientPubkey = new PublicKey(userWallet);
      const transferAmount = Math.floor(amount * 1_000_000_000); // Convert SOL to lamports

      // Create transfer instruction
      const transferInstruction = SystemProgram.transfer({
        fromPubkey: this.treasuryWallet,
        toPubkey: recipientPubkey,
        lamports: transferAmount
      });

      // Create and sign transaction
      const transaction = new Transaction().add(transferInstruction);
      const { blockhash, lastValidBlockHeight } = await this.connection.getLatestBlockhash('confirmed');
      transaction.recentBlockhash = blockhash;
      transaction.lastValidBlockHeight = lastValidBlockHeight;
      transaction.feePayer = this.treasuryWallet;

      transaction.sign(this.platformKeypair);

      // Send transaction
      const signature = await sendAndConfirmTransaction(
        this.connection,
        transaction,
        [this.platformKeypair]
      );

      this.stats.payoutsExecuted++;
      this._updateStats();

      return {
        success: true,
        signature,
        amount,
        recipient: userWallet
      };

    } catch (error) {
      console.error('Claim referral rewards error:', error);
      this.stats.errors++;
      this._updateStats();
      throw error;
    }
  }

  // ===== TRADE EVENT LISTENING METHODS (from referral-trade-listener.js) =====

  /**
   * Initialize the listener with WebSocket instance
   */
  initialize(io) {
    this.io = io;
    this.startListening();
  }

  /**
   * Start listening for trade events
   */
  startListening() {
    if (this.isListening) return;

    this.setupTradeEventHandlers();
    this.isListening = true;

    logger.info('✅ Referral trade listener started');
  }

  /**
   * Setup trade event handlers
   */
  setupTradeEventHandlers() {
    if (!this.io) return;

    // Listen for trade events via WebSocket
    this.io.on('connection', (socket) => {
      socket.on('trade-event', async (tradeData) => {
        try {
          await this.processTradeEvent(tradeData);
        } catch (error) {
          logger.error('Trade event processing error:', error);
        }
      });
    });

    // Alternative: Listen via NATS if available - DISABLED
    // NATS integration removed
  }

  /**
   * Process trade event for referral rewards
   */
  async processTradeEvent(tradeData) {
    try {
      const {
        buyerWallet,
        tokenId,
        tokenAddress,
        tradeAmount,
        tradeType
      } = tradeData;

      logger.info(`Processing referral trade: ${buyerWallet} - ${tradeAmount} SOL`);

      // Process referral reward
      const rewardResult = await this.processReferralReward(
        buyerWallet,
        tokenAddress || tokenId,
        tradeAmount * 1_000_000_000, // Convert SOL to lamports
        tradeType
      );

      if (rewardResult.success) {
        logger.info(`Referral reward processed: ${rewardResult.rewardAmount} lamports for ${rewardResult.referrerWallet}`);
      }

      this.stats.tradeEventsProcessed++;
      this._updateStats();

      return rewardResult;

    } catch (error) {
      logger.error('Process trade event error:', error);
      this.stats.errors++;
      this._updateStats();
      throw error;
    }
  }

  // ===== ANALYTICS AND STATISTICS =====

  /**
   * Get referral analytics for user
   */
  async getUserReferralAnalytics(wallet) {
    try {
      await this.init();

      const balance = await this.getReferralBalance(wallet);
      const referrals = await Referral.find({ referrerWallet: wallet });
      const rewards = await ReferralRewards.find({ referrerWallet: wallet });

      return {
        wallet,
        balance,
        totalReferrals: referrals.length,
        totalRewards: rewards.length,
        accrued: balance ? balance.accrued : 0,
        claimable: balance ? balance.claimable : 0,
        claimed: balance ? balance.claimed : 0
      };

    } catch (error) {
      console.error('Get user referral analytics error:', error);
      throw error;
    }
  }

  /**
   * Get referral statistics
   */
  async getReferralStatistics() {
    try {
      await this.init();

      const totalReferrals = await Referral.countDocuments();
      const activeReferrals = await Referral.countDocuments({ status: 'active' });
      const totalRewards = await ReferralRewards.countDocuments();
      const pendingRewards = await ReferralRewards.countDocuments({ status: 'pending' });
      const totalEarned = await ReferralBalances.aggregate([
        { $group: { _id: null, total: { $sum: '$totalEarned' } } }
      ]);

      return {
        totalReferrals,
        activeReferrals,
        totalRewards,
        pendingRewards,
        totalEarned: totalEarned[0]?.total || 0,
        serviceStats: this.stats
      };

    } catch (error) {
      console.error('Get referral statistics error:', error);
      throw error;
    }
  }

  /**
   * Log failed referral
   */
  async logFailedReferral(referrerWallet, referredWallet, reason, context = {}) {
    try {
      const failedReferral = new FailedReferral({
        referrerWallet,
        referredWallet,
        reason,
        context,
        createdAt: new Date()
      });

      await failedReferral.save();

    } catch (error) {
      console.error('Log failed referral error:', error);
    }
  }

  // ===== SERVICE STATISTICS =====

  /**
   * Get service statistics
   */
  getStats() {
    return {
      ...this.stats,
      initialized: this.initialized,
      isListening: this.isListening,
      treasuryWallet: this.treasuryWallet?.toString(),
      services: {
        tracking: true,      // Referral tracking
        claiming: true,      // Claim processing
        payouts: !!this.treasuryWallet, // Payout execution
        listening: this.isListening     // Trade event listening
      }
    };
  }

  /**
   * Reset statistics
   */
  resetStats() {
    this.stats = {
      sessionsCreated: 0,
      referralsEstablished: 0,
      rewardsProcessed: 0,
      claimsProcessed: 0,
      payoutsExecuted: 0,
      tradeEventsProcessed: 0,
      errors: 0,
      lastActivity: null
    };
    this._updateStats();
  }

  /**
   * Get referral history for a wallet (from referral-claim-service.js)
   * @param {string} wallet - Wallet address
   * @param {number} page - Page number
   * @param {number} limit - Items per page
   * @returns {Promise<Object>} Referral history
   */
  async getReferralHistory(wallet, page = 1, limit = 50) {
    try {
      const skip = (page - 1) * limit;

      const [rewards, total] = await Promise.all([
        ReferralRewards.find({ referrerWallet: wallet })
          .sort({ createdAt: -1 })
          .limit(limit)
          .skip(skip)
          .select('rewardAmount tokenName tokenAddress createdAt status claimTx'),
        ReferralRewards.countDocuments({ referrerWallet: wallet })
      ]);

      return {
        history: rewards,
        pagination: {
          page,
          limit,
          total,
          pages: Math.ceil(total / limit)
        }
      };
    } catch (error) {
      logger.error('Error getting referral history:', error);
      throw error;
    }
  }

  /**
   * Get payout history for a wallet (from referral-claim-service.js)
   * @param {string} wallet - Wallet address
   * @param {number} page - Page number
   * @param {number} limit - Items per page
   * @returns {Promise<Object>} Payout history
   */
  async getPayoutHistory(wallet, page = 1, limit = 20) {
    try {
      const skip = (page - 1) * limit;

      const [payouts, total] = await Promise.all([
        ReferralPayouts.find({ wallet })
          .sort({ createdAt: -1 })
          .limit(limit)
          .skip(skip)
          .select('amount txHash status createdAt completedAt'),
        ReferralPayouts.countDocuments({ wallet })
      ]);

      return {
        payouts,
        pagination: {
          page,
          limit,
          total,
          pages: Math.ceil(total / limit)
        }
      };
    } catch (error) {
      logger.error('Error getting payout history:', error);
      throw error;
    }
  }

  /**
   * Get referral statistics (from referral-claim-service.js)
   * @param {string} wallet - Wallet address
   * @returns {Promise<Object>} Referral statistics
   */
  async getReferralStats(wallet) {
    try {
      const [balance, totalRewards, totalPayouts] = await Promise.all([
        this.getReferralBalance(wallet),
        ReferralRewards.aggregate([
          { $match: { referrerWallet: wallet } },
          { $group: { _id: null, total: { $sum: '$rewardAmount' }, count: { $sum: 1 } } }
        ]),
        ReferralPayouts.aggregate([
          { $match: { wallet: wallet, status: 'completed' } },
          { $group: { _id: null, total: { $sum: '$amount' }, count: { $sum: 1 } } }
        ])
      ]);

      return {
        balance,
        totalEarned: totalRewards[0]?.total || 0,
        totalTrades: totalRewards[0]?.count || 0,
        totalPayouts: totalPayouts[0]?.total || 0,
        payoutCount: totalPayouts[0]?.count || 0
      };
    } catch (error) {
      logger.error('Error getting referral stats:', error);
      throw error;
    }
  }

  /**
   * Emit referral reward notification (from referral-trade-listener.js)
   * @param {string} referrerWallet - Referrer wallet
   * @param {number} amount - Reward amount
   * @param {string} tokenName - Token name
   * @param {string} tradeTx - Trade transaction hash
   */
  emitReferralRewardNotification(referrerWallet, amount, tokenName, tradeTx) {
    try {
      if (!this.io) {
        logger.warn('WebSocket instance not available for referral notification');
        return;
      }

      const roomName = `referral:${referrerWallet}`;
      const notification = {
        type: 'referral-reward',
        amount: amount,
        tokenName: tokenName,
        tradeTx: tradeTx,
        timestamp: new Date(),
        message: `You earned ${amount.toFixed(6)} SOL from ${tokenName} trade!`
      };

      this.io.to(roomName).emit('referral-reward', notification);
      logger.debug(`📡 Referral notification sent to ${referrerWallet}`);
    } catch (error) {
      logger.error('Error emitting referral notification:', error);
    }
  }

  /**
   * Get claim fee estimate (from referral-payout-service.js)
   * @param {number} amount - Claim amount
   * @returns {Object} - Fee estimate details
   */
  async getClaimFeeEstimate(amount) {
    try {
      // Estimate Solana network fee (very approximate)
      const baseFee = 0.000005; // 5000 lamports
      const priorityFee = 0.00001; // Additional for priority

      return {
        baseFee,
        priorityFee,
        totalFee: baseFee + priorityFee,
        netAmount: amount - (baseFee + priorityFee)
      };
    } catch (error) {
      console.error('Error estimating claim fee:', error);
      return {
        baseFee: 0.000005,
        priorityFee: 0.00001,
        totalFee: 0.000015,
        netAmount: amount - 0.000015
      };
    }
  }

  /**
   * Get payout statistics (from referral-payout-service.js)
   * @param {number} days - Number of days to look back
   * @returns {Object} - Payout statistics
   */
  async getPayoutStats(days = 30) {
    try {
      // This would require storing transaction history
      // For now, return basic treasury info
      const treasuryBalance = await this.getTreasuryBalance();

      return {
        treasuryBalance: treasuryBalance.balance,
        treasuryWallet: treasuryBalance.wallet,
        // These would come from transaction history
        totalPayouts: 0,
        totalPayoutAmount: 0,
        averagePayout: 0,
        period: `${days} days`
      };
    } catch (error) {
      console.error('Error getting payout stats:', error);
      throw error;
    }
  }

  /**
   * Get referrer for a wallet (from User.referredBy relationship)
   * @param {string} wallet - Wallet address to find referrer for
   * @returns {string|null} - Referrer wallet address or null
   */
  async getReferrer(wallet) {
    try {
      const user = await User.findOne({ wallet: wallet }).populate('referredBy');
      if (user && user.referredBy) {
        return user.referredBy.wallet;
      }
      return null;
    } catch (error) {
      logger.error('Error getting referrer:', error);
      return null;
    }
  }
}

// Create singleton instance
const referralService = new ConsolidatedReferralService();

export default referralService;
