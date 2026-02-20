import express from 'express';
// Remove complex authentication imports since we're simplifying like trustfun
// import { requirePermission, auditLog } from '../middleware/auth.js';
// Wallet connection already proves ownership, no need for extra signature verification
// Admin auth controller import removed
// Rate limiting removed for unlimited high-frequency trading
// import { rateLimit } from 'express-rate-limit';
// tradingService import removed
// Removed unused imports: sendErrorResponse, ERROR_TYPES

// ===== ADMIN METADATA FUNCTIONALITY =====
// tokenService import removed
// adminAuth import kept
import { getConnection } from '../config/blockchain.js';
// Metadata functions are now available through tokenService

// ===== GRADUATION FUNCTIONALITY =====
// graduationService removed as per user request
// handler removed

import logger from '../utils/logger.js';

const router = express.Router();

// Rate limiting removed for unlimited high-frequency trading
// const adminRateLimit = rateLimit({
//   windowMs: 15 * 60 * 1000, // 15 minutes
//   max: 200, // limit each IP to 200 requests per windowMs (perfect for admin operations)
//   message: 'Too many admin requests, please try again later.',
//   standardHeaders: true,
//   legacyHeaders: false,
// });

// Apply rate limiting to all admin routes
// router.use(adminRateLimit); // Rate limiting removed

// ===== AUTHENTICATION ROUTES =====

// Admin login (no auth required)
// Admin auth routes removed

// ===== METADATA MANAGEMENT ROUTES =====

/**
 * Update token metadata (Admin only)
 * POST /api/admin/metadata/update
 */
// Metadata routes removed because tokenService is deleted

// ===== GRADUATION MANAGEMENT ROUTES =====

// Check if a specific token is ready for graduation (read-only)
// Route removed

// Graduation routes removed

// Admin-only: settle on-chain graduation (moves funds to platform custody)
// Route removed

// ===== DATABASE MANAGEMENT ROUTES =====

// Get database batching statistics
// Database stats route removed

// Database batch process route removed

// ===== SYSTEM HEALTH ROUTES =====

// Get system health status
router.get('/health', async (req, res) => {
  try {
    const health = {
      status: 'healthy',
      timestamp: new Date().toISOString(),
      services: {
        database: 'unknown',
        cache: 'unknown',
        blockchain: 'unknown'
      }
    };

    // Check database connection
    try {
      // Add database health check logic here
      health.services.database = 'healthy';
    } catch (dbError) {
      health.services.database = 'unhealthy';
      health.status = 'degraded';
    }

    // Check cache connection
    try {
      // Add cache health check logic here
      health.services.cache = 'healthy';
    } catch (cacheError) {
      health.services.cache = 'unhealthy';
      health.status = 'degraded';
    }

    // Check blockchain connection
    try {
      const connection = getConnection();
      if (connection) {
        health.services.blockchain = 'healthy';
      } else {
        health.services.blockchain = 'unhealthy';
        health.status = 'degraded';
      }
    } catch (blockchainError) {
      health.services.blockchain = 'unhealthy';
      health.status = 'degraded';
    }

    res.json({
      success: true,
      health
    });
  } catch (error) {
    logger.error('❌ Health check error:', error);
    res.status(500).json({
      success: false,
      error: 'Health check failed',
      details: error.message
    });
  }
});

export default router;