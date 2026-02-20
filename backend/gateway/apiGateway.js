/**
 * API Gateway - Centralized API management with versioning and abstraction
 * Provides a clean interface between frontend and backend with backward compatibility
 */

import express from 'express';
// Removed unused import: rateLimit
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import morgan from 'morgan';
import session from 'express-session';

// Import middleware
import { sanitizeInput } from '../middleware/validation.js';
import { sendErrorResponse, ERROR_TYPES } from '../utils/standardized-error-handler.js';

// Import API versions
import v1Routes from './versions/v1/index.js';
import v2Routes from './versions/v2/index.js';

// Import additional routes


// Import monitoring and analytics
import { APIMetrics } from './monitoring/api-metrics.js';
import { APICache } from './caching/api-cache.js';
// Rate limiting removed for unlimited high-frequency trading
// import { APIRateLimiter } from './rateLimiting/api-rate-limiter.js';

class APIGateway {
  constructor() {
    this.app = express();
    this.metrics = new APIMetrics();
    this.cache = new APICache();
    // Rate limiting removed for unlimited high-frequency trading
    // this.rateLimiter = new APIRateLimiter();
    this.isInitialized = false;
  }

  /**
   * Initialize the API Gateway
   */
  async initialize() {
    if (this.isInitialized) return;

    try {
      // Initialize components
      await this.cache.initialize();
      // Rate limiting removed for unlimited high-frequency trading
      // await this.rateLimiter.initialize();
      await this.metrics.initialize();

      // Setup middleware
      this.setupMiddleware();
      
      // Setup routes
      this.setupRoutes();
      
      // Setup error handling
      this.setupErrorHandling();

      this.isInitialized = true;
      
    } catch (error) {
      console.error('❌ Failed to initialize API Gateway:', error);
      throw error;
    }
  }

  /**
   * Setup middleware stack
   */
  setupMiddleware() {
    // Security middleware
    this.app.use(helmet({
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          styleSrc: ["'self'", "'unsafe-inline'"],
          scriptSrc: ["'self'"],
          imgSrc: ["'self'", "data:", "https:"],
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
      crossOriginEmbedderPolicy: false,
    }));

    // CORS configuration
    this.app.use(cors({
      origin: process.env.FRONTEND_URL || 'http://localhost:5173',
      credentials: true,
      methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'],
      allowedHeaders: ['Content-Type', 'Authorization'],
    }));

    // Session for gateway so cookie auth works on versioned routes
    this.app.use(session({
      secret: process.env.SESSION_SECRET || 'trustfun-dev-secret',
      resave: false,
      saveUninitialized: true,
      cookie: { httpOnly: true, secure: true, sameSite: 'none' }
    }));

    // Compression
    this.app.use(compression());

    // Logging
    this.app.use(morgan('combined', {
      stream: {
        write: (message) => {
          this.metrics.logRequest(message);
        }
      }
    }));

    // Request parsing
    this.app.use(express.json({ limit: '10mb' }));
    this.app.use(express.urlencoded({ extended: true, limit: '10mb' }));

    // Input sanitization
    this.app.use(sanitizeInput);

    // Request tracking
    this.app.use((req, res, next) => {
      req.requestId = this.generateRequestId();
      req.startTime = Date.now();
      
      // Add request tracking headers
      res.setHeader('X-Request-ID', req.requestId);
      res.setHeader('X-API-Version', req.headers['x-api-version'] || 'v1');
      
      next();
    });

    // Response tracking
    this.app.use((req, res, next) => {
      const originalSend = res.send;
      res.send = function(data) {
        const duration = Date.now() - req.startTime;
        
        // Track metrics
        this.metrics.trackResponse(req, res, duration);
        
        // Add performance headers
        res.setHeader('X-Response-Time', `${duration}ms`);
        
        return originalSend.call(this, data);
      }.bind(this);
      
      next();
    });
  }

  /**
   * Setup API routes with versioning
   */
  setupRoutes() {
    // Health check endpoint
    this.app.get('/health', (req, res) => {
      res.json({
        status: 'healthy',
        timestamp: new Date().toISOString(),
        version: process.env.npm_package_version || '1.0.0',
        uptime: process.uptime(),
        memory: process.memoryUsage(),
        cache: this.cache.getStatus(),
        // rateLimiter: this.rateLimiter.getStatus() // Rate limiting removed
      });
    });

    // API versioning middleware
    this.app.use('/api', (req, res, next) => {
      // Determine API version
      const version = this.determineAPIVersion(req);
      req.apiVersion = version;
      
      // Add version to response headers
      res.setHeader('X-API-Version', version);
      
      next();
    });

    // Version-specific routes (rate limiting removed)
    this.app.use('/api/v1', v1Routes);
    this.app.use('/api/v2', v2Routes);

    // Default to v1 for backward compatibility
    this.app.use('/api', v1Routes);

    // Mount anchor routes


    // Legacy endpoint support
    this.setupLegacyEndpoints();
  }

  /**
   * Determine API version from request
   */
  determineAPIVersion(req) {
    // Priority order: header > query param > default
    const headerVersion = req.headers['x-api-version'];
    const queryVersion = req.query.version;
    
    if (headerVersion && this.isValidVersion(headerVersion)) {
      return headerVersion;
    }
    
    if (queryVersion && this.isValidVersion(queryVersion)) {
      return queryVersion;
    }
    
    return 'v1'; // Default version
  }

  /**
   * Validate API version
   */
  isValidVersion(version) {
    const validVersions = ['v1', 'v2'];
    return validVersions.includes(version);
  }

  /**
   * Setup legacy endpoints for backward compatibility
   */
  setupLegacyEndpoints() {
    // Legacy token endpoints
    this.app.get('/tokens', async (req, res) => {
      try {
        // Redirect to v1 API
        req.url = '/api/v1/tokens';
        return this.app._router.handle(req, res);
      } catch (error) {
        sendErrorResponse(res, ERROR_TYPES.SERVER, 'Legacy endpoint error', error);
      }
    });

    // Legacy user endpoints
    this.app.post('/connect-wallet', async (req, res) => {
      try {
        // Redirect to v1 API
        req.url = '/api/v1/users/connect-wallet';
        return this.app._router.handle(req, res);
      } catch (error) {
        sendErrorResponse(res, ERROR_TYPES.SERVER, 'Legacy endpoint error', error);
      }
    });

    // Add more legacy endpoints as needed
  }

  /**
   * Setup error handling
   */
  setupErrorHandling() {
    // 404 handler
    this.app.use((req, res) => {
      if (!res.headersSent) {
        sendErrorResponse(res, ERROR_TYPES.NOT_FOUND, 'API endpoint not found', {
          path: req.path,
          method: req.method,
          version: req.apiVersion
        });
      }
    });

    // Global error handler
    this.app.use((error, req, res) => {
      console.error('API Gateway Error:', error);
      
      if (!res.headersSent) {
        sendErrorResponse(res, ERROR_TYPES.SERVER, 'Internal server error', error);
      }
    });
  }

  /**
   * Generate unique request ID
   */
  generateRequestId() {
    return `req_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * Get gateway status
   */
  getStatus() {
    return {
      isInitialized: this.isInitialized,
      cache: this.cache.getStatus(),
      // rateLimiter: this.rateLimiter.getStatus(), // Rate limiting removed
      metrics: this.metrics.getStatus()
    };
  }

  /**
   * Graceful shutdown
   */
  async shutdown() {
    
    try {
      await this.cache.shutdown();
      // Rate limiting removed for unlimited high-frequency trading
      // await this.rateLimiter.shutdown();
      await this.metrics.shutdown();
      
    } catch (error) {
      console.error('❌ Error during API Gateway shutdown:', error);
    }
  }
}

// Export singleton instance
const apiGateway = new APIGateway();
export default apiGateway; 