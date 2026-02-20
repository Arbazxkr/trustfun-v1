
import { PublicKey } from '@solana/web3.js';
import { 
  sanitizeTokenName, 
  sanitizeTokenSymbol, 
  sanitizeTokenDescription, 
  sanitizeCreatorName, 
  sanitizeSocialHandle,
  sanitizeURL,
  sanitizeTokenData
} from './sanitization.js';



/**
 * Validate Solana public key
 * @param {string} address - Wallet address to validate
 * @returns {boolean} - Whether address is valid
 */
export function isValidSolanaPublicKey(address) {
  try {
    if (!address || typeof address !== 'string') {
      return false;
    }
    new PublicKey(address);
    return true;
  } catch (error) {
    return false;
  }
}



/**
 * Validate and sanitize token description
 * @param {string} description - Token description to validate
 * @returns {Object} - Validation result with sanitized description
 */
export function validateTokenDescription(description) {
  return sanitizeTokenDescription(description);
}

/**
 * Validate and sanitize image URL
 * @param {string} imageUrl - Image URL to validate
 * @returns {Object} - Validation result with sanitized URL
 */
export function validateImageUrl(imageUrl) {
  if (!imageUrl || typeof imageUrl !== 'string') {
    return { isValid: true, sanitizedUrl: '' }; // Optional field
  }
  
  const trimmedUrl = imageUrl.trim();
  
  if (trimmedUrl.length === 0) {
    return { isValid: true, sanitizedUrl: '' };
  }
  
  // Handle data URLs (base64 encoded images)
  if (trimmedUrl.startsWith('data:image/')) {
    return { isValid: true, sanitizedUrl: trimmedUrl };
  }
  
  // Length validation
  if (trimmedUrl.length > 2048) {
    return { isValid: false, error: 'Image URL must be 2048 characters or less' };
  }
  
  // URL format validation
  try {
    const url = new URL(trimmedUrl);
    
    // Protocol validation - only allow http, https, ipfs
    const allowedProtocols = ['http:', 'https:', 'ipfs:'];
    if (!allowedProtocols.includes(url.protocol)) {
      return { isValid: false, error: 'Image URL must use HTTP, HTTPS, or IPFS protocol' };
    }
    
    // Domain validation for HTTP/HTTPS
    if (url.protocol.startsWith('http')) {
      // Block common malicious domains
      const blockedDomains = [
        'localhost',
        '127.0.0.1',
        '0.0.0.0',
        '::1',
        'file://',
        'javascript:',
        'vbscript:'
      ];
      
      for (const blocked of blockedDomains) {
        if (url.hostname.includes(blocked) || url.href.includes(blocked)) {
          return { isValid: false, error: 'Image URL contains blocked domain or protocol' };
        }
      }
    }
    
    // File extension validation for HTTP/HTTPS
    if (url.protocol.startsWith('http')) {
      const allowedExtensions = ['.jpg', '.jpeg', '.png', '.gif', '.webp', '.svg'];
      const hasValidExtension = allowedExtensions.some(ext => 
        url.pathname.toLowerCase().endsWith(ext)
      );
      
      if (!hasValidExtension) {
        return { isValid: false, error: 'Image URL must end with .jpg, .jpeg, .png, .gif, .webp, or .svg' };
      }
    }
    
  } catch (error) {
    return { isValid: false, error: 'Invalid image URL format' };
  }
  
  // Prevent injection patterns
  const injectionPatterns = [
    /<script/i,
    /javascript:/i,
    /on\w+\s*=/i,
    /data:text\/html/i,
    /vbscript:/i,
    /expression\(/i,
    /<iframe/i,
    /<object/i,
    /<embed/i
  ];
  
  for (const pattern of injectionPatterns) {
    if (pattern.test(trimmedUrl)) {
      return { isValid: false, error: 'Image URL contains invalid content' };
    }
  }
  
  return { 
    isValid: true, 
    sanitizedUrl: trimmedUrl,
    originalUrl: imageUrl 
  };
}

/**
 * Validate and sanitize social media handles
 * @param {string} handle - Social media handle to validate
 * @param {string} platform - Platform name (twitter, telegram, etc.)
 * @returns {Object} - Validation result with sanitized handle
 */
export function validateSocialHandle(handle, platform) {
  if (!handle || typeof handle !== 'string') {
    return { isValid: true, sanitizedHandle: '' }; // Optional field
  }
  
  const trimmedHandle = handle.trim();
  
  if (trimmedHandle.length === 0) {
    return { isValid: true, sanitizedHandle: '' };
  }
  
  // Length validation
  if (trimmedHandle.length > 50) {
    return { isValid: false, error: `${platform} handle must be 50 characters or less` };
  }
  
  let sanitizedHandle = trimmedHandle;
  
  // Platform-specific validation
  switch (platform.toLowerCase()) {
    case 'twitter':
    case 'x':
      // Twitter handles: @username, 1-15 characters, alphanumeric and underscores
      if (!trimmedHandle.startsWith('@')) {
        sanitizedHandle = '@' + trimmedHandle;
      }
      
      const twitterRegex = /^@[a-zA-Z0-9_]{1,15}$/;
      if (!twitterRegex.test(sanitizedHandle)) {
        return { isValid: false, error: 'Twitter handle must be @username with 1-15 alphanumeric characters or underscores' };
      }
      break;
      
    case 'telegram':
      // Telegram handles: @username, 5-32 characters, alphanumeric and underscores
      if (!trimmedHandle.startsWith('@')) {
        sanitizedHandle = '@' + trimmedHandle;
      }
      
      const telegramRegex = /^@[a-zA-Z0-9_]{5,32}$/;
      if (!telegramRegex.test(sanitizedHandle)) {
        return { isValid: false, error: 'Telegram handle must be @username with 5-32 alphanumeric characters or underscores' };
      }
      break;
      
    default:
      // Generic social handle validation
      const genericRegex = /^@?[a-zA-Z0-9_]{1,32}$/;
      if (!genericRegex.test(trimmedHandle)) {
        return { isValid: false, error: `${platform} handle must contain only letters, numbers, and underscores` };
      }
      
      if (!trimmedHandle.startsWith('@')) {
        sanitizedHandle = '@' + trimmedHandle;
      }
  }
  
  // Prevent injection patterns
  const injectionPatterns = [
    /<script/i,
    /javascript:/i,
    /on\w+\s*=/i,
    /data:text\/html/i,
    /vbscript:/i,
    /expression\(/i
  ];
  
  for (const pattern of injectionPatterns) {
    if (pattern.test(sanitizedHandle)) {
      return { isValid: false, error: `${platform} handle contains invalid characters` };
    }
  }
  
  return { 
    isValid: true, 
    sanitizedHandle,
    originalHandle: handle 
  };
}

/**
 * Validate and sanitize creator name
 * @param {string} creatorName - Creator name to validate
 * @returns {Object} - Validation result with sanitized name
 */
export function validateCreatorName(creatorName) {
  return sanitizeCreatorName(creatorName);
}

// Minimum liquidity requirements for token creation (WARNINGS ONLY - not blocking)
const MINIMUM_LIQUIDITY_REQUIREMENTS = {
  RECOMMENDED_SOL: 0.1, // Recommended 0.1 SOL initial liquidity
  RECOMMENDED_TOKENS: 1000, // Recommended 1000 tokens available
  RECOMMENDED_CREATOR_INVESTMENT: 0.5, // Recommended creator investment
  WARNING_THRESHOLD_SOL: 0.5, // Warning if less than 0.5 SOL
  WARNING_THRESHOLD_TOKENS: 50, // Warning if less than 500 tokens
};

/**
 * Comprehensive token creation validation with enhanced sanitization
 * @param {Object} tokenData - Token creation data
 * @returns {Object} - Validation result with sanitized data
 */
export function validateTokenCreation(tokenData) {
  
  // Use the comprehensive sanitization utility
  const result = sanitizeTokenData(tokenData);
  
  
  // Check for corruption during sanitization
  if (tokenData.image && result.sanitizedData.image && tokenData.image !== result.sanitizedData.image) {
    if (result.sanitizedData.image.includes('undefined') || result.sanitizedData.image.includes('null')) {
    }
  }
  
  return result;
}


