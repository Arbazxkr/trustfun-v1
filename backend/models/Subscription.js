import mongoose from "mongoose";

const subscriptionSchema = new mongoose.Schema({
  wallet: {
    type: String,
    required: true,
    index: true
  },
  planType: {
    type: String,
    enum: ['basic', 'premium', 'vip'],
    required: true
  },
  status: {
    type: String,
    enum: ['active', 'cancelled', 'expired', 'pending'],
    default: 'pending'
  },
  paymentTx: {
    type: String,
    required: true
  },
  amount: {
    type: Number,
    required: true
  },
  startDate: {
    type: Date,
    required: true
  },
  endDate: {
    type: Date,
    required: true
  },
  features: [{
    type: String
  }],
  cancelledAt: {
    type: Date
  },
  cancelledBy: {
    type: String
  },
  renewalAttempts: {
    type: Number,
    default: 0
  },
  lastRenewalAttempt: {
    type: Date
  },
  autoRenew: {
    type: Boolean,
    default: true
  },
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true
});

// Indexes for efficient querying
subscriptionSchema.index({ wallet: 1, status: 1 });
subscriptionSchema.index({ status: 1, endDate: 1 });
subscriptionSchema.index({ planType: 1, createdAt: -1 });
subscriptionSchema.index({ endDate: 1 });

// Pre-save middleware to update updatedAt
subscriptionSchema.pre('save', function(next) {
  this.updatedAt = new Date();
  next();
});

// Virtual for checking if subscription is active
subscriptionSchema.virtual('isActive').get(function() {
  return this.status === 'active' && new Date() <= this.endDate;
});

// Virtual for days remaining
subscriptionSchema.virtual('daysRemaining').get(function() {
  if (!this.isActive) return 0;
  const now = new Date();
  const diffTime = this.endDate - now;
  return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
});

// Static method to get subscription statistics
subscriptionSchema.statics.getStats = async function(period = '30d') {
  const days = period === '7d' ? 7 : period === '30d' ? 30 : 90;
  const startDate = new Date();
  startDate.setDate(startDate.getDate() - days);

  const stats = await this.aggregate([
    { $match: { createdAt: { $gte: startDate } } },
    {
      $group: {
        _id: null,
        totalSubscriptions: { $sum: 1 },
        totalRevenue: { $sum: '$amount' },
        byPlan: {
          $push: {
            planType: '$planType',
            count: 1,
            revenue: '$amount'
          }
        },
        activeSubscriptions: {
          $sum: {
            $cond: [
              { 
                $and: [
                  { $eq: ['$status', 'active'] },
                  { $gte: ['$endDate', new Date()] }
                ]
              },
              1,
              0
            ]
          }
        }
      }
    }
  ]);

  return stats[0] || {
    totalSubscriptions: 0,
    totalRevenue: 0,
    byPlan: [],
    activeSubscriptions: 0
  };
};

// Static method to get expiring subscriptions
subscriptionSchema.statics.getExpiringSoon = async function(days = 7) {
  const expiryDate = new Date();
  expiryDate.setDate(expiryDate.getDate() + days);

  return this.find({
    status: 'active',
    endDate: { $lte: expiryDate, $gt: new Date() }
  }).sort({ endDate: 1 });
};

// Instance method to cancel subscription
subscriptionSchema.methods.cancel = async function(cancelledBy) {
  this.status = 'cancelled';
  this.cancelledAt = new Date();
  this.cancelledBy = cancelledBy;
  await this.save();
};

// Instance method to renew subscription
subscriptionSchema.methods.renew = async function(paymentTx, amount) {
  this.paymentTx = paymentTx;
  this.amount = amount;
  this.startDate = new Date();
  this.endDate = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000); // 30 days
  this.status = 'active';
  this.renewalAttempts = 0;
  this.lastRenewalAttempt = new Date();
  await this.save();
};

// Instance method to check feature access
subscriptionSchema.methods.hasFeature = function(feature) {
  return this.features.includes(feature);
};

// Static method to get plan features
subscriptionSchema.statics.getPlanFeatures = function(planType) {
  const features = {
    basic: [
      'priority_support',
      'advancedAnalytics',
      'early_access'
    ],
    premium: [
      'priority_support',
      'advancedAnalytics',
      'early_access',
      'zero_fees',
      'exclusive_launches',
      'portfolio_tracking',
      'custom_alerts'
    ],
    vip: [
      'priority_support',
      'advancedAnalytics',
      'early_access',
      'zero_fees',
      'exclusive_launches',
      'portfolio_tracking',
      'custom_alerts',
      'consultation',
      'whitelist_access',
      'governance_voting',
      'revenue_sharing',
      'custom_branding'
    ]
  };

  return features[planType] || [];
};

// Static method to get plan pricing
subscriptionSchema.statics.getPlanPricing = function() {
  return {
    basic: {
      price: 0.1, // 0.1 SOL
      duration: 30, // days
      features: subscriptionSchema.statics.getPlanFeatures('basic')
    },
    premium: {
      price: 0.25, // 0.25 SOL
      duration: 30, // days
      features: subscriptionSchema.statics.getPlanFeatures('premium')
    },
    vip: {
      price: 0.5, // 0.5 SOL
      duration: 30, // days
      features: subscriptionSchema.statics.getPlanFeatures('vip')
    }
  };
};

export default mongoose.model('Subscription', subscriptionSchema); 