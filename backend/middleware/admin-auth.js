// Admin Authentication Middleware
// Ensures only administrators can access sensitive endpoints

import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import logger from '../utils/logger.js';
import { getJwtSecret } from '../config/env.js';

/**
 * Admin authentication middleware
 * Verifies user is authenticated and has admin role
 */
export const adminAuth = async (req, res, next) => {
  try {
    // Get token from header
    const token = req.header('Authorization')?.replace('Bearer ', '') ||
                  req.cookies?.token ||
                  req.query?.token;

    if (!token) {
      return res.status(401).json({
        success: false,
        error: 'Access denied. No token provided.'
      });
    }

    // Verify token with secure JWT secret
    const decoded = jwt.verify(token, getJwtSecret());
    
    // Find user
    const user = await User.findById(decoded.userId);
    if (!user) {
      return res.status(401).json({
        success: false,
        error: 'Access denied. Invalid token.'
      });
    }

    // Check if user is admin
    if (user.role !== 'admin') {
      logger.warn(`Non-admin user ${user.wallet} attempted to access admin endpoint: ${req.originalUrl}`);
      return res.status(403).json({
        success: false,
        error: 'Access denied. Admin privileges required.'
      });
    }

    // Add user to request
    req.user = user;
    req.isAdmin = true;
    
    // Log admin access
    logger.info(`Admin access granted to ${user.wallet} for endpoint: ${req.originalUrl}`);
    
    next();
  } catch (error) {
    // SECURITY: Don't log full error details to prevent information disclosure
    logger.error('Admin authentication error: Admin authentication failed');
    
    if (error.name === 'JsonWebTokenError') {
      return res.status(401).json({
        success: false,
        error: 'Access denied. Invalid token.'
      });
    }
    
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({
        success: false,
        error: 'Access denied. Token expired.'
      });
    }
    
    return res.status(500).json({
      success: false,
      error: 'Internal server error during authentication.'
    });
  }
};

/**
 * Optional admin authentication middleware
 * Allows access but provides admin status
 */
export const optionalAdminAuth = async (req, res, next) => {
  try {
    const token = req.header('Authorization')?.replace('Bearer ', '') ||
                  req.cookies?.token ||
                  req.query?.token;

    if (!token) {
      req.isAdmin = false;
      return next();
    }

    const decoded = jwt.verify(token, getJwtSecret());
    const user = await User.findById(decoded.userId);
    
    if (user && user.role === 'admin') {
      req.user = user;
      req.isAdmin = true;
    } else {
      req.isAdmin = false;
    }
    
    next();
  } catch (error) {
    req.isAdmin = false;
    next();
  }
};

/**
 * Admin role verification helper
 */
export const verifyAdminRole = (user) => {
  return user && user.role === 'admin';
};

/**
 * Admin access logging
 */
export const logAdminAccess = (req, action) => {
  if (req.user && req.isAdmin) {
    logger.info(`Admin action: ${req.user.wallet} performed ${action} on ${req.originalUrl}`, {
      user: req.user.wallet,
      action,
      endpoint: req.originalUrl,
      ip: req.ip,
      userAgent: req.get('User-Agent'),
      timestamp: new Date().toISOString()
    });
  }
}; 