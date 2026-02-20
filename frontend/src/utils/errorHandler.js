// Centralized Error Handling System
// Provides consistent error messages and handling across all components

// Error types and their user-friendly messages
export const ERROR_TYPES = {
  // Network errors
  NETWORK_TIMEOUT: 'network_timeout',
  NETWORK_CONNECTION: 'network_connection',
  NETWORK_RATE_LIMIT: 'network_rate_limit',
  NETWORK_SERVER_ERROR: 'network_server_error',
  
  // Authentication errors
  AUTH_REQUIRED: 'auth_required',
  AUTH_INVALID: 'auth_invalid',
  AUTH_EXPIRED: 'auth_expired',
  AUTH_INSUFFICIENT_PERMISSIONS: 'auth_insufficient_permissions',
  
  // Blockchain errors
  BLOCKCHAIN_INSUFFICIENT_FUNDS: 'blockchain_insufficient_funds',
  BLOCKCHAIN_TRANSACTION_FAILED: 'blockchain_transaction_failed',
  BLOCKCHAIN_NETWORK_ERROR: 'blockchain_network_error',
  BLOCKCHAIN_CONTRACT_ERROR: 'blockchain_contract_error',
  BLOCKCHAIN_REENTRANCY: 'blockchain_reentrancy',
  
  // Token errors
  TOKEN_NOT_FOUND: 'token_not_found',
  TOKEN_INSUFFICIENT_BALANCE: 'token_insufficient_balance',
  TOKEN_TRADING_PAUSED: 'token_trading_paused',
  TOKEN_GRADUATION_FAILED: 'token_graduation_failed',
  TOKEN_AUTHORITY_EXPIRED: 'token_authority_expired',
  
  // Validation errors
  VALIDATION_INVALID_INPUT: 'validation_invalid_input',
  VALIDATION_REQUIRED_FIELD: 'validation_required_field',
  VALIDATION_INVALID_FORMAT: 'validation_invalid_format',
  VALIDATION_OUT_OF_RANGE: 'validation_out_of_range',
  
  // Business logic errors
  BUSINESS_LOGIC_ERROR: 'business_logic_error',
  BUSINESS_RATE_LIMIT: 'business_rate_limit',
  BUSINESS_MAINTENANCE: 'business_maintenance',
  
  // System errors
  SYSTEM_ERROR: 'system_error',
  SYSTEM_MAINTENANCE: 'system_maintenance',
  SYSTEM_OVERLOAD: 'system_overload',
  
  // Unknown errors
  UNKNOWN_ERROR: 'unknown_error'
};

// Error severity levels
export const ERROR_SEVERITY = {
  LOW: 'low',
  MEDIUM: 'medium',
  HIGH: 'high',
  CRITICAL: 'critical'
};

// User-friendly error messages
const ERROR_MESSAGES = {
  [ERROR_TYPES.NETWORK_TIMEOUT]: {
    title: 'Connection Timeout',
    message: 'The request took too long to complete. Please check your internet connection and try again.',
    action: 'Retry',
    severity: ERROR_SEVERITY.MEDIUM
  },
  
  [ERROR_TYPES.NETWORK_CONNECTION]: {
    title: 'Connection Error',
    message: 'Unable to connect to the server. Please check your internet connection and try again.',
    action: 'Retry',
    severity: ERROR_SEVERITY.MEDIUM
  },
  
  [ERROR_TYPES.NETWORK_RATE_LIMIT]: {
    title: 'Too Many Requests',
    message: 'You\'ve made too many requests. Please wait a moment and try again.',
    action: 'Wait & Retry',
    severity: ERROR_SEVERITY.LOW
  },
  
  [ERROR_TYPES.NETWORK_SERVER_ERROR]: {
    title: 'Server Error',
    message: 'Something went wrong on our end. Please try again later.',
    action: 'Retry',
    severity: ERROR_SEVERITY.HIGH
  },
  
  [ERROR_TYPES.AUTH_REQUIRED]: {
    title: 'Authentication Required',
    message: 'Please connect your wallet to continue.',
    action: 'Connect Wallet',
    severity: ERROR_SEVERITY.MEDIUM
  },
  
  [ERROR_TYPES.AUTH_INVALID]: {
    title: 'Invalid Authentication',
    message: 'Your wallet connection is invalid. Please reconnect your wallet.',
    action: 'Reconnect Wallet',
    severity: ERROR_SEVERITY.MEDIUM
  },
  
  [ERROR_TYPES.AUTH_EXPIRED]: {
    title: 'Session Expired',
    message: 'Your session has expired. Please reconnect your wallet.',
    action: 'Reconnect Wallet',
    severity: ERROR_SEVERITY.MEDIUM
  },
  
  [ERROR_TYPES.AUTH_INSUFFICIENT_PERMISSIONS]: {
    title: 'Insufficient Permissions',
    message: 'You don\'t have permission to perform this action.',
    action: 'Contact Support',
    severity: ERROR_SEVERITY.HIGH
  },
  
  [ERROR_TYPES.BLOCKCHAIN_INSUFFICIENT_FUNDS]: {
    title: 'Insufficient Funds',
    message: 'Your wallet doesn\'t have enough SOL to complete this transaction.',
    action: 'Get SOL',
    severity: ERROR_SEVERITY.MEDIUM
  },
  
  [ERROR_TYPES.BLOCKCHAIN_TRANSACTION_FAILED]: {
    title: 'Transaction Failed',
    message: 'The blockchain transaction failed. Please try again.',
    action: 'Retry',
    severity: ERROR_SEVERITY.MEDIUM
  },
  
  [ERROR_TYPES.BLOCKCHAIN_NETWORK_ERROR]: {
    title: 'Blockchain Network Error',
    message: 'There was an issue with the Solana network. Please try again.',
    action: 'Retry',
    severity: ERROR_SEVERITY.MEDIUM
  },
  
  [ERROR_TYPES.BLOCKCHAIN_CONTRACT_ERROR]: {
    title: 'Smart Contract Error',
    message: 'There was an issue with the smart contract. Please try again.',
    action: 'Retry',
    severity: ERROR_SEVERITY.HIGH
  },
  
  [ERROR_TYPES.BLOCKCHAIN_REENTRANCY]: {
    title: 'Security Protection Active',
    message: 'This transaction was blocked by security measures to prevent exploitation.',
    action: 'Contact Support',
    severity: ERROR_SEVERITY.HIGH
  },
  
  [ERROR_TYPES.TOKEN_NOT_FOUND]: {
    title: 'Token Not Found',
    message: 'The requested token could not be found. It may have been removed or the address is incorrect.',
    action: 'Browse Tokens',
    severity: ERROR_SEVERITY.MEDIUM
  },
  
  [ERROR_TYPES.TOKEN_INSUFFICIENT_BALANCE]: {
    title: 'Insufficient Token Balance',
    message: 'You don\'t have enough tokens to complete this transaction.',
    action: 'Buy More Tokens',
    severity: ERROR_SEVERITY.MEDIUM
  },
  
  [ERROR_TYPES.TOKEN_TRADING_PAUSED]: {
    title: 'Trading Paused',
    message: 'Trading for this token is currently paused.',
    action: 'Check Later',
    severity: ERROR_SEVERITY.LOW
  },
  
  [ERROR_TYPES.TOKEN_GRADUATION_FAILED]: {
    title: 'Graduation Failed',
    message: 'Token graduation to Raydium failed. The token may not meet the required criteria.',
    action: 'Check Requirements',
    severity: ERROR_SEVERITY.MEDIUM
  },
  
  [ERROR_TYPES.TOKEN_AUTHORITY_EXPIRED]: {
    title: 'Security Protection Active',
    message: 'This token has reached maximum security protection. All authorities have been automatically expired to prevent exploitation.',
    action: 'View Details',
    severity: ERROR_SEVERITY.HIGH
  },
  
  [ERROR_TYPES.VALIDATION_INVALID_INPUT]: {
    title: 'Invalid Input',
    message: 'Please check your input and try again.',
    action: 'Fix Input',
    severity: ERROR_SEVERITY.LOW
  },
  
  [ERROR_TYPES.VALIDATION_REQUIRED_FIELD]: {
    title: 'Required Field Missing',
    message: 'Please fill in all required fields.',
    action: 'Fill Fields',
    severity: ERROR_SEVERITY.LOW
  },
  
  [ERROR_TYPES.VALIDATION_INVALID_FORMAT]: {
    title: 'Invalid Format',
    message: 'Please check the format of your input and try again.',
    action: 'Fix Format',
    severity: ERROR_SEVERITY.LOW
  },
  
  [ERROR_TYPES.VALIDATION_OUT_OF_RANGE]: {
    title: 'Value Out of Range',
    message: 'The value you entered is outside the allowed range.',
    action: 'Adjust Value',
    severity: ERROR_SEVERITY.LOW
  },
  
  [ERROR_TYPES.BUSINESS_LOGIC_ERROR]: {
    title: 'Operation Not Allowed',
    message: 'This operation is not allowed at this time.',
    action: 'Try Later',
    severity: ERROR_SEVERITY.MEDIUM
  },
  
  [ERROR_TYPES.BUSINESS_RATE_LIMIT]: {
    title: 'Rate Limit Exceeded',
    message: 'You\'ve exceeded the rate limit for this operation. Please wait and try again.',
    action: 'Wait & Retry',
    severity: ERROR_SEVERITY.LOW
  },
  
  [ERROR_TYPES.BUSINESS_MAINTENANCE]: {
    title: 'System Maintenance',
    message: 'This feature is temporarily unavailable due to maintenance.',
    action: 'Check Later',
    severity: ERROR_SEVERITY.LOW
  },
  
  [ERROR_TYPES.SYSTEM_ERROR]: {
    title: 'System Error',
    message: 'An unexpected error occurred. Please try again or contact support if the problem persists.',
    action: 'Retry',
    severity: ERROR_SEVERITY.HIGH
  },
  
  [ERROR_TYPES.SYSTEM_MAINTENANCE]: {
    title: 'System Maintenance',
    message: 'We\'re currently performing maintenance. Please try again later.',
    action: 'Check Later',
    severity: ERROR_SEVERITY.MEDIUM
  },
  
  [ERROR_TYPES.SYSTEM_OVERLOAD]: {
    title: 'System Overloaded',
    message: 'Our servers are currently experiencing high load. Please try again in a few minutes.',
    action: 'Try Later',
    severity: ERROR_SEVERITY.MEDIUM
  },
  
  [ERROR_TYPES.UNKNOWN_ERROR]: {
    title: 'Something Went Wrong',
    message: 'An unexpected error occurred. Please try again or contact support if the problem persists.',
    action: 'Retry',
    severity: ERROR_SEVERITY.HIGH
  }
};

// Error detection patterns
const ERROR_PATTERNS = {
  // Network errors
  timeout: ERROR_TYPES.NETWORK_TIMEOUT,
  'network error': ERROR_TYPES.NETWORK_CONNECTION,
  'connection failed': ERROR_TYPES.NETWORK_CONNECTION,
  'rate limit': ERROR_TYPES.NETWORK_RATE_LIMIT,
  'too many requests': ERROR_TYPES.NETWORK_RATE_LIMIT,
  'server error': ERROR_TYPES.NETWORK_SERVER_ERROR,
  'internal server error': ERROR_TYPES.NETWORK_SERVER_ERROR,
  
  // Authentication errors
  'authentication required': ERROR_TYPES.AUTH_REQUIRED,
  'unauthorized': ERROR_TYPES.AUTH_INVALID,
  'invalid token': ERROR_TYPES.AUTH_INVALID,
  'session expired': ERROR_TYPES.AUTH_EXPIRED,
  'insufficient permissions': ERROR_TYPES.AUTH_INSUFFICIENT_PERMISSIONS,
  
  // Blockchain errors
  'insufficient funds': ERROR_TYPES.BLOCKCHAIN_INSUFFICIENT_FUNDS,
  'transaction failed': ERROR_TYPES.BLOCKCHAIN_TRANSACTION_FAILED,
  'network error': ERROR_TYPES.BLOCKCHAIN_NETWORK_ERROR,
  'contract error': ERROR_TYPES.BLOCKCHAIN_CONTRACT_ERROR,
  'reentrancy': ERROR_TYPES.BLOCKCHAIN_REENTRANCY,
  'authority expired': ERROR_TYPES.TOKEN_AUTHORITY_EXPIRED,
  
  // Token errors
  'token not found': ERROR_TYPES.TOKEN_NOT_FOUND,
  'insufficient balance': ERROR_TYPES.TOKEN_INSUFFICIENT_BALANCE,
  'trading paused': ERROR_TYPES.TOKEN_TRADING_PAUSED,
  'graduation failed': ERROR_TYPES.TOKEN_GRADUATION_FAILED,
  
  // Validation errors
  'invalid input': ERROR_TYPES.VALIDATION_INVALID_INPUT,
  'required field': ERROR_TYPES.VALIDATION_REQUIRED_FIELD,
  'invalid format': ERROR_TYPES.VALIDATION_INVALID_FORMAT,
  'out of range': ERROR_TYPES.VALIDATION_OUT_OF_RANGE,
  
  // Business logic errors
  'not allowed': ERROR_TYPES.BUSINESS_LOGIC_ERROR,
  'rate limit exceeded': ERROR_TYPES.BUSINESS_RATE_LIMIT,
  'maintenance': ERROR_TYPES.BUSINESS_MAINTENANCE,
  
  // System errors
  'system error': ERROR_TYPES.SYSTEM_ERROR,
  'system maintenance': ERROR_TYPES.SYSTEM_MAINTENANCE,
  'overloaded': ERROR_TYPES.SYSTEM_OVERLOAD
};

/**
 * Detect error type from error message or object
 * @param {Error|string} error - The error to analyze
 * @returns {string} - The detected error type
 */
export function detectErrorType(error) {
  if (!error) return ERROR_TYPES.UNKNOWN_ERROR;
  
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
      case 401:
        return ERROR_TYPES.AUTH_REQUIRED;
      case 403:
        return ERROR_TYPES.AUTH_INSUFFICIENT_PERMISSIONS;
      case 404:
        return ERROR_TYPES.TOKEN_NOT_FOUND;
      case 429:
        return ERROR_TYPES.NETWORK_RATE_LIMIT;
      case 500:
        return ERROR_TYPES.NETWORK_SERVER_ERROR;
      case 503:
        return ERROR_TYPES.SYSTEM_MAINTENANCE;
    }
  }
  
  return ERROR_TYPES.UNKNOWN_ERROR;
}

/**
 * Get user-friendly error information
 * @param {Error|string} error - The error to process
 * @returns {Object} - Error information with title, message, action, and severity
 */
export function getErrorInfo(error) {
  const errorType = detectErrorType(error);
  const errorInfo = ERROR_MESSAGES[errorType] || ERROR_MESSAGES[ERROR_TYPES.UNKNOWN_ERROR];
  
  return {
    type: errorType,
    title: errorInfo.title,
    message: errorInfo.message,
    action: errorInfo.action,
    severity: errorInfo.severity,
    originalError: error
  };
}

/**
 * Handle error with consistent logging and user feedback
 * @param {Error|string} error - The error to handle
 * @param {Object} context - Additional context for the error
 * @param {Function} onError - Callback function for error handling
 */
export function handleError(error, context = {}, onError = null) {
  const errorInfo = getErrorInfo(error);
  
  // Log error with context
  console.error('Error handled:', {
    type: errorInfo.type,
    title: errorInfo.title,
    message: errorInfo.message,
    severity: errorInfo.severity,
    context,
    originalError: error
  });
  
  // Call custom error handler if provided
  if (onError && typeof onError === 'function') {
    onError(errorInfo);
  }
  
  return errorInfo;
}

/**
 * Create a standardized error object
 * @param {string} type - Error type
 * @param {string} message - Error message
 * @param {Object} context - Additional context
 * @returns {Object} - Standardized error object
 */
export function createError(type, message, context = {}) {
  return {
    type,
    message,
    context,
    timestamp: new Date().toISOString(),
    id: Date.now().toString()
  };
}

/**
 * Check if an error is retryable
 * @param {Error|string} error - The error to check
 * @returns {boolean} - Whether the error is retryable
 */
export function isRetryableError(error) {
  const errorType = detectErrorType(error);
  
  const retryableErrors = [
    ERROR_TYPES.NETWORK_TIMEOUT,
    ERROR_TYPES.NETWORK_CONNECTION,
    ERROR_TYPES.NETWORK_SERVER_ERROR,
    ERROR_TYPES.BLOCKCHAIN_NETWORK_ERROR,
    ERROR_TYPES.BLOCKCHAIN_TRANSACTION_FAILED,
    ERROR_TYPES.SYSTEM_ERROR,
    ERROR_TYPES.SYSTEM_OVERLOAD
  ];
  
  return retryableErrors.includes(errorType);
}

/**
 * Get retry delay for an error
 * @param {Error|string} error - The error to get retry delay for
 * @param {number} attempt - Current retry attempt (1-based)
 * @returns {number} - Retry delay in milliseconds
 */
export function getRetryDelay(error, attempt = 1) {
  const errorType = detectErrorType(error);
  
  // Base delays for different error types
  const baseDelays = {
    [ERROR_TYPES.NETWORK_TIMEOUT]: 1000,
    [ERROR_TYPES.NETWORK_CONNECTION]: 2000,
    [ERROR_TYPES.NETWORK_RATE_LIMIT]: 5000,
    [ERROR_TYPES.NETWORK_SERVER_ERROR]: 3000,
    [ERROR_TYPES.BLOCKCHAIN_NETWORK_ERROR]: 2000,
    [ERROR_TYPES.BLOCKCHAIN_TRANSACTION_FAILED]: 1000,
    [ERROR_TYPES.SYSTEM_ERROR]: 5000,
    [ERROR_TYPES.SYSTEM_OVERLOAD]: 10000
  };
  
  const baseDelay = baseDelays[errorType] || 2000;
  
  // Exponential backoff with jitter
  const exponentialDelay = baseDelay * Math.pow(2, attempt - 1);
  const jitter = Math.random() * 0.1 * exponentialDelay; // 10% jitter
  
  return Math.min(exponentialDelay + jitter, 30000); // Max 30 seconds
}

/**
 * Format error for display
 * @param {Error|string} error - The error to format
 * @param {boolean} includeDetails - Whether to include technical details
 * @returns {string} - Formatted error message
 */
export function formatError(error, includeDetails = false) {
  const errorInfo = getErrorInfo(error);
  
  if (includeDetails && process.env.NODE_ENV === 'development') {
    return `${errorInfo.title}: ${errorInfo.message}\n\nTechnical Details:\n${error.toString()}`;
  }
  
  return `${errorInfo.title}: ${errorInfo.message}`;
}

// Export default error handler
export default {
  ERROR_TYPES,
  ERROR_SEVERITY,
  detectErrorType,
  getErrorInfo,
  handleError,
  createError,
  isRetryableError,
  getRetryDelay,
  formatError
}; 