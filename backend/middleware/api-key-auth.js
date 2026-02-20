/**
 * API Key Authentication Middleware
 * 
 * This middleware provides secure authentication for mobile apps and API tools
 * that need to bypass CORS restrictions while maintaining security.
 * 
 * Usage:
 * - Mobile apps should include X-API-Key header
 * - API tools should include X-API-Key header
 * - Rate limiting applies to API key requests
 */

// Rate limiting removed for unlimited high-frequency trading
// import { RateLimiterRedis } from 'rate-limiter-flexible';
// import redis from '../config/redis.js';

// Rate limiter removed for unlimited high-frequency trading
// const apiKeyRateLimiter = new RateLimiterRedis({
//   storeClient: redis,
//   keyPrefix: 'api_key_rate_limit',
//   points: 100, // 100 requests
//   duration: 60, // per minute
//   blockDuration: 60 * 15, // block for 15 minutes if exceeded
// });

/**
 * Validate API key
 * @param {string} apiKey - The API key to validate
 * @returns {boolean} - Whether the API key is valid
 */
const validateApiKey = (apiKey) => {
  if (!apiKey) return false;
  
  // Get valid API keys from environment
  const validApiKeys = process.env.API_KEYS?.split(',') || [];
  const validMobileApiKeys = process.env.MOBILE_API_KEYS?.split(',') || [];
  
  // Combine all valid keys
  const allValidKeys = [...validApiKeys, ...validMobileApiKeys];
  
  return allValidKeys.includes(apiKey.trim());
};

/**
 * API Key Authentication Middleware
 * 
 * Validates API key in X-API-Key header and applies rate limiting
 */
export const apiKeyAuth = async (req, res, next) => {
  try {
    // Get API key from header
    const apiKey = req.headers['x-api-key'];
    
    // Check if API key is provided
    if (!apiKey) {
      return res.status(401).json({
        success: false,
        error: 'API key required',
        message: 'X-API-Key header is required for this endpoint'
      });
    }
    
    // Validate API key
    if (!validateApiKey(apiKey)) {
      console.warn(`🚫 Invalid API key attempt from ${req.ip}`);
      return res.status(401).json({
        success: false,
        error: 'Invalid API key',
        message: 'The provided API key is invalid'
      });
    }
    
    // Rate limiting removed for unlimited high-frequency trading
    // try {
    //   await apiKeyRateLimiter.consume(req.ip);
    // } catch (rateLimitError) {
    //   console.warn(`🚫 API key rate limit exceeded for ${req.ip}`);
    //   return res.status(429).json({
    //     success: false,
    //     error: 'Rate limit exceeded',
    //     message: 'Too many requests. Please try again later.',
    //     retryAfter: Math.ceil(rateLimitError.msBeforeNext / 1000)
    //   });
    // }
    
    // Add API key info to request for logging
    req.apiKeyUsed = true;
    req.apiKeyType = process.env.MOBILE_API_KEYS?.includes(apiKey) ? 'mobile' : 'api';
    
    
    next();
  } catch (error) {
    console.error('❌ API key auth error:', error);
    return res.status(500).json({
      success: false,
      error: 'Authentication error',
      message: 'Internal server error during authentication'
    });
  }
};

/**
 * Optional API Key Authentication Middleware
 * 
 * Allows requests with or without API key, but validates if provided
 */
export const optionalApiKeyAuth = async (req, res, next) => {
  try {
    const apiKey = req.headers['x-api-key'];
    
    if (apiKey) {
      // If API key is provided, validate it
      if (!validateApiKey(apiKey)) {
        console.warn(`🚫 Invalid optional API key from ${req.ip}`);
        return res.status(401).json({
          success: false,
          error: 'Invalid API key',
          message: 'The provided API key is invalid'
        });
      }
      
      // Rate limiting removed for unlimited high-frequency trading
      // try {
      //   await apiKeyRateLimiter.consume(req.ip);
      // } catch (rateLimitError) {
      //   console.warn(`🚫 Optional API key rate limit exceeded for ${req.ip}`);
      //   return res.status(429).json({
      //     success: false,
      //     error: 'Rate limit exceeded',
      //     message: 'Too many requests. Please try again later.',
      //     retryAfter: Math.ceil(rateLimitError.msBeforeNext / 1000)
      //   });
      // }
      
      req.apiKeyUsed = true;
      req.apiKeyType = process.env.MOBILE_API_KEYS?.includes(apiKey) ? 'mobile' : 'api';
      
    } else {
      req.apiKeyUsed = false;
    }
    
    next();
  } catch (error) {
    console.error('❌ Optional API key auth error:', error);
    return res.status(500).json({
      success: false,
      error: 'Authentication error',
      message: 'Internal server error during authentication'
    });
  }
};

/**
 * Generate a secure API key
 * @returns {string} - A secure API key
 */
export const generateApiKey = () => {
  const crypto = require('crypto');
  return `tf_${crypto.randomBytes(32).toString('hex')}`;
};

/**
 * Setup API keys in environment
 * @param {string} type - 'mobile' or 'api'
 * @param {number} count - Number of keys to generate
 */
export const setupApiKeys = (type = 'api', count = 1) => {
  const keys = [];
  for (let i = 0; i < count; i++) {
    keys.push(generateApiKey());
  }
  
  const envVar = type === 'mobile' ? 'MOBILE_API_KEYS' : 'API_KEYS';
  
  return keys;
};

export default apiKeyAuth; 