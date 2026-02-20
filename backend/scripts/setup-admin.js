#!/usr/bin/env node

const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
require('dotenv').config();

// Import User model
const User = require('../models/User');

async function setupAdmin() {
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
    
    // Check if admin user already exists
    const existingAdmin = await User.findOne({ role: 'admin' });
    if (existingAdmin) {
      return;
    }
    
    // Get admin credentials from environment or use defaults
    const adminEmail = process.env.ADMIN_EMAIL || 'admin@trustfun.com';
    const adminUsername = process.env.ADMIN_USERNAME || 'admin';
    const adminPassword = process.env.ADMIN_PASSWORD || 'admin123456';
    
    
    // Hash password
    const saltRounds = 12;
    const hashedPassword = await bcrypt.hash(adminPassword, saltRounds);
    
    // Create admin user
    const adminUser = new User({
      email: adminEmail,
      username: adminUsername,
      password: hashedPassword,
      role: 'admin',
      permissions: [
        'users:read',
        'users:write',
        'users:delete',
        'tokens:read',
        'tokens:write',
        'tokens:delete',
        'trades:read',
        'trades:write',
        'trades:delete',
        'analytics:read',
        'system:read',
        'system:write',
        'admin:read',
        'admin:write'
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
    console.error('❌ Admin setup failed:', error.message);
    console.error('Stack trace:', error.stack);
    process.exit(1);
  }
}

// Run setup if called directly
if (require.main === module) {
  setupAdmin();
}

module.exports = setupAdmin; 