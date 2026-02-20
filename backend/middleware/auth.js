import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { getJwtSecret } from '../config/env.js';
// Removed unused imports: sendErrorResponse, ERROR_TYPES
import { PublicKey } from '@solana/web3.js';
import nacl from 'tweetnacl';
import bs58 from 'bs58';


// Get validated JWT secret
const getSecret = () => {
  try {
    const secret = getJwtSecret();
    
    // 🔒 ADDITIONAL SECURITY: Runtime validation
    if (!secret || typeof secret !== 'string') {
      throw new Error('JWT secret must be a valid string');
    }
    
    // 🔒 ADDITIONAL SECURITY: Check for environment-specific weak secrets
    if (process.env.NODE_ENV === 'production') {
      const weakProductionSecrets = [
        'dev',
        'test',
        'development',
        'staging',
        'localhost',
        '127.0.0.1',
        'example',
        'sample',
        'demo'
      ];
      
      const lowerSecret = secret.toLowerCase();
      for (const weakSecret of weakProductionSecrets) {
        if (lowerSecret.includes(weakSecret)) {
          throw new Error(`Production JWT secret contains weak pattern: "${weakSecret}"`);
        }
      }
    }
    
    return secret;
  } catch (error) {
    // SECURITY: Don't log error details to prevent information disclosure
    console.error('JWT Secret configuration error: Secret not properly configured');
    throw new Error('JWT Secret configuration error: Secret not properly configured');
  }
};

/**
 * Verify Solana wallet signature
 * @param {string} message - Original message that was signed
 * @param {string} signature - Base58 encoded signature
 * @param {string} publicKey - Base58 encoded public key
 * @returns {boolean} - True if signature is valid
 */
export const verifySignature = (message, signature, publicKey) => {
  try {
    // Validate inputs
    if (!message || !signature || !publicKey) {
      console.error('Missing required parameters for signature verification');
      return false;
    }

    // Validate public key format
    let pubKey;
    try {
      pubKey = new PublicKey(publicKey);
    } catch (error) {
      console.error('Invalid public key format:', error.message);
      return false;
    }

    // Convert signature from base58 to Uint8Array
    let sigBytes;
    try {
      sigBytes = bs58.decode(signature);
    } catch (error) {
      console.error('Invalid signature format:', error.message);
      return false;
    }

    // Convert message to Uint8Array
    const messageBytes = new TextEncoder().encode(message);

    // Verify signature using nacl
    const isValid = nacl.sign.detached.verify(
      messageBytes,
      sigBytes,
      pubKey.toBytes()
    );

    if (!isValid) {
      console.warn('Signature verification failed for wallet:', publicKey);
    }

    return isValid;
  } catch (error) {
    console.error('Error verifying signature:', error);
    return false;
  }
};

/**
 * Verify JWT token and attach user to request (simplified like trustfun)
 */
export const authenticateJWT = async (req, res, next) => {
  try {
    // Get token from header
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ 
        error: 'Access denied. No token provided.',
        code: 'NO_TOKEN'
      });
    }

    const token = authHeader.substring(7); // Remove 'Bearer ' prefix

    // Get validated JWT secret
    const secret = getSecret();

    // Verify token
    const decoded = jwt.verify(token, secret);
    
    // Simple validation like trustfun - just check if address exists
    if (!decoded.address) {
      return res.status(401).json({ 
        error: 'Invalid token. No wallet address.',
        code: 'INVALID_TOKEN'
      });
    }

    // Attach wallet info to request (no database lookup)
    req.user = { 
      wallet: decoded.address,
      roles: decoded.roles || ['user']
    };
    req.token = token;
    
    next();
  } catch (error) {
    if (error.name === 'JsonWebTokenError') {
      return res.status(401).json({ 
        error: 'Invalid token.',
        code: 'INVALID_TOKEN'
      });
    }
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({ 
        error: 'Token expired.',
        code: 'TOKEN_EXPIRED'
      });
    }
    
    console.error('JWT Authentication error:', error.message);
    return res.status(500).json({ 
      error: 'Authentication failed.',
      code: 'AUTH_ERROR'
    });
  }
};

/**
 * Allow session-based or JWT-based authentication (simplified like
 * - If Authorization: Bearer is present, validate JWT (re-uses authenticateJWT)
 * - Otherwise, accept a valid session created by connect-wallet
 */
export const authenticateSessionOrJWT = async (req, res, next) => {
  // Prefer JWT if provided
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    return authenticateJWT(req, res, next);
  }

  try {
    // Check session for wallet identity
    const sessionWallet = req.session?.walletAddress || req.session?.user?.wallet;
    if (!sessionWallet) {
      // Fallback for gateway: accept buyerWallet in body when no session/JWT
      const bodyWallet = req.body?.buyerWallet;
      if (bodyWallet) {
        req.user = { wallet: bodyWallet };
        return next();
      }
      return res.status(401).json({
        error: 'Access denied. No session.',
        code: 'NO_TOKEN'
      });
    }

    // Simple wallet-based authentication like trustfun (no database lookup)
    req.user = { wallet: sessionWallet };
    return next();
  } catch (error) {
    return res.status(401).json({
      error: 'Authentication failed',
      code: 'AUTH_FAILED'
    });
  }
};

/**
 * Require admin role (simplified for wallet-based authentication)
 */
export const requireAdmin = async (req, res, next) => {
  try {
    // First authenticate JWT
    await authenticateJWT(req, res, (err) => {
      if (err) return next(err);
    });

    // Check if user has admin role in JWT
    if (!req.user || !req.user.roles || !req.user.roles.includes('admin')) {
      return res.status(403).json({ 
        error: 'Access denied. Admin privileges required.',
        code: 'ADMIN_REQUIRED'
      });
    }

    next();
  } catch (error) {
    console.error('Admin authentication error:', error.message);
    return res.status(500).json({ 
      error: 'Admin authentication failed.',
      code: 'ADMIN_AUTH_ERROR'
    });
  }
};

/**
 * Require specific admin permission
 */
export const requirePermission = (permission) => {
  return async (req, res, next) => {
    try {
      // First require admin role
      await requireAdmin(req, res, (err) => {
        if (err) return next(err);
      });

      // Check specific permission
      if (!req.user.permissions || !req.user.permissions.includes(permission)) {
        return res.status(403).json({ 
          error: `Access denied. Permission '${permission}' required.`,
          code: 'PERMISSION_DENIED',
          requiredPermission: permission
        });
      }

      next();
    } catch (error) {
      // SECURITY: Don't log full error details to prevent information disclosure
      console.error('Permission check error: Permission check failed');
      return res.status(500).json({ 
        error: 'Permission check failed.',
        code: 'PERMISSION_ERROR'
      });
    }
  };
};

/**
 * Require any of the specified permissions
 */
export const requireAnyPermission = (permissions) => {
  return async (req, res, next) => {
    try {
      // First require admin role
      await requireAdmin(req, res, (err) => {
        if (err) return next(err);
      });

      // Check if user has any of the required permissions
      const hasPermission = permissions.some(permission => 
        req.user.permissions && req.user.permissions.includes(permission)
      );

      if (!hasPermission) {
        return res.status(403).json({ 
          error: `Access denied. One of these permissions required: ${permissions.join(', ')}`,
          code: 'PERMISSION_DENIED',
          requiredPermissions: permissions
        });
      }

      next();
    } catch (error) {
      console.error('Permission check error:', error);
      return res.status(500).json({ 
        error: 'Permission check failed.',
        code: 'PERMISSION_ERROR'
      });
    }
  };
};

/**
 * Generate JWT token for user (simplified like trustfun)
 */
export const generateToken = (user) => {
  // Handle both old user objects and new simplified payloads
  const payload = user._id ? {
    // Old format - user object from database
    userId: user._id,
    email: user.email,
    roles: user.roles || [],
    permissions: user.permissions || []
  } : {
    // New format - simplified payload like trustfun
    address: user.address || user.wallet,
    roles: user.roles || ['user'],
    iat: Math.floor(Date.now() / 1000),
    exp: Math.floor(Date.now() / 1000) + (30 * 24 * 60 * 60) // 30 days
  };

  // Get validated JWT secret
  const secret = getSecret();

  return jwt.sign(payload, secret, { 
    expiresIn: '30d' // Token expires in 30 days like trustfun
  });
};

/**
 * Refresh JWT token
 */
export const refreshToken = async (req, res, next) => {
  try {
    // Verify current token
    await authenticateJWT(req, res, (err) => {
      if (err) return next(err);
    });

    // Generate new token
    const newToken = generateToken(req.user);

    res.json({
      success: true,
      token: newToken,
      user: {
        id: req.user._id,
        email: req.user.email,
        roles: req.user.roles,
        permissions: req.user.permissions
      }
    });
  } catch (error) {
    console.error('Token refresh error:', error);
    res.status(500).json({ 
      error: 'Token refresh failed.',
      code: 'REFRESH_ERROR'
    });
  }
};

/**
 * Logout (blacklist token)
 */
export const logout = async (req, res) => {
  try {
    // In a production system, you'd want to blacklist the token
    // For now, we'll just return success
    res.json({
      success: true,
      message: 'Logged out successfully'
    });
  } catch (error) {
    console.error('Logout error:', error);
    res.status(500).json({ 
      error: 'Logout failed.',
      code: 'LOGOUT_ERROR'
    });
  }
};

/**
 * Authentication Operations - NO RATE LIMITING
 * Critical operations like adminLogin and connectWallet should not be rate limited
 * to ensure users can always access the platform
 */

/**
 * Audit logging for admin actions
 */
export const auditLog = (action) => {
  return (req, res, next) => {
    const auditData = {
      action,
      userId: req.user?._id,
      userEmail: req.user?.email,
      ip: req.ip,
      userAgent: req.get('User-Agent'),
      timestamp: new Date(),
      method: req.method,
      path: req.path,
      body: req.body,
      params: req.params,
      query: req.query
    };

    // Log admin actions for security audit

    // In production, you'd want to store this in a separate audit log collection
    // await AuditLog.create(auditData);

    next();
  };
}; 

/**
 * Require wallet signature verification for sensitive operations
 * @param {string} messageField - Field name containing the message to verify
 * @param {string} signatureField - Field name containing the signature
 * @param {string} walletField - Field name containing the wallet address
 */
export const requireWalletSignature = (messageField = 'message', signatureField = 'signature', walletField = 'wallet') => {
  return async (req, res, next) => {
    try {
      const message = req.body[messageField];
      const signature = req.body[signatureField];
      const wallet = req.body[walletField] || req.user?.wallet;

      if (!message || !signature || !wallet) {
        return res.status(400).json({
          success: false,
          error: 'Message, signature, and wallet address are required for this operation',
          code: 'MISSING_SIGNATURE_DATA'
        });
      }

      // Verify the signature
      const isValidSignature = verifySignature(message, signature, wallet);
      if (!isValidSignature) {
        return res.status(401).json({
          success: false,
          error: 'Invalid wallet signature',
          code: 'INVALID_SIGNATURE'
        });
      }

      // Add verified wallet to request
      req.verifiedWallet = wallet;
      next();
    } catch (error) {
      console.error('Wallet signature verification error:', error);
      return res.status(500).json({
        success: false,
        error: 'Signature verification failed',
        code: 'SIGNATURE_VERIFICATION_ERROR'
      });
    }
  };
};

/**
 * Require both JWT authentication and wallet signature verification
 */
export const requireAuthAndSignature = (messageField = 'message', signatureField = 'signature', walletField = 'wallet') => {
  return async (req, res, next) => {
    try {
      // First authenticate JWT
      await authenticateJWT(req, res, (err) => {
        if (err) return next(err);
      });

      // Then verify wallet signature
      await requireWalletSignature(messageField, signatureField, walletField)(req, res, next);
    } catch (error) {
      console.error('Auth and signature verification error:', error);
      return res.status(500).json({
        success: false,
        error: 'Authentication and signature verification failed',
        code: 'AUTH_SIGNATURE_ERROR'
      });
    }
  };
}; 