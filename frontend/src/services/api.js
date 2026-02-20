// Legacy API Service - Now uses the new API abstraction layer
// This file maintains backward compatibility while using the new architecture

import apiClient from './apiClient.js';
import {
  TokenService,
  UserService,
  CreatorService,
  ReferralService,

  AnalyticsService,

  UtilityService
} from './apiService.js';

// Export the legacy API object for backward compatibility
const api = {
  // Token methods
  getTokens: TokenService.getTokens,
  getToken: TokenService.getToken,
  getTokenWithFullMetadata: TokenService.getTokenWithFullMetadata,
  launchToken: TokenService.launchToken,
  buyToken: TokenService.buyToken,
  sellToken: TokenService.sellToken,
  getTokenAnalytics: TokenService.getTokenAnalytics,
  getTokenAnalyticsCounts: TokenService.getTokenAnalyticsCounts,
  getTokenHolders: TokenService.getTokenHolders,
  getTokensByCreator: TokenService.getTokensByCreator,
  getOHLCV: TokenService.getOHLCV,


  getTokenPrice: TokenService.getTokenPrice,
  getTokenStatus: TokenService.getTokenStatus,

  // User methods
  // User methods
  connectWallet: UserService.connectWallet,
  getUser: UserService.getUser,
  updateUser: UserService.updateUser,
  getUsername: UserService.getUsername,
  setUsername: UserService.setUsername,
  getEarnings: UserService.getEarnings,
  getEarningsHistory: UserService.getEarningsHistory,
  getUserTokenTrades: UserService.getUserTokenTrades,
  getWalletScore: UserService.getWalletScore,
  getWalletRelationships: UserService.getWalletRelationships,
  setAvatar: UserService.setAvatar,
  addReferrer: UserService.addReferrer,

  // Creator methods
  getCreatorStats: CreatorService.getCreatorStats,
  getCreatorDashboard: CreatorService.getCreatorDashboard,
  getTokenAnalytics: CreatorService.getTokenAnalytics,
  updateTokenSettings: CreatorService.updateTokenSettings,

  // Referral methods
  getSuccessfulReferrals: ReferralService.getSuccessfulReferrals,
  getFailedReferrals: ReferralService.getFailedReferrals,
  getReferralAnalytics: ReferralService.getReferralAnalytics,
  getLeaderboard: ReferralService.getLeaderboard,

  // Trust methods






  // Analytics methods





  // Utility methods
  sendEmail: UtilityService.sendEmail,
  sendPush: UtilityService.sendPush,
  getFAQs: UtilityService.getFAQs,
  setupMonitoring: UtilityService.setupMonitoring,
  getMonitoringStatus: UtilityService.getMonitoringStatus
};

export default api;

// Legacy compatibility exports for existing code
export const getHistoricalPatterns = async (address, timeframe = '30d') => {
  return await AnalyticsService.getHistoricalPatterns(address, timeframe);
};

export const getSecurityAudit = async (address) => {
  return await AnalyticsService.getSecurityAudit(address);
};

export const setupMonitoring = async (address, alerts = {}, webhooks = []) => {
  return await UtilityService.setupMonitoring(address, alerts, webhooks);
};

export const getMonitoringStatus = async (address) => {
  return await UtilityService.getMonitoringStatus(address);
};

// Additional exports for components that need them
export const getTokens = TokenService.getTokens;
export const getToken = TokenService.getToken;
export const getTokenWithFullMetadata = TokenService.getTokenWithFullMetadata;
export const getOHLCV = TokenService.getOHLCV;

export const getFAQs = UtilityService.getFAQs;
export const getTokenAnalyticsCounts = TokenService.getTokenAnalyticsCounts;
export const getTokenHolders = TokenService.getTokenHolders;
export const getTokensByCreator = TokenService.getTokensByCreator;

// Trading exports
export const buyToken = TokenService.buyToken;
export const sellToken = TokenService.sellToken;

// Additional missing exports from build errors

export const getLeaderboard = UserService.getLeaderboard || (() => Promise.resolve({ leaderboard: [] }));

// Fetch aggregated trade page data (token + analytics + pulse)
export const getTradePageData = async (address) => {
  try {
    const response = await apiClient.get(`/tokens/trade-page-data/${address}`);
    return response.data;
  } catch (error) {
    throw error;
  }
};

// Token status monitoring
export const getTokenStatus = TokenService.getTokenStatus;
