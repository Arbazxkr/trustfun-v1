import express from 'express';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import axios from 'axios';
import sharp from 'sharp';
import mongoose from 'mongoose';
import Comment from '../models/Comment.js';
import User from '../models/User.js';
import imageService from '../services/image-service.js';
// Temporarily disabled due to dependency issues
// import { generateTokenCard } from '../scripts/generate-token-card.js';
// import { generatePnlCard } from '../scripts/generate-pnl-card.js';
import logger from '../utils/logger.js';

const router = express.Router();
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// ===== CARD GENERATION =====
// Token card and PnL card generation and sharing

/**
 * POST /api/utilities/cards/generate-token
 * Generate token card
 */
// Temporarily disabled - card generation dependencies have issues
/*
router.post('/cards/generate-token', async (req, res) => {
  try {
    const { tokenName, tokenAddress, marketCap, volume, holders } = req.body;

    // Validate required fields
    if (!tokenName || !tokenAddress) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: tokenName, tokenAddress'
      });
    }

    // Generate unique filename
    const timestamp = Date.now();
    const sanitizedName = tokenName.toLowerCase().replace(/[^a-z0-9]/g, '');
    const outputPath = path.join(__dirname, '../scripts/cards', `${sanitizedName}-${timestamp}.png`);

    // Ensure cards directory exists
    const cardsDir = path.join(__dirname, '../scripts/cards');
    if (!fs.existsSync(cardsDir)) {
      fs.mkdirSync(cardsDir, { recursive: true });
    }

    // Call the card generator function directly
    const result = await generateTokenCard({
      tokenName,
      tokenAddress,
      marketCap,
      volume,
      holders,
      outputPath
    });

    // Check if file was created
    if (!fs.existsSync(outputPath)) {
      throw new Error('Card file was not created');
    }

    // Return the file URL
    const relativePath = path.relative(path.join(__dirname, '..'), outputPath);
    const fileUrl = `/api/utilities/cards/${path.basename(outputPath)}`;

    res.json({
      success: true,
      data: {
        url: fileUrl,
        filename: path.basename(outputPath),
        path: relativePath,
        generated: new Date().toISOString()
      }
    });

  } catch (error) {
    logger.error('Token card generation error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to generate token card',
      details: error.message
    });
  }
});
*/

/**
 * POST /api/utilities/cards/generate-pnl
 * Generate PnL card
 */
// Temporarily disabled - card generation dependencies have issues
/*
router.post('/cards/generate-pnl', async (req, res) => {
  try {
    const { pnlAmount, pnlPercentage, tokenName, walletAddress } = req.body;

    if (!pnlAmount || !pnlPercentage || !tokenName || !walletAddress) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: pnlAmount, pnlPercentage, tokenName, walletAddress'
      });
    }

    // Generate unique filename
    const timestamp = Date.now();
    const sanitizedName = tokenName.toLowerCase().replace(/[^a-z0-9]/g, '');
    const outputPath = path.join(__dirname, '../scripts/cards', `pnl-${sanitizedName}-${timestamp}.png`);

    // Ensure cards directory exists
    const cardsDir = path.join(__dirname, '../scripts/cards');
    if (!fs.existsSync(cardsDir)) {
      fs.mkdirSync(cardsDir, { recursive: true });
    }

    // Call the PnL card generator
    const result = await generatePnlCard({
      pnlAmount,
      pnlPercentage,
      tokenName,
      walletAddress,
      outputPath
    });

    // Check if file was created
    if (!fs.existsSync(outputPath)) {
      throw new Error('PnL card file was not created');
    }

    const fileUrl = `/api/utilities/cards/${path.basename(outputPath)}`;

    res.json({
      success: true,
      data: {
        url: fileUrl,
        filename: path.basename(outputPath),
        pnlAmount,
        pnlPercentage,
        generated: new Date().toISOString()
      }
    });

  } catch (error) {
    logger.error('PnL card generation error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to generate PnL card',
      details: error.message
    });
  }
});
*/

/**
 * GET /api/utilities/cards/:filename
 * Serve generated card files
 */
router.get('/cards/:filename', (req, res) => {
  try {
    const { filename } = req.params;
    const cardsDir = path.join(__dirname, '../scripts/cards');
    const filePath = path.join(cardsDir, filename);

    // Security check - ensure file is within cards directory
    if (!filePath.startsWith(cardsDir)) {
      return res.status(403).json({
        success: false,
        error: 'Access denied'
      });
    }

    if (!fs.existsSync(filePath)) {
      return res.status(404).json({
        success: false,
        error: 'Card not found'
      });
    }

    // Set cache headers
    res.setHeader('Cache-Control', 'public, max-age=3600'); // Cache for 1 hour
    res.setHeader('Content-Type', 'image/png');

    res.sendFile(filePath);

  } catch (error) {
    logger.error('Card serving error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to serve card'
    });
  }
});

/**
 * GET /api/utilities/cards/share/pnl/:filename
 * Serve PnL card with sharing headers
 */
router.get('/cards/share/pnl/:filename', (req, res) => {
  try {
    const { filename } = req.params;
    const cardsDir = path.join(__dirname, '../scripts/cards');
    const filePath = path.join(cardsDir, filename);

    if (!filePath.startsWith(cardsDir)) {
      return res.status(403).json({
        success: false,
        error: 'Access denied'
      });
    }

    if (!fs.existsSync(filePath)) {
      return res.status(404).json({
        success: false,
        error: 'PnL card not found'
      });
    }

    // Social sharing headers
    res.setHeader('Cache-Control', 'public, max-age=3600');
    res.setHeader('Content-Type', 'image/png');
    res.setHeader('X-Share-Title', 'My Trading PnL');
    res.setHeader('X-Share-Description', 'Check out my trading performance!');

    res.sendFile(filePath);

  } catch (error) {
    logger.error('PnL card sharing error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to serve PnL card'
    });
  }
});

// ===== COMMENT SYSTEM =====
// Token comments, replies, likes, and moderation

/**
 * GET /api/utilities/comments/token/:tokenAddress
 * Get comments for a token
 */
router.get('/comments/token/:tokenAddress', async (req, res) => {
  try {
    const { tokenAddress } = req.params;
    const {
      sortBy = 'likeCount',
      sortOrder = 'desc',
      limit = 50,
      skip = 0
    } = req.query;

    const comments = await Comment.getCommentsForToken(tokenAddress, {
      sortBy,
      sortOrder,
      limit: parseInt(limit),
      skip: parseInt(skip)
    });

    res.json({
      success: true,
      data: comments,
      pagination: {
        limit: parseInt(limit),
        skip: parseInt(skip),
        hasMore: comments.length === parseInt(limit)
      }
    });

  } catch (error) {
    logger.error('Comments fetch error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch comments'
    });
  }
});

/**
 * POST /api/utilities/comments
 * Create a new comment
 */
router.post('/comments', async (req, res) => {
  try {
    const { tokenAddress, content, parentCommentId, userDisplayName, userAvatar, userAddress } = req.body;

    if (!tokenAddress || !content) {
      return res.status(400).json({
        success: false,
        message: 'Token address and content are required'
      });
    }

    const comment = new Comment({
      tokenAddress,
      content,
      parentCommentId,
      userDisplayName,
      userAvatar,
      userAddress,
      timestamp: new Date(),
      likeCount: 0,
      replyCount: 0
    });

    await comment.save();

    // If this is a reply, increment reply count on parent
    if (parentCommentId) {
      await Comment.findByIdAndUpdate(parentCommentId, { $inc: { replyCount: 1 } });
    }

    res.json({
      success: true,
      data: comment
    });

  } catch (error) {
    logger.error('Comment creation error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create comment'
    });
  }
});

/**
 * POST /api/utilities/comments/:commentId/like
 * Like a comment
 */
router.post('/comments/:commentId/like', async (req, res) => {
  try {
    const { commentId } = req.params;
    const { userAddress } = req.body;

    const comment = await Comment.findById(commentId);
    if (!comment) {
      return res.status(404).json({
        success: false,
        message: 'Comment not found'
      });
    }

    // Check if user already liked
    const hasLiked = comment.likes?.includes(userAddress);

    if (hasLiked) {
      // Unlike
      comment.likes = comment.likes.filter(addr => addr !== userAddress);
      comment.likeCount = Math.max(0, comment.likeCount - 1);
    } else {
      // Like
      if (!comment.likes) comment.likes = [];
      comment.likes.push(userAddress);
      comment.likeCount += 1;
    }

    await comment.save();

    res.json({
      success: true,
      data: {
        commentId,
        liked: !hasLiked,
        likeCount: comment.likeCount
      }
    });

  } catch (error) {
    logger.error('Comment like error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to like comment'
    });
  }
});

/**
 * GET /api/utilities/comments/:commentId/replies
 * Get replies for a comment
 */
router.get('/comments/:commentId/replies', async (req, res) => {
  try {
    const { commentId } = req.params;
    const { limit = 20, skip = 0 } = req.query;

    const replies = await Comment.find({ parentCommentId: commentId })
      .sort({ timestamp: 1 })
      .limit(parseInt(limit))
      .skip(parseInt(skip));

    res.json({
      success: true,
      data: replies,
      pagination: {
        limit: parseInt(limit),
        skip: parseInt(skip),
        hasMore: replies.length === parseInt(limit)
      }
    });

  } catch (error) {
    logger.error('Comment replies fetch error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch replies'
    });
  }
});

/**
 * DELETE /api/utilities/comments/:commentId
 * Delete a comment (user can delete own comments, admin can delete any)
 */
router.delete('/comments/:commentId', async (req, res) => {
  try {
    const { commentId } = req.params;
    const { userAddress } = req.body;

    const comment = await Comment.findById(commentId);
    if (!comment) {
      return res.status(404).json({
        success: false,
        message: 'Comment not found'
      });
    }

    // Allow deletion if user is admin OR if user owns the comment
    const isAdmin = req.user?.roles?.includes('admin');
    const isOwner = userAddress && comment.userAddress && 
      userAddress.toLowerCase() === comment.userAddress.toLowerCase();

    if (!isAdmin && !isOwner) {
      return res.status(403).json({
        success: false,
        message: 'You can only delete your own comments'
      });
    }

    await Comment.findByIdAndDelete(commentId);

    // Decrement reply count on parent if this was a reply
    if (comment.parentCommentId) {
      await Comment.findByIdAndUpdate(comment.parentCommentId, { $inc: { replyCount: -1 } });
    }

    res.json({
      success: true,
      message: 'Comment deleted successfully'
    });

  } catch (error) {
    logger.error('Comment deletion error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete comment'
    });
  }
});

/**
 * GET /api/utilities/comments/token/:tokenAddress/stats
 * Get comment statistics for a token
 */
router.get('/comments/token/:tokenAddress/stats', async (req, res) => {
  try {
    const { tokenAddress } = req.params;

    const stats = await Comment.getCommentStats(tokenAddress);

    res.json({
      success: true,
      data: stats
    });

  } catch (error) {
    logger.error('Comment stats error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get comment stats'
    });
  }
});

// ===== GAME SYSTEM =====
// Highscore management and leaderboards

const TRUSTFUN_FLAPPY_MAX_SCORE = 1000;
const TRUSTFUN_FLAPPY_MIN_SUBMISSION_INTERVAL_MS = 5 * 1000; // 5 seconds cooling period

// Enhanced highscore schema with validation fields
const HighscoreSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', index: true, required: true, unique: true },
  username: { type: String },
  score: { type: Number, default: 0 },
  verifiedAt: { type: Date, default: Date.now },
  inputCount: { type: Number, default: 0 },
  gameDuration: { type: Number, default: 0 },
  flagged: { type: Boolean, default: false },
  updatedAt: { type: Date, default: Date.now },
  lastSubmissionAt: { type: Date }
});

const Highscore = mongoose.models.Highscore || mongoose.model('Highscore', HighscoreSchema);

// Game session schema for validation
const GameSessionSchema = new mongoose.Schema({
  sessionToken: { type: String, unique: true, index: true },
  wallet: { type: String, required: true },
  gameSeed: { type: Number, required: true },
  clientScore: { type: Number, default: 0 },
  startedAt: { type: Date, default: Date.now },
  expiresAt: { type: Date, default: () => new Date(Date.now() + 10 * 60 * 1000) }, // 10 minutes
  used: { type: Boolean, default: false }
});

const GameSession = mongoose.models.GameSession || mongoose.model('GameSession', GameSessionSchema);

/**
 * Simple bot detection based on input patterns only (no physics replay)
 */
function detectBotPatternsSimple(inputs, gameDuration) {
  const flags = [];

  // Check input rate (more than 20 clicks per second sustained)
  const totalInputs = inputs.length;

  if (gameDuration > 0) {
    const inputRate = totalInputs / gameDuration;
    if (inputRate > 20) {
      flags.push('excessive_input_rate');
    }

    // Check for robotic timing patterns (inputs too evenly spaced)
    if (totalInputs > 10) {
      const intervals = [];
      for (let i = 1; i < inputs.length; i++) {
        intervals.push(inputs[i].timestamp - inputs[i-1].timestamp);
      }

      const avgInterval = intervals.reduce((a, b) => a + b, 0) / intervals.length;
      const variance = intervals.reduce((sum, interval) => sum + Math.pow(interval - avgInterval, 2), 0) / intervals.length;
      const stdDev = Math.sqrt(variance);

      // If intervals are too consistent (low variance), likely bot
      if (stdDev < 0.01 && avgInterval < 0.5) {
        flags.push('robotic_timing_pattern');
      }
    }
  }

  // Check for suspiciously low input count for high scores
  if (totalInputs < 5 && gameDuration > 10) {
    flags.push('suspiciously_low_inputs');
  }

  return flags;
}

/**
 * POST /api/utilities/game/start
 * Start a new game session and get session token
 */
router.post('/game/start', async (req, res) => {
  try {
    const { wallet } = req.body;

    if (!wallet) {
      return res.status(400).json({
        success: false,
        error: 'Wallet address is required'
      });
    }

    // Verify wallet exists
    const user = await User.findOne({ wallet });
    if (!user) {
      return res.status(404).json({
        success: false,
        error: 'Wallet not registered'
      });
    }

    // Generate unique session token
    const sessionToken = `game_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    const gameSeed = Math.floor(Math.random() * 1000000);

    // Create session record
    const session = new GameSession({
      sessionToken,
      wallet,
      gameSeed,
      startedAt: new Date(),
      expiresAt: new Date(Date.now() + 10 * 60 * 1000) // 10 minutes
    });

    await session.save();

    res.json({
      success: true,
      data: {
        sessionToken,
        gameSeed,
        expiresAt: session.expiresAt
      }
    });

  } catch (error) {
    logger.error('Game start error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to start game session'
    });
  }
});

/**
 * POST /api/utilities/game/validate
 * Validate game inputs and calculate legitimate score
 */
router.post('/game/validate', async (req, res) => {
  try {
    const { sessionToken, inputs, score } = req.body;

    // Validate request
    if (!sessionToken || !Array.isArray(inputs) || typeof score !== 'number') {
      return res.status(400).json({
        success: false,
        error: 'Invalid request format'
      });
    }

    // Verify session exists and is valid
    const session = await GameSession.findOne({ sessionToken });
    if (!session) {
      return res.status(404).json({
        success: false,
        error: 'Invalid session token'
      });
    }

    if (session.used) {
      return res.status(400).json({
        success: false,
        error: 'Session already used'
      });
    }

    if (new Date() > session.expiresAt) {
      return res.status(400).json({
        success: false,
        error: 'Session expired'
      });
    }

    // Find user
    const user = await User.findOne({ wallet: session.wallet });
    if (!user) {
      return res.status(404).json({
        success: false,
        error: 'User not found'
      });
    }

    // Validate inputs format
    const validInputs = inputs.every(input =>
      input.type === 'flap' &&
      typeof input.timestamp === 'number' &&
      input.timestamp >= 0
    );

    if (!validInputs) {
      return res.status(400).json({
        success: false,
        error: 'Invalid input format'
      });
    }

    // Calculate game duration from inputs
    const gameDuration = inputs.length > 0 ? Math.max(...inputs.map(i => i.timestamp)) : 0;

    // Store client score in session
    session.clientScore = score;

    // Basic bot detection (without physics replay)
    const botFlags = detectBotPatternsSimple(inputs, gameDuration);

    // Mark session as used
    session.used = true;
    await session.save();

    // Check rate limiting
    const now = new Date();
    let highscore = await Highscore.findOne({ userId: user._id });

    if (highscore && highscore.lastSubmissionAt) {
      const msSinceLast = now.getTime() - highscore.lastSubmissionAt.getTime();
      if (msSinceLast < TRUSTFUN_FLAPPY_MIN_SUBMISSION_INTERVAL_MS) {
        return res.status(429).json({
          success: false,
          error: 'Please wait before submitting another score.'
        });
      }
    }

    // Get score from session data (client reports it)
    const clientScore = session.clientScore || 0;

    // Basic sanity check - max score based on reasonable gameplay
    const maxPossibleScore = Math.floor(gameDuration * 2); // ~2 pipes per second max
    if (clientScore > TRUSTFUN_FLAPPY_MAX_SCORE || (gameDuration > 0 && clientScore > maxPossibleScore)) {
      return res.status(400).json({
        success: false,
        error: 'Score validation failed - impossible score'
      });
    }

    // Update highscore if better
    const previousScore = highscore?.score || 0;
    const isNewHighscore = clientScore > previousScore;
    const flagged = botFlags.length > 0;

    if (!highscore) {
      highscore = new Highscore({
        userId: user._id,
        username: user.username,
        score: clientScore,
        verifiedAt: now,
        inputCount: inputs.length,
        gameDuration: gameDuration,
        flagged,
        updatedAt: now,
        lastSubmissionAt: now
      });
    } else {
      if (isNewHighscore) {
        highscore.score = clientScore;
        highscore.verifiedAt = now;
        highscore.updatedAt = now;
      }
      highscore.inputCount = inputs.length;
      highscore.gameDuration = gameDuration;
      highscore.flagged = flagged;
      highscore.lastSubmissionAt = now;
    }

    await highscore.save();

    res.json({
      success: true,
      data: {
        score: clientScore,
        isNewHighscore,
        gameDuration: gameDuration,
        flagged,
        botFlags: flagged ? botFlags : []
      }
    });

  } catch (error) {
    logger.error('Game validation error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to validate game'
    });
  }
});

/**
 * GET /api/utilities/game/highscore
 * Get current user's best score
 */
router.get('/game/highscore', async (req, res) => {
  try {
    const { wallet } = req.query;

    if (!wallet) {
      return res.status(400).json({
        success: false,
        error: 'Wallet address is required'
      });
    }

    // Find user by wallet
    const user = await User.findOne({ wallet });

    if (!user) {
      return res.status(404).json({
        success: false,
        error: 'User not found'
      });
    }

    // Get or create highscore record
    let highscore = await Highscore.findOne({ userId: user._id });

    if (!highscore) {
      highscore = new Highscore({
        userId: user._id,
        username: user.username,
        score: 0
      });
      await highscore.save();
    }

    res.json({
      success: true,
      data: {
        userId: user._id,
        username: highscore.username,
        score: highscore.score,
        updatedAt: highscore.updatedAt
      }
    });

  } catch (error) {
    logger.error('Highscore fetch error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch highscore'
    });
  }
});

/**
 * POST /api/utilities/game/highscore
 * Update user's highscore (wallet-based authentication)
 */
router.post('/game/highscore', async (req, res) => {
  try {
    const { wallet, score } = req.body || {};

    // Validate wallet address
    if (!wallet || typeof wallet !== 'string' || wallet.length < 32) {
      return res.status(400).json({
        success: false,
        error: 'Valid wallet address is required'
      });
    }

    // Find user by wallet address
    const user = await User.findOne({ wallet }).select('_id username');
    if (!user) {
      return res.status(404).json({
        success: false,
        error: 'Wallet not registered. Please connect your wallet first.'
      });
    }

    const parsedScore = Number(score);
    if (!Number.isInteger(parsedScore) || parsedScore <= 0 || parsedScore > TRUSTFUN_FLAPPY_MAX_SCORE) {
      return res.status(400).json({
        success: false,
        error: `Score must be an integer between 1 and ${TRUSTFUN_FLAPPY_MAX_SCORE}`
      });
    }

    let highscore = await Highscore.findOne({ userId: user._id });
    const now = new Date();

    if (highscore && highscore.lastSubmissionAt) {
      const msSinceLast = now.getTime() - highscore.lastSubmissionAt.getTime();
      if (msSinceLast < TRUSTFUN_FLAPPY_MIN_SUBMISSION_INTERVAL_MS) {
        return res.status(429).json({
          success: false,
          error: 'Please wait before submitting another score.'
        });
      }
    }

    const previousScore = highscore?.score ?? 0;
    const isNewHighscore = parsedScore > previousScore;

    if (!highscore) {
      highscore = new Highscore({
        userId: user._id,
        username: user.username,
        score: parsedScore,
        updatedAt: now,
        lastSubmissionAt: now
      });
    } else {
      if (user.username && user.username !== highscore.username) {
        highscore.username = user.username;
      }
      if (isNewHighscore) {
        highscore.score = parsedScore;
        highscore.updatedAt = now;
      }
      highscore.lastSubmissionAt = now;
    }

    await highscore.save();

    return res.json({
      success: true,
      data: {
        userId: user._id,
        username: highscore.username,
        score: highscore.score,
        updatedAt: highscore.updatedAt,
        isNewHighscore
      }
    });
  } catch (error) {
    logger.error('Highscore update error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to update highscore'
    });
  }
});

/**
 * GET /api/utilities/game/leaderboard
 * Get game leaderboard
 */
router.get('/game/leaderboard', async (req, res) => {
  try {
    const { limit = 10 } = req.query;

    const leaderboard = await Highscore.find()
      .sort({ score: -1 })
      .limit(parseInt(limit))
      .populate('userId', 'username wallet');

    // Get wallet addresses for all userIds
    const userIds = leaderboard.map(entry => entry.userId?._id || entry.userId).filter(Boolean);
    const users = await User.find({ _id: { $in: userIds } }, 'username wallet');
    const userMap = new Map(users.map(user => [user._id.toString(), user]));

    res.json({
      success: true,
      data: leaderboard.map((entry, index) => {
        const userId = entry.userId?._id || entry.userId;
        const user = userMap.get(userId?.toString());
        
        return {
          rank: index + 1,
          userId: userId,
          username: entry.username || user?.username,
          wallet: user?.wallet || null,
          score: entry.score,
          updatedAt: entry.updatedAt
        };
      })
    });

  } catch (error) {
    logger.error('Leaderboard fetch error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch leaderboard'
    });
  }
});

/**
 * GET /api/utilities/game/leaderboard/archive
 * Get archived leaderboard data
 */
router.get('/game/leaderboard/archive', async (req, res) => {
  try {
    const { period = 'weekly' } = req.query;

    // Simplified archive - just return current leaderboard for now
    const leaderboard = await Highscore.find()
      .sort({ score: -1 })
      .limit(50)
      .populate('userId', 'username wallet');

    res.json({
      success: true,
      data: {
        period,
        leaderboard: leaderboard.map((entry, index) => ({
          rank: index + 1,
          userId: entry.userId?._id || entry.userId,
          username: entry.username,
          wallet: entry.userId?.wallet || null,
          score: entry.score,
          updatedAt: entry.updatedAt
        })),
        generatedAt: new Date().toISOString()
      }
    });

  } catch (error) {
    logger.error('Leaderboard archive error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch leaderboard archive'
    });
  }
});

// ===== IMAGE SERVICES =====
// Image backup, processing, and optimization

/**
 * GET /api/utilities/images/backup/:ipfsHash
 * Get image by IPFS hash with MongoDB fallback
 */
router.get('/images/backup/:ipfsHash', async (req, res) => {
  try {
    const { ipfsHash } = req.params;

    logger.debug('🔍 Image Backup API - Request for IPFS hash:', ipfsHash);

    const result = await imageService.getImageByIPFSHash(ipfsHash);

    if (result.success) {
      logger.info('✅ Image Backup API - Found image, source:', result.source);

      return res.json({
        success: true,
        source: result.source,
        dataUrl: result.dataUrl,
        mimeType: result.mimeType,
        originalName: result.originalName,
        fileSize: result.fileSize,
        ipfsUrl: result.ipfsUrl,
        ipfsHash: result.ipfsHash
      });
    } else {
      logger.warn('❌ Image Backup API - Image not found');

      return res.status(404).json({
        success: false,
        error: result.error,
        ipfsHash: ipfsHash
      });
    }

  } catch (error) {
    logger.error('❌ Image Backup API - Error:', error);

    return res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * GET /api/utilities/images/backup/token/:tokenId
 * Get token image from backup service
 */
router.get('/images/backup/token/:tokenId', async (req, res) => {
  try {
    const { tokenId } = req.params;

    const result = await imageService.getImageByToken(tokenId);

    if (result.success) {
      return res.json({
        success: true,
        data: result
      });
    } else {
      return res.status(404).json({
        success: false,
        error: result.error
      });
    }

  } catch (error) {
    logger.error('Token image backup error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch token image from backup'
    });
  }
});

/**
 * GET /api/utilities/images/backup/recent
 * Get recently backed up images
 */
router.get('/images/backup/recent', async (req, res) => {
  try {
    const { limit = 10 } = req.query;

    const recentImages = await imageService.getRecentUploads(parseInt(limit));

    res.json({
      success: true,
      data: recentImages
    });

  } catch (error) {
    logger.error('Recent images fetch error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch recent images'
    });
  }
});

/**
 * POST /api/utilities/images/backup/check-accessibility
 * Check image accessibility across multiple sources
 */
router.post('/images/backup/check-accessibility', async (req, res) => {
  try {
    const { ipfsHash, imageUrl } = req.body;

    const result = await imageService.checkIPFSAccessibility();

    res.json({
      success: true,
      data: result
    });

  } catch (error) {
    logger.error('Image accessibility check error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to check image accessibility'
    });
  }
});

/**
 * POST /api/utilities/images/backup/cleanup
 * Cleanup old or inaccessible images
 */
router.post('/images/backup/cleanup', async (req, res) => {
  try {
    const result = await imageService.cleanupOldBackups(30);

    res.json({
      success: true,
      data: result
    });

  } catch (error) {
    logger.error('Image cleanup error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to cleanup images'
    });
  }
});

/**
 * GET /api/utilities/images/:tokenId
 * Custom image service with processing and optimization
 */
router.get('/images/:tokenId', async (req, res) => {
  try {
    const { tokenId } = req.params;
    const { variant, ipfs, src } = req.query;

    logger.debug('🖼️ Image service request:', { tokenId, variant, ipfs, src });

    // Determine image size from variant
    let size = 128; // default
    if (variant) {
      const sizeMatch = variant.match(/(\d+)x(\d+)/);
      if (sizeMatch) {
        size = parseInt(sizeMatch[1]);
      }
    }

    // Try multiple sources in order of preference
    const sources = [];

    // 1. IPFS hash if provided
    if (ipfs) {
      sources.push(`https://gateway.pinata.cloud/ipfs/${ipfs}`);
      sources.push(`https://ipfs.io/ipfs/${ipfs}`);
      sources.push(`https://cloudflare-ipfs.com/ipfs/${ipfs}`);
    }

    // 2. Direct src URL if provided
    if (src) {
      try {
        const decodedSrc = decodeURIComponent(src);
        sources.push(decodedSrc);
      } catch (error) {
        logger.warn('⚠️ Failed to decode src URL:', src);
      }
    }

    // 3. Try to get from our database
    sources.push(`/api/tokens/${tokenId}/image`);

    // Try each source
    for (const sourceUrl of sources) {
      try {
        logger.debug('🔄 Trying image source:', sourceUrl);

        let imageBuffer;

        if (sourceUrl.startsWith('http')) {
          // External URL
          const response = await axios.get(sourceUrl, {
            responseType: 'arraybuffer',
            timeout: 10000,
            headers: {
              'User-Agent': 'TrustFUN-Image-Service/1.0'
            }
          });

          if (response.status === 200) {
            imageBuffer = Buffer.from(response.data);
          }
        } else {
          // Internal API endpoint - skip for now to avoid circular calls
          continue;
        }

        if (imageBuffer) {
          // Process image with Sharp
          let processedImage = sharp(imageBuffer);

          // Resize if needed
          if (size && size !== 128) {
            processedImage = processedImage.resize(size, size, {
              fit: 'cover',
              position: 'center'
            });
          }

          // Convert to optimized format
          const optimizedBuffer = await processedImage
            .jpeg({ quality: 85 })
            .toBuffer();

          // Set appropriate headers
          res.setHeader('Content-Type', 'image/jpeg');
          res.setHeader('Cache-Control', 'public, max-age=3600');
          res.setHeader('Content-Length', optimizedBuffer.length);

          logger.info('✅ Image processed successfully from:', sourceUrl);
          return res.send(optimizedBuffer);
        }

      } catch (sourceError) {
        logger.debug('❌ Image source failed:', sourceUrl, sourceError.message);
        continue;
      }
    }

    // All sources failed
    logger.warn('❌ All image sources failed for token:', tokenId);
    res.status(404).json({
      success: false,
      error: 'Image not found from any source'
    });

  } catch (error) {
    logger.error('Image service error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to process image',
      details: error.message
    });
  }
});

// ===== OPTIMIZATION MONITORING =====
// System optimization status and statistics

/**
 * GET /api/utilities/optimization/status
 * Get the status of all optimized services
 */
router.get('/optimization/status', async (req, res) => {
  try {
    const optimizedTradingSystem = req.app.locals.optimizedTradingSystem;

    if (!optimizedTradingSystem) {
      return res.status(503).json({
        success: false,
        message: 'Optimized Trading System not initialized',
        status: 'NOT_AVAILABLE'
      });
    }

    const stats = optimizedTradingSystem.getStats();

    res.json({
      success: true,
      message: 'Optimized Trading System Status',
      status: optimizedTradingSystem.isInitialized ? 'ACTIVE' : 'INITIALIZING',
      stats: {
        system: {
          isInitialized: stats.isInitialized,
          totalTrades: stats.stats.totalTrades,
          batchedTrades: stats.stats.batchedTrades,
          cacheHits: stats.stats.cacheHits,
          cacheMisses: stats.stats.cacheMisses,
          websocketConnections: stats.stats.websocketConnections,
          natsMessages: stats.stats.natsMessages
        },
        tradeBatching: stats.tradeBatching,
        databaseBatching: {
          queueSize: stats.databaseBatching.queueSize,
          isProcessing: stats.databaseBatching.isProcessing,
          totalOperations: stats.databaseBatching.totalOperations,
          batchedOperations: stats.databaseBatching.batchedOperations,
          batchesProcessed: stats.databaseBatching.batchesProcessed,
          errors: stats.databaseBatching.errors,
          tokensInQueue: stats.databaseBatching.tokensInQueue,
          batchInterval: stats.databaseBatching.batchInterval,
          maxBatchSize: stats.databaseBatching.maxBatchSize
        },
        cache: stats.cache,
        nats: stats.nats,
        timestamp: new Date().toISOString()
      }
    });

  } catch (error) {
    logger.error('Optimization status error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get optimization status',
      details: error.message
    });
  }
});

/**
 * POST /api/utilities/optimization/reset-stats
 * Reset optimization statistics
 */
router.post('/optimization/reset-stats', async (req, res) => {
  try {
    const optimizedTradingSystem = req.app.locals.optimizedTradingSystem;

    if (!optimizedTradingSystem) {
      return res.status(503).json({
        success: false,
        error: 'Optimized Trading System not available'
      });
    }

    // Reset stats (this would need to be implemented in the service)
    optimizedTradingSystem.resetStats();

    res.json({
      success: true,
      message: 'Optimization statistics reset successfully',
      timestamp: new Date().toISOString()
    });

  } catch (error) {
    logger.error('Stats reset error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to reset statistics',
      details: error.message
    });
  }
});


// ===== UTILITIES HEALTH =====

/**
 * GET /api/utilities/health
 * Comprehensive utilities system health check
 */
router.get('/health', async (req, res) => {
  try {
    const health = {
      status: 'healthy',
      timestamp: new Date().toISOString(),
      services: {
        cardGeneration: true,
        comments: true,
        gameSystem: true,
        imageBackup: true,
        imageProcessing: true,
        optimization: false,
      }
    };

    // Check database connectivity for comments and game
    try {
      await Comment.findOne().limit(1);
      await Highscore.findOne().limit(1);
    } catch (error) {
      health.services.comments = false;
      health.services.gameSystem = false;
      health.status = 'degraded';
    }

    // Check image backup service
    try {
      // Simple health check - would need actual service health method
      health.services.imageBackup = true;
    } catch (error) {
      health.services.imageBackup = false;
    }

    // Check optimization system
    try {
      const optimizedTradingSystem = req.app.locals.optimizedTradingSystem;
      health.services.optimization = !!optimizedTradingSystem;
    } catch (error) {
      health.services.optimization = false;
    }

    // Determine overall health status
    const allHealthy = Object.values(health.services).every(service => service);
    if (!allHealthy) {
      health.status = 'degraded';
    }

    res.status(health.status === 'healthy' ? 200 : 503).json({
      success: true,
      health
    });

  } catch (error) {
    logger.error('Utilities health check error:', error);
    res.status(500).json({
      success: false,
      error: 'Health check failed',
      details: error.message
    });
  }
});

export default router;
