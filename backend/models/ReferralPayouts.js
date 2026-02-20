import mongoose from 'mongoose';

const ReferralPayoutsSchema = new mongoose.Schema({
  wallet: { 
    type: String, 
    required: true, 
    index: true 
  },
  amount: { 
    type: Number, 
    required: true 
  },
  txHash: { 
    type: String, 
    required: true, 
    unique: true 
  },
  status: { 
    type: String, 
    enum: ['pending', 'completed', 'failed'], 
    default: 'pending' 
  },
  rewardIds: [{ 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'ReferralRewards' 
  }],
  createdAt: { 
    type: Date, 
    default: Date.now 
  },
  completedAt: { 
    type: Date 
  }
}, {
  timestamps: true
});

// Indexes for efficient querying
ReferralPayoutsSchema.index({ wallet: 1, createdAt: -1 });
ReferralPayoutsSchema.index({ txHash: 1 });
ReferralPayoutsSchema.index({ status: 1, createdAt: -1 });

export default mongoose.model('ReferralPayouts', ReferralPayoutsSchema);
