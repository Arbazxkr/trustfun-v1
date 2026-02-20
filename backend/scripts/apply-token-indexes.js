#!/usr/bin/env node

/**
 * Apply Token Indexes Script
 * Creates comprehensive indexes for the Token model to improve query performance
 */

import mongoose from 'mongoose';
import Token from '../models/Token.js';

// Configuration
const CONFIG = {
  MONGODB_URI: process.env.MONGODB_URI || 'mongodb://localhost:27017/trustfun',
  INDEX_BATCH_SIZE: 5, // Number of indexes to create in parallel
  BACKGROUND_INDEXES: true, // Create indexes in background to avoid blocking
  VERBOSE: true
};

/**
 * Define all indexes to be created
 */
const INDEXES_TO_CREATE = [
  // Basic single-field indexes
  { key: { address: 1 }, name: 'address_1' },
  { key: { status: 1 }, name: 'status_1' },
  { key: { creatorWallet: 1 }, name: 'creatorWallet_1' },
  { key: { owner: 1 }, name: 'owner_1' },
  { key: { chain: 1 }, name: 'chain_1' },
  { key: { graduated: 1 }, name: 'graduated_1' },

  { key: { hidden: 1 }, name: 'hidden_1' },
  { key: { locked: 1 }, name: 'locked_1' },
  { key: { tradingPaused: 1 }, name: 'tradingPaused_1' },

  // Compound indexes for common query patterns
  { key: { creatorWallet: 1, status: 1 }, name: 'creatorWallet_1_status_1' },
  { key: { creatorWallet: 1, createdAt: -1 }, name: 'creatorWallet_1_createdAt_-1' },
  { key: { creatorWallet: 1, graduated: 1 }, name: 'creatorWallet_1_graduated_1' },

  
  // Status and time-based queries
  { key: { status: 1, createdAt: -1 }, name: 'status_1_createdAt_-1' },
  { key: { status: 1, updatedAt: -1 }, name: 'status_1_updatedAt_-1' },
  { key: { graduated: 1, createdAt: -1 }, name: 'graduated_1_createdAt_-1' },

  
  // Performance and analytics queries
  { key: { currentSolInvested: -1, status: 1 }, name: 'currentSolInvested_-1_status_1' },
  { key: { volumeTotal: -1, status: 1 }, name: 'volumeTotal_-1_status_1' },
  { key: { marketCap: -1, status: 1 }, name: 'marketCap_-1_status_1' },
  { key: { currentPrice: -1, status: 1 }, name: 'currentPrice_-1_status_1' },
  { key: { totalHolders: -1, status: 1 }, name: 'totalHolders_-1_status_1' },
  
  // Time-based queries
  { key: { createdAt: -1, status: 1 }, name: 'createdAt_-1_status_1' },
  { key: { updatedAt: -1, status: 1 }, name: 'updatedAt_-1_status_1' },
  { key: { lastTrade: -1, status: 1 }, name: 'lastTrade_-1_status_1' },
  { key: { lastPriceUpdate: -1, status: 1 }, name: 'lastPriceUpdate_-1_status_1' },
  
  // Chain and status queries
  { key: { chain: 1, status: 1 }, name: 'chain_1_status_1' },
  { key: { chain: 1, createdAt: -1 }, name: 'chain_1_createdAt_-1' },
  
  // Owner and status queries
  { key: { owner: 1, status: 1 }, name: 'owner_1_status_1' },
  { key: { owner: 1, createdAt: -1 }, name: 'owner_1_createdAt_-1' },
  
  // Complex analytics queries
  { key: { creatorWallet: 1, status: 1, currentSolInvested: -1 }, name: 'creatorWallet_1_status_1_currentSolInvested_-1' },
  { key: { creatorWallet: 1, status: 1, createdAt: -1 }, name: 'creatorWallet_1_status_1_createdAt_-1' },
  { key: { status: 1, graduated: 1, createdAt: -1 }, name: 'status_1_graduated_1_createdAt_-1' },

  
  // Social and community queries
  { key: { twitterFollowers: -1, status: 1 }, name: 'twitterFollowers_-1_status_1' },
  { key: { telegramMembers: -1, status: 1 }, name: 'telegramMembers_-1_status_1' },
  { key: { discordMembers: -1, status: 1 }, name: 'discordMembers_-1_status_1' },
  
  // Risk and security queries
  { key: { audit: 1, status: 1 }, name: 'audit_1_status_1' },
  { key: { liquidityLocked: 1, status: 1 }, name: 'liquidityLocked_1_status_1' },
  
  // Supply and tokenomics queries
  { key: { totalSupply: -1, status: 1 }, name: 'totalSupply_-1_status_1' },
  { key: { bondingCurveTokensRemaining: -1, status: 1 }, name: 'bondingCurveTokensRemaining_-1_status_1' },
      { key: { raydiumTokensReserved: -1, status: 1 }, name: 'raydiumTokensReserved_-1_status_1' },
  
  // Volume and trading queries
  { key: { volume24h: -1, status: 1 }, name: 'volume24h_-1_status_1' },
  { key: { priceChange24h: -1, status: 1 }, name: 'priceChange24h_-1_status_1' },
  { key: { volumeTotal: -1, currentSolInvested: -1 }, name: 'volumeTotal_-1_currentSolInvested_-1' },
  
  // Analytics and monitoring queries

  { key: { insider: -1, status: 1 }, name: 'insider_-1_status_1' },
  { key: { bundle: -1, status: 1 }, name: 'bundle_-1_status_1' },
  { key: { top10: -1, status: 1 }, name: 'top10_-1_status_1' },
  
  // Emergency and admin queries
  { key: { tradingPaused: 1, status: 1 }, name: 'tradingPaused_1_status_1' },
  { key: { hidden: 1, status: 1 }, name: 'hidden_1_status_1' },
  { key: { locked: 1, status: 1 }, name: 'locked_1_status_1' },
  
  // Graduation and lifecycle queries
  { key: { graduated: 1, graduationTriggered: 1 }, name: 'graduated_1_graduationTriggered_1' },
  { key: { graduated: 1, tradingPaused: 1 }, name: 'graduated_1_tradingPaused_1' },
  { key: { status: 1, graduated: 1, tradingPaused: 1 }, name: 'status_1_graduated_1_tradingPaused_1' },
  
  // Advanced compound queries for complex analytics
  { key: { creatorWallet: 1, status: 1, graduated: 1, createdAt: -1 }, name: 'creatorWallet_1_status_1_graduated_1_createdAt_-1' },
  { key: { status: 1, currentSolInvested: -1, volumeTotal: -1 }, name: 'status_1_currentSolInvested_-1_volumeTotal_-1' },
  { key: { chain: 1, status: 1, createdAt: -1 }, name: 'chain_1_status_1_createdAt_-1' },
  { key: { owner: 1, status: 1, graduated: 1 }, name: 'owner_1_status_1_graduated_1' },
  
  // Text search index
  { key: { name: 'text', symbol: 'text' }, name: 'name_text_symbol_text' },
  
  // Partial indexes for performance
  { 
    key: { creatorWallet: 1, currentSolInvested: -1 }, 
    name: 'creatorWallet_1_currentSolInvested_-1_partial',
    partialFilterExpression: { status: { $in: ['launched', 'graduated'] } }
  },
  { 
    key: { status: 1, volumeTotal: -1 }, 
    name: 'status_1_volumeTotal_-1_partial',
    partialFilterExpression: { status: { $in: ['launched', 'graduated'] } }
  },
  
  // Sparse indexes for optional fields
  { key: { contractAddress: 1 }, name: 'contractAddress_1_sparse', sparse: true },
  { key: { placeholderTokenAddress: 1 }, name: 'placeholderTokenAddress_1_sparse', sparse: true },
  { key: { liquidityLockExpires: 1 }, name: 'liquidityLockExpires_1_sparse', sparse: true },
  
  // Background indexes for non-critical operations
  { key: { 'socials.x': 1 }, name: 'socials.x_1_background', background: true },
  { key: { 'socials.telegram': 1 }, name: 'socials.telegram_1_background', background: true },
  { key: { 'socials.xCreatedAt': 1 }, name: 'socials.xCreatedAt_1_background', background: true },
  { key: { 'socials.telegramCreatedAt': 1 }, name: 'socials.telegramCreatedAt_1_background', background: true }
];

/**
 * Get existing indexes
 */
async function getExistingIndexes() {
  try {
    const indexes = await Token.collection.getIndexes();
    return Object.keys(indexes).filter(name => name !== '_id_');
  } catch (error) {
    console.error('❌ Error getting existing indexes:', error);
    return [];
  }
}

/**
 * Create a single index
 */
async function createIndex(indexSpec) {
  try {
    const options = {
      background: CONFIG.BACKGROUND_INDEXES,
      ...indexSpec
    };
    
    // Remove name from options as it's passed separately
    const { /* name, */ ...indexOptions } = options; // Removed unused name variable
    
    await Token.collection.createIndex(indexSpec.key, {
      name: indexSpec.name,
      ...indexOptions
    });
    
    if (CONFIG.VERBOSE) {
    }
    
    return { success: true, name: indexSpec.name };
    
  } catch (error) {
    if (error.code === 85) { // Index already exists
      if (CONFIG.VERBOSE) {
      }
      return { success: true, name: indexSpec.name, alreadyExists: true };
    } else {
      console.error(`❌ Error creating index ${indexSpec.name}:`, error.message);
      return { success: false, name: indexSpec.name, error: error.message };
    }
  }
}

/**
 * Create indexes in batches
 */
async function createIndexesInBatches() {
  const existingIndexes = await getExistingIndexes();
  
  const results = {
    created: 0,
    alreadyExists: 0,
    failed: 0,
    errors: []
  };
  
  // Process indexes in batches
  for (let i = 0; i < INDEXES_TO_CREATE.length; i += CONFIG.INDEX_BATCH_SIZE) {
    const batch = INDEXES_TO_CREATE.slice(i, i + CONFIG.INDEX_BATCH_SIZE);
    
    
    const batchPromises = batch.map(createIndex);
    const batchResults = await Promise.allSettled(batchPromises);
    
    batchResults.forEach((result, index) => {
      if (result.status === 'fulfilled') {
        const { success, alreadyExists, error } = result.value;
        if (success) {
          if (alreadyExists) {
            results.alreadyExists++;
          } else {
            results.created++;
          }
        } else {
          results.failed++;
          results.errors.push({ name: batch[index].name, error });
        }
      } else {
        results.failed++;
        results.errors.push({ name: batch[index].name, error: result.reason });
      }
    });
    
    // Small delay between batches to avoid overwhelming the database
    if (i + CONFIG.INDEX_BATCH_SIZE < INDEXES_TO_CREATE.length) {
      await new Promise(resolve => setTimeout(resolve, 1000));
    }
  }
  
  return results;
}

/**
 * Validate indexes were created correctly
 */
async function validateIndexes() {
  try {
    const indexes = await Token.collection.getIndexes();
    const indexNames = Object.keys(indexes).filter(name => name !== '_id_');
    
    
    // Check for critical indexes
    const criticalIndexes = [
      'creatorWallet_1',
      'status_1',
      'creatorWallet_1_status_1',
      'status_1_createdAt_-1',
      'currentSolInvested_-1_status_1'
    ];
    
    const missingCritical = criticalIndexes.filter(name => !indexNames.includes(name));
    
    if (missingCritical.length > 0) {
      return false;
    } else {
    }
    
    // Show index details
    if (CONFIG.VERBOSE) {
      indexNames.forEach(name => {
        const index = indexes[name];
      });
    }
    
    return true;
    
  } catch (error) {
    console.error('❌ Error validating indexes:', error);
    return false;
  }
}

/**
 * Get index statistics
 */
async function getIndexStats() {
  try {
    const stats = await Token.collection.stats();
    
    
    return stats;
    
  } catch (error) {
    console.error('❌ Error getting collection stats:', error);
    return null;
  }
}

/**
 * Main execution function
 */
async function main() {
  
  try {
    // Connect to MongoDB
    await mongoose.connect(CONFIG.MONGODB_URI);
    
    // Get initial stats
    const initialStats = await getIndexStats();
    
    // Create indexes
    const results = await createIndexesInBatches();
    
    // Show results
    
    if (results.errors.length > 0) {
      results.errors.forEach(error => {
      });
    }
    
    // Validate indexes
    const validationPassed = await validateIndexes();
    
    // Get final stats
    const finalStats = await getIndexStats();
    
    if (finalStats && initialStats) {
    }
    
    if (validationPassed) {
    } else {
    }
    
  } catch (error) {
    console.error('❌ Script failed:', error);
    process.exit(1);
  } finally {
    await mongoose.connection.close();
  }
}

// Run the script
main(); 