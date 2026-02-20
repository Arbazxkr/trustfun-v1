import mongoose from 'mongoose';

const CreatorRoyaltySchema = new mongoose.Schema({
  // The person who referred the creator
  referrerWallet: {
    type: String,
    required: true,
    index: true
  },

  // The creator who launched the token
  creatorWallet: {
    type: String,
    required: true,
    index: true
  },

  // The token launched
  tokenMint: {
    type: String,
    required: true,
    index: true
  },
  tokenSymbol: {
    type: String
  },

  // Volume Tracking (Odometer)
  lastCheckedVolume: {
    type: Number,
    default: 0
  },
  lastCheckedAt: {
    type: Date,
    default: Date.now
  },

  // Earnings Logic
  totalEarnings: { // Total accrued lifetime
    type: Number,
    default: 0
  },
  claimedEarnings: { // Amount already withdrawn
    type: Number,
    default: 0
  },
  pendingEarnings: { // totalEarnings - claimedEarnings
    type: Number,
    default: 0
  },

  lastUpdated: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true
});

// Indexes
CreatorRoyaltySchema.index({ referrerWallet: 1 });
CreatorRoyaltySchema.index({ tokenMint: 1 });

export default mongoose.model('CreatorRoyalty', CreatorRoyaltySchema);
