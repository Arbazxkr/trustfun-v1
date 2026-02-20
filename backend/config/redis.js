import Redis from 'ioredis';
import logger from '../utils/logger.js';

// Redis configuration
const redisConfig = {
  host: process.env.REDIS_HOST || 'localhost',
  port: process.env.REDIS_PORT || 6379,
  password: process.env.REDIS_PASSWORD,
  db: process.env.REDIS_DB || 0,
  retryDelayOnFailover: 100,
  maxRetriesPerRequest: 3,
  lazyConnect: true,
  showFriendlyErrorStack: process.env.NODE_ENV !== 'production'
};

// Create Redis client
let redis;

// Check if Redis is configured
const isRedisConfigured = (process.env.REDIS_HOST && process.env.REDIS_HOST !== 'localhost') || process.env.REDIS_URL;

if (isRedisConfigured) {
  try {
    // Use REDIS_URL if available, otherwise use individual config
    if (process.env.REDIS_URL) {
      redis = new Redis(process.env.REDIS_URL, {
        retryDelayOnFailover: 100,
        maxRetriesPerRequest: 3,
        lazyConnect: true,
        showFriendlyErrorStack: process.env.NODE_ENV !== 'production'
      });
      logger.info('🔗 Using Redis URL configuration');
    } else {
    redis = new Redis(redisConfig);
      logger.info('🔗 Using Redis host configuration');
    }
    
    redis.on('connect', () => {
      logger.info('✅ Redis connected successfully');
    });
    
    redis.on('error', (error) => {
      logger.error('❌ Redis connection error:', error);
    });
    
    redis.on('close', () => {
      logger.warn('⚠️ Redis connection closed');
    });
    
    redis.on('reconnecting', () => {
      logger.info('🔄 Redis reconnecting...');
    });
    
  } catch (error) {
    logger.error('❌ Failed to create Redis client:', error);
    createMockRedis();
  }
} else {
  // No Redis configured, use mock client
  createMockRedis();
}

function createMockRedis() {
  // Create a mock Redis client for development/testing
  redis = {
    get: async () => null,
    set: async () => 'OK',
    setex: async () => 'OK',
    del: async () => 1,
    exists: async () => 0,
    expire: async () => 1,
    lpush: async () => 1,
    lrange: async () => [],
    ltrim: async () => 'OK',
    hset: async () => 1,
    hget: async () => null,
    hgetall: async () => ({}),
    hdel: async () => 1,
    keys: async () => [],
    flushdb: async () => 'OK',
    quit: async () => 'OK'
  };
  
  logger.info('ℹ️ Using mock Redis client (no persistence) - Redis not configured');
}

export { redis };
export default redis; 