/**
 * Environment Configuration and Validation
 * Validates critical environment variables and provides safe defaults for development
 */

import dotenv from 'dotenv';

// Load environment variables
dotenv.config();

/**
 * Environment validation and configuration
 */
class EnvironmentConfig {
  constructor() {
    this.validateEnvironment();
  }

  /**
   * Validate critical environment variables
   */
  validateEnvironment() {
    const requiredVars = {
      // Database
      MONGODB_URI: process.env.MONGODB_URI,

      // JWT Security (CRITICAL)
      JWT_SECRET: process.env.JWT_SECRET,

      // Optional but recommended
      NODE_ENV: process.env.NODE_ENV || 'development',
      PORT: process.env.PORT || 3000,

      // Redis (optional)
      REDIS_URL: process.env.REDIS_URL,

      // External APIs (optional)
      SOLANA_RPC_URL: process.env.SOLANA_RPC_URL,
      IPFS_GATEWAY: process.env.IPFS_GATEWAY,

      // Platform Treasury (optional)
      PLATFORM_TREASURY_PRIVATE_KEY: process.env.PLATFORM_TREASURY_PRIVATE_KEY,
      REFERRAL_TREASURY_PRIVATE_KEY: process.env.REFERRAL_TREASURY_PRIVATE_KEY,
    };

    const missingVars = [];
    const warnings = [];

    // Check required variables
    if (!requiredVars.MONGODB_URI) {
      missingVars.push('MONGODB_URI');
    }

    if (!requiredVars.JWT_SECRET) {
      missingVars.push('JWT_SECRET');
    }

    // Report missing required variables
    if (missingVars.length > 0) {
      console.error('❌ Missing required environment variables:');
      missingVars.forEach(varName => {
        console.error(`   - ${varName}`);
      });

      // Don't exit in any mode - just warn and continue
      console.warn('⚠️  Running without required variables - some features may be limited');
      console.warn('💡 Set the missing environment variables for full functionality');
    }

    // Report warnings
    if (warnings.length > 0) {
      console.warn('⚠️  Environment warnings:');
      warnings.forEach(warning => {
        console.warn(`   - ${warning}`);
      });
    }

    // Success message
  }

  /**
   * Get JWT secret with validation
   */
  getJwtSecret() {
    const jwtSecret = process.env.JWT_SECRET;

    if (!jwtSecret) {
      console.warn('⚠️  JWT_SECRET not set - using fallback secret');
      console.warn('💡 Set JWT_SECRET environment variable for production security');
      return 'fallback-secret-key-for-development-and-testing-only-not-for-production-use';
    }

    // 🔒 CRITICAL SECURITY: Validate JWT secret strength
    return this.validateJwtSecret(jwtSecret);
  }

  /**
   * 🔒 CRITICAL SECURITY: Validate JWT secret strength
   * Prevents weak secrets that could be brute-forced
   */
  validateJwtSecret(secret) {

    if (!secret) {
      console.error('❌ JWT secret is empty');
      throw new Error('JWT secret cannot be empty');
    }

    // Skip validation for fallback secrets (development/testing only)
    if (secret.includes('fallback-secret-key-for-development-and-testing-only-not-for-production-use')) {
      console.warn('⚠️  Using fallback JWT secret - not suitable for production');
      return secret;
    }

    // Check minimum length (at least 32 characters for security)
    if (secret.length < 32) {
      console.error('❌ JWT secret too short:', secret.length);
      throw new Error('JWT secret must be at least 32 characters long for security');
    }

    // Check for common weak patterns
    const weakPatterns = [
      'password',
      'secret',
      'key',
      'token',
      'jwt',
      'auth',
      'admin',
      '123456',
      'abcdef',
      'qwerty',
      'default',
      'test',
      'dev',
      'development',
      'production',
      'change',
      'your',
      'super',
      'secure',
      'private'
    ];

    const lowerSecret = secret.toLowerCase();
    for (const pattern of weakPatterns) {
      if (lowerSecret.includes(pattern)) {
        console.error('❌ JWT secret contains weak pattern:', pattern);
        throw new Error(`JWT secret contains weak pattern: "${pattern}". Use a strong, random secret.`);
      }
    }

    // Check for entropy (should have mixed character types)
    const hasUppercase = /[A-Z]/.test(secret);
    const hasLowercase = /[a-z]/.test(secret);
    const hasNumbers = /[0-9]/.test(secret);
    const hasSpecialChars = /[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?]/.test(secret);


    // In production, require high entropy
    // Allow pure hex strings (64+ chars) as they have sufficient entropy
    const isHexString = /^[a-fA-F0-9]+$/.test(secret) && secret.length >= 64;

    if (this.isProduction()) {
      if (!isHexString && (!hasUppercase || !hasLowercase || !hasNumbers || !hasSpecialChars)) {
        console.error('❌ Production entropy check failed');
        throw new Error('JWT secret in production must contain uppercase, lowercase, numbers, and special characters (or be a 64+ character hex string)');
      }
    }

    // Check for repeated patterns
    if (/(.+)\1{2,}/.test(secret)) {
      console.error('❌ JWT secret contains repeated patterns');
      throw new Error('JWT secret contains repeated patterns. Use a truly random secret.');
    }

    // Check for sequential patterns
    if (/(abc|bcd|cde|def|efg|fgh|ghi|hij|ijk|jkl|klm|lmn|mno|nop|opq|pqr|qrs|rst|stu|tuv|uvw|vwx|wxy|xyz|123|234|345|456|567|678|789|012)/i.test(secret)) {
      console.error('❌ JWT secret contains sequential patterns');
      throw new Error('JWT secret contains sequential patterns. Use a truly random secret.');
    }

    return secret;
  }

  /**
   * Get database URI
   */
  getMongoUri() {
    const mongoUri = process.env.MONGODB_URI;
    if (!mongoUri) {
      console.warn('⚠️  MONGODB_URI not set - database features will be disabled');
      console.warn('💡 Set MONGODB_URI environment variable for database functionality');
      return null;
    }
    return mongoUri;
  }

  /**
   * Get Redis URL (optional)
   */
  getRedisUrl() {
    return process.env.REDIS_URL;
  }

  /**
   * Get Solana RPC URL (optional)
   */
  getSolanaRpcUrl() {
    return process.env.SOLANA_RPC_URL || 'https://api.devnet.solana.com';
  }

  /**
   * Get IPFS Gateway (optional)
   */
  getIpfsGateway() {
    return process.env.IPFS_GATEWAY || 'https://ipfs.io/ipfs/';
  }

  /**
   * Get Platform Treasury Private Key (optional)
   */
  getPlatformTreasuryPrivateKey() {
    return process.env.PLATFORM_TREASURY_PRIVATE_KEY;
  }

  /**
   * Get Referral Treasury Private Key (optional)
   * Uses dedicated var if present; falls back to platform treasury for backward compatibility
   */
  getReferralTreasuryPrivateKey() {
    return process.env.REFERRAL_TREASURY_PRIVATE_KEY || process.env.PLATFORM_TREASURY_PRIVATE_KEY;
  }

  /**
   * Get port
   */
  getPort() {
    return parseInt(process.env.PORT) || 3000;
  }

  /**
   * Check if in production
   */
  isProduction() {
    return process.env.NODE_ENV === 'production';
  }

  /**
   * Check if in development
   */
  isDevelopment() {
    return process.env.NODE_ENV === 'development';
  }

  /**
   * Get all configuration as object
   */
  getAll() {
    return {
      mongoUri: this.getMongoUri(),
      jwtSecret: this.getJwtSecret(),
      redisUrl: this.getRedisUrl(),
      solanaRpcUrl: this.getSolanaRpcUrl(),
      ipfsGateway: this.getIpfsGateway(),
      platformTreasuryPrivateKey: this.getPlatformTreasuryPrivateKey(),
      referralTreasuryPrivateKey: this.getReferralTreasuryPrivateKey(),
      port: this.getPort(),
      isProduction: this.isProduction(),
      isDevelopment: this.isDevelopment(),
      nodeEnv: process.env.NODE_ENV || 'development'
    };
  }
}

// Create and export singleton instance
const envConfig = new EnvironmentConfig();

export default envConfig;

// Export individual getters for convenience (bound to maintain context)
export const getJwtSecret = envConfig.getJwtSecret.bind(envConfig);
export const getMongoUri = envConfig.getMongoUri.bind(envConfig);
export const getRedisUrl = envConfig.getRedisUrl.bind(envConfig);
export const getSolanaRpcUrl = envConfig.getSolanaRpcUrl.bind(envConfig);
export const getIpfsGateway = envConfig.getIpfsGateway.bind(envConfig);
export const getPlatformTreasuryPrivateKey = envConfig.getPlatformTreasuryPrivateKey.bind(envConfig);
export const getPort = envConfig.getPort.bind(envConfig);
export const isProduction = envConfig.isProduction.bind(envConfig);
export const isDevelopment = envConfig.isDevelopment.bind(envConfig);
export const getAll = envConfig.getAll.bind(envConfig);
