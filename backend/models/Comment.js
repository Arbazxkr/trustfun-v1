import mongoose from 'mongoose';

const commentSchema = new mongoose.Schema({
  // Token this comment belongs to
  tokenAddress: {
    type: String,
    required: true,
    index: true
  },
  
  // User who made the comment
  userAddress: {
    type: String,
    required: true,
    index: true
  },
  
  // Comment content
  content: {
    type: String,
    required: true,
    maxlength: 500
  },
  
  // Parent comment (for replies)
  parentCommentId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Comment',
    default: null
  },
  
  // Likes/hearts
  likes: [{
    userAddress: {
      type: String,
      required: true
    },
    createdAt: {
      type: Date,
      default: Date.now
    }
  }],
  
  // Like count (for sorting)
  likeCount: {
    type: Number,
    default: 0,
    index: true
  },
  
  // Reply count
  replyCount: {
    type: Number,
    default: 0
  },
  
  // User display name (optional)
  userDisplayName: {
    type: String,
    maxlength: 50
  },
  
  // User avatar (optional)
  userAvatar: {
    type: String,
    maxlength: 200
  },
  
  // Is comment deleted
  isDeleted: {
    type: Boolean,
    default: false
  },
  
  // Created and updated timestamps
  createdAt: {
    type: Date,
    default: Date.now,
    index: true
  },
  
  updatedAt: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true
});

// Indexes for efficient querying
commentSchema.index({ tokenAddress: 1, createdAt: -1 });
commentSchema.index({ tokenAddress: 1, likeCount: -1 });
commentSchema.index({ parentCommentId: 1, createdAt: -1 });

// Pre-save middleware to update like count
commentSchema.pre('save', function(next) {
  this.likeCount = this.likes.length;
  next();
});

// Method to toggle like
commentSchema.methods.toggleLike = function(userAddress) {
  const existingLike = this.likes.find(like => like.userAddress.toLowerCase() === userAddress.toLowerCase());
  
  if (existingLike) {
    // Unlike
    this.likes = this.likes.filter(like => like.userAddress.toLowerCase() !== userAddress.toLowerCase());
  } else {
    // Like
    this.likes.push({ userAddress });
  }
  
  this.likeCount = this.likes.length;
  return this.save();
};

// Method to check if user has liked
commentSchema.methods.hasLiked = function(userAddress) {
  return this.likes.some(like => like.userAddress.toLowerCase() === userAddress.toLowerCase());
};

// Static method to get comments for a token
commentSchema.statics.getCommentsForToken = function(tokenAddress, options = {}) {
  const {
    sortBy = 'likeCount', // 'likeCount', 'createdAt'
    sortOrder = 'desc',
    limit = 50,
    skip = 0,
    includeReplies = true
  } = options;
  
  const query = {
    tokenAddress,
    isDeleted: false,
    parentCommentId: null // Only top-level comments
  };
  
  const sort = {};
  sort[sortBy] = sortOrder === 'desc' ? -1 : 1;
  
  // Performance optimization: Use aggregation instead of nested populate
  // Nested populate can cause serious performance issues with large datasets
  return this.aggregate([
    { $match: query },
    { $sort: sort },
    { $skip: skip },
    { $limit: limit },
    {
      $lookup: {
        from: 'comments',
        let: { commentId: '$_id' },
        pipeline: [
          { $match: { $expr: { $and: [{ $eq: ['$parentCommentId', '$$commentId'] }, { $eq: ['$isDeleted', false] }] } } },
          { $sort: { likeCount: -1, createdAt: -1 } },
          {
            $lookup: {
              from: 'comments',
              let: { replyId: '$_id' },
              pipeline: [
                { $match: { $expr: { $and: [{ $eq: ['$parentCommentId', '$$replyId'] }, { $eq: ['$isDeleted', false] }] } } },
                { $sort: { likeCount: -1, createdAt: -1 } }
              ],
              as: 'replies'
            }
          }
        ],
        as: 'replies'
      }
    }
  ]);
};

// Virtual for replies
commentSchema.virtual('replies', {
  ref: 'Comment',
  localField: '_id',
  foreignField: 'parentCommentId'
});

export default mongoose.model('Comment', commentSchema); 