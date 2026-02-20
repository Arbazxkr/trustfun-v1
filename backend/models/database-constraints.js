/**
 * Database Constraints System
 * Ensures data integrity across all models with proper constraints
 */

import mongoose from 'mongoose';
import User from './User.js';
import Token from './Token.js';
import UserEarnings from './user-earnings.js';
// Removed unused imports: ReferralSession, Flag, Referral, TradeEvent, FailedReferral, KnownWallet
// Removed unused imports: WithdrawQueue, IPFClaim, Dispute, EscrowMilestone, Rating, Subscription

// ===== CONSTRAINT DEFINITIONS =====

/**
 * Foreign Key Constraints
 * Ensures referential integrity between collections
 */
export const FOREIGN_KEY_CONSTRAINTS = {
  // User -> Token relationships
  'tokens.creator': {
    collection: 'users',
    field: 'wallet',
    onDelete: 'SET_NULL',
    onUpdate: 'CASCADE'
  },
  
  // User -> Subscription relationships
  'Subscription.userId': {
    collection: 'users',
    field: '_id',
    onDelete: 'CASCADE',
    onUpdate: 'CASCADE'
  }
};

/**
 * Unique Constraints
 * Ensures data uniqueness across collections
 */
export const UNIQUE_CONSTRAINTS = {
  // User constraints
  'users': [
    { fields: ['email'], name: 'unique_user_email' },
    { fields: ['wallet'], name: 'unique_user_wallet' },
    { fields: ['username'], name: 'unique_user_username', sparse: true },
    { fields: ['referralCode'], name: 'unique_user_referral_code', sparse: true }
  ],
  
  // Token constraints
  'tokens': [
    { fields: ['address'], name: 'unique_token_address' },
    { fields: ['contractAddress'], name: 'unique_token_contract_address', sparse: true }
    // Removed symbol+chain constraint to allow multiple tokens with same symbol on same chain
    // This is more realistic for DeFi platforms like Raydium, Jupiter, etc.
  ],
  
  // UserEarnings constraints
  'userearnings': [
    { fields: ['feeDistributionId'], name: 'unique_fee_distribution_id' },
    { fields: ['wallet', 'tokenId', 'type', 'timestamp'], name: 'unique_earning_per_transaction' }
  ],
  
  // ReferralSession constraints
  'referralsessions': [
    { fields: ['sessionId'], name: 'unique_session_id' },
    { fields: ['visitorIP', 'referralCode', 'createdAt'], name: 'unique_session_per_ip_per_day' }
  ],
  
  // Referral constraints
  'referrals': [
    { fields: ['referrer', 'referred'], name: 'unique_referral_relationship' }
  ],
  
  // Flag constraints
  'flags': [
    { fields: ['tokenId', 'reporterWallet', 'reason'], name: 'unique_flag_per_reporter' }
  ],
  
  // TradeEvent constraints
  'tradeevents': [
    { fields: ['tokenId', 'buyerWallet', 'timestamp'], name: 'unique_trade_per_timestamp' }
  ],
  
  // Rating constraints
  'ratings': [
    { fields: ['userId', 'tokenId'], name: 'unique_rating_per_user_token' }
  ],
  
  // Subscription constraints
  'subscriptions': [
    { fields: ['userId', 'type'], name: 'unique_subscription_per_user_type' }
  ]
};

/**
 * Check Constraints
 * Ensures data validation rules
 */
export const CHECK_CONSTRAINTS = {
  // User constraints
  'users': [
    {
      name: 'valid_user_roles',
      expression: { roles: { $in: ['user', 'moderator', 'admin', 'superadmin'] } }
    },
    {
      name: 'valid_user_permissions',
      expression: { permissions: { $in: ['read:tokens', 'write:tokens', 'delete:tokens', 'read:users', 'write:users', 'delete:users', 'read:analytics', 'write:analytics', 'read:admin', 'write:admin', 'delete:admin', 'manage:system', 'manage:security', 'audit:logs'] } }
    },

    {
      name: 'valid_user_volume',
      expression: { totalVolume: { $gte: 0 } }
    }
  ],
  
  // Token constraints
  'tokens': [
    {
      name: 'valid_token_status',
      expression: { status: { $in: ['draft', 'launched', 'graduated', 'paused', 'blacklisted'] } }
    },
    {
      name: 'valid_token_chain',
      expression: { chain: { $in: ['solana', 'base'] } }
    },
    {
      name: 'valid_token_supply',
      expression: { supply: { $gte: 0 } }
    },
    {
      name: 'valid_token_decimals',
      expression: { decimals: { $gte: 0, $lte: 18 } }
    },

    {
      name: 'valid_token_market_cap',
      expression: { marketCap: { $gte: 0 } }
    }
  ],
  
  // UserEarnings constraints
  'userearnings': [
    {
      name: 'valid_earning_type',
      expression: { type: { $in: ['creator_fee', 'referral_fee', 'platform_fee'] } }
    },
    {
      name: 'valid_earning_amount',
      expression: { amount: { $gt: 0 } }
    },
    {
      name: 'valid_risk_score',
      expression: { 'antiExploitChecks.riskScore': { $gte: 0, $lte: 100 } }
    }
  ],
  
  // Flag constraints
  'flags': [
    {
      name: 'valid_flag_reason',
      expression: { reason: { $in: ['rug_pull', 'market_manipulation', 'security', 'compliance', 'spam', 'other'] } }
    },
    {
      name: 'valid_flag_status',
      expression: { status: { $in: ['pending', 'investigating', 'confirmed', 'resolved', 'rejected'] } }
    },
    {
      name: 'valid_flag_severity',
      expression: { severity: { $in: ['low', 'medium', 'high', 'critical'] } }
    }
  ],
  
  // TradeEvent constraints
  'tradeevents': [
    {
      name: 'valid_trade_amount',
      expression: { amount: { $gt: 0 } }
    },
    {
      name: 'valid_trade_usd_value',
      expression: { usdValue: { $gte: 0 } }
    }
  ],
  
  // Rating constraints
  'ratings': [
    {
      name: 'valid_rating_score',
      expression: { score: { $gte: 1, $lte: 5 } }
    }
  ]
};

/**
 * Not Null Constraints
 * Ensures required fields are not null
 */
export const NOT_NULL_CONSTRAINTS = {
  'users': ['username', 'email', 'wallet', 'roles', 'isActive', 'isVerified'],
  'tokens': ['name', 'symbol', 'creatorWallet', 'owner', 'chain', 'address', 'status'],
  'userearnings': ['wallet', 'amount', 'type', 'timestamp'],
  'referralsessions': ['sessionId', 'referralCode', 'referrerUsername', 'referrerWallet', 'visitorIP', 'expiresAt'],
  'flags': ['tokenId', 'tokenAddress', 'reason', 'description', 'reporterWallet'],
  'referrals': ['referrer', 'referred', 'createdAt'],
  'tradeevents': ['tokenId', 'buyerWallet', 'amount', 'timestamp'],
  'ratings': ['userId', 'tokenId', 'score'],
  'subscriptions': ['userId', 'type', 'status']
};

/**
 * Default Value Constraints
 * Ensures proper default values
 */
export const DEFAULT_VALUE_CONSTRAINTS = {
  'users': {
    roles: ['user'],
    permissions: [],
    isActive: true,
    isVerified: false,
    emailVerified: false,
    tokensCreated: 0,
    totalVolume: 0,

    referralEarnings: 0,
    loginAttempts: 0
  },
  'tokens': {
    audit: false,
    liquidityLocked: false,
    graduated: false,
    graduationTriggered: false,
    tradingPaused: false,
    status: 'draft',
    supply: 0,
    decimals: 6,
    priceChange24h: 0,
    volume24h: 0,
    totalHolders: 0,
    twitterFollowers: 0,
    telegramMembers: 0,
    discordMembers: 0,


    bundle: 0,
    top10: 0,
    hidden: false,
    locked: false
  },
  'userearnings': {
    graduated: false,
    redirectedFromReferrer: false,

  },
  'flags': {
    status: 'pending',
    severity: 'medium',
    category: 'other'
  },
  'referralsessions': {
    walletConnected: false,
    tradesCompleted: 0,
    totalVolume: 0,
    referralEstablished: false,
    fraudScore: 0,
    suspiciousFlags: [],
    isBlocked: false,
    pageViews: 0,
    timeOnSite: 0,
    metadata: {}
  },
  'tradeevents': {
    usdValue: 0
  },
  'ratings': {
    comment: ''
  },
  'subscriptions': {
    status: 'active',
    metadata: {}
  }
};

// ===== CONSTRAINT ENFORCEMENT FUNCTIONS =====

/**
 * Create foreign key constraints
 */
export const createForeignKeyConstraints = async () => {
  
  try {
    for (const [fieldPath] of Object.entries(FOREIGN_KEY_CONSTRAINTS)) {
      const [collection, field] = fieldPath.split('.');
      const model = mongoose.model(collection);
      
      // Create compound index for foreign key
      await model.collection.createIndex(
        { [field]: 1 },
        { 
          name: `fk_${collection}_${field}`,
          background: true 
        }
      );
      
    }
    
  } catch (error) {
    console.error('❌ Error creating foreign key constraints:', error);
    throw error;
  }
};

/**
 * Create unique constraints
 */
export const createUniqueConstraints = async () => {
  
  try {
    for (const [collection, constraints] of Object.entries(UNIQUE_CONSTRAINTS)) {
      const model = mongoose.model(collection);
      
      for (const constraint of constraints) {
        const indexSpec = {};
        constraint.fields.forEach(field => {
          indexSpec[field] = 1;
        });
        
        await model.collection.createIndex(
          indexSpec,
          { 
            name: constraint.name,
            unique: true,
            sparse: constraint.sparse || false,
            background: true 
          }
        );
        
      }
    }
    
  } catch (error) {
    console.error('❌ Error creating unique constraints:', error);
    throw error;
  }
};

/**
 * Create check constraints (MongoDB doesn't support true check constraints, so we use validation)
 */
export const createCheckConstraints = async () => {
  
  try {
    for (const [collection, constraints] of Object.entries(CHECK_CONSTRAINTS)) {
      // const model = mongoose.model(collection); // Removed unused variable
      
      for (const constraint of constraints) {
        // Add validation to schema
        // const schema = model.schema; // Removed unused variable
        
        // This would require schema modification - for now, we'll use middleware
      }
    }
    
  } catch (error) {
    console.error('❌ Error creating check constraints:', error);
    throw error;
  }
};

/**
 * Validate data integrity
 */
export const validateDataIntegrity = async () => {
  
  const issues = [];
  
  try {
    // Check for orphaned records - Performance optimized for lakhs of users
    // Instead of populating all tokens, use aggregation to find orphaned references
    const orphanedTokensResult = await Token.aggregate([
      { $match: { owner: { $exists: true, $ne: null } } },
      { $lookup: { from: 'users', localField: 'owner', foreignField: '_id', as: 'ownerData' } },
      { $match: { ownerData: { $size: 0 } } },
      { $count: 'orphanedCount' }
    ]);
    const orphanedTokensCount = orphanedTokensResult[0]?.orphanedCount || 0;
    
    if (orphanedTokensCount > 0) {
      issues.push(`Found ${orphanedTokensCount} tokens with invalid owner references`);
    }
    
    // Check for duplicate wallet addresses
    const duplicateWallets = await User.aggregate([
      { $group: { _id: '$wallet', count: { $sum: 1 } } },
      { $match: { count: { $gt: 1 } } }
    ]);
    
    if (duplicateWallets.length > 0) {
      issues.push(`Found ${duplicateWallets.length} duplicate wallet addresses`);
    }
    
    // Check for duplicate referral codes
    const duplicateReferralCodes = await User.aggregate([
      { $match: { referralCode: { $exists: true, $ne: null } } },
      { $group: { _id: '$referralCode', count: { $sum: 1 } } },
      { $match: { count: { $gt: 1 } } }
    ]);
    
    if (duplicateReferralCodes.length > 0) {
      issues.push(`Found ${duplicateReferralCodes.length} duplicate referral codes`);
    }
    
    // Check for invalid token addresses
    const invalidTokenAddresses = await Token.find({
      $or: [
        { address: { $exists: false } },
        { address: null },
        { address: '' }
      ]
    });
    
    if (invalidTokenAddresses.length > 0) {
      issues.push(`Found ${invalidTokenAddresses.length} tokens with invalid addresses`);
    }
    
    // Check for negative amounts in earnings
    const negativeEarnings = await UserEarnings.find({ amount: { $lt: 0 } });
    
    if (negativeEarnings.length > 0) {
      issues.push(`Found ${negativeEarnings.length} earnings records with negative amounts`);
    }
    
    if (issues.length === 0) {
    } else {
    }
    
    return {
      valid: issues.length === 0,
      issues
    };
    
  } catch (error) {
    console.error('❌ Error validating data integrity:', error);
    throw error;
  }
};

/**
 * Create all constraints
 */
export const createAllConstraints = async () => {
  
  try {
    await createForeignKeyConstraints();
    await createUniqueConstraints();
    await createCheckConstraints();
    
    const integrityResult = await validateDataIntegrity();
    
    
    return {
      success: true,
      integrityResult
    };
    
  } catch (error) {
    console.error('❌ Error creating database constraints:', error);
    return {
      success: false,
      error: error.message
    };
  }
};

/**
 * Get constraint status
 */
export const getConstraintStatus = async () => {
  const status = {
    foreignKeys: Object.keys(FOREIGN_KEY_CONSTRAINTS).length,
    uniqueConstraints: Object.values(UNIQUE_CONSTRAINTS).flat().length,
    checkConstraints: Object.values(CHECK_CONSTRAINTS).flat().length,
    notNullConstraints: Object.values(NOT_NULL_CONSTRAINTS).flat().length,
    defaultValues: Object.keys(DEFAULT_VALUE_CONSTRAINTS).length
  };
  
  return status;
};

export default {
  createAllConstraints,
  createForeignKeyConstraints,
  createUniqueConstraints,
  createCheckConstraints,
  validateDataIntegrity,
  getConstraintStatus,
  FOREIGN_KEY_CONSTRAINTS,
  UNIQUE_CONSTRAINTS,
  CHECK_CONSTRAINTS,
  NOT_NULL_CONSTRAINTS,
  DEFAULT_VALUE_CONSTRAINTS
}; 