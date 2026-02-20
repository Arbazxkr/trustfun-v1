import mongoose from 'mongoose';

const ReferralSchema = new mongoose.Schema({
  // Referrer wallet address
  referrerWallet: {
    type: String,
    required: true,
    index: true
  },
  
  // Referred user wallet address
  referredWallet: {
    type: String,
    required: true,
    index: true
  },
  
  // Token mint address where referral was used
  tokenMint: {
    type: String,
    required: true,
    index: true
  },
  
  // Transaction signature where referral was used
  transactionSignature: {
    type: String,
    required: true,
    unique: true
  },
  
  // Amount of SOL traded in the transaction
  solAmount: {
    type: Number,
    required: true
  },
  
  // Referral fee earned (in lamports)
  referralFee: {
    type: Number,
    required: true
  },
  
  // Referral fee earned (in SOL)
  referralFeeSOL: {
    type: Number,
    required: true
  },
  
  // Transaction type (buy/sell)
  transactionType: {
    type: String,
    enum: ['buy', 'sell'],
    required: true
  },
  
  // Timestamp of the transaction
  timestamp: {
    type: Date,
    default: Date.now,
    index: true
  },
  
  // Status of the referral
  status: {
    type: String,
    enum: ['pending', 'completed', 'failed'],
    default: 'completed'
  },
  
  // Block number for blockchain verification
  blockNumber: {
    type: Number
  }
}, {
  timestamps: true
});

// Indexes for efficient querying
ReferralSchema.index({ referrerWallet: 1, timestamp: -1 });
ReferralSchema.index({ tokenMint: 1, timestamp: -1 });
ReferralSchema.index({ timestamp: -1 });

// Static method to get referral leaderboard
ReferralSchema.statics.getLeaderboard = async function(limit = 100, timeframe = 'all') {
  const matchStage = {};
  
  if (timeframe !== 'all') {
    const now = new Date();
    let startDate;
    
    switch (timeframe) {
      case '24h':
        startDate = new Date(now.getTime() - 24 * 60 * 60 * 1000);
        break;
      case '7d':
        startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        break;
      case '30d':
        startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
        break;
      default:
        startDate = new Date(now.getTime() - 24 * 60 * 60 * 1000);
    }
    
    matchStage.timestamp = { $gte: startDate };
  }
  
  matchStage.status = 'completed';
  
  const leaderboard = await this.aggregate([
    { $match: matchStage },
    {
      $group: {
        _id: '$referrerWallet',
        totalReferrals: { $sum: 1 },
        totalVolume: { $sum: '$solAmount' },
        totalEarnings: { $sum: '$referralFeeSOL' },
        uniqueReferredUsers: { $addToSet: '$referredWallet' },
        lastReferral: { $max: '$timestamp' }
      }
    },
    {
      $project: {
        referrerWallet: '$_id',
        totalReferrals: 1,
        totalVolume: 1,
        totalEarnings: 1,
        uniqueReferredUsers: { $size: '$uniqueReferredUsers' },
        lastReferral: 1,
        averageEarnings: { $divide: ['$totalEarnings', '$totalReferrals'] }
      }
    },
    { $sort: { totalEarnings: -1 } },
    { $limit: limit }
  ]);
  
  return leaderboard;
};

// Static method to get referral stats for a specific wallet
ReferralSchema.statics.getWalletStats = async function(walletAddress) {
  const stats = await this.aggregate([
    { $match: { referrerWallet: walletAddress, status: 'completed' } },
    {
      $group: {
        _id: null,
        totalReferrals: { $sum: 1 },
        totalVolume: { $sum: '$solAmount' },
        totalEarnings: { $sum: '$referralFeeSOL' },
        uniqueReferredUsers: { $addToSet: '$referredWallet' },
        lastReferral: { $max: '$timestamp' },
        firstReferral: { $min: '$timestamp' }
      }
    },
    {
      $project: {
        totalReferrals: 1,
        totalVolume: 1,
        totalEarnings: 1,
        uniqueReferredUsers: { $size: '$uniqueReferredUsers' },
        lastReferral: 1,
        firstReferral: 1,
        averageEarnings: { $divide: ['$totalEarnings', '$totalReferrals'] }
      }
    }
  ]);
  
  return stats[0] || {
    totalReferrals: 0,
    totalVolume: 0,
    totalEarnings: 0,
    uniqueReferredUsers: 0,
    lastReferral: null,
    firstReferral: null,
    averageEarnings: 0
  };
};

// Static method to get recent referrals for a wallet
ReferralSchema.statics.getRecentReferrals = async function(walletAddress, limit = 20) {
  return await this.find({
    referrerWallet: walletAddress,
    status: 'completed'
  })
  .sort({ timestamp: -1 })
  .limit(limit)
  .select({
    referredWallet: 1,
    tokenMint: 1,
    solAmount: 1,
    referralFeeSOL: 1,
    transactionType: 1,
    timestamp: 1,
    transactionSignature: 1
  });
};

export default mongoose.model('Referral', ReferralSchema); 