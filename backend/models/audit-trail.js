const mongoose = require('mongoose');

const auditTrailSchema = new mongoose.Schema({
  // Core identification
  eventId: {
    type: String,
    required: true,
    unique: true,
    index: true
  },
  
  // Event details
  eventType: {
    type: String,
    required: true,
    enum: [
      'AUTHORITY_CHANGE',
      'CREATOR_CHANGE',
      'MINT_AUTHORITY_REVOKED',
      'GRADUATION_AUTHORITY_CHANGE',
      'ADMIN_AUTHORITY_CHANGE',
      'CURVE_GRADUATED',
      'CURVE_MIGRATED',
      'CURVE_PAUSED',
      'CURVE_RESUMED',
      'FEE_STRUCTURE_CHANGE',
      'SECURITY_PARAMETER_CHANGE',
      'SUSPICIOUS_ACTIVITY',
      'EMERGENCY_ACTION'
    ]
  },
  
  // Authority change specific fields
  authorityType: {
    type: String,
    enum: ['CREATOR', 'MINT', 'ADMIN', 'GRADUATION', 'PLATFORM'],
    required: function() { return this.eventType === 'AUTHORITY_CHANGE'; }
  },
  
  oldAuthority: {
    type: String,
    required: function() { return this.eventType === 'AUTHORITY_CHANGE'; }
  },
  
  newAuthority: {
    type: String,
    required: function() { return this.eventType === 'AUTHORITY_CHANGE'; }
  },
  
  changedBy: {
    type: String,
    required: true
  },
  
  reason: {
    type: String,
    required: true,
    maxlength: 500
  },
  
  // Context information
  curveAddress: {
    type: String,
    required: true,
    index: true
  },
  
  tokenMint: {
    type: String,
    index: true
  },
  
  transactionSignature: {
    type: String,
    index: true
  },
  
  blockNumber: {
    type: Number,
    index: true
  },
  
  // Timestamps
  timestamp: {
    type: Date,
    required: true,
    default: Date.now,
    index: true
  },
  
  blockchainTimestamp: {
    type: Number,
    required: true
  },
  
  // Additional metadata
  metadata: {
    type: Map,
    of: mongoose.Schema.Types.Mixed
  },
  
  // Security and validation
  signature: {
    type: String,
    required: true
  },
  
  verified: {
    type: Boolean,
    default: false
  },
  
  // Audit trail chain
  previousEventId: {
    type: String,
    ref: 'AuditTrail'
  },
  
  nextEventId: {
    type: String,
    ref: 'AuditTrail'
  }
}, {
  timestamps: true
});

// Indexes for efficient querying
auditTrailSchema.index({ curveAddress: 1, timestamp: -1 });
auditTrailSchema.index({ eventType: 1, timestamp: -1 });
auditTrailSchema.index({ changedBy: 1, timestamp: -1 });
auditTrailSchema.index({ verified: 1, timestamp: -1 });

// Virtual for human-readable event description
auditTrailSchema.virtual('eventDescription').get(function() {
  const descriptions = {
    'AUTHORITY_CHANGE': `${this.authorityType} authority changed from ${this.oldAuthority} to ${this.newAuthority}`,
    'CREATOR_CHANGE': `Creator changed from ${this.oldAuthority} to ${this.newAuthority}`,
    'MINT_AUTHORITY_REVOKED': 'Mint authority was revoked for security',
    'GRADUATION_AUTHORITY_CHANGE': 'Graduation authority was modified',
    'ADMIN_AUTHORITY_CHANGE': 'Admin authority was modified',
    'CURVE_GRADUATED': 'Curve graduated to Raydium',
    'CURVE_MIGRATED': 'Curve migrated to DEX',
    'CURVE_PAUSED': 'Curve trading was paused',
    'CURVE_RESUMED': 'Curve trading was resumed',
    'FEE_STRUCTURE_CHANGE': 'Fee structure was modified',
    'SECURITY_PARAMETER_CHANGE': 'Security parameters were modified',
    'SUSPICIOUS_ACTIVITY': 'Suspicious activity was detected',
    'EMERGENCY_ACTION': 'Emergency action was taken'
  };
  
  return descriptions[this.eventType] || this.eventType;
});

// Static methods
auditTrailSchema.statics.createAuthorityChange = function(data) {
  return this.create({
    eventId: `auth_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
    eventType: 'AUTHORITY_CHANGE',
    authorityType: data.authorityType,
    oldAuthority: data.oldAuthority,
    newAuthority: data.newAuthority,
    changedBy: data.changedBy,
    reason: data.reason,
    curveAddress: data.curveAddress,
    tokenMint: data.tokenMint,
    transactionSignature: data.transactionSignature,
    blockNumber: data.blockNumber,
    blockchainTimestamp: data.blockchainTimestamp,
    metadata: data.metadata,
    signature: data.signature
  });
};

auditTrailSchema.statics.getAuthorityHistory = function(curveAddress, limit = 50) {
  // Performance optimization: Use aggregation instead of populate for better performance
  return this.aggregate([
    {
      $match: {
        curveAddress,
        eventType: { $in: ['AUTHORITY_CHANGE', 'CREATOR_CHANGE', 'MINT_AUTHORITY_REVOKED', 'GRADUATION_AUTHORITY_CHANGE', 'ADMIN_AUTHORITY_CHANGE'] }
      }
    },
    { $sort: { timestamp: -1 } },
    { $limit: limit },
    {
      $lookup: {
        from: 'audittrails',
        localField: 'previousEventId',
        foreignField: '_id',
        as: 'previousEventData'
      }
    },
    {
      $lookup: {
        from: 'audittrails',
        localField: 'nextEventId',
        foreignField: '_id',
        as: 'nextEventData'
      }
    },
    {
      $addFields: {
        previousEventId: { $arrayElemAt: ['$previousEventData', 0] },
        nextEventId: { $arrayElemAt: ['$nextEventData', 0] }
      }
    },
    {
      $project: {
        previousEventData: 0,
        nextEventData: 0
      }
    }
  ]);
};

auditTrailSchema.statics.getRecentEvents = function(curveAddress, eventTypes = [], limit = 20) {
  const query = { curveAddress };
  if (eventTypes.length > 0) {
    query.eventType = { $in: eventTypes };
  }
  
  return this.find(query)
    .sort({ timestamp: -1 })
    .limit(limit);
};

// Instance methods
auditTrailSchema.methods.verifySignature = function() {
  // Implementation for signature verification
  // This would verify the blockchain signature
  return true; // Placeholder
};

auditTrailSchema.methods.getRelatedEvents = function(limit = 10) {
  return this.constructor.find({
    curveAddress: this.curveAddress,
    timestamp: { $gte: new Date(this.timestamp.getTime() - 24 * 60 * 60 * 1000) } // Last 24 hours
  })
  .sort({ timestamp: -1 })
  .limit(limit);
};

module.exports = mongoose.model('AuditTrail', auditTrailSchema); 