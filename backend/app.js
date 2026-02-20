import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import session from 'express-session';
import MongoStore from 'connect-mongo';
import dotenv from 'dotenv';
// Rate limiting removed for unlimited high-frequency trading
import helmet from 'helmet';
import compression from 'compression';
import morgan from 'morgan';
import fileUpload from 'express-fileupload';
// import path from 'path'; // Removed unused import
// import { fileURLToPath } from 'url'; // Removed unused import
import { Server } from 'socket.io';
import passport from 'passport';
import { configurePassport } from './services/passport-config.js';
import yaml from 'js-yaml';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

// Import consolidated routes
import apiRoutes from './routes/api.js';

import authRoutes from './routes/auth-routes.js';
import externalRoutes from './routes/external-routes.js';
import analyticsRoutes from './routes/analytics-routes.js';
import utilitiesRoutes from './routes/utilities-routes.js';
import referralRoutes from './routes/referral-routes.js';
import tokenRoutes from './routes/token-routes.js';
import creatorRoyaltyRoutes from './routes/creatorRoyalties.js';
// 
// game-highscore-service deleted

// Import services
import priceService from './services/price-service.js';
import imageService from './services/image-service.js';
// import natsService from './services/nats-service.js';
import websocketService from './services/websocket-service.js';
// WebSocketSigningService removed
// Monitoring service removed as per request
// solana-transaction-service deleted

// Import consolidated services
// cacheService removed

// fee-service deleted

// token-service deleted
// graduationService removed as per user request

import referralService from './services/referral-service.js';
import royaltyEngine from './services/royalty-engine.js';

// Import optimized trading system
// trading-service deleted

// Note: Bonding curve progress updater removed - using live metrics scheduler

// Import standardized error handler
import { standardizedErrorHandler } from './utils/standardized-error-handler.js';

// transactionTimeoutMiddleware import removed (depends on deleted services)

// Import API cache middleware
import { apiCache } from './middleware/api-cache.js';

// Import database configuration
import { getMongoConnectionOptions, cleanMongoUri } from './config/db.js';

// Load environment variables
dotenv.config();

// Debug environment variables

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();

// TrustFUN Backend API
// Latest deployment with all syntax errors fixed

// Ensure Express knows it's behind a proxy so secure cookies and protocol work
app.set('trust proxy', 1);

// Disable ETag to prevent 304 on auth/session-sensitive endpoints
app.disable('etag');

// Security middleware
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
      fontSrc: ["'self'", "https://fonts.gstatic.com"],
      imgSrc: ["'self'", "data:", "https:"],
      scriptSrc: ["'self'", "'unsafe-inline'", "'unsafe-eval'"],
      connectSrc: [
        "'self'",
        "wss:",
        "ws:",
        "https:",
        "https://gateway.pinata.cloud",
        "https://*.pinata.cloud",
        "https://*.ipfs.io",
        "https://*.cloudflare-ipfs.com",
        "https://*.dweb.link",
        "https://mainnet.helius-rpc.com",
        "https://rpc.triton.one",
        "https://api.mainnet-beta.solana.com",
        "https://api.coingecko.com",
        "https://api-js.mixpanel.com",
        "https://trustfun.xyz",
        "https://www.trustfun.xyz"
      ],
    },
  },
}));

// Compression middleware
app.use(compression());

// Logging middleware
if (process.env.NODE_ENV !== 'test') {
  app.use(morgan('combined'));
}

// Intercept preview slug at root (gateway may rewrite /api/tokens/Preview -> /Preview)
app.all('/Preview', (req, res) => {
  return res.status(204).end();
});

// Secure CORS configuration based on environment
const getCorsOrigins = () => {
  const env = process.env.NODE_ENV || 'development';

  if (env === 'production') {
    // Production: Only allow specific production domains
    const productionOrigins = [
      'https://trustfun.in',
      'https://www.trustfun.in',
      'https://app.trustfun.in',
      'https://api.trustfun.in',
      'https://trustfun.xyz',
      'https://www.trustfun.xyz',
      'https://api.trustfun.xyz',
      'https://trustfun-2euf.onrender.com',
      'https://trustfun.vercel.app',
      'https://*.vercel.app',
      'https://*.vercel.com',
      'https://trustfun.com'
    ];

    // Add custom CORS_ORIGIN from environment if set
    if (process.env.CORS_ORIGIN) {
      productionOrigins.push(process.env.CORS_ORIGIN);
    }

    // 🔧 DEVELOPMENT FIX: Allow localhost in production for development
    const allowLocalhost = process.env.ALLOW_LOCALHOST_DEV &&
      ['true', 'True', 'TRUE', '1', 'yes', 'Yes', 'YES'].includes(process.env.ALLOW_LOCALHOST_DEV.trim());

    if (allowLocalhost) {
      productionOrigins.push(
        'http://localhost:3000',
        'http://localhost:3001',
        'http://127.0.0.1:3000',
        'http://127.0.0.1:3001',
        'http://localhost:5173',
        'http://127.0.0.1:5173'
      );
    }

    return productionOrigins;
  } else if (env === 'staging') {
    // Staging: Allow staging and production domains
    return [
      'https://trustfun-staging.vercel.app',
      'https://trustfun.in',
      'https://www.trustfun.in'
    ];
  } else {
    // Development: Allow localhost and development domains
    return [
      'http://localhost:3000',
      'http://localhost:3001',
      'http://localhost:5173',
      'http://127.0.0.1:3000',
      'http://127.0.0.1:3001',
      'http://127.0.0.1:5173'
    ];
  }
};

const corsOptions = {
  origin: function (origin, callback) {
    const allowedOrigins = getCorsOrigins();
    const env = process.env.NODE_ENV || 'development';

    // In production, be more strict about origins
    if (env === 'production') {
      // Allow health checks and monitoring requests with no origin
      if (!origin) {
        // For requests with no origin, we'll allow them to pass through
        // The actual request validation will happen in the route handlers
        return callback(null, true);
      }

      // Check if origin is in allowed list
      if (allowedOrigins.includes(origin) ||
        origin.includes('onrender.com') ||
        origin.includes('trustfun') ||
        origin.includes('vercel.app')) {
        callback(null, true);
      } else {
        console.warn(`🚫 CORS blocked origin in production: ${origin}`);
        callback(new Error('Not allowed by CORS'));
      }
    } else {
      // In development/staging, be more permissive but still log
      if (!origin) {
        return callback(null, true);
      }

      if (allowedOrigins.includes(origin)) {
        callback(null, true);
      } else {
        console.warn(`🚫 CORS blocked origin: ${origin}`);
        callback(new Error('Not allowed by CORS'));
      }
    }
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS', 'PATCH', 'HEAD'],
  allowedHeaders: [
    'Content-Type',
    'Authorization',
    'X-Requested-With',
    'X-API-Key',
    'X-Forwarded-For',
    'X-Real-IP'
  ],
  exposedHeaders: ['X-Total-Count', 'X-Rate-Limit-Remaining'],
  maxAge: 86400 // 24 hours
};

// Apply CORS middleware
app.use(cors(corsOptions));

// Additional CORS handling for preflight requests
app.options('*', cors(corsOptions));

// Handle CORS errors gracefully
app.use((err, req, res, next) => {
  if (err.message === 'Not allowed by CORS') {
    console.warn(`🚫 CORS blocked request from ${req.get('Origin')} to ${req.path}`);
    return res.status(403).json({
      success: false,
      error: 'CORS policy violation',
      message: 'Request blocked by CORS policy',
      origin: req.get('Origin'),
      path: req.path
    });
  }
  next(err);
});

// Admin route protection middleware
app.use((req, res, next) => {
  const isAdminRoute = req.path.startsWith('/api/admin') ||
    req.path.startsWith('/admin') ||
    req.path.includes('/emergency/');

  if (isAdminRoute && process.env.NODE_ENV === 'production') {
    const origin = req.get('Origin');
    const adminAllowedOrigins = [
      'https://trustfun.xyz',
      'https://www.trustfun.xyz',
      'https://trustfun.in',
      'https://www.trustfun.in'
    ];

    if (!adminAllowedOrigins.includes(origin)) {
      console.warn(`🚫 Admin route access blocked from: ${origin} to ${req.path}`);
      return res.status(403).json({
        success: false,
        error: 'Admin route access denied',
        message: 'Admin routes are restricted to authorized domains',
        origin: origin,
        path: req.path
      });
    }
  }

  next();
});

// Body parsing middleware with increased limits for image uploads
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// File upload middleware
app.use(fileUpload({
  limits: { fileSize: 50 * 1024 * 1024 }, // 50MB limit
  abortOnLimit: true,
  responseOnLimit: 'File size limit has been reached',
  createParentPath: true,
  useTempFiles: true,
  tempFileDir: '/tmp/',
  debug: process.env.NODE_ENV === 'development'
}));

// Add request size logging middleware
app.use((req, res, next) => {
  if (req.method === 'POST' && req.headers['content-length']) {
    const contentLength = parseInt(req.headers['content-length']);
    const sizeInMB = (contentLength / (1024 * 1024)).toFixed(2);

    if (contentLength > 10 * 1024 * 1024) { // 10MB
    }
  }
  next();
});

// Transaction timeout middleware (apply to all routes)
// app.use(transactionTimeoutMiddleware()); // Removed (depends on deleted services)

// Session configuration
const sessionConfig = {
  secret: process.env.SESSION_SECRET || 'your-secret-key',
  resave: false,
  saveUninitialized: false,
  cookie: {
    secure: process.env.NODE_ENV === 'production',
    httpOnly: true,
    maxAge: 24 * 60 * 60 * 1000, // 24 hours
    sameSite: 'none',
    domain: process.env.COOKIE_DOMAIN || '.trustfun.xyz'
  }
};

// Use MongoDB session store in production if MONGODB_URI is available
if (process.env.NODE_ENV === 'production' && process.env.MONGODB_URI) {
  try {
    const cleanedUrl = cleanMongoUri(process.env.MONGODB_URI);
    const store = MongoStore.create({
      mongoUrl: cleanedUrl,
      ttl: 24 * 60 * 60 // 24 hours
    });

    // Handle session store errors to prevent process crash
    store.on('error', function (error) {
      console.warn('⚠️ MongoDB Session Store Error:', error.message);
    });

    sessionConfig.store = store;
  } catch (error) {
    console.warn('⚠️ Failed to create MongoDB session store, using memory store:', error.message);
  }
} else {
}

app.use(session(sessionConfig));
configurePassport();
app.use(passport.initialize());
app.use(passport.session());

// Rate limiting removed for unlimited high-frequency trading
// const limiter = rateLimit({
//   windowMs: 15 * 60 * 1000, // 15 minutes
//   max: 100, // limit each IP to 100 requests per windowMs
//   message: 'Too many requests from this IP, please try again later.',
//   standardHeaders: true,
//   legacyHeaders: false,
// });

// app.use('/api', limiter);



// Financial routes (includes price calculations)






// Consolidated route mounting
app.use('/api/auth', authRoutes);
app.use('/api/external', externalRoutes);
app.use('/api/analytics', analyticsRoutes);
app.use('/api/utilities', utilitiesRoutes);
app.use('/api/referrals', referralRoutes);
app.use('/api/creator-royalties', creatorRoyaltyRoutes);

// Add backward compatibility route for /api/comments - redirect to utilities
app.get('/api/comments/token/:tokenAddress', async (req, res) => {
  try {
    const { tokenAddress } = req.params;
    const { sortBy = 'likeCount', sortOrder = 'desc', limit = 50, skip = 0 } = req.query;

    const Comment = await import('./models/Comment.js').then(m => m.default);
    const comments = await Comment.getCommentsForToken(tokenAddress, {
      sortBy,
      sortOrder,
      limit: parseInt(limit),
      skip: parseInt(skip)
    });

    res.json({
      success: true,
      data: comments,
      pagination: {
        limit: parseInt(limit),
        skip: parseInt(skip),
        hasMore: comments.length === parseInt(limit)
      }
    });
  } catch (error) {
    console.error('Comments fetch error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch comments'
    });
  }
});

// Monitoring routes are now consolidated into analytics routes (/api/analytics/monitoring/*)

// Token routes
app.use('/api/token', tokenRoutes);

// Add backward compatibility route for /api/tokens (plural) to redirect to /api/token (singular)
app.use('/api/tokens', (req, res, next) => {
  // Rewrite the URL to use the singular form
  req.url = req.url.replace('/tokens', '/token');

  // Log the rewrite for debugging

  next();
}, tokenRoutes);

// NATS example routes
// 

// API cache middleware for performance optimization
app.use('/api', apiCache);

// API routes
app.use('/api', apiRoutes);

// Serve API documentation
app.get('/api/docs', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'api-docs.html'));
});

// Root welcome route
app.get('/', (req, res) => {
  res.status(200).json({ success: true, name: 'TrustFUN API', health: '/health' });
});

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    version: process.env.npm_package_version || '1.0.0'
  });
});

// OpenAPI endpoints removed

// 404 handler for API routes
app.use('/api/*', (req, res) => {
  res.status(404).json({
    error: 'API endpoint not found',
    path: req.path
  });
});



// Error handling middleware
app.use(standardizedErrorHandler);

// Database connection
const connectDB = async () => {

  if (!process.env.MONGODB_URI) {
    console.warn('⚠️ MONGODB_URI not set, skipping database connection');
    return;
  }

  try {
    // Get centralized MongoDB connection configuration
    const { uri, options } = getMongoConnectionOptions();


    const conn = await mongoose.connect(uri, options);


    // Log connection pool status
    const poolStatus = await conn.connection.db.admin().command({ serverStatus: 1 });

  } catch (error) {
    console.error('❌ MongoDB connection error:', error);
    console.warn('⚠️ Continuing without database connection');
  }
};

// Start server
const startServer = async () => {
  try {

    // Try to connect to database (optional)
    await connectDB();

    // Highscore reset removed

    // Enhanced cache service removed


    // Initialize atomic trade service
    // Trading service cleanup removed

    // Note: Price sync service removed - using live metrics scheduler for real-time updates

    // Distributed cache manager functionality consolidated into cacheService

    // Initialize transaction service
    try {
      // Transaction service now initialized as part of tradingService
    } catch (error) {
      console.warn('⚠️ Transaction timeout handling service initialization failed:', error.message);
    }



    // Initialize Price Oracle Service
    try {
      // Price Oracle Service doesn't need initialization - it's ready to use
    } catch (error) {
      console.warn('⚠️ Price Oracle Service initialization failed:', error.message);
    }

    // Cache preloader functionality consolidated into cacheService


    const PORT = process.env.PORT || 5000;
    const server = app.listen(PORT, () => {

      // Authority monitoring disabled
    });

    // Initialize Socket.IO with secure CORS and timeout configuration
    const socketCorsOrigins = getCorsOrigins();
    const io = new Server(server, {
      cors: {
        origin: socketCorsOrigins,
        methods: ["GET", "POST"],
        credentials: true
      },
      // Add timeout and connection configuration
      pingTimeout: 60000, // 60 seconds
      pingInterval: 25000, // 25 seconds
      connectTimeout: 45000, // 45 seconds
      transports: ['websocket', 'polling'],
      allowEIO3: true
    });

    // Set global.io for WebSocket events
    global.io = io;

    // Provide WebSocket instance to NATS bridge before initialization
    // try {
    //   natsService.setWebSocketInstance(io);
    // } catch (e) {
    //   console.warn('⚠️ Failed to set WebSocket instance on NATS service:', e.message);
    // }

    // Initialize consolidated WebSocket service
    await websocketService.init(io);

    // Referral service WebSocket integration is now handled by websocketService

    // Real-time token service is now part of websocketService

    // Note: Bonding curve progress updater removed - using live metrics scheduler

    // Event-driven token manager is now part of websocketService


    // Initialize consolidated services
    try {
      await imageService.init();
    } catch (error) {
      console.warn('⚠️ Consolidated Image service initialization failed:', error.message);
    }

    try {
      await priceService.initialize();
    } catch (error) {
      console.warn('⚠️ Consolidated Price service initialization failed:', error.message);
    }

    try {
      await referralService.init();
    } catch (error) {
      console.warn('⚠️ Consolidated Referral service initialization failed:', error.message);
    }

    try {
      royaltyEngine.init();
      console.log('✅ Royalty Engine initialized');
    } catch (error) {
      console.warn('⚠️ Royalty Engine initialization failed:', error.message);
    }



    // Initialize NATS Cloud service
    // try {
    //   await natsService.initialize();

    //   // Store NATS service in app.locals for monitoring endpoints
    //   app.locals.natsService = natsService;
    //   global.natsService = natsService;
    // } catch (error) {
    //   console.warn('⚠️ NATS Cloud service initialization failed:', error.message);
    // }

    // Solana transaction service init removed

    // Program monitoring disabled

    // Real-time publisher functionality consolidated into websocketService and natsService

    // Initialize Optimized Trading System


    // Initialize consolidated Fee Service
    // Fee service init removed

    // Initialize consolidated Bonding Curve Service


    // Initialize consolidated Token Service
    // Token service init removed

    // Initialize consolidated Graduation Service
    try {
      // graduationService removed as per user request
    } catch (error) {
      console.warn('⚠️ Consolidated Graduation Service initialization failed:', error.message);
    }

    // Initialize consolidated Pool Service



    // Initialize Solana Transaction Service for live streaming trades
    // Live transaction streaming removed (solanaTransactionService deleted)

    // Legacy NATS-WebSocket Bridge removed - using optimized bridge only

    // Initialize NATS Analytics Bridge for real-time analytics
    try {

    } catch (error) {
      console.warn('⚠️ NATS Analytics bridge initialization failed:', error.message);
    }



    // Initialize WebSocket signing service for fast custodial trading
    // WebSocketSigningService removed

    // Socket.IO connection handling
    io.on('connection', (socket) => {
      const socketId = socket.id;

      // Register user with consolidated WebSocket service
      websocketService.addConnection(socketId, socket);

      // Handle room joins/leaves
      socket.on('join-token-room', (tokenId) => {
        websocketService.addToRoom(socketId, `token:${tokenId}`);
        console.debug(`🔌 Socket ${socketId} joined token room: ${tokenId}`);
      });

      socket.on('leave-token-room', (tokenId) => {
        websocketService.removeFromRoom(socketId, `token:${tokenId}`);
        console.debug(`🔌 Socket ${socketId} left token room: ${tokenId}`);
      });

      socket.on('disconnect', () => {

        // Clean up consolidated WebSocket service
        websocketService.removeConnection(socketId);
      });
    });

    // Make io available to routes
    app.set('io', io);

    // Make services available to routes
    // app.locals.cacheService removed
    // app.locals.tradingService removed

    // Live metrics scheduler is now part of websocketService


    // Graceful shutdown
    process.on('SIGTERM', () => {
      server.close(async () => {

        // Stop Event-Driven Token Manager
        try {
          if (websocketService) {
            await websocketService.stop();
          }
        } catch (error) {
          console.warn('⚠️ Error stopping Event-Driven Token Manager:', error.message);
        }

        // Stop LP Fee Monitoring Service
        try {
          if (app.locals.lpFeeMonitoringService) {
            await app.locals.lpFeeMonitoringService.shutdown();
          }
        } catch (error) {
          console.warn('⚠️ Error stopping LP Fee Monitoring Service:', error.message);
        }

        // tradingService stop removed



        try {
          await mongoose.connection.close();
        } catch (closeErr) {
          console.warn('⚠️ Error closing database connection:', closeErr.message);
        } finally {
          process.exit(0);
        }
      });
    });

  } catch (error) {
    console.error('❌ Server startup error:', error);
    console.error('❌ Error stack:', error.stack);
    process.exit(1);
  }
};

// Wrap the entire startup in a try-catch
try {
  startServer();
} catch (error) {
  console.error('❌ Fatal startup error:', error);
  console.error('❌ Error stack:', error.stack);
  process.exit(1);
}

export default app;
// Backend restart trigger - Mon Jul 21 00:23:58 IST 2025
// Backend restart trigger - Mon Jul 21 00:25:41 IST 2025
// Force redeploy
// Force redeploy
