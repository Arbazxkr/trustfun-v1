import User from '../models/User.js';

/**
 * Simplified referral validation: Only enforce core rules.
 * - Self-referral not allowed
 * - User can only have 1 referrer (cannot be updated once set)
 */
export async function validateReferralChain(referrerWallet, newUserWallet) {
  // 1. Self-referral not allowed
  if (referrerWallet === newUserWallet) {
    return {
      isValid: false,
      reason: 'self_referral_not_allowed',
      message: 'Self-referral is not allowed'
    };
  }

  // 2. Check if user already has a referrer (cannot be updated)
  const existingUser = await User.findOne({ wallet: newUserWallet });
  if (existingUser && existingUser.referredBy) {
    return {
      isValid: false,
      reason: 'user_already_has_referrer',
      message: 'User already has a referrer and cannot be updated'
    };
  }

  // All checks passed
  return {
    isValid: true,
    reason: null,
    message: 'Referral is valid'
  };
}

/**
 * Check if a wallet is already in a referral relationship
 * @param {string} wallet - The wallet to check
 * @returns {Object} - Referral status
 */
export async function checkReferralStatus(wallet) {
  const user = await User.findOne({ wallet });
  
  if (!user) {
    return {
      hasReferrer: false,
      isReferrer: false,
      referralCode: null,
      referredBy: null,
      canBeReferred: true,
      reason: 'user_not_found'
    };
  }

  const referralCount = await User.countDocuments({ referredBy: wallet });

  return {
    hasReferrer: !!user.referredBy,
    isReferrer: referralCount > 0,
    referralCode: user.referralCode,
    referredBy: user.referredBy,
    referralCount,
    canBeReferred: !user.referredBy, // Can only be referred if no existing referrer
    reason: user.referredBy ? 'already_has_referrer' : 'eligible_for_referral'
  };
}

/**
 * Check if a user is eligible to be claimed as a referral
 * @param {string} wallet - The wallet to check
 * @returns {boolean} - True if user can be referred
 */
export async function isUserEligibleForReferral(wallet) {
  try {
    const user = await User.findOne({ wallet });
    
    if (!user) {
      return true; // New user can be referred
    }
    
    // User can only be referred if they don't already have a referrer
    return !user.referredBy;
    
  } catch (error) {
    console.error('Error checking referral eligibility:', error);
    return false; // Default to not eligible if error
  }
}

/**
 * Get detailed reason why user cannot be referred
 * @param {string} wallet - The wallet to check
 * @returns {string} - Reason for ineligibility
 */
export async function getReferralEligibilityReason(wallet) {
  try {
    const user = await User.findOne({ wallet });
    
    if (!user) {
      return 'user_not_found';
    }
    
    if (user.referredBy) {
      return 'already_has_referrer';
    }
    
    return 'eligible_for_referral';
    
  } catch (error) {
    console.error('Error getting referral eligibility reason:', error);
    return 'error_checking_eligibility';
  }
} 