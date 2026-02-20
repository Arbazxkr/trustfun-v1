import express from 'express';
import User from '../models/User.js';
import Referral from '../models/Referral.js';
// TradeEvent import removed
import { v4 as uuidv4 } from 'uuid';
import { sendErrorResponse } from '../utils/standardized-error-handler.js';
import {
  validateUsername,
  validateWalletParam,
  validateSessionCreate,
  validateSession,
  validateWallet,
  validateTradeTracking,
  sanitizeInput
} from '../middleware/validation.js';
import cacheService from '../services/cache-service.js';
import { CacheKeys } from '../services/cache-keys.js';
import referralService from '../services/referral-service.js';
// Referral leaderboard controller import removed
import { comprehensiveSanitization } from '../middleware/input-sanitization.js';

const router = express.Router();

// Simple test route
router.get('/test', (req, res) => {
  res.json({ success: true, message: 'Test route works' });
});

export default router;
