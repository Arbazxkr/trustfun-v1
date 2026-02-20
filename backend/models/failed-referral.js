import mongoose from 'mongoose';

const failedReferralSchema = new mongoose.Schema({
  referrerWallet: {
    type: String,
    required: true,
    index: true
  },
  attemptedReferralWallet: {
    type: String,
    required: true,
    index: true
  },
  failureReason: {
    type: String,
    required: true,
    enum: [
      'direct_self_referral',
      'retroactive_referral_claim',
      'referral_poaching',
      'circular_referral',
      'self_referral_chain',
      'referrer_abuse',
      'ip_abuse_hourly',
      'ip_abuse',
      'multi_account_abuse',
      'suspicious_referral_pattern',
      'validation_error'
    ]
  },
  failureMessage: {
    type: String,
    required: true
  },
  clientIP: {
    type: String
  },
  userAgent: {
    type: String
  },
  abuseScore: {
    type: Number,
    default: 0
  },
  severity: {
    type: String,
    enum: ['low', 'medium', 'high'],
    default: 'medium'
  },
  metadata: {
    type: mongoose.Schema.Types.Mixed,
    default: {}
  },
  createdAt: {
    type: Date,
    default: Date.now,
    index: true
  }
});

failedReferralSchema.index({ referrerWallet: 1, createdAt: -1 });
failedReferralSchema.index({ failureReason: 1, createdAt: -1 });
failedReferralSchema.index({ severity: 1, createdAt: -1 });

const FailedReferral = mongoose.model('FailedReferral', failedReferralSchema);

export default FailedReferral; 