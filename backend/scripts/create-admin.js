#!/usr/bin/env node

const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
require('dotenv').config();

// Import User model
const User = require('../models/User');

async function createAdmin() {
  try {
    
    // Connect to MongoDB
    const mongoUri = process.env.MONGODB_URI;
if (!mongoUri) {
  throw new Error('MONGODB_URI environment variable is not set');
    }
    
    await mongoose.connect(mongoUri, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });
    
    // Get admin details from command line arguments
    const args = process.argv.slice(2);
    if (args.length < 3) {
      console.error('❌ Usage: npm run create-admin <email> <username> <password>');
      console.error('   Example: npm run create-admin moderator@trustfun.com mod1 password123');
      process.exit(1);
    }
    
    const [email, username, password] = args;
    
    // Validate input
    if (password.length < 8) {
      console.error('❌ Password must be at least 8 characters long');
      process.exit(1);
    }
    
    // Check if user already exists
    const existingUser = await User.findOne({ 
      $or: [{ email: email.toLowerCase() }, { username }] 
    });
    
    if (existingUser) {
      console.error('❌ User with this email or username already exists');
      console.error(`   Existing user: ${existingUser.email} (${existingUser.username})`);
      process.exit(1);
    }
    
    // Hash password
    const saltRounds = 12;
    const hashedPassword = await bcrypt.hash(password, saltRounds);
    
    // Create admin user with limited permissions
    const adminUser = new User({
      email: email.toLowerCase(),
      username,
      password: hashedPassword,
      role: 'admin',
      permissions: [
        'users:read',
        'tokens:read',
        'tokens:write',
        'trades:read',
        'analytics:read',
        'system:read'
      ],
      isVerified: true,
      isActive: true,
      lastLogin: new Date(),
      loginAttempts: 0,
      lockUntil: null
    });
    
    await adminUser.save();
    
    // Validate JWT_SECRET is set using secure configuration
    let jwtSecret;
    try {
      const { getJwtSecret } = await import('../config/env.js');
      jwtSecret = getJwtSecret();
    } catch (error) {
      console.error('❌ JWT_SECRET environment variable is required');
      process.exit(1);
    }

    // Generate JWT token for testing
    const token = jwt.sign(
      { 
        userId: adminUser._id,
        email: adminUser.email,
        role: adminUser.role,
        permissions: adminUser.permissions
      },
      jwtSecret,
      { expiresIn: '24h' }
    );
    
    
    
    
    // Disconnect from MongoDB
    await mongoose.disconnect();
    
  } catch (error) {
    console.error('❌ Create admin failed:', error.message);
    console.error('Stack trace:', error.stack);
    process.exit(1);
  }
}

// Run setup if called directly
if (require.main === module) {
  createAdmin();
}

module.exports = createAdmin; 