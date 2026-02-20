import mongoose from "mongoose";

const UserSchema = new mongoose.Schema({
  // OAuth identity
  googleId: {
    type: String,
    unique: true,
    sparse: true
  },
  oauthProvider: {
    type: String
  },
  username: { 
    type: String, 
    required: true, 
    unique: true,
    trim: true,
    minlength: 3,
    maxlength: 30
  },
  wallet: { 
    type: String, 
    required: true, 
    unique: true,
    index: true
  },
  
  // Admin roles and permissions
  roles: {
    type: [String],
    enum: ['user', 'moderator', 'admin', 'superadmin'],
    default: ['user']
  },
  permissions: {
    type: [String],
    enum: [
      'read:tokens',
      'write:tokens',
      'delete:tokens',
      'read:users',
      'write:users',
      'delete:users',
      'read:analytics',
      'write:analytics',
      'read:admin',
      'write:admin',
      'delete:admin',
      'manage:system',
      'manage:security',
      'audit:logs'
    ],
    default: []
  },
  
  // Account status
  isActive: {
    type: Boolean,
    default: true
  },
  isVerified: {
    type: Boolean,
    default: false
  },
  
  // Security fields
  lastLogin: {
    type: Date
  },
  
  // Profile information
  avatar: String,
  bio: {
    type: String,
    maxlength: 500
  },
  socials: {
    twitter: String,
    telegram: String,
    discord: String,
    website: String
  },
  
  // User statistics
  tokensCreated: {
    type: Number,
    default: 0
  },
  totalVolume: {
    type: Number,
    default: 0
  },
  
  // Game statistics
  gameStats: {
    highscore: {
      type: Number,
      default: 0
    }
  },

  
  // Referral system
  referralCode: {
    type: String,
    unique: true,
    sparse: true
  },
  referredBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  referrals: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }],
  referralEarnings: {
    type: Number,
    default: 0
  },
  
  // Timestamps
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
});

// ===== COMPREHENSIVE INDEXING STRATEGY =====

// 🔍 BASIC SINGLE-FIELD INDEXES (already exist)
UserSchema.index({ email: 1 });
UserSchema.index({ wallet: 1 });
UserSchema.index({ username: 1 });
UserSchema.index({ googleId: 1 }, { sparse: true });
UserSchema.index({ roles: 1 });
UserSchema.index({ isActive: 1 });
UserSchema.index({ referralCode: 1 });

// 🔍 COMPOUND INDEXES FOR COMMON QUERY PATTERNS

// 1. Referral System Indexes
// Find users by referrer (for referral analytics)
UserSchema.index({ referredBy: 1, createdAt: -1 });
UserSchema.index({ referredBy: 1, isActive: 1 });
UserSchema.index({ referredBy: 1, joinedAt: -1 });

// 2. Authentication & Security Indexes
// Login and security queries
UserSchema.index({ email: 1, isActive: 1 });
UserSchema.index({ wallet: 1, isActive: 1 });
UserSchema.index({ username: 1, isActive: 1 });
UserSchema.index({ email: 1, emailVerified: 1 });
UserSchema.index({ isActive: 1, isVerified: 1 });

// 3. Admin & Role-Based Indexes
// Admin queries and role filtering
UserSchema.index({ roles: 1, isActive: 1 });
UserSchema.index({ roles: 1, createdAt: -1 });
UserSchema.index({ permissions: 1, isActive: 1 });
UserSchema.index({ roles: 1, permissions: 1 });

// 4. User Statistics & Analytics Indexes
// Performance and analytics queries
UserSchema.index({ totalVolume: -1, isActive: 1 });
UserSchema.index({ tokensCreated: -1, isActive: 1 });
UserSchema.index({ 'gameStats.highscore': -1, isActive: 1 });

UserSchema.index({ referralEarnings: -1, isActive: 1 });

// 5. Time-Based Indexes
// Temporal queries and analytics
UserSchema.index({ createdAt: -1, isActive: 1 });
UserSchema.index({ updatedAt: -1, isActive: 1 });
UserSchema.index({ lastLogin: -1, isActive: 1 });
UserSchema.index({ joinedAt: -1, isActive: 1 });

// 6. Referral Analytics Indexes
// Complex referral queries
UserSchema.index({ referredBy: 1, referralEarnings: -1 });
UserSchema.index({ referredBy: 1, totalVolume: -1 });
UserSchema.index({ referralCode: 1, isActive: 1 });

// 7. Security & Abuse Prevention Indexes
// Anti-abuse and security monitoring
UserSchema.index({ loginAttempts: -1, isActive: 1 });
UserSchema.index({ lockUntil: 1, isActive: 1 });
UserSchema.index({ ip: 1, createdAt: -1 });
UserSchema.index({ userAgent: 1, createdAt: -1 });

// 8. Performance Optimization Indexes
// High-frequency query patterns
UserSchema.index({ wallet: 1, referredBy: 1 });
UserSchema.index({ username: 1, referralCode: 1 });
UserSchema.index({ email: 1, wallet: 1 });

// 9. Aggregation Support Indexes
// Support for complex aggregations
UserSchema.index({ isActive: 1, roles: 1, createdAt: -1 });
UserSchema.index({ referredBy: 1, isActive: 1, createdAt: -1 });
UserSchema.index({ roles: 1, isActive: 1, totalVolume: -1 });

// 10. Text Search Indexes (if needed for future features)
// UserSchema.index({ username: 'text', bio: 'text'));

// ===== INDEX OPTIMIZATION NOTES =====
// - Compound indexes support the most common query patterns
// - Index order optimized for equality filters first, then range/sort
// - Negative indexes (-1) for descending sorts on frequently sorted fields
// - Sparse indexes where appropriate to save space
// - Background index creation for production deployment

// Pre-save middleware
UserSchema.pre('save', async function(next) {
  // Update timestamp
  this.updatedAt = new Date();
  
  // Generate referral code if not exists
  if (!this.referralCode) {
    this.referralCode = this.generateReferralCode();
  }
  
  next();
});

// Instance methods
UserSchema.methods = {
  // Generate referral code
  generateReferralCode() {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    let result = '';
    for (let i = 0; i < 8; i++) {
      result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return result;
  },
  
  // Check if user has role
  hasRole(role) {
    return this.roles.includes(role);
  },
  
  // Check if user has permission
  hasPermission(permission) {
    return this.permissions.includes(permission);
  },
  
  // Check if user has any of the permissions
  hasAnyPermission(permissions) {
    return permissions.some(permission => this.permissions.includes(permission));
  },
  
  // Add role
  async addRole(role) {
    if (!this.roles.includes(role)) {
      this.roles.push(role);
      await this.save();
    }
  },
  
  // Remove role
  async removeRole(role) {
    this.roles = this.roles.filter(r => r !== role);
    await this.save();
  },
  
  // Add permission
  async addPermission(permission) {
    if (!this.permissions.includes(permission)) {
      this.permissions.push(permission);
      await this.save();
    }
  },
  
  // Remove permission
  async removePermission(permission) {
    this.permissions = this.permissions.filter(p => p !== permission);
    await this.save();
  }
};

// Static methods
UserSchema.statics = {
  // Find by email or username
  findByEmailOrUsername(emailOrUsername) {
    return this.findOne({
      $or: [
        { email: emailOrUsername.toLowerCase() },
        { username: emailOrUsername }
      ]
    });
  },
  
  // Find admin users
  findAdmins() {
    return this.find({ roles: { $in: ['admin', 'superadmin'] } });
  },
  
  // Find users with specific permission
  findByPermission(permission) {
    return this.find({ permissions: permission });
  },
  
  // Create admin user
  async createAdmin(adminData) {
    const admin = new this({
      ...adminData,
      roles: ['admin'],
      permissions: [
        'read:tokens',
        'write:tokens',
        'read:users',
        'read:analytics',
        'read:admin'
      ],
      isVerified: true,
      emailVerified: true
    });
    
    return await admin.save();
  },
  
  // Create super admin user
  async createSuperAdmin(adminData) {
    const superAdmin = new this({
      ...adminData,
      roles: ['superadmin'],
      permissions: [
        'read:tokens',
        'write:tokens',
        'delete:tokens',
        'read:users',
        'write:users',
        'delete:users',
        'read:analytics',
        'write:analytics',
        'read:admin',
        'write:admin',
        'delete:admin',
        'manage:system',
        'manage:security',
        'audit:logs'
      ],
      isVerified: true,
      emailVerified: true
    });
    
    return await superAdmin.save();
  }
};

export default mongoose.model("User", UserSchema);
