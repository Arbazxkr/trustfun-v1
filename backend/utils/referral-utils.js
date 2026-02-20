import referralService from '../services/referral-service.js';
import logger from './logger.js';

/**
 * Utility functions for referral system
 * Note: Referral mapping is handled by existing User model in token-routes.js
 */

/**
 * Get referrer for a wallet
 * @param {string} wallet - Wallet address
 * @returns {Promise<string|null>} Referrer wallet or null
 */
export async function getReferrerForWallet(wallet) {
  try {
    return await referralService.getDirectReferrer(wallet);
  } catch (error) {
    logger.error('Error getting referrer for wallet:', error);
    return null;
  }
}

/**
 * Validate referral code format
 * @param {string} referralCode - Referral code to validate
 * @returns {boolean} Whether the code is valid
 */
export function validateReferralCode(referralCode) {
  if (!referralCode || typeof referralCode !== 'string') {
    return false;
  }

  // Basic validation - adjust based on your referral code format
  if (referralCode.length < 3 || referralCode.length > 50) {
    return false;
  }

  // Check for valid characters (alphanumeric and some special chars)
  const validPattern = /^[a-zA-Z0-9_-]+$/;
  return validPattern.test(referralCode);
}

/**
 * Generate referral link
 * @param {string} referralCode - Referral code
 * @param {string} baseUrl - Base URL for the platform
 * @returns {string} Complete referral link
 */
export function generateReferralLink(referralCode, baseUrl = 'https://trustfun.xyz') {
  return `${baseUrl}?ref=${encodeURIComponent(referralCode)}`;
}

/**
 * Extract referral code from URL
 * @param {string} url - URL to extract referral code from
 * @returns {string|null} Referral code or null
 */
export function extractReferralCodeFromUrl(url) {
  try {
    const urlObj = new URL(url);
    return urlObj.searchParams.get('ref');
  } catch (error) {
    logger.error('Error extracting referral code from URL:', error);
    return null;
  }
}
