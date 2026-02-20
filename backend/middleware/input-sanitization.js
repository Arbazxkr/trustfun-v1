/**
 * Comprehensive Input Sanitization Middleware
 * Prevents XSS, injection attacks, and malicious content
 */

import { 
  sanitizeUserInput,
  sanitizeSearchQuery 
} from '../utils/sanitization.js';

/**
 * Sanitize request body data
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 * @param {Function} next - Express next function
 */
export const sanitizeRequestBody = (req, res, next) => {
  try {
    if (req.body && typeof req.body === 'object') {
      const sanitizedBody = {};
      
      for (const [key, value] of Object.entries(req.body)) {
        if (typeof value === 'string') {
          // Sanitize string values
          sanitizedBody[key] = sanitizeUserInput(value);
        } else if (typeof value === 'object' && value !== null) {
          // Recursively sanitize nested objects
          sanitizedBody[key] = sanitizeObject(value);
        } else {
          // Keep non-string values as-is
          sanitizedBody[key] = value;
        }
      }
      
      req.body = sanitizedBody;
    }
    
    next();
  } catch (error) {
    console.error('Error sanitizing request body:', error);
    next(error);
  }
};

/**
 * Sanitize query parameters
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 * @param {Function} next - Express next function
 */
export const sanitizeQueryParams = (req, res, next) => {
  try {
    if (req.query && typeof req.query === 'object') {
      const sanitizedQuery = {};
      
      for (const [key, value] of Object.entries(req.query)) {
        if (typeof value === 'string') {
          // Special handling for search queries
          if (key.toLowerCase().includes('search') || key.toLowerCase().includes('query')) {
            sanitizedQuery[key] = sanitizeSearchQuery(value);
          } else {
            sanitizedQuery[key] = sanitizeUserInput(value);
          }
        } else if (Array.isArray(value)) {
          // Sanitize array values
          sanitizedQuery[key] = value.map(item => 
            typeof item === 'string' ? sanitizeUserInput(item) : item
          );
        } else {
          sanitizedQuery[key] = value;
        }
      }
      
      req.query = sanitizedQuery;
    }
    
    next();
  } catch (error) {
    console.error('Error sanitizing query parameters:', error);
    next(error);
  }
};

/**
 * Sanitize URL parameters
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 * @param {Function} next - Express next function
 */
export const sanitizeUrlParams = (req, res, next) => {
  try {
    if (req.params && typeof req.params === 'object') {
      const sanitizedParams = {};
      
      for (const [key, value] of Object.entries(req.params)) {
        if (typeof value === 'string') {
          sanitizedParams[key] = sanitizeUserInput(value);
        } else {
          sanitizedParams[key] = value;
        }
      }
      
      req.params = sanitizedParams;
    }
    
    next();
  } catch (error) {
    console.error('Error sanitizing URL parameters:', error);
    next(error);
  }
};

/**
 * Sanitize headers (for user-generated headers)
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 * @param {Function} next - Express next function
 */
export const sanitizeHeaders = (req, res, next) => {
  try {
    // Only sanitize user-generated headers, not system headers
    const userHeaders = ['x-custom-header', 'x-user-data', 'x-token-info'];
    
    for (const header of userHeaders) {
      if (req.headers[header]) {
        req.headers[header] = sanitizeUserInput(req.headers[header]);
      }
    }
    
    next();
  } catch (error) {
    console.error('Error sanitizing headers:', error);
    next(error);
  }
};

/**
 * Recursively sanitize nested objects
 * @param {Object} obj - Object to sanitize
 * @returns {Object} - Sanitized object
 */
function sanitizeObject(obj) {
  if (Array.isArray(obj)) {
    return obj.map(item => 
      typeof item === 'string' ? sanitizeUserInput(item) : 
      typeof item === 'object' && item !== null ? sanitizeObject(item) : item
    );
  }
  
  const sanitized = {};
  for (const [key, value] of Object.entries(obj)) {
    if (typeof value === 'string') {
      sanitized[key] = sanitizeUserInput(value);
    } else if (typeof value === 'object' && value !== null) {
      sanitized[key] = sanitizeObject(value);
    } else {
      sanitized[key] = value;
    }
  }
  
  return sanitized;
}

/**
 * Comprehensive sanitization middleware for all input
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 * @param {Function} next - Express next function
 */
export const comprehensiveSanitization = (req, res, next) => {
  try {
    // Sanitize all input sources
    sanitizeRequestBody(req, res, () => {
      sanitizeQueryParams(req, res, () => {
        sanitizeUrlParams(req, res, () => {
          sanitizeHeaders(req, res, next);
        });
      });
    });
  } catch (error) {
    console.error('Error in comprehensive sanitization:', error);
    next(error);
  }
};

/**
 * Token-specific sanitization middleware
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 * @param {Function} next - Express next function
 */
export const sanitizeTokenInput = (req, res, next) => {
  try {
    if (req.body) {
      // Sanitize token-specific fields
      if (req.body.name) {
        req.body.name = sanitizeUserInput(req.body.name);
      }
      
      if (req.body.symbol) {
        req.body.symbol = sanitizeUserInput(req.body.symbol);
      }
      
      if (req.body.description) {
        req.body.description = sanitizeUserInput(req.body.description);
      }
      
      if (req.body.creatorName) {
        req.body.creatorName = sanitizeUserInput(req.body.creatorName);
      }
      
      if (req.body.twitterHandle) {
        req.body.twitterHandle = sanitizeUserInput(req.body.twitterHandle);
      }
      
      if (req.body.telegramHandle) {
        req.body.telegramHandle = sanitizeUserInput(req.body.telegramHandle);
      }
    }
    
    next();
  } catch (error) {
    console.error('Error sanitizing token input:', error);
    next(error);
  }
};

/**
 * User input sanitization middleware
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 * @param {Function} next - Express next function
 */
export const sanitizeUserInputMiddleware = (req, res, next) => {
  try {
    if (req.body) {
      // Sanitize user-specific fields
      if (req.body.username) {
        req.body.username = sanitizeUserInput(req.body.username);
      }
      
      if (req.body.email) {
        req.body.email = sanitizeUserInput(req.body.email);
      }
      
      if (req.body.bio) {
        req.body.bio = sanitizeUserInput(req.body.bio);
      }
      
      if (req.body.website) {
        req.body.website = sanitizeUserInput(req.body.website);
      }
    }
    
    next();
  } catch (error) {
    console.error('Error sanitizing user input:', error);
    next(error);
  }
};

/**
 * Search input sanitization middleware
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 * @param {Function} next - Express next function
 */
export const sanitizeSearchInput = (req, res, next) => {
  try {
    if (req.query.search) {
      req.query.search = sanitizeSearchQuery(req.query.search);
    }
    
    if (req.query.q) {
      req.query.q = sanitizeSearchQuery(req.query.q);
    }
    
    if (req.query.query) {
      req.query.query = sanitizeSearchQuery(req.query.query);
    }
    
    next();
  } catch (error) {
    console.error('Error sanitizing search input:', error);
    next(error);
  }
};

export default {
  sanitizeRequestBody,
  sanitizeQueryParams,
  sanitizeUrlParams,
  sanitizeHeaders,
  comprehensiveSanitization,
  sanitizeTokenInput,
  sanitizeUserInputMiddleware,
  sanitizeSearchInput
}; 