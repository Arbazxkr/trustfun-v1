/**
 * Cache Keys for the application
 * Defines consistent cache key patterns for different data types
 */
export const CacheKeys = {
  // User earnings cache keys
  USER_EARNINGS: (walletAddress) => `user:earnings:${walletAddress}`,
  
  // Referral cache keys
  REFERRAL_LIST: (userId) => `referral:list:${userId}`,
  REFERRAL_ANALYTICS: (userId) => `referral:analytics:${userId}`,
  
  // Token cache keys
  TOKEN_INFO: (tokenAddress) => `token:info:${tokenAddress}`,
  TOKEN_PRICE: (tokenAddress) => `token:price:${tokenAddress}`,
  
  // User cache keys
  USER_PROFILE: (walletAddress) => `user:profile:${walletAddress}`,
  USER_BALANCE: (walletAddress) => `user:balance:${walletAddress}`,
  
  // Market cache keys
  MARKET_STATS: () => `market:stats`,
  TRENDING_TOKENS: () => `market:trending`,
  
  // Analytics cache keys
  ANALYTICS_GLOBAL: () => `analytics:global`,
  ANALYTICS_TOKEN: (tokenAddress) => `analytics:token:${tokenAddress}`,
  
  // Price cache keys
  SOL_PRICE: () => `price:sol`,
  TOKEN_PRICES: () => `price:tokens`,
  
  // Pattern matching for cache invalidation
  PATTERNS: {
    USER: 'user:*',
    TOKEN: 'token:*',
    PRICE: 'price:*',
    ANALYTICS: 'analytics:*',
    REFERRAL: 'referral:*',
    MARKET: 'market:*'
  }
};

export default CacheKeys;
