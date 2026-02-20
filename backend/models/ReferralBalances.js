import mongoose from 'mongoose';

const ReferralBalancesSchema = new mongoose.Schema({
  wallet: { 
    type: String, 
    required: true, 
    unique: true, 
    index: true 
  },
  accrued: { 
    type: Number, 
    default: 0 
  }, // Total earned
  claimed: { 
    type: Number, 
    default: 0 
  }, // Total claimed
  claimable: { 
    type: Number, 
    default: 0 
  }, // Available to claim
  lastUpdated: { 
    type: Date, 
    default: Date.now 
  },
  lastClaimed: { 
    type: Date 
  }
}, {
  timestamps: true
});

// Virtual for available balance
ReferralBalancesSchema.virtual('available').get(function() {
  return this.accrued - this.claimed;
});

// Indexes for efficient querying
ReferralBalancesSchema.index({ wallet: 1 });
ReferralBalancesSchema.index({ claimable: -1 });
ReferralBalancesSchema.index({ lastUpdated: -1 });

export default mongoose.model('ReferralBalances', ReferralBalancesSchema);
