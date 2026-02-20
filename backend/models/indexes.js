import mongoose from 'mongoose';

// Token indexes - OPTIMIZED FOR ACTUAL QUERY PATTERNS
export const createTokenIndexes = async () => {
  const Token = mongoose.model('Token');
  
  // === SINGLE FIELD INDEXES (Keep only essential ones) ===
  await Token.collection.createIndex({ contractAddress: 1 });
  await Token.collection.createIndex({ creatorWallet: 1 });
  await Token.collection.createIndex({ owner: 1 }); // For getTokensByCreator queries
  await Token.collection.createIndex({ symbol: 1 }); // Non-unique - allow duplicate symbols
  
  // === COMPOUND INDEXES OPTIMIZED FOR ACTUAL QUERIES ===
  
  // 1. Trending tokens (most frequent query pattern)
  // Query: Token.find({}).sort({ volumeTotal: -1, createdAt: -1 }).limit(10)
  await Token.collection.createIndex({ 
    volumeTotal: -1, 
    createdAt: -1 
  });
  
  // 2. Creator dashboard queries
  // Query: Token.find({ creatorWallet }).sort({ createdAt: -1 })
  await Token.collection.createIndex({ 
    creatorWallet: 1, 
    createdAt: -1 
  });
  
  // 3. Admin dashboard - recent tokens
  // Query: Token.find().populate('owner').limit(100)
  await Token.collection.createIndex({ 
    createdAt: -1 
  });
  
  // 4. Graduation eligibility (critical for graduation service)
  // Query: Token.find({ status: 'active', graduated: false, marketCap: { $gte: 65000 } })
  await Token.collection.createIndex({ 
    status: 1, 
    graduated: 1, 
    marketCap: -1 
  });
  
  // 5. Graduation state management
  // Query: Token.find({ graduationTriggered: true, graduated: false })
  await Token.collection.createIndex({ 
    graduationTriggered: 1, 
    graduated: 1 
  });
  
  // 6. Wallet scanner - Solana tokens only
  // Query: Token.find({ chain: 'solana' }, 'contractAddress owner').lean()
  await Token.collection.createIndex({ 
    chain: 1, 
    contractAddress: 1 
  });
  
  // 7. Token discovery and filtering
  // Query: Token.find({ status: 'active', graduated: false })
  await Token.collection.createIndex({ 
    status: 1, 
    graduated: 1
  });
  
  // 8. Advanced analytics - contract address lookup
  // Query: Token.findOne({ contractAddress: tokenAddress })
  await Token.collection.createIndex({ 
    contractAddress: 1, 
    _id: 1 
  });
  
  // 9. Status-based queries (missing from original error)
  // Query: Token.find({ status: 'active' }), Token.find({ status: 'draft' })
  await Token.collection.createIndex({ 
    status: 1 
  });
  
  // 10. Current SOL invested analytics (missing from original error)
  // Query: Token.find().sort({ currentSolInvested: -1 }), analytics queries
  await Token.collection.createIndex({ 
    currentSolInvested: -1 
  });
  
  // 11. Compound index for status + currentSolInvested
  // Query: Token.find({ status: 'active' }).sort({ currentSolInvested: -1 })
  await Token.collection.createIndex({ 
    status: 1, 
    currentSolInvested: -1 
  });
  
  // 12. Compound index for creator + status + currentSolInvested
  // Query: Token.find({ creatorWallet, status: 'active' }).sort({ currentSolInvested: -1 })
  await Token.collection.createIndex({ 
    creatorWallet: 1, 
    status: 1, 
    currentSolInvested: -1 
  });
  
  // 13. Compound index for status + createdAt (common filtering pattern)
  // Query: Token.find({ status: 'active' }).sort({ createdAt: -1 })
  await Token.collection.createIndex({ 
    status: 1, 
    createdAt: -1 
  });
  
  // 14. Compound index for creator + status + createdAt
  // Query: Token.find({ creatorWallet, status: 'active' }).sort({ createdAt: -1 })
  await Token.collection.createIndex({ 
    creatorWallet: 1, 
    status: 1, 
    createdAt: -1 
  });
  
  // === REMOVED REDUNDANT INDEXES ===
  // Removed: { graduated: 1, trustScore: -1, volumeTotal: -1 } - covered by trending index
  // Removed: { status: 1, createdAt: -1 } - covered by admin dashboard index
  // Removed: { creatorWallet: 1, graduated: 1 } - covered by creator dashboard index
  // Removed: { _id: 1, creatorWallet: 1 } - redundant with _id being primary key
  // Removed: { volumeTotal: -1, graduated: 1, status: 1 } - covered by trending index
  // Removed: { marketCap: -1, graduated: 1, status: 1 } - covered by graduation eligibility
  // Removed: { status: 1, graduated: 1, volumeTotal: -1, updatedAt: -1 } - too specific
  // Removed: { status: 1, trustScore: -1, volumeTotal: -1, createdAt: -1 } - covered by trending
  
  // === TEXT SEARCH INDEX (Keep for search functionality) ===
  await Token.collection.createIndex({ 
    name: 'text', 
    symbol: 'text', 
    description: 'text' 
  });
  
};

// User indexes - OPTIMIZED
// FIXED: Resolved duplicate key error by using correct 'wallet' field instead of non-existent 'address' field
export const createUserIndexes = async () => {
  const User = mongoose.model('User');
  
  // Essential single field indexes - FIXED: wallet field exists, address doesn't
  await User.collection.createIndex({ wallet: 1 }, { unique: true }); // Primary wallet field
  await User.collection.createIndex({ referralCode: 1 }, { unique: true, sparse: true }); // Referral code
  await User.collection.createIndex({ username: 1 }, { unique: true, sparse: true }); // Username
  // REMOVED: custodialWalletAddress index - no longer needed
  
  // Compound indexes for common queries
  await User.collection.createIndex({ 
    joinedAt: -1, 
    totalRewards: -1 
  });
  
  // Admin dashboard queries
  await User.collection.createIndex({ 
    joinedAt: -1 
  });
  
};

// Trade event indexes - OPTIMIZED FOR ACTUAL QUERIES
export const createTradeEventIndexes = async () => {
  const TradeEvent = mongoose.model('TradeEvent');
  
  // === SINGLE FIELD INDEXES ===
  await TradeEvent.collection.createIndex({ buyerWallet: 1 });
  await TradeEvent.collection.createIndex({ tokenId: 1 });
  await TradeEvent.collection.createIndex({ timestamp: -1 });
  
  // === COMPOUND INDEXES FOR ACTUAL QUERY PATTERNS ===
  
  // 1. Token trading history (most frequent)
  // Query: TradeEvent.find({ tokenId }).sort({ timestamp: 1 })
  await TradeEvent.collection.createIndex({ 
    tokenId: 1, 
    timestamp: 1 
  });
  
  // 2. User trading history
  // Query: TradeEvent.find({ buyerWallet }).sort({ timestamp: -1 }).limit(10)
  await TradeEvent.collection.createIndex({ 
    buyerWallet: 1, 
    timestamp: -1 
  });
  
  // 3. Creator dashboard analytics
  // Query: TradeEvent.find({ tokenId: { $in: tokenIds } })
  await TradeEvent.collection.createIndex({ 
    tokenId: 1, 
    usdValue: -1 
  });
  
  // 4. Recent trades for real-time updates
  // Query: TradeEvent.find().sort({ timestamp: -1 })
  await TradeEvent.collection.createIndex({ 
    timestamp: -1, 
    tokenId: 1 
  });
  
  // === REMOVED REDUNDANT INDEXES ===
  // Removed: { buyerWallet: 1, timestamp: -1, usdValue: -1 } - covered by user trading history
  // Removed: { timestamp: -1, usdValue: -1, tokenId: 1 } - covered by recent trades
  // Removed: { timestamp: -1, tokenId: 1, buyerWallet: 1 } - covered by recent trades
  
};

// Rating indexes - ADDED FOR PERFORMANCE
export const createRatingIndexes = async () => {
  const Rating = mongoose.model('Rating');
  
  try {
    // Essential indexes for rating queries
    // Note: tokenAddress index already exists with unique: true in schema
    await Rating.collection.createIndex({ lastUpdated: -1 });
    
    // Admin dashboard queries
    await Rating.collection.createIndex({ 
      lastUpdated: -1
    });
    
  } catch (error) {
    if (error.code === 86) { // IndexKeySpecsConflict
    } else {
      console.error('❌ Error creating Rating indexes:', error.message);
    }
  }
};

// Flag indexes - ADDED FOR PERFORMANCE
export const createFlagIndexes = async () => {
  const Flag = mongoose.model('Flag');
  
  // Essential indexes for flag queries
  await Flag.collection.createIndex({ tokenId: 1 });
  await Flag.collection.createIndex({ reporterWallet: 1 });
  await Flag.collection.createIndex({ status: 1 });
  await Flag.collection.createIndex({ createdAt: -1 });
  
  // Admin dashboard queries
  await Flag.collection.createIndex({ 
    status: 1, 
    createdAt: -1 
  });
  
};



// Initialize all indexes
export const initializeIndexes = async () => {
  try {
    
    await createTokenIndexes();
    await createUserIndexes();
    await createTradeEventIndexes();
    await createRatingIndexes();
    await createFlagIndexes();

    
    
  } catch (error) {
    if (error.code === 86) { // IndexKeySpecsConflict
    } else {
      console.error('❌ Error creating indexes:', error);
      // Don't throw error - allow server to continue running
    }
  }
};

// Alias for backward compatibility
export const createDatabaseIndexes = initializeIndexes; 