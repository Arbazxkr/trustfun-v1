/**
 * Comprehensive Input Sanitization Utility
 * Prevents XSS, injection attacks, and malicious content
 */

// import DOMPurify from

/**
 * Sanitize HTML content to prevent XSS attacks
 * @param {string} html - Raw HTML content
 * @param {Object} options - Sanitization options
 * @returns {string} - Sanitized HTML
 */
export function sanitizeHTML(html, options = {}) {
  if (!html || typeof html !== 'string') {
    return '';
  }

  const defaultOptions = {
    ALLOWED_TAGS: ['b', 'i', 'em', 'strong', 'a', 'p', 'br'],
    ALLOWED_ATTR: ['href', 'target'],
    ALLOW_DATA_ATTR: false,
    ALLOW_UNKNOWN_PROTOCOLS: false,
    FORBID_TAGS: ['script', 'style', 'iframe', 'object', 'embed', 'form', 'input', 'textarea', 'select', 'button'],
    FORBID_ATTR: ['onerror', 'onload', 'onclick', 'onmouseover', 'onfocus', 'onblur', 'onchange', 'onsubmit'],
    ...options
  };

  try {
    return DOMPurify.sanitize(html, defaultOptions);
  } catch (error) {
    console.warn('DOMPurify not available, using fallback sanitization');
    // Basic fallback: remove script tags and dangerous attributes
    return html
      .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
      .replace(/<[^>]*\b(on\w+|javascript:|vbscript:|data:)[^>]*>/gi, '');
  }
}

/**
 * Sanitize text content (remove all HTML tags and malicious content)
 * @param {string} text - Raw text content
 * @returns {string} - Sanitized text
 */
export function sanitizeText(text) {
  if (!text || typeof text !== 'string') {
    return '';
  }

  // Remove all HTML tags and decode HTML entities
  let sanitized = text
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '') // Remove script tags and content
    .replace(/<[^>]*>/g, '') // Remove remaining HTML tags
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#x27;/g, "'")
    .replace(/&#x2F;/g, '/')
    .replace(/&nbsp;/g, ' ')
    .trim();

  // Remove common malicious patterns
  const maliciousPatterns = [
    /javascript:/gi,
    /vbscript:/gi,
    /data:text\/html/gi,
    /on\w+\s*=/gi,
    /expression\(/gi
  ];

  maliciousPatterns.forEach(pattern => {
    sanitized = sanitized.replace(pattern, '');
  });

  return sanitized;
}

/**
 * Escape HTML entities for safe output
 * @param {string} text - Raw text
 * @returns {string} - Escaped text
 */
export function escapeHTML(text) {
  if (!text || typeof text !== 'string') {
    return '';
  }

  const htmlEscapes = {
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#x27;',
    '/': '&#x2F;'
  };

  return text.replace(/[&<>"'/]/g, (match) => htmlEscapes[match]);
}

/**
 * Sanitize token name (strict validation)
 * @param {string} name - Token name
 * @returns {Object} - Sanitization result
 */
export function sanitizeTokenName(name) {
  if (!name || typeof name !== 'string') {
    return { isValid: false, error: 'Token name is required', sanitizedName: '' };
  }

  const trimmedName = name.trim();

  // Length validation
  if (trimmedName.length < 1) {
    return { isValid: false, error: 'Token name cannot be empty', sanitizedName: '' };
  }

  if (trimmedName.length > 32) {
    return { isValid: false, error: 'Token name must be 32 characters or less', sanitizedName: '' };
  }

  // Remove any HTML tags
  let sanitizedName = sanitizeText(trimmedName);

  // Format validation - alphanumeric, spaces, hyphens, underscores, and most symbols
  const nameRegex = /^[a-zA-Z0-9\s\-_@#$%&*()+=\[\]{}|\\:";'<>?,.\/!~`^]+$/;
  if (!nameRegex.test(sanitizedName)) {
    return { isValid: false, error: 'Token name can contain letters, numbers, spaces, and most symbols', sanitizedName: '' };
  }

  // Prevent common injection patterns
  const injectionPatterns = [
    /<script/i,
    /javascript:/i,
    /on\w+\s*=/i,
    /data:text\/html/i,
    /vbscript:/i,
    /expression\(/i,
    /<iframe/i,
    /<object/i,
    /<embed/i,
    /<form/i,
    /<input/i,
    /<textarea/i,
    /<select/i,
    /<button/i
  ];

  for (const pattern of injectionPatterns) {
    if (pattern.test(sanitizedName)) {
      return { isValid: false, error: 'Token name contains invalid characters', sanitizedName: '' };
    }
  }

  // Normalize whitespace
  sanitizedName = sanitizedName.replace(/\s+/g, ' ').trim();

  return {
    isValid: true,
    sanitizedName,
    originalName: name
  };
}

/**
 * Sanitize token symbol (strict validation)
 * @param {string} symbol - Token symbol
 * @returns {Object} - Sanitization result
 */
export function sanitizeTokenSymbol(symbol) {
  if (!symbol || typeof symbol !== 'string') {
    return { isValid: false, error: 'Token symbol is required', sanitizedSymbol: '' };
  }

  const trimmedSymbol = symbol.trim(); // Remove .toUpperCase() to allow lowercase

  // Length validation
  if (trimmedSymbol.length < 1) {
    return { isValid: false, error: 'Token symbol cannot be empty', sanitizedSymbol: '' };
  }

  if (trimmedSymbol.length > 10) {
    return { isValid: false, error: 'Token symbol must be 10 characters or less', sanitizedSymbol: '' };
  }

  // Remove any HTML tags
  let sanitizedSymbol = sanitizeText(trimmedSymbol);

  // Format validation - alphanumeric and most symbols, case insensitive
  const symbolRegex = /^[a-zA-Z0-9@#$%&*()+=\[\]{}|\\:";'<>?,.\/\-_\s!~`^]+$/;
  if (!symbolRegex.test(sanitizedSymbol)) {
    return { isValid: false, error: 'Token symbol can contain letters, numbers, and most symbols', sanitizedSymbol: '' };
  }

  // Prevent common reserved symbols (case-insensitive)
  const reservedSymbols = ['SOL', 'USDC', 'USDT', 'BTC', 'ETH', 'TRUST', 'FUN', 'XSS', 'HACK', 'SCAM'];
  if (reservedSymbols.includes(sanitizedSymbol.toUpperCase())) {
    return { isValid: false, error: 'Token symbol is reserved and cannot be used', sanitizedSymbol: '' };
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
    if (pattern.test(sanitizedSymbol)) {
      return { isValid: false, error: 'Token symbol contains invalid characters', sanitizedSymbol: '' };
    }
  }

  return {
    isValid: true,
    sanitizedSymbol,
    originalSymbol: symbol
  };
}

/**
 * Sanitize token description (allow some HTML)
 * @param {string} description - Token description
 * @returns {Object} - Sanitization result
 */
export function sanitizeTokenDescription(description) {
  if (!description || typeof description !== 'string') {
    return { isValid: true, sanitizedDescription: '', originalDescription: description };
  }

  const trimmedDescription = description.trim();

  // Length validation
  if (trimmedDescription.length > 500) {
    return { isValid: false, error: 'Token description must be 500 characters or less', sanitizedDescription: '' };
  }

  // Remove any HTML tags first
  let sanitizedDescription = sanitizeText(trimmedDescription);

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
    /<embed/i,
    /<form/i,
    /<input/i,
    /<textarea/i,
    /<select/i,
    /<button/i
  ];

  for (const pattern of injectionPatterns) {
    if (pattern.test(sanitizedDescription)) {
      return { isValid: false, error: 'Token description contains invalid HTML or script content', sanitizedDescription: '' };
    }
  }

  // Normalize whitespace
  sanitizedDescription = sanitizedDescription.replace(/\s+/g, ' ').trim();

  return {
    isValid: true,
    sanitizedDescription,
    originalDescription: description
  };
}

/**
 * Sanitize creator name
 * @param {string} creatorName - Creator name
 * @returns {Object} - Sanitization result
 */
export function sanitizeCreatorName(creatorName) {
  if (!creatorName || typeof creatorName !== 'string') {
    return { isValid: true, sanitizedName: '', originalName: creatorName };
  }

  const trimmedName = creatorName.trim();

  if (trimmedName.length === 0) {
    return { isValid: true, sanitizedName: '', originalName: creatorName };
  }

  // Length validation
  if (trimmedName.length < 2) {
    return { isValid: false, error: 'Creator name must be at least 2 characters', sanitizedName: '' };
  }

  if (trimmedName.length > 50) {
    return { isValid: false, error: 'Creator name must be 50 characters or less', sanitizedName: '' };
  }

  // Remove any HTML tags
  let sanitizedName = sanitizeText(trimmedName);

  // Format validation - letters, numbers, spaces, and most symbols
  const nameRegex = /^[a-zA-Z0-9\s\-_@#$%&*()+=\[\]{}|\\:";'<>?,.\/!~`^]+$/;
  if (!nameRegex.test(sanitizedName)) {
    return { isValid: false, error: 'Creator name can contain letters, numbers, spaces, and most symbols', sanitizedName: '' };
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
    if (pattern.test(sanitizedName)) {
      return { isValid: false, error: 'Creator name contains invalid characters', sanitizedName: '' };
    }
  }

  // Normalize whitespace
  sanitizedName = sanitizedName.replace(/\s+/g, ' ').trim();

  return {
    isValid: true,
    sanitizedName,
    originalName: creatorName
  };
}

/**
 * Sanitize social media URL
 * @param {string} url - Social media URL
 * @param {string} platform - Platform name (twitter, telegram, etc.)
 * @returns {Object} - Sanitization result
 */
export function sanitizeSocialHandle(url, platform) {
  if (!url || typeof url !== 'string') {
    return { isValid: true, sanitizedHandle: '', originalHandle: url };
  }

  const trimmedUrl = url.trim();

  if (trimmedUrl.length === 0) {
    return { isValid: true, sanitizedHandle: '', originalHandle: url };
  }

  // Remove any HTML tags
  let sanitizedUrl = sanitizeText(trimmedUrl);

  // Platform-specific validation
  switch (platform.toLowerCase()) {
    case 'twitter':
      try {
        const urlObj = new URL(sanitizedUrl);
        if (!urlObj.hostname.includes('twitter.com') && !urlObj.hostname.includes('x.com')) {
          return { isValid: false, error: 'Twitter URL must be from twitter.com or x.com', sanitizedHandle: '' };
      }
        sanitizedUrl = urlObj.href;
      } catch (error) {
        return { isValid: false, error: 'Please enter a valid Twitter URL', sanitizedHandle: '' };
      }
      break;

    case 'telegram':
      try {
        const urlObj = new URL(sanitizedUrl);
        if (!urlObj.hostname.includes('t.me') && !urlObj.hostname.includes('telegram.me')) {
          return { isValid: false, error: 'Telegram URL must be from t.me or telegram.me', sanitizedHandle: '' };
      }
        sanitizedUrl = urlObj.href;
      } catch (error) {
        return { isValid: false, error: 'Please enter a valid Telegram URL', sanitizedHandle: '' };
      }
      break;

    default:
      try {
        const urlObj = new URL(sanitizedUrl);
        sanitizedUrl = urlObj.href;
      } catch (error) {
        return { isValid: false, error: 'Please enter a valid URL', sanitizedHandle: '' };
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
    if (pattern.test(sanitizedUrl)) {
      return { isValid: false, error: 'URL contains invalid characters', sanitizedHandle: '' };
    }
  }

  return {
    isValid: true,
    sanitizedHandle: sanitizedUrl,
    originalHandle: url
  };
}

/**
 * Sanitize URL
 * @param {string} url - URL to sanitize
 * @param {boolean} isImage - Whether this URL is for an image (default: false)
 * @returns {Object} - Sanitization result
 */
export function sanitizeURL(url, isImage = false) {
  if (!url || typeof url !== 'string') {
    return { isValid: true, sanitizedURL: '', originalURL: url };
  }

  const trimmedURL = url.trim();

  if (trimmedURL.length === 0) {
    return { isValid: true, sanitizedURL: '', originalURL: url };
  }

  // Handle base64 data URLs for images - DON'T sanitize these as text
  if (isImage && trimmedURL.startsWith('data:image/')) {
    let sanitizedURL = trimmedURL; // Use original for base64, don't sanitize as text
    // Validate base64 data URL format
    const dataUrlRegex = /^data:image\/(jpeg|jpg|png|gif|webp|svg\+xml);base64,[A-Za-z0-9+/]*={0,2}$/;
    if (!dataUrlRegex.test(sanitizedURL)) {
      return { isValid: false, error: 'Invalid base64 image data URL format', sanitizedURL: '' };
    }
    
    // Check for injection patterns in base64 data
    const injectionPatterns = [
      /javascript:/i,
      /data:text\/html/i,
      /vbscript:/i
    ];
    
    for (const pattern of injectionPatterns) {
      if (pattern.test(sanitizedURL)) {
        return { isValid: false, error: 'Image data contains invalid content', sanitizedURL: '' };
      }
    }
    
    return {
      isValid: true,
      sanitizedURL,
      originalURL: url
    };
  }

  // For non-base64 URLs, apply text sanitization
  let sanitizedURL = sanitizeText(trimmedURL);

  // Basic URL validation for HTTP/HTTPS URLs
  try {
    const urlObj = new URL(sanitizedURL);
    if (!['http:', 'https:'].includes(urlObj.protocol)) {
      return { isValid: false, error: 'URL must use HTTP or HTTPS protocol', sanitizedURL: '' };
    }
    
    // Image file type validation
    if (isImage && urlObj.protocol.startsWith('http')) {
      const allowedExtensions = ['.jpg', '.jpeg', '.png', '.gif', '.webp', '.svg'];
      const hasValidExtension = allowedExtensions.some(ext => 
        urlObj.pathname.toLowerCase().endsWith(ext)
      );
      
      if (!hasValidExtension) {
        return { isValid: false, error: 'Image URL must end with .jpg, .jpeg, .png, .gif, .webp, or .svg', sanitizedURL: '' };
      }
    }
  } catch (error) {
    return { isValid: false, error: 'Invalid URL format', sanitizedURL: '' };
  }

  // Prevent injection patterns
  const injectionPatterns = [
    /javascript:/i,
    /data:text\/html/i,
    /vbscript:/i
  ];

  for (const pattern of injectionPatterns) {
    if (pattern.test(sanitizedURL)) {
      return { isValid: false, error: 'URL contains invalid protocol', sanitizedURL: '' };
    }
  }

  return {
    isValid: true,
    sanitizedURL,
    originalURL: url
  };
}

/**
 * Comprehensive token data sanitization
 * @param {Object} tokenData - Token creation data
 * @returns {Object} - Sanitization result
 */
export function sanitizeTokenData(tokenData) {
  const errors = {};
  const warnings = [];
  const sanitizedData = {};

  // Sanitize required fields
  if (tokenData.name) {
    const nameSanitization = sanitizeTokenName(tokenData.name);
    if (!nameSanitization.isValid) {
      errors.name = nameSanitization.error;
    } else {
      sanitizedData.name = nameSanitization.sanitizedName;
    }
  } else {
    errors.name = 'Token name is required';
  }

  if (tokenData.symbol) {
    const symbolSanitization = sanitizeTokenSymbol(tokenData.symbol);
    if (!symbolSanitization.isValid) {
      errors.symbol = symbolSanitization.error;
    } else {
      sanitizedData.symbol = symbolSanitization.sanitizedSymbol;
    }
  } else {
    errors.symbol = 'Token symbol is required';
  }

  // Sanitize optional fields
  if (tokenData.description) {
    const descSanitization = sanitizeTokenDescription(tokenData.description);
    if (!descSanitization.isValid) {
      errors.description = descSanitization.error;
    } else {
      sanitizedData.description = descSanitization.sanitizedDescription;
    }
  } else {
    sanitizedData.description = '';
  }

  if (tokenData.creatorName) {
    const creatorSanitization = sanitizeCreatorName(tokenData.creatorName);
    if (!creatorSanitization.isValid) {
      errors.creatorName = creatorSanitization.error;
    } else {
      sanitizedData.creatorName = creatorSanitization.sanitizedName;
    }
  } else {
    sanitizedData.creatorName = '';
  }

  if (tokenData.image) {
    const imageSanitization = sanitizeURL(tokenData.image, true); // Enable image validation
    if (!imageSanitization.isValid) {
      errors.image = imageSanitization.error;
    } else {
      sanitizedData.image = imageSanitization.sanitizedURL;
    }
  } else {
    sanitizedData.image = '';
  }

  if (tokenData.twitterHandle) {
    const twitterSanitization = sanitizeSocialHandle(tokenData.twitterHandle, 'twitter');
    if (!twitterSanitization.isValid) {
      errors.twitterHandle = twitterSanitization.error;
    } else {
      sanitizedData.twitterHandle = twitterSanitization.sanitizedHandle;
    }
  } else {
    sanitizedData.twitterHandle = '';
  }

  if (tokenData.telegramHandle) {
    const telegramSanitization = sanitizeSocialHandle(tokenData.telegramHandle, 'telegram');
    if (!telegramSanitization.isValid) {
      errors.telegramHandle = telegramSanitization.error;
    } else {
      sanitizedData.telegramHandle = telegramSanitization.sanitizedHandle;
    }
  } else {
    sanitizedData.telegramHandle = '';
  }

  if (tokenData.website) {
    const websiteSanitization = sanitizeURL(tokenData.website, false);
    if (!websiteSanitization.isValid) {
      errors.website = websiteSanitization.error;
    } else {
      sanitizedData.website = websiteSanitization.sanitizedURL;
    }
  } else {
    sanitizedData.website = '';
  }

  // Copy other fields that don't need sanitization
  if (tokenData.creatorWallet) {
    sanitizedData.creatorWallet = tokenData.creatorWallet;
  }

  if (tokenData.totalSupply) {
    sanitizedData.totalSupply = parseInt(tokenData.totalSupply) || 1_000_000_000;
  } else {
    sanitizedData.totalSupply = 1_000_000_000;
  }

  if (tokenData.initialSol) {
    sanitizedData.initialSol = parseFloat(tokenData.initialSol) || 0;
  } else {
    sanitizedData.initialSol = 0;
  }

  if (tokenData.initialTokens) {
    sanitizedData.initialTokens = parseInt(tokenData.initialTokens) || 0;
  } else {
    sanitizedData.initialTokens = 0;
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
    warnings,
    sanitizedData
  };
}

/**
 * Sanitize user input for safe database storage
 * @param {string} input - User input
 * @returns {string} - Sanitized input
 */
export function sanitizeUserInput(input) {
  if (!input || typeof input !== 'string') {
    return '';
  }

  // Check for SQL injection patterns
  const sqlInjectionPatterns = [
    /(\b(union|select|insert|update|delete|drop|create|alter|exec|execute|script|javascript|vbscript|onload|onerror|onclick)\b)/gi,
    /(\b(or|and)\s+\d+\s*=\s*\d+)/gi,
    /(\b(or|and)\s+['"]?\w+['"]?\s*=\s*['"]?\w+['"]?)/gi,
    /(\b(union|select|insert|update|delete|drop|create|alter)\s+.*\b)/gi,
    /(--|\/\*|\*\/|;)/g,
    /(\b(xp_|sp_|sysobjects|syscolumns)\b)/gi,
    /(\b(load_file|into\s+outfile|into\s+dumpfile)\b)/gi,
    /(\b(benchmark|sleep|waitfor|delay)\b)/gi,
    /(\b(concat|group_concat|substring|substr|mid|left|right)\b)/gi,
    /(\b(version|database|user|schema|table|column)\b)/gi
  ];

  let sanitized = input;
  
  // Check for SQL injection patterns
  for (const pattern of sqlInjectionPatterns) {
    if (pattern.test(sanitized)) {
      // Replace SQL injection patterns with safe alternatives
      sanitized = sanitized.replace(pattern, (match) => {
        // Replace with safe alternatives or remove entirely
        if (match.toLowerCase().includes('or 1=1') || match.toLowerCase().includes('or 1 = 1')) {
          return 'or false';
        }
        if (match.toLowerCase().includes('admin')) {
          return 'user';
        }
        return '';
      });
    }
  }

  // Additional sanitization
  sanitized = sanitizeText(sanitized).trim();
  
  return sanitized;
}

/**
 * Sanitize search query
 * @param {string} query - Search query
 * @returns {string} - Sanitized query
 */
export function sanitizeSearchQuery(query) {
  if (!query || typeof query !== 'string') {
    return '';
  }

  // Remove HTML tags and dangerous characters
  let sanitizedQuery = sanitizeText(query);

  // Remove special regex characters that could cause issues
  sanitizedQuery = sanitizedQuery.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

  return sanitizedQuery.trim();
}

export default {
  sanitizeHTML,
  sanitizeText,
  escapeHTML,
  sanitizeTokenName,
  sanitizeTokenSymbol,
  sanitizeTokenDescription,
  sanitizeCreatorName,
  sanitizeSocialHandle,
  sanitizeURL,
  sanitizeTokenData,
  sanitizeUserInput,
  sanitizeSearchQuery
};
