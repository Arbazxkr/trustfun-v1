import mongoose from "mongoose";

const TokenSchema = new mongoose.Schema({
  name: { type: String, required: true },
  symbol: { type: String, required: true },
  image: { 
    type: String,
    validate: {
      validator: function(v) {
        // Allow empty/null values
        if (!v) return true;
        
        // If it's a base64 data URL, check size limit (5MB)
        if (v.startsWith('data:image/')) {
          const maxSize = 5 * 1024 * 1024; // 5MB
          const estimatedSize = Math.ceil((v.length * 3) / 4);
          return estimatedSize <= maxSize;
        }
        
        // If it's a URL, validate format
        if (v.startsWith('http://') || v.startsWith('https://') || v.startsWith('ipfs://')) {
          return true;
        }
        
        return false;
      },
      message: 'Image must be a valid URL, IPFS hash, or base64 data URL under 5MB'
    }
  },

  description: { type: String },
  metadataUri: { type: String }, // IPFS metadata URI
  creatorWallet: { type: String, required: true },
  socials: {
    x: { type: String },
    telegram: { type: String },
    website: { type: String },
    xCreatedAt: { type: Date }, // For >6mo validation
    telegramCreatedAt: { type: Date },
  },
  owner: { type: String, required: false }, // Username of the connected wallet
  chain: { type: String, enum: ["solana", "base"], required: true },
  contractAddress: { type: String, required: false },
  nsfw: { type: Boolean, default: false },
  nsfwConfidence: { type: Number, required: false },
  nsfwLabels: { type: [String], required: false },
  audit: { type: Boolean, default: false },
  liquidityLocked: { type: Boolean, default: false },
  liquidityLockExpires: { type: Date },
  volumeHistory: [{
    timestamp: { type: Date, default: Date.now },
    volume: { type: Number, default: 0 }
  }],
  createdAt: { type: Date, default: Date.now },
  milestones: [{ type: mongoose.Schema.Types.ObjectId, ref: "EscrowMilestone" }],

  graduated: { type: Boolean, default: false },
  graduationTriggered: { type: Boolean, default: false }, // Lock graduation once conditions are met
  tradingPaused: { type: Boolean, default: false }, // Pause bonding curve trading after graduation

  // DEX Pool fields (for graduated tokens)
  dexPool: { type: String }, // TrustX DEX pool address
  dexToken0Vault: { type: String }, // Token 0 vault address in DEX pool
  dexToken1Vault: { type: String }, // Token 1 vault address in DEX pool (usually SOL)
  dexLpMint: { type: String }, // LP token mint address
  
  // Bonding curve fields (TrustFun AMM model)
  totalSupply: { type: Number, default: 1_000_000_000 }, // 1B tokens (display units)
  currentSupply: { type: Number, default: 800_000_000 }, // Tokens remaining in bonding curve (display units, same as bondingCurveTokensRemaining / 1_000_000)
  currentSolInvested: { type: Number, default: 0 }, // Current SOL invested in bonding curve
  volumeTotal: { type: Number, default: 0 }, // Total SOL volume traded
  currentPrice: { type: Number, default: 28 }, // Current token price in lamports (~0.000000028 SOL)
  marketCap: { type: Number, default: 0 },
  
  // trustfun STYLE: All tokens minted upfront - no separate recycling tracking
  // Total tokens minted: 1B (800M for bonding curve + 200M for Raydium)
  bondingCurveTokensRemaining: { type: Number, default: 800_000_000_000_000 }, // 800M tokens remaining in bonding curve (base units with 6 decimals)
  bondingCurvePercent: { type: Number, default: 0 }, // Pre-calculated bonding curve progress percentage
  trustxTokensReserved: { type: Number, default: 200_000_000_000_000 }, // 200M tokens reserved for TrustX (base units with 6 decimals)

  // Trade history embedded in token document (to avoid collection bloat)
  trades: [{
    type: { type: String, enum: ['buy', 'sell'], required: true },
    buyerWallet: { type: String }, // For buy trades
    sellerWallet: { type: String }, // For sell trades
    amountInSol: { type: Number, required: true },
    solPriceUsd: { type: Number, required: true },
    usdValue: { type: Number, required: true },
    tokenAmount: { type: Number, required: true },
    pricePerToken: { type: Number, required: true },
    signature: { type: String, required: true },
    timestamp: { type: Date, default: Date.now },
    expiresAt: { type: Date, default: () => new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) } // 7 days TTL
  }],

  // Trade summary fields
  tradeCount: { type: Number, default: 0 }, // Total number of trades
  totalVolume: { type: Number, default: 0 }, // Total SOL volume
  lastTrade: { type: Date },
  
  // Pool management for smart contract integration
  poolBalance: { type: Number, default: null }, // Current pool balance for trading
  poolHistory: [{ // History of pool operations
    operation: { type: String, enum: ['initialize', 'take', 'return', 'pool_auto_initialization', 'emergency_reset', 'background_reconciliation', 'trade_update'] },
    amount: { type: Number, required: true },
    remainingToMint: { type: Number, default: 0 },
    poolBalanceAfter: { type: Number, required: true },
    timestamp: { type: Date, default: Date.now },
    transactionHash: { type: String, default: null },
    reason: { type: String, default: null }
  }],
  
  // REMOVED: soldTokensForRecycling and recyclingHistory - everything goes to bonding curve pool
  
  // Token metadata
  address: { type: String, required: true, unique: true, index: true },
  mintSecretKey: { type: String }, // Secret key for the mint keypair (encrypted/base64)
  placeholderTokenAddress: { type: String }, // For draft tokens
  status: { 
    type: String, 
    enum: ['draft', 'launched', 'graduated', 'paused', 'blacklisted'],
    default: 'draft',
    index: true
  },
  
  // Supply and decimals
  supply: { type: Number, default: 0 },
  decimals: { type: Number, default: 6 },
  
  // Price and market data (removed: priceChange24h, volume24h, totalHolders - now real-time)
  
  // Social and community data (removed: twitterFollowers, telegramMembers, discordMembers)


  bundle: { type: Number, default: 0 },
  top10: { type: Number, default: 0 },
  
  // Flags and status (removed: hidden)
  locked: { type: Boolean, default: false },
  
  // Timestamps
  updatedAt: { type: Date, default: Date.now },
  lastTrade: { type: Date },
  
  // Creator Management and Audit Trail
  creatorChanges: [{
    timestamp: { type: Date, default: Date.now },
    oldCreator: { type: String, required: true },
    newCreator: { type: String, required: true },
    changedBy: { type: String, required: true }, // Admin wallet
    reason: { type: String, default: 'Admin creator change' },
    adminEmail: { type: String, required: true }
  }],
  
  // Authority Management
  authorityChanges: [{
    timestamp: { type: Date, default: Date.now },
    authorityType: { 
      type: String, 
      enum: ['creator', 'mint', 'admin', 'emergency', 'graduation'],
      required: true 
    },
    oldAuthority: { type: String, required: true },
    newAuthority: { type: String, required: true },
    changedBy: { type: String, required: true },
    reason: { type: String, default: 'Authority change' }
  }]
});

// ===== COMPREHENSIVE INDEXING STRATEGY =====

// 🔍 BASIC SINGLE-FIELD INDEXES (for simple queries)
TokenSchema.index({ address: 1 }); // Already unique, but explicit for clarity
TokenSchema.index({ status: 1 }); // For status-based queries
TokenSchema.index({ creatorWallet: 1 }); // For creator-based queries
TokenSchema.index({ owner: 1 }); // For owner-based queries
TokenSchema.index({ chain: 1 }); // For chain-based queries
TokenSchema.index({ graduated: 1 }); // For graduation status

TokenSchema.index({ hidden: 1 }); // For hidden tokens
TokenSchema.index({ locked: 1 }); // For locked tokens
TokenSchema.index({ tradingPaused: 1 }); // For trading status

// 🔍 COMPOUND INDEXES FOR COMMON QUERY PATTERNS

// 1. Creator and Status Queries (most common)
TokenSchema.index({ creatorWallet: 1, status: 1 });
TokenSchema.index({ creatorWallet: 1, createdAt: -1 });
TokenSchema.index({ creatorWallet: 1, graduated: 1 });


// 2. Status and Time-based Queries
TokenSchema.index({ status: 1, createdAt: -1 });
TokenSchema.index({ status: 1, updatedAt: -1 });
TokenSchema.index({ graduated: 1, createdAt: -1 });
TokenSchema.index({ flagged: 1, createdAt: -1 });

// 3. Performance and Analytics Queries
TokenSchema.index({ currentSolInvested: -1, status: 1 });
TokenSchema.index({ volumeTotal: -1, status: 1 });
TokenSchema.index({ marketCap: -1, status: 1 });
TokenSchema.index({ currentPrice: -1, status: 1 });

// 4. Time-based Queries
TokenSchema.index({ createdAt: -1, status: 1 });
TokenSchema.index({ updatedAt: -1, status: 1 });
TokenSchema.index({ lastTrade: -1, status: 1 });

// 5. Chain and Status Queries
TokenSchema.index({ chain: 1, status: 1 });
TokenSchema.index({ chain: 1, createdAt: -1 });

// 6. Owner and Status Queries
TokenSchema.index({ owner: 1, status: 1 });
TokenSchema.index({ owner: 1, createdAt: -1 });

// 7. Complex Analytics Queries
TokenSchema.index({ creatorWallet: 1, status: 1, currentSolInvested: -1 });
TokenSchema.index({ creatorWallet: 1, status: 1, createdAt: -1 });
TokenSchema.index({ status: 1, graduated: 1, createdAt: -1 });


// 8. Social and Community Queries
// Removed social follower/member indexes (twitterFollowers, telegramMembers, discordMembers)

// 9. Risk and Security Queries
TokenSchema.index({ audit: 1, status: 1 });
TokenSchema.index({ liquidityLocked: 1, status: 1 });

// 10. Supply and Tokenomics Queries
TokenSchema.index({ totalSupply: -1, status: 1 });
TokenSchema.index({ bondingCurveTokensRemaining: -1, status: 1 });
TokenSchema.index({ trustxTokensReserved: -1, status: 1 });

// 11. Volume and Trading Queries
TokenSchema.index({ volumeTotal: -1, currentSolInvested: -1 });
TokenSchema.index({ tradeCount: -1, status: 1 });
TokenSchema.index({ totalVolume: -1, status: 1 });
TokenSchema.index({ 'trades.timestamp': -1 }); // Index for trade history queries
TokenSchema.index({ 'trades.expiresAt': 1 }); // TTL index for automatic cleanup

// 12. Monitoring Queries


TokenSchema.index({ bundle: -1, status: 1 });
TokenSchema.index({ top10: -1, status: 1 });

// 13. Emergency and Admin Queries
TokenSchema.index({ tradingPaused: 1, status: 1 });
TokenSchema.index({ hidden: 1, status: 1 });
TokenSchema.index({ locked: 1, status: 1 });

// 14. Graduation and Lifecycle Queries
TokenSchema.index({ graduated: 1, graduationTriggered: 1 });
TokenSchema.index({ graduated: 1, tradingPaused: 1 });
TokenSchema.index({ status: 1, graduated: 1, tradingPaused: 1 });

// 15. Advanced Compound Queries for Complex Analytics
TokenSchema.index({ creatorWallet: 1, status: 1, graduated: 1, createdAt: -1 });
TokenSchema.index({ status: 1, currentSolInvested: -1, volumeTotal: -1 });
TokenSchema.index({ chain: 1, status: 1, createdAt: -1 });
TokenSchema.index({ owner: 1, status: 1, graduated: 1 });

// 16. Text Search Index (for name and symbol searches)
TokenSchema.index({ name: 'text', symbol: 'text' });

// 17. Geospatial Index (if needed for future features)
// TokenSchema.index({ location: '2dsphere' });

// 18. Partial Indexes for Performance (only index active tokens)
TokenSchema.index({ creatorWallet: 1, currentSolInvested: -1 }, { 
  partialFilterExpression: { status: { $in: ['launched', 'graduated'] } }
});

TokenSchema.index({ status: 1, volumeTotal: -1 }, { 
  partialFilterExpression: { status: { $in: ['launched', 'graduated'] } }
});

// 19. Sparse Indexes for Optional Fields
TokenSchema.index({ contractAddress: 1 }, { sparse: true });
TokenSchema.index({ placeholderTokenAddress: 1 }, { sparse: true });
TokenSchema.index({ liquidityLockExpires: 1 }, { sparse: true });

// 20. Background Indexes for Non-Critical Operations
TokenSchema.index({ 'socials.x': 1 }, { background: true });
TokenSchema.index({ 'socials.telegram': 1 }, { background: true });
TokenSchema.index({ 'socials.xCreatedAt': 1 }, { background: true });
TokenSchema.index({ 'socials.telegramCreatedAt': 1 }, { background: true });

// Pre-save middleware to update authority validation
TokenSchema.pre('save', function(next) {
  this.updatedAt = new Date();
  next();
});



// Static method to get all tokens (including drafts)
TokenSchema.statics.getAllTokens = function() {
  return this.find({});
};



export default mongoose.model("Token", TokenSchema);
