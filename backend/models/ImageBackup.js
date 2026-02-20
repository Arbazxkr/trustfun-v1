import mongoose from 'mongoose';

const imageBackupSchema = new mongoose.Schema({
  originalName: {
    type: String,
    required: true,
    index: true
  },
  ipfsHash: {
    type: String,
    required: true,
    unique: true,
    index: true
  },
  ipfsUrl: {
    type: String,
    required: true
  },
  base64Data: {
    type: String,
    required: true
  },
  mimeType: {
    type: String,
    required: true
  },
  fileSize: {
    type: Number,
    required: true
  },
  uploadTimestamp: {
    type: Date,
    default: Date.now,
    index: true
  },
  testName: {
    type: String,
    index: true
  },
  // For production use
  tokenId: {
    type: String,
    index: true,
    sparse: true
  },
  userId: {
    type: String,
    index: true,
    sparse: true
  },
  // Metadata
  isActive: {
    type: Boolean,
    default: true,
    index: true
  },
  lastAccessed: {
    type: Date,
    default: Date.now
  },
  accessCount: {
    type: Number,
    default: 0
  }
}, {
  timestamps: true
});

// Index for efficient queries
imageBackupSchema.index({ ipfsHash: 1, isActive: 1 });
imageBackupSchema.index({ uploadTimestamp: -1 });
imageBackupSchema.index({ originalName: 1, uploadTimestamp: -1 });

// Virtual for data URL
imageBackupSchema.virtual('dataUrl').get(function() {
  return this.base64Data;
});

// Method to get image as buffer
imageBackupSchema.methods.getImageBuffer = function() {
  if (this.base64Data.startsWith('data:')) {
    const base64 = this.base64Data.split(',')[1];
    return Buffer.from(base64, 'base64');
  }
  return Buffer.from(this.base64Data, 'base64');
};

// Method to check if IPFS is accessible
imageBackupSchema.methods.checkIPFSAccessibility = async function() {
  try {
    const response = await fetch(this.ipfsUrl, { method: 'HEAD' });
    return response.ok;
  } catch (error) {
    return false;
  }
};

// Static method to find by IPFS hash
imageBackupSchema.statics.findByIPFSHash = function(hash) {
  return this.findOne({ ipfsHash: hash, isActive: true });
};

// Static method to find backup by token
imageBackupSchema.statics.findByToken = function(tokenId) {
  return this.findOne({ tokenId: tokenId, isActive: true });
};

// Static method to get recent uploads
imageBackupSchema.statics.getRecentUploads = function(limit = 10) {
  return this.find({ isActive: true })
    .sort({ uploadTimestamp: -1 })
    .limit(limit)
    .select('-base64Data'); // Don't include base64 data in list
};

// Pre-save middleware to update lastAccessed
imageBackupSchema.pre('save', function(next) {
  this.lastAccessed = new Date();
  next();
});

const ImageBackup = mongoose.model('ImageBackup', imageBackupSchema);

export default ImageBackup; 