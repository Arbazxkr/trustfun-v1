import mongoose from 'mongoose';

const ReferralSessionSchema = new mongoose.Schema({
  // Core session data
  sessionId: { 
    type: String, 
    required: true, 
    unique: true, 
    index: true 
  },
  referralCode: { 
    type: String, 
    required: true, 
    index: true 
  },
  referrerUsername: { 
    type: String, 
    required: true, 
    index: true 
  },
  referrerWallet: { 
    type: String, 
    required: true, 
    index: true 
  },
  
  // Visitor tracking
  visitorIP: { 
    type: String, 
    required: true, 
    index: true 
  },
  visitorUserAgent: { 
    type: String 
  },
  visitorFingerprint: { 
    type: String, 
    index: true 
  }, // Browser fingerprint for fraud detection
  
  // Session lifecycle
  createdAt: { 
    type: Date, 
    default: Date.now, 
    index: true 
  },
  expiresAt: { 
    type: Date, 
    required: true, 
    index: true 
  }, // 24 hours from creation
  lastActivity: { 
    type: Date, 
    default: Date.now 
  },
  
  // Conversion tracking
  walletConnected: { 
    type: Boolean, 
    default: false 
  },
  connectedWallet: { 
    type: String, 
    index: true 
  },
  walletConnectedAt: { 
    type: Date 
  },
  
  // Trade tracking
  tradesCompleted: { 
    type: Number, 
    default: 0 
  },
  totalVolume: { 
    type: Number, 
    default: 0 
  },
  firstTradeAt: { 
    type: Date 
  },
  lastTradeAt: { 
    type: Date 
  },
  
  // Referral relationship
  referralEstablished: { 
    type: Boolean, 
    default: false 
  },
  referralEstablishedAt: { 
    type: Date 
  },
  
  // Fraud detection
  fraudScore: { 
    type: Number, 
    default: 0 
  },
  suspiciousFlags: [{ 
    type: String 
  }],
  isBlocked: { 
    type: Boolean, 
    default: false 
  },
  blockReason: { 
    type: String 
  },
  
  // Analytics
  pageViews: { 
    type: Number, 
    default: 0 
  },
  timeOnSite: { 
    type: Number, 
    default: 0 
  }, // in seconds
  referrerSource: { 
    type: String 
  }, // social media, direct, etc.
  
  // Metadata
  metadata: { 
    type: mongoose.Schema.Types.Mixed, 
    default: {} 
  }
}, {
  timestamps: true
});

// Indexes for efficient querying
ReferralSessionSchema.index({ referralCode: 1, createdAt: -1 });
ReferralSessionSchema.index({ visitorIP: 1, createdAt: -1 });
ReferralSessionSchema.index({ connectedWallet: 1, createdAt: -1 });
ReferralSessionSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 }); // TTL index

// Instance methods
ReferralSessionSchema.methods.updateActivity = function() {
  this.lastActivity = new Date();
  return this.save();
};

ReferralSessionSchema.methods.connectWallet = function(walletAddress) {
  this.walletConnected = true;
  this.connectedWallet = walletAddress;
  this.walletConnectedAt = new Date();
  return this.save();
};

ReferralSessionSchema.methods.recordTrade = function(volume) {
  this.tradesCompleted += 1;
  this.totalVolume += volume;
  this.lastTradeAt = new Date();
  
  if (!this.firstTradeAt) {
    this.firstTradeAt = new Date();
  }
  
  return this.save();
};

ReferralSessionSchema.methods.establishReferral = function() {
  this.referralEstablished = true;
  this.referralEstablishedAt = new Date();
  return this.save();
};

ReferralSessionSchema.methods.addSuspiciousFlag = function(flag) {
  if (!this.suspiciousFlags.includes(flag)) {
    this.suspiciousFlags.push(flag);
  }
  return this.save();
};

// Static methods
ReferralSessionSchema.statics.createSession = async function(referralCode, referrerUsername, referrerWallet, visitorIP, visitorUserAgent, visitorFingerprint) {
  const sessionId = `ref_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 hours
  
  const session = new this({
    sessionId,
    referralCode,
    referrerUsername,
    referrerWallet,
    visitorIP,
    visitorUserAgent,
    visitorFingerprint,
    expiresAt
  });
  
  return session.save();
};

ReferralSessionSchema.statics.getActiveSession = async function(sessionId) {
  return this.findOne({
    sessionId,
    expiresAt: { $gt: new Date() },
    isBlocked: false
  });
};

ReferralSessionSchema.statics.getSessionsByReferralCode = async function(referralCode, limit = 100) {
  return this.find({ referralCode })
    .sort({ createdAt: -1 })
    .limit(limit);
};

ReferralSessionSchema.statics.getConversionStats = async function(referralCode, days = 30) {
  const startDate = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
  
  const stats = await this.aggregate([
    {
      $match: {
        referralCode,
        createdAt: { $gte: startDate }
      }
    },
    {
      $group: {
        _id: null,
        totalSessions: { $sum: 1 },
        walletConnections: { $sum: { $cond: ['$walletConnected', 1, 0] } },
        tradesCompleted: { $sum: '$tradesCompleted' },
        totalVolume: { $sum: '$totalVolume' },
        referralsEstablished: { $sum: { $cond: ['$referralEstablished', 1, 0] } },
        avgTimeOnSite: { $avg: '$timeOnSite' },
        conversionRate: {
          $multiply: [
            { $divide: [{ $sum: { $cond: ['$walletConnected', 1, 0] } }, { $sum: 1 }] },
            100
          ]
        }
      }
    }
  ]);
  
  return stats[0] || {
    totalSessions: 0,
    walletConnections: 0,
    tradesCompleted: 0,
    totalVolume: 0,
    referralsEstablished: 0,
    avgTimeOnSite: 0,
    conversionRate: 0
  };
};

export default mongoose.model('ReferralSession', ReferralSessionSchema); 