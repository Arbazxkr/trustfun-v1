import logger from './logger.js';

// Error types with comprehensive categorization
const ERROR_TYPES = {
  // Network and infrastructure errors
  NETWORK_TIMEOUT: 'network_timeout',
  NETWORK_CONNECTION: 'network_connection',
  NETWORK_RATE_LIMIT: 'network_rate_limit',
  NETWORK_SERVER_ERROR: 'network_server_error',
  NETWORK_CORS: 'network_cors',
  
  // Authentication and authorization errors
  AUTHENTICATION: 'authentication',
  AUTHORIZATION: 'authorization',
  AUTH_EXPIRED: 'auth_expired',
  AUTH_INVALID_TOKEN: 'auth_invalid_token',
  AUTH_INSUFFICIENT_PERMISSIONS: 'auth_insufficient_permissions',
  
  // Database errors
  DATABASE_CONNECTION: 'database_connection',
  DATABASE_QUERY: 'database_query',
  DATABASE_DUPLICATE: 'database_duplicate',
  DATABASE_VALIDATION: 'database_validation',
  DATABASE_NOT_FOUND: 'database_not_found',
  
  // Blockchain errors
  BLOCKCHAIN_INSUFFICIENT_FUNDS: 'blockchain_insufficient_funds',
  BLOCKCHAIN_TRANSACTION_FAILED: 'blockchain_transaction_failed',
  BLOCKCHAIN_NETWORK_ERROR: 'blockchain_network_error',
  BLOCKCHAIN_CONTRACT_ERROR: 'blockchain_contract_error',
  BLOCKCHAIN_INVALID_SIGNATURE: 'blockchain_invalid_signature',
  BLOCKCHAIN_ACCOUNT_NOT_FOUND: 'blockchain_account_not_found',
  
  // Token and trading errors
  TOKEN_NOT_FOUND: 'token_not_found',
  TOKEN_INSUFFICIENT_BALANCE: 'token_insufficient_balance',
  TOKEN_TRADING_PAUSED: 'token_trading_paused',
  TOKEN_GRADUATION_FAILED: 'token_graduation_failed',
  TOKEN_AUTHORITY_EXPIRED: 'token_authority_expired',
  TOKEN_INVALID_OPERATION: 'token_invalid_operation',
  
  // Validation errors
  VALIDATION: 'validation',
  VALIDATION_INVALID_INPUT: 'validation_invalid_input',
  VALIDATION_REQUIRED_FIELD: 'validation_required_field',
  VALIDATION_INVALID_FORMAT: 'validation_invalid_format',
  VALIDATION_OUT_OF_RANGE: 'validation_out_of_range',
  VALIDATION_INVALID_WALLET: 'validation_invalid_wallet',
  VALIDATION_INVALID_AMOUNT: 'validation_invalid_amount',
  
  // Business logic errors
  BUSINESS_LOGIC: 'business_logic',
  BUSINESS_RATE_LIMIT: 'business_rate_limit',
  BUSINESS_MAINTENANCE: 'business_maintenance',
  BUSINESS_INSUFFICIENT_LIQUIDITY: 'business_insufficient_liquidity',

  
  // System errors
  SYSTEM: 'system',
  SYSTEM_MAINTENANCE: 'system_maintenance',
  SYSTEM_OVERLOAD: 'system_overload',
  SYSTEM_CONFIGURATION: 'system_configuration',
  
  // External service errors
  EXTERNAL_SERVICE: 'external_service',
  EXTERNAL_SERVICE_TIMEOUT: 'external_service_timeout',
  EXTERNAL_SERVICE_UNAVAILABLE: 'external_service_unavailable',
  
  // Unknown errors
  UNKNOWN: 'unknown'
};

// Error severity levels
const ERROR_SEVERITY = {
  LOW: 'low',
  MEDIUM: 'medium',
  HIGH: 'high',
  CRITICAL: 'critical'
};

// User-friendly error messages
const ERROR_MESSAGES = {
  [ERROR_TYPES.NETWORK_TIMEOUT]: {
    message: 'Request timeout - please try again',
    userMessage: 'The request took too long to complete. Please try again.',
    severity: ERROR_SEVERITY.MEDIUM,
    statusCode: 408
  },
  
  [ERROR_TYPES.NETWORK_CONNECTION]: {
    message: 'Network connection error',
    userMessage: 'Unable to connect to the server. Please check your connection.',
    severity: ERROR_SEVERITY.MEDIUM,
    statusCode: 503
  },
  
  [ERROR_TYPES.NETWORK_RATE_LIMIT]: {
    message: 'Rate limit exceeded',
    userMessage: 'Too many requests. Please wait a moment and try again.',
    severity: ERROR_SEVERITY.LOW,
    statusCode: 429
  },
  
  [ERROR_TYPES.NETWORK_SERVER_ERROR]: {
    message: 'Internal server error',
    userMessage: 'Something went wrong on our end. Please try again later.',
    severity: ERROR_SEVERITY.HIGH,
    statusCode: 500
  },
  
  [ERROR_TYPES.AUTHENTICATION]: {
    message: 'Authentication required',
    userMessage: 'Please connect your wallet to continue.',
    severity: ERROR_SEVERITY.MEDIUM,
    statusCode: 401
  },
  
  [ERROR_TYPES.AUTHORIZATION]: {
    message: 'Access denied',
    userMessage: 'You don\'t have permission to perform this action.',
    severity: ERROR_SEVERITY.HIGH,
    statusCode: 403
  },
  
  [ERROR_TYPES.AUTH_EXPIRED]: {
    message: 'Authentication expired',
    userMessage: 'Your session has expired. Please reconnect your wallet.',
    severity: ERROR_SEVERITY.MEDIUM,
    statusCode: 401
  },
  
  [ERROR_TYPES.AUTH_INVALID_TOKEN]: {
    message: 'Invalid authentication token',
    userMessage: 'Your wallet connection is invalid. Please reconnect.',
    severity: ERROR_SEVERITY.MEDIUM,
    statusCode: 401
  },
  
  [ERROR_TYPES.DATABASE_CONNECTION]: {
    message: 'Database connection error',
    userMessage: 'Service temporarily unavailable. Please try again later.',
    severity: ERROR_SEVERITY.HIGH,
    statusCode: 503
  },
  
  [ERROR_TYPES.DATABASE_QUERY]: {
    message: 'Database query error',
    userMessage: 'Unable to process your request. Please try again.',
    severity: ERROR_SEVERITY.MEDIUM,
    statusCode: 500
  },
  
  [ERROR_TYPES.DATABASE_DUPLICATE]: {
    message: 'Resource already exists',
    userMessage: 'This resource already exists.',
    severity: ERROR_SEVERITY.LOW,
    statusCode: 409
  },
  
  [ERROR_TYPES.DATABASE_VALIDATION]: {
    message: 'Validation error',
    userMessage: 'Please check your input and try again.',
    severity: ERROR_SEVERITY.LOW,
    statusCode: 400
  },
  
  [ERROR_TYPES.DATABASE_NOT_FOUND]: {
    message: 'Resource not found',
    userMessage: 'The requested resource was not found.',
    severity: ERROR_SEVERITY.MEDIUM,
    statusCode: 404
  },
  
  [ERROR_TYPES.BLOCKCHAIN_INSUFFICIENT_FUNDS]: {
    message: 'Insufficient funds',
    userMessage: 'Your wallet doesn\'t have enough SOL to complete this transaction.',
    severity: ERROR_SEVERITY.MEDIUM,
    statusCode: 400
  },
  
  [ERROR_TYPES.BLOCKCHAIN_TRANSACTION_FAILED]: {
    message: 'Blockchain transaction failed',
    userMessage: 'The transaction failed on the blockchain. Please try again.',
    severity: ERROR_SEVERITY.MEDIUM,
    statusCode: 400
  },
  
  [ERROR_TYPES.BLOCKCHAIN_NETWORK_ERROR]: {
    message: 'Blockchain network error',
    userMessage: 'There was an issue with the Solana network. Please try again.',
    severity: ERROR_SEVERITY.MEDIUM,
    statusCode: 503
  },
  
  [ERROR_TYPES.BLOCKCHAIN_CONTRACT_ERROR]: {
    message: 'Smart contract error',
    userMessage: 'There was an issue with the smart contract. Please try again.',
    severity: ERROR_SEVERITY.HIGH,
    statusCode: 400
  },
  
  
  [ERROR_TYPES.BLOCKCHAIN_INVALID_SIGNATURE]: {
    message: 'Invalid signature',
    userMessage: 'The transaction signature is invalid. Please try again.',
    severity: ERROR_SEVERITY.MEDIUM,
    statusCode: 400
  },
  
  [ERROR_TYPES.BLOCKCHAIN_ACCOUNT_NOT_FOUND]: {
    message: 'Blockchain account not found',
    userMessage: 'The specified account was not found on the blockchain.',
    severity: ERROR_SEVERITY.MEDIUM,
    statusCode: 404
  },
  
  [ERROR_TYPES.TOKEN_NOT_FOUND]: {
    message: 'Token not found',
    userMessage: 'The requested token could not be found.',
    severity: ERROR_SEVERITY.MEDIUM,
    statusCode: 404
  },
  
  [ERROR_TYPES.TOKEN_INSUFFICIENT_BALANCE]: {
    message: 'Insufficient token balance',
    userMessage: 'You don\'t have enough tokens to complete this transaction.',
    severity: ERROR_SEVERITY.MEDIUM,
    statusCode: 400
  },
  
  [ERROR_TYPES.TOKEN_TRADING_PAUSED]: {
    message: 'Trading paused',
    userMessage: 'Trading for this token is currently paused.',
    severity: ERROR_SEVERITY.LOW,
    statusCode: 400
  },
  
  [ERROR_TYPES.TOKEN_GRADUATION_FAILED]: {
    message: 'Token graduation failed',
    userMessage: 'Token graduation failed. The token may not meet the required criteria.',
    severity: ERROR_SEVERITY.MEDIUM,
    statusCode: 400
  },
  
  [ERROR_TYPES.TOKEN_AUTHORITY_EXPIRED]: {
    message: 'Token authority expired',
    userMessage: 'This token has reached maximum security protection.',
    severity: ERROR_SEVERITY.HIGH,
    statusCode: 400
  },
  
  [ERROR_TYPES.TOKEN_INVALID_OPERATION]: {
    message: 'Invalid token operation',
    userMessage: 'This operation is not allowed for this token.',
    severity: ERROR_SEVERITY.MEDIUM,
    statusCode: 400
  },
  
  [ERROR_TYPES.VALIDATION]: {
    message: 'Validation error',
    userMessage: 'Please check your input and try again.',
    severity: ERROR_SEVERITY.LOW,
    statusCode: 400
  },
  
  [ERROR_TYPES.VALIDATION_INVALID_INPUT]: {
    message: 'Invalid input',
    userMessage: 'Please check your input and try again.',
    severity: ERROR_SEVERITY.LOW,
    statusCode: 400
  },
  
  [ERROR_TYPES.VALIDATION_REQUIRED_FIELD]: {
    message: 'Required field missing',
    userMessage: 'Please fill in all required fields.',
    severity: ERROR_SEVERITY.LOW,
    statusCode: 400
  },
  
  [ERROR_TYPES.VALIDATION_INVALID_FORMAT]: {
    message: 'Invalid format',
    userMessage: 'Please check the format of your input.',
    severity: ERROR_SEVERITY.LOW,
    statusCode: 400
  },
  
  [ERROR_TYPES.VALIDATION_OUT_OF_RANGE]: {
    message: 'Value out of range',
    userMessage: 'The value is outside the allowed range.',
    severity: ERROR_SEVERITY.LOW,
    statusCode: 400
  },
  
  [ERROR_TYPES.VALIDATION_INVALID_WALLET]: {
    message: 'Invalid wallet address',
    userMessage: 'Please provide a valid wallet address.',
    severity: ERROR_SEVERITY.LOW,
    statusCode: 400
  },
  
  [ERROR_TYPES.VALIDATION_INVALID_AMOUNT]: {
    message: 'Invalid amount',
    userMessage: 'Please provide a valid amount.',
    severity: ERROR_SEVERITY.LOW,
    statusCode: 400
  },
  
  [ERROR_TYPES.BUSINESS_LOGIC]: {
    message: 'Business logic error',
    userMessage: 'This operation is not allowed at this time.',
    severity: ERROR_SEVERITY.MEDIUM,
    statusCode: 400
  },
  
  [ERROR_TYPES.BUSINESS_RATE_LIMIT]: {
    message: 'Business rate limit exceeded',
    userMessage: 'You\'ve exceeded the rate limit for this operation.',
    severity: ERROR_SEVERITY.LOW,
    statusCode: 429
  },
  
  [ERROR_TYPES.BUSINESS_MAINTENANCE]: {
    message: 'Service under maintenance',
    userMessage: 'This feature is temporarily unavailable.',
    severity: ERROR_SEVERITY.LOW,
    statusCode: 503
  },
  
  [ERROR_TYPES.BUSINESS_INSUFFICIENT_LIQUIDITY]: {
    message: 'Insufficient liquidity',
    userMessage: 'There is not enough liquidity for this transaction.',
    severity: ERROR_SEVERITY.MEDIUM,
    statusCode: 400
  },
  

  
  [ERROR_TYPES.SYSTEM]: {
    message: 'System error',
    userMessage: 'An unexpected error occurred. Please try again later.',
    severity: ERROR_SEVERITY.HIGH,
    statusCode: 500
  },
  
  [ERROR_TYPES.SYSTEM_MAINTENANCE]: {
    message: 'System maintenance',
    userMessage: 'We\'re currently performing maintenance. Please try again later.',
    severity: ERROR_SEVERITY.MEDIUM,
    statusCode: 503
  },
  
  [ERROR_TYPES.SYSTEM_OVERLOAD]: {
    message: 'System overloaded',
    userMessage: 'Our servers are experiencing high load. Please try again later.',
    severity: ERROR_SEVERITY.MEDIUM,
    statusCode: 503
  },
  
  [ERROR_TYPES.SYSTEM_CONFIGURATION]: {
    message: 'System configuration error',
    userMessage: 'Service temporarily unavailable due to configuration issues.',
    severity: ERROR_SEVERITY.HIGH,
    statusCode: 500
  },
  
  [ERROR_TYPES.EXTERNAL_SERVICE]: {
    message: 'External service error',
    userMessage: 'Unable to connect to external service. Please try again later.',
    severity: ERROR_SEVERITY.MEDIUM,
    statusCode: 503
  },
  
  [ERROR_TYPES.EXTERNAL_SERVICE_TIMEOUT]: {
    message: 'External service timeout',
    userMessage: 'External service is taking too long to respond.',
    severity: ERROR_SEVERITY.MEDIUM,
    statusCode: 503
  },
  
  [ERROR_TYPES.EXTERNAL_SERVICE_UNAVAILABLE]: {
    message: 'External service unavailable',
    userMessage: 'External service is currently unavailable.',
    severity: ERROR_SEVERITY.MEDIUM,
    statusCode: 503
  },
  
  [ERROR_TYPES.UNKNOWN]: {
    message: 'Unknown error',
    userMessage: 'An unexpected error occurred. Please try again or contact support.',
    severity: ERROR_SEVERITY.HIGH,
    statusCode: 500
  }
};

// Error detection patterns
const ERROR_PATTERNS = {
  // Network errors
  'timeout': ERROR_TYPES.NETWORK_TIMEOUT,
  'network error:': ERROR_TYPES.NETWORK_CONNECTION,
  'connection failed': ERROR_TYPES.NETWORK_CONNECTION,
  'connection refused': ERROR_TYPES.NETWORK_CONNECTION,
  'rate limit': ERROR_TYPES.NETWORK_RATE_LIMIT,
  'too many requests': ERROR_TYPES.NETWORK_RATE_LIMIT,
  'server error': ERROR_TYPES.NETWORK_SERVER_ERROR,
  'internal server error': ERROR_TYPES.NETWORK_SERVER_ERROR,
  'cors': ERROR_TYPES.NETWORK_CORS,
  
  // Authentication errors
  'authentication required': ERROR_TYPES.AUTHENTICATION,
  'unauthorized': ERROR_TYPES.AUTHORIZATION,
  'invalid token': ERROR_TYPES.AUTH_INVALID_TOKEN,
  'token expired': ERROR_TYPES.AUTH_EXPIRED,
  'session expired': ERROR_TYPES.AUTH_EXPIRED,
  'insufficient permissions': ERROR_TYPES.AUTH_INSUFFICIENT_PERMISSIONS,
  'access denied': ERROR_TYPES.AUTHORIZATION,
  
  // Database errors
  'database connection': ERROR_TYPES.DATABASE_CONNECTION,
  'database query': ERROR_TYPES.DATABASE_QUERY,
  'duplicate key': ERROR_TYPES.DATABASE_DUPLICATE,
  'validation failed': ERROR_TYPES.DATABASE_VALIDATION,
  'database not found': ERROR_TYPES.DATABASE_NOT_FOUND,
  'mongodb': ERROR_TYPES.DATABASE_QUERY,
  'mongoose': ERROR_TYPES.DATABASE_QUERY,
  
  // Blockchain errors
  'insufficient funds': ERROR_TYPES.BLOCKCHAIN_INSUFFICIENT_FUNDS,
  'transaction failed': ERROR_TYPES.BLOCKCHAIN_TRANSACTION_FAILED,
  'network error': ERROR_TYPES.BLOCKCHAIN_NETWORK_ERROR,
  'contract error': ERROR_TYPES.BLOCKCHAIN_CONTRACT_ERROR,
  'invalid signature': ERROR_TYPES.BLOCKCHAIN_INVALID_SIGNATURE,
  'account not found': ERROR_TYPES.BLOCKCHAIN_ACCOUNT_NOT_FOUND,
  'authority expired': ERROR_TYPES.TOKEN_AUTHORITY_EXPIRED,
  
  // Token errors
  'token not found': ERROR_TYPES.TOKEN_NOT_FOUND,
  'insufficient balance': ERROR_TYPES.TOKEN_INSUFFICIENT_BALANCE,
  'trading paused': ERROR_TYPES.TOKEN_TRADING_PAUSED,
  'graduation failed': ERROR_TYPES.TOKEN_GRADUATION_FAILED,
  'invalid operation': ERROR_TYPES.TOKEN_INVALID_OPERATION,
  
  // Validation errors
  'invalid input': ERROR_TYPES.VALIDATION_INVALID_INPUT,
  'required field': ERROR_TYPES.VALIDATION_REQUIRED_FIELD,
  'invalid input format': ERROR_TYPES.VALIDATION_INVALID_FORMAT,
  'out of range': ERROR_TYPES.VALIDATION_OUT_OF_RANGE,
  'invalid wallet': ERROR_TYPES.VALIDATION_INVALID_WALLET,
  'invalid amount': ERROR_TYPES.VALIDATION_INVALID_AMOUNT,
  
  // Business logic errors
  'not allowed': ERROR_TYPES.BUSINESS_LOGIC,
  'rate limit exceeded': ERROR_TYPES.BUSINESS_RATE_LIMIT,
  'maintenance': ERROR_TYPES.BUSINESS_MAINTENANCE,
  'insufficient liquidity': ERROR_TYPES.BUSINESS_INSUFFICIENT_LIQUIDITY,

  
  // System errors
  'system error': ERROR_TYPES.SYSTEM,
  'system maintenance': ERROR_TYPES.SYSTEM_MAINTENANCE,
  'overloaded': ERROR_TYPES.SYSTEM_OVERLOAD,
  'configuration error': ERROR_TYPES.SYSTEM_CONFIGURATION,
  
  // External service errors
  'external service': ERROR_TYPES.EXTERNAL_SERVICE,
  'service timeout': ERROR_TYPES.EXTERNAL_SERVICE_TIMEOUT,
  'service unavailable': ERROR_TYPES.EXTERNAL_SERVICE_UNAVAILABLE
};

/**
 * Detect error type from error message or object
 * @param {Error|string} error - The error to analyze
 * @returns {string} - The detected error type
 */
function detectErrorType(error) {
  if (!error) return ERROR_TYPES.UNKNOWN;
  
  const message = (error.message || error.toString() || '').toLowerCase();
  
  // Check for specific error patterns
  for (const [pattern, errorType] of Object.entries(ERROR_PATTERNS)) {
    if (message.includes(pattern)) {
      return errorType;
    }
  }
  
  // Check for HTTP status codes
  if (error.status) {
    switch (error.status) {
      case 400:
        return ERROR_TYPES.VALIDATION;
      case 401:
        return ERROR_TYPES.AUTHENTICATION;
      case 403:
        return ERROR_TYPES.AUTHORIZATION;
      case 404:
        return ERROR_TYPES.DATABASE_NOT_FOUND;
      case 408:
        return ERROR_TYPES.NETWORK_TIMEOUT;
      case 409:
        return ERROR_TYPES.DATABASE_DUPLICATE;
      case 429:
        return ERROR_TYPES.NETWORK_RATE_LIMIT;
      case 500:
        return ERROR_TYPES.SYSTEM;
      case 503:
        return ERROR_TYPES.SYSTEM_MAINTENANCE;
    }
  }
  
  // Check for MongoDB errors
  if (error.name === 'ValidationError') {
    return ERROR_TYPES.DATABASE_VALIDATION;
  }
  
  if (error.name === 'MongoError') {
    if (error.code === 11000) {
      return ERROR_TYPES.DATABASE_DUPLICATE;
    }
    return ERROR_TYPES.DATABASE_QUERY;
  }
  
  return ERROR_TYPES.UNKNOWN;
}

/**
 * Get error information with user-friendly messages
 * @param {Error|string} error - The error to process
 * @returns {Object} - Error information
 */
function getErrorInfo(error) {
  const errorType = detectErrorType(error);
  const errorInfo = ERROR_MESSAGES[errorType] || ERROR_MESSAGES[ERROR_TYPES.UNKNOWN];
  
  return {
    type: errorType,
    message: errorInfo.message,
    userMessage: errorInfo.userMessage,
    severity: errorInfo.severity,
    statusCode: errorInfo.statusCode,
    originalError: error
  };
}

// Error handler middleware
function errorHandler(err, req, res, /* next */) {
  // Get error information
  const errorInfo = getErrorInfo(err);
  
  // Log error with comprehensive context
  logger.error('Error occurred:', {
    error: errorInfo.message,
    type: errorInfo.type,
    severity: errorInfo.severity,
    statusCode: errorInfo.statusCode,
    url: req.url,
    method: req.method,
    ip: req.ip,
    userAgent: req.get('User-Agent'),
    timestamp: new Date().toISOString(),
    requestId: req.id || 'unknown',
    stack: process.env.NODE_ENV === 'development' ? err.stack : undefined,
    originalError: err.message || err.toString()
  });

  // Send error response
  const errorResponse = {
    error: {
      type: errorInfo.type,
      message: errorInfo.userMessage,
      severity: errorInfo.severity,
      timestamp: new Date().toISOString(),
      requestId: req.id || 'unknown'
    }
  };

  // Add validation errors if present
  if (err.errors && typeof err.errors === 'object') {
    errorResponse.error.validationErrors = Object.keys(err.errors).map(key => ({
      field: key,
      message: err.errors[key].message
    }));
  }

  // Add technical details in development
  if (process.env.NODE_ENV === 'development') {
    errorResponse.error.technical = {
      message: errorInfo.message,
      stack: err.stack,
      originalError: err.message || err.toString()
    };
  }

  res.status(errorInfo.statusCode).json(errorResponse);
}

// Export error types and severity for use in other modules
export { ERROR_TYPES, ERROR_SEVERITY, detectErrorType, getErrorInfo, errorHandler }; 