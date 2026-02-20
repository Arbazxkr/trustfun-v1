/**
 * Store Validator Utilities
 * Provides validation functions for store data
 */

import { VALIDATION_SCHEMAS } from '../constants';

/**
 * Validate data against a schema
 */
export const validateData = (data, schema) => {
  const errors = [];
  
  for (const [key, rules] of Object.entries(schema)) {
    if (rules.required && !(key in data)) {
      errors.push(`Required field missing: ${key}`);
      continue;
    }
    
    if (key in data) {
      const value = data[key];
      const fieldErrors = validateField(value, rules, key);
      errors.push(...fieldErrors);
    }
  }
  
  if (errors.length > 0) {
    throw new Error(`Validation failed: ${errors.join(', ')}`);
  }
  
  return true;
};

/**
 * Validate a single field
 */
export const validateField = (value, rules, fieldName) => {
  const errors = [];
  
  // Type validation
  if (rules.type && typeof value !== rules.type) {
    errors.push(`Invalid type for ${fieldName}: expected ${rules.type}, got ${typeof value}`);
  }
  
  // Length validation
  if (rules.minLength && value.length < rules.minLength) {
    errors.push(`Invalid length for ${fieldName}: minimum ${rules.minLength}, got ${value.length}`);
  }
  
  if (rules.maxLength && value.length > rules.maxLength) {
    errors.push(`Invalid length for ${fieldName}: maximum ${rules.maxLength}, got ${value.length}`);
  }
  
  // Range validation
  if (rules.min !== undefined && value < rules.min) {
    errors.push(`Invalid value for ${fieldName}: minimum ${rules.min}, got ${value}`);
  }
  
  if (rules.max !== undefined && value > rules.max) {
    errors.push(`Invalid value for ${fieldName}: maximum ${rules.max}, got ${value}`);
  }
  
  // Enum validation
  if (rules.enum && !rules.enum.includes(value)) {
    errors.push(`Invalid value for ${fieldName}: expected one of ${rules.enum.join(', ')}, got ${value}`);
  }
  
  // Pattern validation
  if (rules.pattern && !rules.pattern.test(value)) {
    errors.push(`Invalid format for ${fieldName}: does not match pattern ${rules.pattern}`);
  }
  
  // Custom validation
  if (rules.validate && typeof rules.validate === 'function') {
    try {
      const isValid = rules.validate(value);
      if (!isValid) {
        errors.push(`Custom validation failed for ${fieldName}`);
      }
    } catch (error) {
      errors.push(`Custom validation error for ${fieldName}: ${error.message}`);
    }
  }
  
  return errors;
};

/**
 * Validate wallet address
 */
export const validateWalletAddress = (address) => {
  if (!address || typeof address !== 'string') {
    return false;
  }
  
  if (address.length < 20) {
    return false;
  }
  
  // Basic pattern for wallet addresses
  const walletPattern = /^[A-Za-z0-9]+$/;
  return walletPattern.test(address);
};

/**
 * Validate chain
 */
export const validateChain = (chain) => {
  const validChains = ['solana', 'base'];
  return validChains.includes(chain);
};

/**
 * Validate token data
 */
export const validateToken = (token) => {
  const errors = [];
  
  if (!token.id) {
    errors.push('Token ID is required');
  }
  
  if (!token.name || token.name.length < 1 || token.name.length > 100) {
    errors.push('Token name must be between 1 and 100 characters');
  }
  
  if (!token.symbol || token.symbol.length < 1 || token.symbol.length > 10) {
    errors.push('Token symbol must be between 1 and 10 characters');
  }
  
  if (!token.creatorWallet || !validateWalletAddress(token.creatorWallet)) {
    errors.push('Valid creator wallet is required');
  }
  
  if (token.status && !['draft', 'launched', 'graduated', 'paused', 'blacklisted'].includes(token.status)) {
    errors.push('Invalid token status');
  }
  
  if (errors.length > 0) {
    throw new Error(`Token validation failed: ${errors.join(', ')}`);
  }
  
  return true;
};

/**
 * Validate user data
 */
export const validateUser = (user) => {
  const errors = [];
  
  if (!user.id) {
    errors.push('User ID is required');
  }
  
  if (!user.wallet || !validateWalletAddress(user.wallet)) {
    errors.push('Valid wallet address is required');
  }
  
  if (user.email && !validateEmail(user.email)) {
    errors.push('Invalid email format');
  }
  
  if (errors.length > 0) {
    throw new Error(`User validation failed: ${errors.join(', ')}`);
  }
  
  return true;
};

/**
 * Validate email
 */
export const validateEmail = (email) => {
  const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailPattern.test(email);
};

/**
 * Validate display settings
 */
export const validateDisplaySettings = (settings) => {
  const errors = [];
  
  if (settings.paddingX !== undefined && (settings.paddingX < 0 || settings.paddingX > 100)) {
    errors.push('Padding X must be between 0 and 100');
  }
  
  if (settings.paddingY !== undefined && (settings.paddingY < 0 || settings.paddingY > 100)) {
    errors.push('Padding Y must be between 0 and 100');
  }
  
  if (settings.cardBg && !validateHexColor(settings.cardBg)) {
    errors.push('Invalid card background color');
  }
  
  if (settings.gridBg && !validateHexColor(settings.gridBg)) {
    errors.push('Invalid grid background color');
  }
  
  if (settings.border && !validateHexColor(settings.border)) {
    errors.push('Invalid border color');
  }
  
  if (errors.length > 0) {
    throw new Error(`Display settings validation failed: ${errors.join(', ')}`);
  }
  
  return true;
};

/**
 * Validate hex color
 */
export const validateHexColor = (color) => {
  const hexPattern = /^#[0-9A-Fa-f]{6}$/;
  return hexPattern.test(color);
};

/**
 * Validate chart configuration
 */
export const validateChartConfig = (config) => {
  const errors = [];
  
  const validChartTypes = ['Line', 'Candlestick', 'Area', 'Baseline'];
  if (config.chartType && !validChartTypes.includes(config.chartType)) {
    errors.push('Invalid chart type');
  }
  
  const validTimeframes = ['1m', '5m', '15m', '1h', '1D'];
  if (config.timeframe && !validTimeframes.includes(config.timeframe)) {
    errors.push('Invalid timeframe');
  }
  
  const validMetrics = ['Price', 'Market Cap', 'Volume'];
  if (config.metric && !validMetrics.includes(config.metric)) {
    errors.push('Invalid metric');
  }
  
  if (errors.length > 0) {
    throw new Error(`Chart configuration validation failed: ${errors.join(', ')}`);
  }
  
  return true;
};

/**
 * Validate admin action
 */
export const validateAdminAction = (action) => {
  const errors = [];
  
  if (!action.type) {
    errors.push('Action type is required');
  }
  
  if (!action.data) {
    errors.push('Action data is required');
  }
  
  const validActionTypes = [
    'approve_queue_item',
    'reject_queue_item',
    'process_ipf_refund',
    'flag_token',
    'unflag_token',
    'blacklist_token',
    'unblacklist_token',
    'ban_user',
    'unban_user'
  ];
  
  if (action.type && !validActionTypes.includes(action.type)) {
    errors.push('Invalid action type');
  }
  
  if (errors.length > 0) {
    throw new Error(`Admin action validation failed: ${errors.join(', ')}`);
  }
  
  return true;
};

/**
 * Validate pagination parameters
 */
export const validatePagination = (pagination) => {
  const errors = [];
  
  if (pagination.page !== undefined && (pagination.page < 1 || !Number.isInteger(pagination.page))) {
    errors.push('Page must be a positive integer');
  }
  
  if (pagination.limit !== undefined && (pagination.limit < 1 || pagination.limit > 1000)) {
    errors.push('Limit must be between 1 and 1000');
  }
  
  if (errors.length > 0) {
    throw new Error(`Pagination validation failed: ${errors.join(', ')}`);
  }
  
  return true;
};

/**
 * Validate sort parameters
 */
export const validateSort = (sort) => {
  const errors = [];
  
  if (sort.direction && !['asc', 'desc'].includes(sort.direction)) {
    errors.push('Sort direction must be "asc" or "desc"');
  }
  
  if (errors.length > 0) {
    throw new Error(`Sort validation failed: ${errors.join(', ')}`);
  }
  
  return true;
};

/**
 * Validate filters
 */
export const validateFilters = (filters) => {
  const errors = [];
  
  if (filters.status && !['draft', 'launched', 'graduated', 'paused', 'blacklisted'].includes(filters.status)) {
    errors.push('Invalid status filter');
  }
  
  if (filters.chain && !validateChain(filters.chain)) {
    errors.push('Invalid chain filter');
  }
  
  if (filters.creator && !validateWalletAddress(filters.creator)) {
    errors.push('Invalid creator filter');
  }
  
  if (filters.search && typeof filters.search !== 'string') {
    errors.push('Search must be a string');
  }
  
  if (errors.length > 0) {
    throw new Error(`Filters validation failed: ${errors.join(', ')}`);
  }
  
  return true;
};

/**
 * Create a validator function for a specific schema
 */
export const createValidator = (schema) => {
  return (data) => validateData(data, schema);
};

/**
 * Create a validator function for a specific field
 */
export const createFieldValidator = (fieldName, rules) => {
  return (value) => {
    const errors = validateField(value, rules, fieldName);
    if (errors.length > 0) {
      throw new Error(errors.join(', '));
    }
    return true;
  };
};

/**
 * Validate multiple items
 */
export const validateItems = (items, validator) => {
  const errors = [];
  
  items.forEach((item, index) => {
    try {
      validator(item);
    } catch (error) {
      errors.push(`Item ${index}: ${error.message}`);
    }
  });
  
  if (errors.length > 0) {
    throw new Error(`Validation failed for ${errors.length} items: ${errors.join('; ')}`);
  }
  
  return true;
};

/**
 * Validate with custom error messages
 */
export const validateWithMessages = (data, schema, messages = {}) => {
  const errors = [];
  
  for (const [key, rules] of Object.entries(schema)) {
    if (rules.required && !(key in data)) {
      const message = messages[`${key}_required`] || `Required field missing: ${key}`;
      errors.push(message);
      continue;
    }
    
    if (key in data) {
      const value = data[key];
      const fieldErrors = validateField(value, rules, key);
      
      fieldErrors.forEach(error => {
        const message = messages[`${key}_${error.split(':')[0].toLowerCase()}`] || error;
        errors.push(message);
      });
    }
  }
  
  if (errors.length > 0) {
    throw new Error(`Validation failed: ${errors.join(', ')}`);
  }
  
  return true;
};

/**
 * Validate conditionally
 */
export const validateConditionally = (data, schema, condition) => {
  if (condition(data)) {
    return validateData(data, schema);
  }
  return true;
};

/**
 * Validate with transformation
 */
export const validateWithTransformation = (data, schema, transform) => {
  const transformedData = transform(data);
  return validateData(transformedData, schema);
};

export default {
  validateData,
  validateField,
  validateWalletAddress,
  validateChain,
  validateToken,
  validateUser,
  validateEmail,
  validateDisplaySettings,
  validateHexColor,
  validateChartConfig,
  validateAdminAction,
  validatePagination,
  validateSort,
  validateFilters,
  createValidator,
  createFieldValidator,
  validateItems,
  validateWithMessages,
  validateConditionally,
  validateWithTransformation
}; 