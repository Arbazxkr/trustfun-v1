// Comprehensive HTML sanitization utility for XSS prevention
// Uses DOMPurify for robust sanitization

import DOMPurify from 'dompurify';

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
    ALLOWED_TAGS: ['b', 'i', 'em', 'strong', 'a', 'p', 'br', 'span'],
    ALLOWED_ATTR: ['href', 'target', 'class'],
    ALLOW_DATA_ATTR: false,
    ALLOW_UNKNOWN_PROTOCOLS: false,
    FORBID_TAGS: ['script', 'style', 'iframe', 'object', 'embed', 'form', 'input', 'textarea', 'select', 'button', 'img'],
    FORBID_ATTR: ['onerror', 'onload', 'onclick', 'onmouseover', 'onfocus', 'onblur', 'onchange', 'onsubmit', 'onkeydown', 'onkeyup', 'onkeypress'],
    ...options
  };

  return DOMPurify.sanitize(html, defaultOptions);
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
    /expression\(/gi,
    /<iframe/gi,
    /<object/gi,
    /<embed/gi,
    /<form/gi,
    /<input/gi,
    /<textarea/gi,
    /<select/gi,
    /<button/gi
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
 * Validate Solana wallet address
 * @param {string} address - Wallet address
 * @returns {boolean} - Whether address is valid
 */
export function isValidSolanaAddress(address) {
  if (!address || typeof address !== 'string') {
    return false;
  }

  // Solana addresses are 32-44 characters long and contain only base58 characters
  const base58Regex = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/;
  return base58Regex.test(address);
}

/**
 * Validate token amount
 * @param {string|number} amount - Token amount
 * @returns {boolean} - Whether amount is valid
 */
export function isValidAmount(amount) {
  if (amount === null || amount === undefined) {
    return false;
  }

  const num = parseFloat(amount);
  return !isNaN(num) && num > 0 && num <= Number.MAX_SAFE_INTEGER;
}

/**
 * Validate SOL amount
 * @param {string|number} amount - SOL amount
 * @returns {boolean} - Whether amount is valid
 */
export function isValidSolAmount(amount) {
  if (!isValidAmount(amount)) {
    return false;
  }

  const num = parseFloat(amount);
  return num <= 1000; // Max 1000 SOL per transaction
}

/**
 * Validate token name
 * @param {string} name - Token name
 * @returns {boolean} - Whether name is valid
 */
export function isValidTokenName(name) {
  if (!name || typeof name !== 'string') {
    return false;
  }

  const trimmedName = name.trim();

  // Length validation (Raydium's only requirement)
  if (trimmedName.length < 1 || trimmedName.length > 32) {
    return false;
  }

  return true;
}

/**
 * Validate token symbol
 * @param {string} symbol - Token symbol
 * @returns {boolean} - Whether symbol is valid
 */
export function isValidTokenSymbol(symbol) {
  if (!symbol || typeof symbol !== 'string') {
    return false;
  }

  const trimmedSymbol = symbol.trim();

  // Length validation (Raydium's only requirement)
  if (trimmedSymbol.length < 1 || trimmedSymbol.length > 10) {
    return false;
  }

  return true;
}

/**
 * Validate token description
 * @param {string} description - Token description
 * @returns {boolean} - Whether description is valid
 */
export function isValidTokenDescription(description) {
  if (!description || typeof description !== 'string') {
    return true; // Allow empty descriptions (optional field)
  }

  const trimmedDescription = description.trim();

  // If empty, it's valid (optional field)
  if (trimmedDescription.length === 0) {
    return true;
  }

  // Length validation for non-empty descriptions
  // Length validation - Raydium uses 2000 max
  if (trimmedDescription.length > 2000) {
    return false;
  }

  return true;
}

/**
 * Validate image URL
 * @param {string} imageUrl - Image URL to validate
 * @returns {boolean} - Whether URL is valid
 */
export function isValidImageUrl(imageUrl) {
  if (!imageUrl || typeof imageUrl !== 'string') {
    return true; // Optional field
  }

  const trimmedUrl = imageUrl.trim();

  if (trimmedUrl.length === 0) {
    return true;
  }

  // Handle data URLs (base64 encoded images)
  if (trimmedUrl.startsWith('data:image/')) {
    return true;
  }

  // Length validation - Raydium uses 2000 max
  if (trimmedUrl.length > 2000) {
    return false;
  }

  // URL format validation (simplified to match Raydium's approach)
  try {
    const url = new URL(trimmedUrl);

    // Protocol validation - only allow http, https, ipfs
    const allowedProtocols = ['http:', 'https:', 'ipfs:'];
    if (!allowedProtocols.includes(url.protocol)) {
      return false;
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
          return false;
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
        return false;
      }
    }

  } catch (error) {
    return false;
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
      return false;
    }
  }

  return true;
}

/**
 * Validate referral code
 * @param {string} referralCode - Referral code
 * @returns {boolean} - Whether referral code is valid
 */
export function isValidReferralCode(referralCode) {
  if (!referralCode || typeof referralCode !== 'string') {
    return false;
  }

  // Referral code should be 3-20 characters, alphanumeric only
  const referralRegex = /^[a-zA-Z0-9]{3,20}$/;
  return referralRegex.test(referralCode.trim());
}

/**
 * Sanitize token object to prevent XSS
 * @param {Object} token - Token object
 * @returns {Object} - Sanitized token object
 */
export function sanitizeToken(token) {
  if (!token || typeof token !== 'object') {
    return null;
  }

  return {
    ...token,
    name: sanitizeText(token.name || ''),
    symbol: sanitizeText(token.symbol || ''),
    description: sanitizeText(token.description || ''),
    image: sanitizeText(token.image || ''),
    address: token.address || '',
    creatorWallet: token.creatorWallet || '',
    contractAddress: token.contractAddress || ''
  };
}

/**
 * Validate form data for token creation
 * @param {Object} formData - Form data
 * @returns {Object} - Validation result
 */
export function validateTokenForm(formData) {
  const errors = {};

  if (!isValidTokenName(formData.name)) {
    errors.name = 'Token name cannot exceed length 32';
  }

  if (!isValidTokenSymbol(formData.symbol)) {
    errors.symbol = 'Token symbol cannot exceed length 10';
  }

  if (!isValidTokenDescription(formData.description)) {
    errors.description = 'max 2000 characters';
  }

  if (formData.image && !isValidImageUrl(formData.image)) {
    errors.image = 'Image URL must be a valid HTTP/HTTPS/IPFS URL with .jpg, .jpeg, .png, .gif, .webp, or .svg extension';
  }

  // Only validate Twitter URL if it's provided and not empty (Raydium's simple approach)
  if (formData.twitterHandle && formData.twitterHandle.trim() !== '') {
    const twitterUrl = formData.twitterHandle.trim();
    if (twitterUrl.indexOf('x.com') === -1 && twitterUrl.indexOf('twitter.com') === -1) {
      errors.twitterHandle = 'invalid twitter url';
    }
  }

  // Only validate Telegram URL if it's provided and not empty (Raydium's simple approach)
  if (formData.telegramHandle && formData.telegramHandle.trim() !== '') {
    const telegramUrl = formData.telegramHandle.trim();
    if (telegramUrl.indexOf('t.me') === -1 && telegramUrl.indexOf('telegram.org') === -1) {
      errors.telegramHandle = 'invalid telegram url';
    }
  }

  // Website is completely optional with no validation (like Raydium)

  return {
    isValid: Object.keys(errors).length === 0,
    errors
  };
}

/**
 * Validate trade form data
 * @param {Object} formData - Trade form data
 * @returns {Object} - Validation result
 */
export function validateTradeForm(formData) {
  const errors = {};

  if (!isValidAmount(formData.amount)) {
    errors.amount = 'Please enter a valid amount';
  }

  if (!isValidSolanaAddress(formData.wallet)) {
    errors.wallet = 'Please enter a valid wallet address';
  }

  if (formData.referrer && !isValidSolanaAddress(formData.referrer)) {
    errors.referrer = 'Please enter a valid referrer address';
  }

  if (formData.referrer && formData.referrer === formData.wallet) {
    errors.referrer = 'Cannot refer yourself';
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors
  };
}

/**
 * Sanitize token name for safe display
 * @param {string} name - Token name
 * @returns {string} - Sanitized token name
 */
export function sanitizeTokenName(name) {
  if (!name || typeof name !== 'string') {
    return '';
  }

  // Remove HTML tags and malicious content
  let sanitized = sanitizeText(name);

  // Limit length
  if (sanitized.length > 32) {
    sanitized = sanitized.substring(0, 32);
  }

  // Remove any remaining dangerous characters
  sanitized = sanitized.replace(/[<>]/g, '');

  return sanitized;
}

/**
 * Sanitize token description for safe display
 * @param {string} description - Token description
 * @returns {string} - Sanitized token description
 */
export function sanitizeTokenDescription(description) {
  if (!description || typeof description !== 'string') {
    return '';
  }

  // Remove HTML tags and malicious content
  let sanitized = sanitizeText(description);

  // Limit length
  if (sanitized.length > 500) {
    sanitized = sanitized.substring(0, 500);
  }

  // Remove any remaining dangerous characters
  sanitized = sanitized.replace(/[<>]/g, '');

  return sanitized;
}

/**
 * Sanitize user input for safe display
 * @param {string} input - User input
 * @returns {string} - Sanitized user input
 */
export function sanitizeUserInput(input) {
  if (!input || typeof input !== 'string') {
    return '';
  }

  // Remove HTML tags and malicious content
  let sanitized = sanitizeText(input);

  // Remove any remaining dangerous characters
  sanitized = sanitized.replace(/[<>]/g, '');

  return sanitized;
}

/**
 * Safe component for rendering user content
 * @param {Object} props - Component props
 * @returns {JSX.Element} - Safe rendered content
 */
export function SafeContent({ content, type = 'text', className = '', ...props }) {
  if (!content || typeof content !== 'string') {
    return null;
  }

  let sanitizedContent;

  switch (type) {
    case 'html':
      // For HTML content, sanitize and render with dangerouslySetInnerHTML
      sanitizedContent = sanitizeHTML(content);
      return (
        <div
          className={className}
          dangerouslySetInnerHTML={{ __html: sanitizedContent }}
          {...props}
        />
      );

    case 'text':
    default:
      // For text content, escape HTML entities
      sanitizedContent = escapeHTML(content);
      return (
        <div className={className} {...props}>
          {sanitizedContent}
        </div>
      );
  }
}

/**
 * Safe text component for rendering user input
 * @param {Object} props - Component props
 * @returns {JSX.Element} - Safe rendered text
 */
export function SafeText({ children, className = '', ...props }) {
  if (!children || typeof children !== 'string') {
    return null;
  }

  const sanitizedText = escapeHTML(children);

  return (
    <span className={className} {...props}>
      {sanitizedText}
    </span>
  );
}

/**
 * Safe HTML component for rendering sanitized HTML
 * @param {Object} props - Component props
 * @returns {JSX.Element} - Safe rendered HTML
 */
export function SafeHTML({ children, className = '', ...props }) {
  if (!children || typeof children !== 'string') {
    return null;
  }

  const sanitizedHTML = sanitizeHTML(children);

  return (
    <div
      className={className}
      dangerouslySetInnerHTML={{ __html: sanitizedHTML }}
      {...props}
    />
  );
} 