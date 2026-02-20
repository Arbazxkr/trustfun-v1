import mongoose from 'mongoose';

const ReferralRewardsSchema = new mongoose.Schema({
  referrerWallet: { 
    type: String, 
    required: true, 
    index: true 
  },
  referredWallet: { 
    type: String, 
    required: true, 
    index: true 
  },
  tradeTx: { 
    type: String, 
    required: true, 
    unique: true 
  },
  tradeAmount: { 
    type: Number, 
    required: true 
  }, // SOL amount
  rewardAmount: { 
    type: Number, 
    required: true 
  }, // 0.4% of trade
  tokenId: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'Token' 
  },
  tokenName: { 
    type: String 
  },
  tokenAddress: { 
    type: String 
  },
  status: { 
    type: String, 
    enum: ['unclaimed', 'claimed', 'cancelled'], 
    default: 'unclaimed' 
  },
  claimedAt: { 
    type: Date 
  },
  claimTx: { 
    type: String 
  }, // Payout transaction hash
  createdAt: { 
    type: Date, 
    default: Date.now 
  }
}, {
  timestamps: true
});

// Indexes for efficient querying
ReferralRewardsSchema.index({ referrerWallet: 1, status: 1, createdAt: -1 });
ReferralRewardsSchema.index({ referredWallet: 1, createdAt: -1 });
ReferralRewardsSchema.index({ tradeTx: 1 });
ReferralRewardsSchema.index({ createdAt: -1 });

export default mongoose.model('ReferralRewards', ReferralRewardsSchema);
