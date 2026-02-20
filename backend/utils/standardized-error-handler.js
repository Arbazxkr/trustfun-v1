/**
 * Standardized Error Handling System
 * Ensures consistent error formats across all API endpoints
 */

import logger from './logger.js';

// ===== ERROR TYPES AND CATEGORIES =====

export const ERROR_TYPES = {
  // Network and Infrastructure
  NETWORK_TIMEOUT: 'NETWORK_TIMEOUT',
  NETWORK_CONNECTION: 'NETWORK_CONNECTION',
  NETWORK_RATE_LIMIT: 'NETWORK_RATE_LIMIT',
  NETWORK_SERVER_ERROR: 'NETWORK_SERVER_ERROR',
  NETWORK_CORS: 'NETWORK_CORS',
  
  // Authentication and Authorization
  AUTHENTICATION: 'AUTHENTICATION',
  AUTHORIZATION: 'AUTHORIZATION',
  AUTH_EXPIRED: 'AUTH_EXPIRED',
  AUTH_INVALID_TOKEN: 'AUTH_INVALID_TOKEN',
  AUTH_INSUFFICIENT_PERMISSIONS: 'AUTH_INSUFFICIENT_PERMISSIONS',
  AUTH_NO_TOKEN: 'AUTH_NO_TOKEN',
  AUTH_USER_NOT_FOUND: 'AUTH_USER_NOT_FOUND',
  AUTH_ACCOUNT_DEACTIVATED: 'AUTH_ACCOUNT_DEACTIVATED',
  
  // Database Operations
  DATABASE_CONNECTION: 'DATABASE_CONNECTION',
  DATABASE_QUERY: 'DATABASE_QUERY',
  DATABASE_DUPLICATE: 'DATABASE_DUPLICATE',
  DATABASE_VALIDATION: 'DATABASE_VALIDATION',
  DATABASE_NOT_FOUND: 'DATABASE_NOT_FOUND',
  DATABASE_OPERATION_FAILED: 'DATABASE_OPERATION_FAILED',
  
  // Blockchain Operations
  BLOCKCHAIN_INSUFFICIENT_FUNDS: 'BLOCKCHAIN_INSUFFICIENT_FUNDS',
  BLOCKCHAIN_TRANSACTION_FAILED: 'BLOCKCHAIN_TRANSACTION_FAILED',
  BLOCKCHAIN_NETWORK_ERROR: 'BLOCKCHAIN_NETWORK_ERROR',
  BLOCKCHAIN_CONTRACT_ERROR: 'BLOCKCHAIN_CONTRACT_ERROR',
  BLOCKCHAIN_INVALID_SIGNATURE: 'BLOCKCHAIN_INVALID_SIGNATURE',
  BLOCKCHAIN_ACCOUNT_NOT_FOUND: 'BLOCKCHAIN_ACCOUNT_NOT_FOUND',
  BLOCKCHAIN_AUTHORITY_EXPIRED: 'BLOCKCHAIN_AUTHORITY_EXPIRED',
  
  // Token Operations
  TOKEN_NOT_FOUND: 'TOKEN_NOT_FOUND',
  TOKEN_INSUFFICIENT_BALANCE: 'TOKEN_INSUFFICIENT_BALANCE',
  TOKEN_TRADING_PAUSED: 'TOKEN_TRADING_PAUSED',
  TOKEN_GRADUATION_FAILED: 'TOKEN_GRADUATION_FAILED',
  TOKEN_INVALID_OPERATION: 'TOKEN_INVALID_OPERATION',
  TOKEN_CREATION_FAILED: 'TOKEN_CREATION_FAILED',
  TOKEN_UPDATE_FAILED: 'TOKEN_UPDATE_FAILED',
  TOKEN_DELETION_FAILED: 'TOKEN_DELETION_FAILED',
  TOKEN_NOT_IN_DRAFT: 'TOKEN_NOT_IN_DRAFT',
  TOKEN_ALREADY_EXISTS: 'TOKEN_ALREADY_EXISTS',
  
  // Validation Errors
  VALIDATION: 'VALIDATION',
  VALIDATION_INVALID_INPUT: 'VALIDATION_INVALID_INPUT',
  VALIDATION_REQUIRED_FIELD: 'VALIDATION_REQUIRED_FIELD',
  VALIDATION_INVALID_FORMAT: 'VALIDATION_INVALID_FORMAT',
  VALIDATION_OUT_OF_RANGE: 'VALIDATION_OUT_OF_RANGE',
  VALIDATION_INVALID_WALLET: 'VALIDATION_INVALID_WALLET',
  VALIDATION_INVALID_AMOUNT: 'VALIDATION_INVALID_AMOUNT',
  VALIDATION_INVALID_NAME: 'VALIDATION_INVALID_NAME',
  VALIDATION_INVALID_SYMBOL: 'VALIDATION_INVALID_SYMBOL',
  VALIDATION_INVALID_EMAIL: 'VALIDATION_INVALID_EMAIL',
  VALIDATION_INVALID_REFERRAL_CODE: 'VALIDATION_INVALID_REFERRAL_CODE',
  
  // Business Logic Errors
  BUSINESS_LOGIC: 'BUSINESS_LOGIC',
  BUSINESS_RATE_LIMIT: 'BUSINESS_RATE_LIMIT',
  BUSINESS_MAINTENANCE: 'BUSINESS_MAINTENANCE',
  BUSINESS_INSUFFICIENT_LIQUIDITY: 'BUSINESS_INSUFFICIENT_LIQUIDITY',
  BUSINESS_OPERATION_NOT_ALLOWED: 'BUSINESS_OPERATION_NOT_ALLOWED',
  BUSINESS_RESOURCE_EXISTS: 'BUSINESS_RESOURCE_EXISTS',
  BUSINESS_RESOURCE_NOT_FOUND: 'BUSINESS_RESOURCE_NOT_FOUND',
  BUSINESS_INVALID_STATE: 'BUSINESS_INVALID_STATE',
  
  // Referral System Errors
  REFERRAL_INVALID_CODE: 'REFERRAL_INVALID_CODE',
  REFERRAL_ALREADY_EXISTS: 'REFERRAL_ALREADY_EXISTS',
  REFERRAL_SELF_REFERRAL: 'REFERRAL_SELF_REFERRAL',
  REFERRAL_RATE_LIMIT: 'REFERRAL_RATE_LIMIT',
  REFERRAL_USER_NOT_FOUND: 'REFERRAL_USER_NOT_FOUND',
  REFERRAL_ALREADY_LOCKED: 'REFERRAL_ALREADY_LOCKED',
  
  // System Errors
  SYSTEM: 'SYSTEM',
  SYSTEM_MAINTENANCE: 'SYSTEM_MAINTENANCE',
  SYSTEM_OVERLOAD: 'SYSTEM_OVERLOAD',
  SYSTEM_CONFIGURATION: 'SYSTEM_CONFIGURATION',
  SYSTEM_EXTERNAL_SERVICE: 'SYSTEM_EXTERNAL_SERVICE',
  SYSTEM_EXTERNAL_SERVICE_TIMEOUT: 'SYSTEM_EXTERNAL_SERVICE_TIMEOUT',
  SYSTEM_EXTERNAL_SERVICE_UNAVAILABLE: 'SYSTEM_EXTERNAL_SERVICE_UNAVAILABLE',
  
  // Unknown Errors
  UNKNOWN: 'UNKNOWN'
};

// ===== ERROR SEVERITY LEVELS =====

export const ERROR_SEVERITY = {
  LOW: 'LOW',
  MEDIUM: 'MEDIUM',
  HIGH: 'HIGH',
  CRITICAL: 'CRITICAL'
};

// ===== STANDARDIZED ERROR MESSAGES =====

const ERROR_MESSAGES = {
  // Network and Infrastructure
  [ERROR_TYPES.NETWORK_TIMEOUT]: {
    message: 'Request timeout - please try again',
    userMessage: 'The request took too long to complete. Please try again.',
    severity: ERROR_SEVERITY.MEDIUM,
    statusCode: 408,
    retryable: true
  },
  
  [ERROR_TYPES.NETWORK_CONNECTION]: {
    message: 'Network connection error',
    userMessage: 'Unable to connect to the server. Please check your connection.',
    severity: ERROR_SEVERITY.MEDIUM,
    statusCode: 503,
    retryable: true
  },
  
  [ERROR_TYPES.NETWORK_RATE_LIMIT]: {
    message: 'Rate limit exceeded',
    userMessage: 'Too many requests. Please wait a moment and try again.',
    severity: ERROR_SEVERITY.LOW,
    statusCode: 429,
    retryable: true
  },
  
  [ERROR_TYPES.NETWORK_SERVER_ERROR]: {
    message: 'Internal server error',
    userMessage: 'Something went wrong on our end. Please try again later.',
    severity: ERROR_SEVERITY.HIGH,
    statusCode: 500,
    retryable: true
  },
  
  [ERROR_TYPES.NETWORK_CORS]: {
    message: 'CORS policy violation',
    userMessage: 'Cross-origin request not allowed.',
    severity: ERROR_SEVERITY.MEDIUM,
    statusCode: 403,
    retryable: false
  },
  
  // Authentication and Authorization
  [ERROR_TYPES.AUTHENTICATION]: {
    message: 'Authentication required',
    userMessage: 'Please connect your wallet to continue.',
    severity: ERROR_SEVERITY.MEDIUM,
    statusCode: 401,
    retryable: false
  },
  
  [ERROR_TYPES.AUTHORIZATION]: {
    message: 'Access denied',
    userMessage: 'You don\'t have permission to perform this action.',
    severity: ERROR_SEVERITY.HIGH,
    statusCode: 403,
    retryable: false
  },
  
  [ERROR_TYPES.AUTH_EXPIRED]: {
    message: 'Authentication expired',
    userMessage: 'Your session has expired. Please reconnect your wallet.',
    severity: ERROR_SEVERITY.MEDIUM,
    statusCode: 401,
    retryable: false
  },
  
  [ERROR_TYPES.AUTH_INVALID_TOKEN]: {
    message: 'Invalid authentication token',
    userMessage: 'Your wallet connection is invalid. Please reconnect.',
    severity: ERROR_SEVERITY.MEDIUM,
    statusCode: 401,
    retryable: false
  },
  
  [ERROR_TYPES.AUTH_NO_TOKEN]: {
    message: 'No token provided',
    userMessage: 'Authentication token is required. Please connect your wallet.',
    severity: ERROR_SEVERITY.MEDIUM,
    statusCode: 401,
    retryable: false
  },
  
  [ERROR_TYPES.AUTH_USER_NOT_FOUND]: {
    message: 'User not found',
    userMessage: 'User account not found. Please check your wallet connection.',
    severity: ERROR_SEVERITY.MEDIUM,
    statusCode: 401,
    retryable: false
  },
  
  [ERROR_TYPES.AUTH_ACCOUNT_DEACTIVATED]: {
    message: 'Account deactivated',
    userMessage: 'Your account has been deactivated. Please contact support.',
    severity: ERROR_SEVERITY.HIGH,
    statusCode: 401,
    retryable: false
  },
  
  // Database Operations
  [ERROR_TYPES.DATABASE_CONNECTION]: {
    message: 'Database connection error',
    userMessage: 'Service temporarily unavailable. Please try again later.',
    severity: ERROR_SEVERITY.HIGH,
    statusCode: 503,
    retryable: true
  },
  
  [ERROR_TYPES.DATABASE_QUERY]: {
    message: 'Database query error',
    userMessage: 'Unable to process your request. Please try again.',
    severity: ERROR_SEVERITY.MEDIUM,
    statusCode: 500,
    retryable: true
  },
  
  [ERROR_TYPES.DATABASE_DUPLICATE]: {
    message: 'Resource already exists',
    userMessage: 'This resource already exists.',
    severity: ERROR_SEVERITY.LOW,
    statusCode: 409,
    retryable: false
  },
  
  [ERROR_TYPES.DATABASE_VALIDATION]: {
    message: 'Validation error',
    userMessage: 'Please check your input and try again.',
    severity: ERROR_SEVERITY.LOW,
    statusCode: 400,
    retryable: false
  },
  
  [ERROR_TYPES.DATABASE_NOT_FOUND]: {
    message: 'Resource not found',
    userMessage: 'The requested resource was not found.',
    severity: ERROR_SEVERITY.MEDIUM,
    statusCode: 404,
    retryable: false
  },
  
  [ERROR_TYPES.DATABASE_OPERATION_FAILED]: {
    message: 'Database operation failed',
    userMessage: 'Unable to complete the operation. Please try again.',
    severity: ERROR_SEVERITY.MEDIUM,
    statusCode: 500,
    retryable: true
  },
  
  // Blockchain Operations
  [ERROR_TYPES.BLOCKCHAIN_INSUFFICIENT_FUNDS]: {
    message: 'Insufficient funds',
    userMessage: 'Your wallet doesn\'t have enough SOL to complete this transaction.',
    severity: ERROR_SEVERITY.MEDIUM,
    statusCode: 400,
    retryable: false
  },
  
  [ERROR_TYPES.BLOCKCHAIN_TRANSACTION_FAILED]: {
    message: 'Blockchain transaction failed',
    userMessage: 'The transaction failed on the blockchain. Please try again.',
    severity: ERROR_SEVERITY.MEDIUM,
    statusCode: 400,
    retryable: true
  },
  
  [ERROR_TYPES.BLOCKCHAIN_NETWORK_ERROR]: {
    message: 'Blockchain network error',
    userMessage: 'There was an issue with the Solana network. Please try again.',
    severity: ERROR_SEVERITY.MEDIUM,
    statusCode: 503,
    retryable: true
  },
  
  [ERROR_TYPES.BLOCKCHAIN_CONTRACT_ERROR]: {
    message: 'Smart contract error',
    userMessage: 'There was an issue with the smart contract. Please try again.',
    severity: ERROR_SEVERITY.HIGH,
    statusCode: 400,
    retryable: true
  },
  
  
  [ERROR_TYPES.BLOCKCHAIN_INVALID_SIGNATURE]: {
    message: 'Invalid signature',
    userMessage: 'Transaction signature is invalid. Please try again.',
    severity: ERROR_SEVERITY.MEDIUM,
    statusCode: 400,
    retryable: false
  },
  
  [ERROR_TYPES.BLOCKCHAIN_ACCOUNT_NOT_FOUND]: {
    message: 'Account not found',
    userMessage: 'The specified account was not found on the blockchain.',
    severity: ERROR_SEVERITY.MEDIUM,
    statusCode: 404,
    retryable: false
  },
  
  [ERROR_TYPES.BLOCKCHAIN_AUTHORITY_EXPIRED]: {
    message: 'Authority expired',
    userMessage: 'The token authority has expired.',
    severity: ERROR_SEVERITY.MEDIUM,
    statusCode: 400,
    retryable: false
  },
  
  // Token Operations
  [ERROR_TYPES.TOKEN_NOT_FOUND]: {
    message: 'Token not found',
    userMessage: 'The requested token was not found.',
    severity: ERROR_SEVERITY.MEDIUM,
    statusCode: 404,
    retryable: false
  },
  
  [ERROR_TYPES.TOKEN_INSUFFICIENT_BALANCE]: {
    message: 'Insufficient token balance',
    userMessage: 'You don\'t have enough tokens for this operation.',
    severity: ERROR_SEVERITY.MEDIUM,
    statusCode: 400,
    retryable: false
  },
  
  [ERROR_TYPES.TOKEN_TRADING_PAUSED]: {
    message: 'Trading paused',
    userMessage: 'Trading for this token is currently paused.',
    severity: ERROR_SEVERITY.MEDIUM,
    statusCode: 400,
    retryable: false
  },
  
  [ERROR_TYPES.TOKEN_GRADUATION_FAILED]: {
    message: 'Token graduation failed',
    userMessage: 'Failed to graduate the token. Please try again.',
    severity: ERROR_SEVERITY.MEDIUM,
    statusCode: 500,
    retryable: true
  },
  
  [ERROR_TYPES.TOKEN_INVALID_OPERATION]: {
    message: 'Invalid token operation',
    userMessage: 'This operation is not allowed for this token.',
    severity: ERROR_SEVERITY.MEDIUM,
    statusCode: 400,
    retryable: false
  },
  
  [ERROR_TYPES.TOKEN_CREATION_FAILED]: {
    message: 'Token creation failed',
    userMessage: 'Failed to create the token. Please try again.',
    severity: ERROR_SEVERITY.MEDIUM,
    statusCode: 500,
    retryable: true
  },
  
  [ERROR_TYPES.TOKEN_UPDATE_FAILED]: {
    message: 'Token update failed',
    userMessage: 'Failed to update the token. Please try again.',
    severity: ERROR_SEVERITY.MEDIUM,
    statusCode: 500,
    retryable: true
  },
  
  [ERROR_TYPES.TOKEN_DELETION_FAILED]: {
    message: 'Token deletion failed',
    userMessage: 'Failed to delete the token. Please try again.',
    severity: ERROR_SEVERITY.MEDIUM,
    statusCode: 500,
    retryable: true
  },
  
  [ERROR_TYPES.TOKEN_NOT_IN_DRAFT]: {
    message: 'Token not in draft status',
    userMessage: 'This operation is only allowed for tokens in draft status.',
    severity: ERROR_SEVERITY.MEDIUM,
    statusCode: 400,
    retryable: false
  },
  
  [ERROR_TYPES.TOKEN_ALREADY_EXISTS]: {
    message: 'Token already exists',
    userMessage: 'A token with this address already exists.',
    severity: ERROR_SEVERITY.LOW,
    statusCode: 409,
    retryable: false
  },
  
  // Validation Errors
  [ERROR_TYPES.VALIDATION]: {
    message: 'Validation error',
    userMessage: 'Please check your input and try again.',
    severity: ERROR_SEVERITY.LOW,
    statusCode: 400,
    retryable: false
  },
  
  [ERROR_TYPES.VALIDATION_INVALID_INPUT]: {
    message: 'Invalid input',
    userMessage: 'Please check your input and try again.',
    severity: ERROR_SEVERITY.LOW,
    statusCode: 400,
    retryable: false
  },
  
  [ERROR_TYPES.VALIDATION_REQUIRED_FIELD]: {
    message: 'Required field missing',
    userMessage: 'Please fill in all required fields.',
    severity: ERROR_SEVERITY.LOW,
    statusCode: 400,
    retryable: false
  },
  
  [ERROR_TYPES.VALIDATION_INVALID_FORMAT]: {
    message: 'Invalid format',
    userMessage: 'Please check the format of your input.',
    severity: ERROR_SEVERITY.LOW,
    statusCode: 400,
    retryable: false
  },
  
  [ERROR_TYPES.VALIDATION_OUT_OF_RANGE]: {
    message: 'Value out of range',
    userMessage: 'The value is outside the allowed range.',
    severity: ERROR_SEVERITY.LOW,
    statusCode: 400,
    retryable: false
  },
  
  [ERROR_TYPES.VALIDATION_INVALID_WALLET]: {
    message: 'Invalid wallet address',
    userMessage: 'Please provide a valid wallet address.',
    severity: ERROR_SEVERITY.LOW,
    statusCode: 400,
    retryable: false
  },
  
  [ERROR_TYPES.VALIDATION_INVALID_AMOUNT]: {
    message: 'Invalid amount',
    userMessage: 'Please provide a valid amount.',
    severity: ERROR_SEVERITY.LOW,
    statusCode: 400,
    retryable: false
  },
  
  [ERROR_TYPES.VALIDATION_INVALID_NAME]: {
    message: 'Invalid token name',
    userMessage: 'Please provide a valid token name.',
    severity: ERROR_SEVERITY.LOW,
    statusCode: 400,
    retryable: false
  },
  
  [ERROR_TYPES.VALIDATION_INVALID_SYMBOL]: {
    message: 'Invalid token symbol',
    userMessage: 'Please provide a valid token symbol.',
    severity: ERROR_SEVERITY.LOW,
    statusCode: 400,
    retryable: false
  },
  
  [ERROR_TYPES.VALIDATION_INVALID_EMAIL]: {
    message: 'Invalid email address',
    userMessage: 'Please provide a valid email address.',
    severity: ERROR_SEVERITY.LOW,
    statusCode: 400,
    retryable: false
  },
  
  [ERROR_TYPES.VALIDATION_INVALID_REFERRAL_CODE]: {
    message: 'Invalid referral code',
    userMessage: 'Please provide a valid referral code.',
    severity: ERROR_SEVERITY.LOW,
    statusCode: 400,
    retryable: false
  },
  
  // Business Logic Errors
  [ERROR_TYPES.BUSINESS_LOGIC]: {
    message: 'Business logic error',
    userMessage: 'This operation is not allowed at this time.',
    severity: ERROR_SEVERITY.MEDIUM,
    statusCode: 400,
    retryable: false
  },
  
  [ERROR_TYPES.BUSINESS_RATE_LIMIT]: {
    message: 'Business rate limit exceeded',
    userMessage: 'You\'ve exceeded the rate limit for this operation.',
    severity: ERROR_SEVERITY.LOW,
    statusCode: 429,
    retryable: true
  },
  
  [ERROR_TYPES.BUSINESS_MAINTENANCE]: {
    message: 'Service under maintenance',
    userMessage: 'This feature is temporarily unavailable.',
    severity: ERROR_SEVERITY.LOW,
    statusCode: 503,
    retryable: true
  },
  
  [ERROR_TYPES.BUSINESS_INSUFFICIENT_LIQUIDITY]: {
    message: 'Insufficient liquidity',
    userMessage: 'There is not enough liquidity for this operation.',
    severity: ERROR_SEVERITY.MEDIUM,
    statusCode: 400,
    retryable: false
  },
  
  [ERROR_TYPES.BUSINESS_OPERATION_NOT_ALLOWED]: {
    message: 'Operation not allowed',
    userMessage: 'This operation is not allowed.',
    severity: ERROR_SEVERITY.MEDIUM,
    statusCode: 403,
    retryable: false
  },
  
  [ERROR_TYPES.BUSINESS_RESOURCE_EXISTS]: {
    message: 'Resource already exists',
    userMessage: 'This resource already exists.',
    severity: ERROR_SEVERITY.LOW,
    statusCode: 409,
    retryable: false
  },
  
  [ERROR_TYPES.BUSINESS_RESOURCE_NOT_FOUND]: {
    message: 'Resource not found',
    userMessage: 'The requested resource was not found.',
    severity: ERROR_SEVERITY.MEDIUM,
    statusCode: 404,
    retryable: false
  },
  
  [ERROR_TYPES.BUSINESS_INVALID_STATE]: {
    message: 'Invalid state',
    userMessage: 'The resource is in an invalid state for this operation.',
    severity: ERROR_SEVERITY.MEDIUM,
    statusCode: 400,
    retryable: false
  },
  
  // Referral System Errors
  [ERROR_TYPES.REFERRAL_INVALID_CODE]: {
    message: 'Invalid referral code',
    userMessage: 'The referral code is invalid or expired.',
    severity: ERROR_SEVERITY.LOW,
    statusCode: 400,
    retryable: false
  },
  
  [ERROR_TYPES.REFERRAL_ALREADY_EXISTS]: {
    message: 'Referral already exists',
    userMessage: 'You already have a referral relationship.',
    severity: ERROR_SEVERITY.LOW,
    statusCode: 409,
    retryable: false
  },
  
  [ERROR_TYPES.REFERRAL_SELF_REFERRAL]: {
    message: 'Self-referral not allowed',
    userMessage: 'You cannot refer yourself.',
    severity: ERROR_SEVERITY.LOW,
    statusCode: 400,
    retryable: false
  },
  
  [ERROR_TYPES.REFERRAL_RATE_LIMIT]: {
    message: 'Referral rate limit exceeded',
    userMessage: 'Too many referral attempts. Please wait and try again.',
    severity: ERROR_SEVERITY.LOW,
    statusCode: 429,
    retryable: true
  },
  
  [ERROR_TYPES.REFERRAL_USER_NOT_FOUND]: {
    message: 'Referral user not found',
    userMessage: 'The referral user was not found.',
    severity: ERROR_SEVERITY.MEDIUM,
    statusCode: 404,
    retryable: false
  },
  
  [ERROR_TYPES.REFERRAL_ALREADY_LOCKED]: {
    message: 'Referral already locked',
    userMessage: 'Your referral is already locked.',
    severity: ERROR_SEVERITY.LOW,
    statusCode: 400,
    retryable: false
  },
  
  // System Errors
  [ERROR_TYPES.SYSTEM]: {
    message: 'System error',
    userMessage: 'A system error occurred. Please try again later.',
    severity: ERROR_SEVERITY.HIGH,
    statusCode: 500,
    retryable: true
  },
  
  [ERROR_TYPES.SYSTEM_MAINTENANCE]: {
    message: 'System maintenance',
    userMessage: 'The system is under maintenance. Please try again later.',
    severity: ERROR_SEVERITY.MEDIUM,
    statusCode: 503,
    retryable: true
  },
  
  [ERROR_TYPES.SYSTEM_OVERLOAD]: {
    message: 'System overload',
    userMessage: 'The system is currently overloaded. Please try again later.',
    severity: ERROR_SEVERITY.MEDIUM,
    statusCode: 503,
    retryable: true
  },
  
  [ERROR_TYPES.SYSTEM_CONFIGURATION]: {
    message: 'System configuration error',
    userMessage: 'A system configuration error occurred.',
    severity: ERROR_SEVERITY.HIGH,
    statusCode: 500,
    retryable: false
  },
  
  [ERROR_TYPES.SYSTEM_EXTERNAL_SERVICE]: {
    message: 'External service error',
    userMessage: 'An external service error occurred. Please try again later.',
    severity: ERROR_SEVERITY.MEDIUM,
    statusCode: 503,
    retryable: true
  },
  
  [ERROR_TYPES.SYSTEM_EXTERNAL_SERVICE_TIMEOUT]: {
    message: 'External service timeout',
    userMessage: 'External service request timed out. Please try again.',
    severity: ERROR_SEVERITY.MEDIUM,
    statusCode: 503,
    retryable: true
  },
  
  [ERROR_TYPES.SYSTEM_EXTERNAL_SERVICE_UNAVAILABLE]: {
    message: 'External service unavailable',
    userMessage: 'External service is currently unavailable. Please try again later.',
    severity: ERROR_SEVERITY.MEDIUM,
    statusCode: 503,
    retryable: true
  },
  
  // Unknown Errors
  [ERROR_TYPES.UNKNOWN]: {
    message: 'Unknown error',
    userMessage: 'An unexpected error occurred. Please try again.',
    severity: ERROR_SEVERITY.MEDIUM,
    statusCode: 500,
    retryable: true
  }
};

// ===== ERROR DETECTION PATTERNS =====

const ERROR_PATTERNS = {
  // Network errors
  'timeout': ERROR_TYPES.NETWORK_TIMEOUT,
  'network error': ERROR_TYPES.NETWORK_CONNECTION,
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
  'no token provided': ERROR_TYPES.AUTH_NO_TOKEN,
  'user not found': ERROR_TYPES.AUTH_USER_NOT_FOUND,
  'account deactivated': ERROR_TYPES.AUTH_ACCOUNT_DEACTIVATED,
  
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
  'authority expired': ERROR_TYPES.BLOCKCHAIN_AUTHORITY_EXPIRED,
  
  // Token errors
  'token not found': ERROR_TYPES.TOKEN_NOT_FOUND,
  'insufficient balance': ERROR_TYPES.TOKEN_INSUFFICIENT_BALANCE,
  'trading paused': ERROR_TYPES.TOKEN_TRADING_PAUSED,
  'graduation failed': ERROR_TYPES.TOKEN_GRADUATION_FAILED,
  'invalid operation': ERROR_TYPES.TOKEN_INVALID_OPERATION,
  'creation failed': ERROR_TYPES.TOKEN_CREATION_FAILED,
  'update failed': ERROR_TYPES.TOKEN_UPDATE_FAILED,
  'deletion failed': ERROR_TYPES.TOKEN_DELETION_FAILED,
  'not in draft': ERROR_TYPES.TOKEN_NOT_IN_DRAFT,
  'already exists': ERROR_TYPES.TOKEN_ALREADY_EXISTS,
  
  // Validation errors
  'invalid input': ERROR_TYPES.VALIDATION_INVALID_INPUT,
  'required field': ERROR_TYPES.VALIDATION_REQUIRED_FIELD,
  'invalid format': ERROR_TYPES.VALIDATION_INVALID_FORMAT,
  'out of range': ERROR_TYPES.VALIDATION_OUT_OF_RANGE,
  'invalid wallet': ERROR_TYPES.VALIDATION_INVALID_WALLET,
  'invalid amount': ERROR_TYPES.VALIDATION_INVALID_AMOUNT,
  'invalid name': ERROR_TYPES.VALIDATION_INVALID_NAME,
  'invalid symbol': ERROR_TYPES.VALIDATION_INVALID_SYMBOL,
  'invalid email': ERROR_TYPES.VALIDATION_INVALID_EMAIL,
  'invalid referral code': ERROR_TYPES.VALIDATION_INVALID_REFERRAL_CODE,
  
  // Business logic errors
  'not allowed': ERROR_TYPES.BUSINESS_LOGIC,
  'rate limit exceeded': ERROR_TYPES.BUSINESS_RATE_LIMIT,
  'maintenance': ERROR_TYPES.BUSINESS_MAINTENANCE,
  'insufficient liquidity': ERROR_TYPES.BUSINESS_INSUFFICIENT_LIQUIDITY,
  'operation not allowed': ERROR_TYPES.BUSINESS_OPERATION_NOT_ALLOWED,
  'resource exists': ERROR_TYPES.BUSINESS_RESOURCE_EXISTS,
  'resource not found': ERROR_TYPES.BUSINESS_RESOURCE_NOT_FOUND,
  'invalid state': ERROR_TYPES.BUSINESS_INVALID_STATE,
  
  // Referral errors
  'invalid referral code': ERROR_TYPES.REFERRAL_INVALID_CODE,
  'referral already exists': ERROR_TYPES.REFERRAL_ALREADY_EXISTS,
  'self referral': ERROR_TYPES.REFERRAL_SELF_REFERRAL,
  'referral rate limit': ERROR_TYPES.REFERRAL_RATE_LIMIT,
  'referral user not found': ERROR_TYPES.REFERRAL_USER_NOT_FOUND,
  'referral already locked': ERROR_TYPES.REFERRAL_ALREADY_LOCKED,
  
  // System errors
  'system error': ERROR_TYPES.SYSTEM,
  'system maintenance': ERROR_TYPES.SYSTEM_MAINTENANCE,
  'overloaded': ERROR_TYPES.SYSTEM_OVERLOAD,
  'configuration error': ERROR_TYPES.SYSTEM_CONFIGURATION,
  'external service': ERROR_TYPES.SYSTEM_EXTERNAL_SERVICE,
  'service timeout': ERROR_TYPES.SYSTEM_EXTERNAL_SERVICE_TIMEOUT,
  'service unavailable': ERROR_TYPES.SYSTEM_EXTERNAL_SERVICE_UNAVAILABLE
};

// ===== CORE FUNCTIONS =====

/**
 * Detect error type from error message or object
 * @param {Error|string} error - The error to analyze
 * @returns {string} - The detected error type
 */
export function detectErrorType(error) {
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
export function getErrorInfo(error) {
  const errorType = detectErrorType(error);
  const errorInfo = ERROR_MESSAGES[errorType] || ERROR_MESSAGES[ERROR_TYPES.UNKNOWN];
  
  return {
    type: errorType,
    message: errorInfo.message,
    userMessage: errorInfo.userMessage,
    severity: errorInfo.severity,
    statusCode: errorInfo.statusCode,
    retryable: errorInfo.retryable,
    originalError: error
  };
}

/**
 * Create a standardized error response
 * @param {Error|string} error - The error to process
 * @param {Object} req - Express request object
 * @param {Object} options - Additional options
 * @returns {Object} - Standardized error response
 */
export function createErrorResponse(error, req = null, options = {}) {
  const errorInfo = getErrorInfo(error);
  const requestId = req?.id || `req_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  
  // Base error response
  const errorResponse = {
    success: false,
    error: {
      type: errorInfo.type,
      message: errorInfo.userMessage,
      severity: errorInfo.severity,
      retryable: errorInfo.retryable,
      timestamp: new Date().toISOString(),
      requestId: requestId
    }
  };
  
  // Add validation errors if present
  if (error.errors && typeof error.errors === 'object') {
    errorResponse.error.validationErrors = Object.keys(error.errors).map(key => ({
      field: key,
      message: error.errors[key].message,
      type: error.errors[key].type || 'validation'
    }));
  }
  
  // Add custom fields from options
  if (options.fields) {
    errorResponse.error.fields = options.fields;
  }
  
  if (options.context) {
    errorResponse.error.context = options.context;
  }
  
  if (options.suggestion) {
    errorResponse.error.suggestion = options.suggestion;
  }
  
  // Add technical details in development
  if (process.env.NODE_ENV === 'development') {
    errorResponse.error.technical = {
      message: errorInfo.message,
      stack: error.stack,
      originalError: error.message || error.toString()
    };
  }
  
  return {
    response: errorResponse,
    statusCode: errorInfo.statusCode,
    requestId: requestId
  };
}

/**
 * Send standardized error response
 * @param {Error|string} error - The error to process
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 * @param {Object} options - Additional options
 */
export function sendErrorResponse(error, req = null, res = null, options = {}) {
  const { response, statusCode, requestId } = createErrorResponse(error, req, options);
  
  // Log error with comprehensive context
  logger.error('API Error Response:', {
    error: response.error.message,
    type: response.error.type,
    severity: response.error.severity,
    statusCode: statusCode,
    requestId: requestId,
    url: req?.url || 'unknown',
    method: req?.method || 'unknown',
    ip: req?.ip || 'unknown',
    userAgent: req?.get('User-Agent') || 'unknown',
    timestamp: new Date().toISOString(),
    stack: process.env.NODE_ENV === 'development' ? error.stack : undefined,
    originalError: error.message || error.toString()
  });
  
  // Send response if res is provided
  if (res) {
    res.status(statusCode).json(response);
  }
}

/**
 * Create error response helper functions for common scenarios
 */
export const createErrorHelpers = {
  // Authentication errors
  authentication: (req, res, message = null) => {
    const error = new Error(message || 'Authentication required');
    error.status = 401;
    sendErrorResponse(error, req, res, { type: ERROR_TYPES.AUTHENTICATION });
  },
  
  authorization: (req, res, message = null) => {
    const error = new Error(message || 'Access denied');
    error.status = 403;
    sendErrorResponse(error, req, res, { type: ERROR_TYPES.AUTHORIZATION });
  },
  
  // Validation errors
  validation: (req, res, message = null, fields = null) => {
    const error = new Error(message || 'Validation failed');
    error.status = 400;
    sendErrorResponse(error, req, res, { 
      type: ERROR_TYPES.VALIDATION,
      fields: fields
    });
  },
  
  // Not found errors
  notFound: (req, res, message = null) => {
    const error = new Error(message || 'Resource not found');
    error.status = 404;
    sendErrorResponse(error, req, res, { type: ERROR_TYPES.DATABASE_NOT_FOUND });
  },
  
  // Business logic errors
  businessLogic: (req, res, message = null) => {
    const error = new Error(message || 'Operation not allowed');
    error.status = 400;
    sendErrorResponse(error, req, res, { type: ERROR_TYPES.BUSINESS_LOGIC });
  },
  
  // Rate limit errors
  rateLimit: (req, res, message = null) => {
    const error = new Error(message || 'Rate limit exceeded');
    error.status = 429;
    sendErrorResponse(error, req, res, { type: ERROR_TYPES.BUSINESS_RATE_LIMIT });
  },
  
  // Server errors
  server: (req, res, message = null) => {
    const error = new Error(message || 'Internal server error');
    error.status = 500;
    sendErrorResponse(error, req, res, { type: ERROR_TYPES.SYSTEM });
  }
};

/**
 * Express middleware for standardized error handling
 */
export function standardizedErrorHandler(err, req, res, next) {
  sendErrorResponse(err, req, res);
}

/**
 * Async error wrapper for route handlers
 */
export function asyncErrorHandler(fn) {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

export default {
  ERROR_TYPES,
  ERROR_SEVERITY,
  detectErrorType,
  getErrorInfo,
  createErrorResponse,
  sendErrorResponse,
  createErrorHelpers,
  standardizedErrorHandler,
  asyncErrorHandler
}; 