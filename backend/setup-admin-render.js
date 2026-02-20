import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import User from './models/User.js';


// Connect to MongoDB
const mongoUri = process.env.MONGODB_URI;
if (!mongoUri) {
  console.error('❌ MONGODB_URI not set');
  process.exit(1);
}

try {
  await mongoose.connect(mongoUri);
  
  // Admin credentials
  const email = 'sayedarbaz@gmail.com';
  const username = 'sayedarbaz';
  const password = 'Trustfun123!';
  
  // Check if user exists
  let user = await User.findOne({ email: email.toLowerCase() });
  
  if (user) {
    user.role = 'admin';
    user.permissions = [
      'users:read', 'users:write', 'users:delete',
      'tokens:read', 'tokens:write', 'tokens:delete',
      'trades:read', 'trades:write', 'trades:delete',
      'analytics:read', 'system:read', 'system:write',
      'admin:read', 'admin:write'
    ];
    user.isVerified = true;
    user.isActive = true;
    await user.save();
  } else {
    const hashedPassword = await bcrypt.hash(password, 12);
    
    user = new User({
      email: email.toLowerCase(),
      username,
      password: hashedPassword,
      role: 'admin',
      permissions: [
        'users:read', 'users:write', 'users:delete',
        'tokens:read', 'tokens:write', 'tokens:delete',
        'trades:read', 'trades:write', 'trades:delete',
        'analytics:read', 'system:read', 'system:write',
        'admin:read', 'admin:write'
      ],
      isVerified: true,
      isActive: true,
      lastLogin: new Date(),
      loginAttempts: 0,
      lockUntil: null
    });
    
    await user.save();
  }
  
      // Validate JWT_SECRET is set using secure configuration
    let jwtSecret;
    try {
      const { getJwtSecret } = await import('./config/env.js');
      jwtSecret = getJwtSecret();
    } catch (error) {
      console.error('❌ JWT_SECRET environment variable is required');
      process.exit(1);
    }

  // Generate token
  const token = jwt.sign(
    { userId: user._id, email: user.email, role: user.role, permissions: user.permissions },
    jwtSecret,
    { expiresIn: '24h' }
  );
  
  
  await mongoose.disconnect();
  
} catch (error) {
  console.error('❌ Error:', error.message);
  process.exit(1);
} 