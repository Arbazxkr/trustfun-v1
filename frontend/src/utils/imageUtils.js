/**
 * Image utility functions for robust image handling
 * Supports all image formats including GIFs, WebP, PNG, JPG, etc.
 * Handles any external image URL that users might provide
 * Updated with proper MIME type handling to avoid errors
 */

import {
  MimeTypeValidator,
  FileUploadHandler,
  ImageProcessor,
  mimeTypeUtils,
  MIME_TYPES,
  FILE_LIMITS
} from './mimeTypeHandler.js';

// Supported image formats (now using MIME type handler)
const SUPPORTED_FORMATS = Object.values(MIME_TYPES.IMAGES).flat().map(ext => ext.replace('.', ''));

// Common image hosting services that support various formats
const IMAGE_HOSTING_SERVICES = [
  'imgur.com',
  'cloudinary.com',
  'cloudflare.com',
  'amazonaws.com',
  'googleusercontent.com',
  'githubusercontent.com',
  'raw.githubusercontent.com',
  'ipfs.io',
  'arweave.net',
  'pinata.cloud',
  'wikimedia.org',
  'wikipedia.org',
  'flagcdn.com',
  'lipis.github.io',
  'cdn.jsdelivr.net',
  'unpkg.com',
  'jsdelivr.net',
  'cdnjs.cloudflare.com',
  'fonts.gstatic.com',
  'lh3.googleusercontent.com',
  'avatars.githubusercontent.com',
  'media.githubusercontent.com',
  'user-images.githubusercontent.com'
];

// Universal fallback image URL (Bomb image for flagged/missing tokens)
const DEFAULT_FALLBACK = '/token.PNG';

/**
 * Test if base64 data is actually valid by trying to decode it
 * @param {string} base64Url - The base64 data URL
 * @returns {boolean} - True if the base64 data is valid
 */
const testBase64Validity = (base64Url) => {
  try {
    if (!base64Url.startsWith('data:image/')) return false;

    const parts = base64Url.split(',');
    if (parts.length !== 2) return false;

    const base64Data = parts[1];
    if (!base64Data || base64Data.length < 10) return false;

    // Try to decode a small portion to test validity
    const testData = base64Data.substring(0, 100);
    atob(testData);

    return true;
  } catch (error) {
    console.log('🔍 testBase64Validity - Base64 decode failed:', error.message);
    return false;
  }
};

/**
 * Validates if a URL is a valid image URL
 * @param {string} url - The URL to validate
 * @returns {boolean} - True if valid image URL
 */
export const isValidImageUrl = (url) => {
  if (!url || typeof url !== 'string') {
    return false;
  }

  // Handle data URLs (base64 encoded images)
  if (url.startsWith('data:image/')) {
    // Check if the base64 data is properly formatted
    if (!url.includes(';base64,')) {
      // Try to fix common format issues
      if (url.includes('base64,')) {
        url = url.replace('base64,', ';base64,');
      } else {
        return false;
      }
    }

    // Check if there's actual base64 data after the comma
    const base64Data = url.split(',')[1];
    if (!base64Data || base64Data.length < 10) {
      return false;
    }

    // Check for common base64 corruption patterns
    if (base64Data.includes('undefined') || base64Data.includes('null')) {
      return false;
    }

    // Test if the base64 data is actually valid
    if (!testBase64Validity(url)) {
      return false;
    }

    return true;
  }

  // Handle blob URLs (for file objects)
  if (url.startsWith('blob:')) {
    return true;
  }

  // Handle HTTP/HTTPS URLs
  if (url.startsWith('http://') || url.startsWith('https://')) {
    // Basic URL validation only - Raydium doesn't check extensions
    try {
      new URL(url);
      return true;
    } catch (error) {
      return false;
    }
  }

  return false;
};

/**
 * Gets the best available image source from multiple options
 * Normalizes IPFS URLs to use the most reliable gateway (ipfs.io)
 * @param {Object} token - Token object with image properties
 * @returns {string} - Best available image URL or default
 */
export const getBestImageSource = (token) => {
  if (!token) {
    return DEFAULT_FALLBACK;
  }

  // Priority order: imgUrl (Raydium API) > image > logo > default
  const sources = [
    token.imgUrl,   // Raydium API field
    token.image,
    token.logo,
    token.icon,
    token.avatar,
    DEFAULT_FALLBACK
  ].filter(Boolean);

  // Return the first valid image URL
  for (let i = 0; i < sources.length; i++) {
    const source = sources[i];

    if (isValidImageUrl(source)) {
      // Normalize IPFS URLs to use ipfs.io gateway
      const ipfsHash = extractIpfsHash(source);
      if (ipfsHash) {
        // Check cache first
        const cachedGateway = getCachedGateway(ipfsHash);
        if (cachedGateway) {
          return cachedGateway;
        }
        // Use ipfs.io as default gateway (most reliable)
        return `https://ipfs.io/ipfs/${ipfsHash}`;
      }

      // OPTIMIZATION: Use proxy automatically like Raydium does
      // We handle failures in handleImageError by unwrapping the proxy
      // Skip proxy for certain CDNs that have CORS issues or work better directly
      const skipProxyDomains = ['edge.uxento.io', 'uxento.io', 'cdn.dexscreener.com'];
      const shouldSkipProxy = skipProxyDomains.some(domain => source.includes(domain));

      if (source === token.imgUrl && !source.includes('wsrv.nl') && !shouldSkipProxy) {
        return optimizeImageUrl(source, { width: 200, height: 200, useProxy: true });
      }

      return source;
    }
  }

  return DEFAULT_FALLBACK;
};

/**
 * IPFS Gateway Cache - stores which gateway works for each IPFS hash
 * Prevents flickering by remembering successful gateways
 */
const ipfsGatewayCache = new Map();

/**
 * List of reliable IPFS gateways (ordered by reliability)
 */
const IPFS_GATEWAYS = [
  'ipfs.io',
  'cloudflare-ipfs.com',
  'dweb.link',
  'gateway.pinata.cloud'
];

/**
 * Extract IPFS hash from URL
 * @param {string} url - Image URL
 * @returns {string|null} - IPFS hash or null
 */
const extractIpfsHash = (url) => {
  if (!url) return null;
  const match = url.match(/\/ipfs\/([^/?#]+)/);
  return match ? match[1] : null;
};

/**
 * Get cached gateway for IPFS hash
 * @param {string} ipfsHash - IPFS hash
 * @returns {string|null} - Cached gateway URL or null
 */
const getCachedGateway = (ipfsHash) => {
  if (!ipfsHash) return null;
  return ipfsGatewayCache.get(ipfsHash) || null;
};

/**
 * Cache successful gateway for IPFS hash
 * @param {string} ipfsHash - IPFS hash
 * @param {string} gatewayUrl - Successful gateway URL
 */
const cacheGateway = (ipfsHash, gatewayUrl) => {
  if (ipfsHash && gatewayUrl) {
    ipfsGatewayCache.set(ipfsHash, gatewayUrl);
  }
};

/**
 * Get next IPFS gateway to try
 * @param {string} currentUrl - Current image URL
 * @param {string} ipfsHash - IPFS hash
 * @returns {string|null} - Next gateway URL or null
 */
const getNextIpfsGateway = (currentUrl, ipfsHash) => {
  if (!ipfsHash) return null;

  // Find current gateway index
  const currentGatewayIndex = IPFS_GATEWAYS.findIndex(gw => currentUrl.includes(gw));
  const nextIndex = currentGatewayIndex + 1;

  // Return next gateway if available
  if (nextIndex < IPFS_GATEWAYS.length) {
    const nextGateway = IPFS_GATEWAYS[nextIndex];
    return `https://${nextGateway}/ipfs/${ipfsHash}`;
  }

  return null;
};

/**
 * Enhanced image error handler with anti-flicker IPFS gateway fallback
 * Features:
 * - Caches successful gateways per IPFS hash
 * - Tries alternative IPFS gateways before falling back to default
 * - Prevents flickering by using cached gateways
 * - Works with all token properties (logo, image, icon, avatar)
 * 
 * @param {Event} event - Image error event
 * @param {Object} token - Token object
 * @param {Array} customFallbacks - Additional custom fallback sources
 */
export const handleImageError = (event, token, customFallbacks = []) => {
  const img = event.target;
  const currentSrc = img.src;

  // Prevent infinite loops
  if (currentSrc.includes(DEFAULT_FALLBACK) || currentSrc.startsWith('data:image/svg')) {
    return;
  }

  // 1. URLs proxied via wsrv.nl (Raydium style optimization)
  // If proxy fails, try the original URL immediately
  if (currentSrc.includes('wsrv.nl')) {
    try {
      const urlObj = new URL(currentSrc);
      const originalUrl = urlObj.searchParams.get('url');
      if (originalUrl && originalUrl !== currentSrc) {
        console.log(`🔄 Proxy failed for ${originalUrl.substring(0, 20)}..., trying original URL`);
        img.src = originalUrl;
        return;
      }
    } catch (e) {
      // Invalid URL, continue to other fallbacks
    }
  }

  // Extract IPFS hash if this is an IPFS URL
  const ipfsHash = extractIpfsHash(currentSrc);

  if (ipfsHash) {
    // Check if we have a cached gateway that works
    const cachedGateway = getCachedGateway(ipfsHash);
    if (cachedGateway && cachedGateway !== currentSrc) {
      console.log(`🔄 Using cached IPFS gateway for hash ${ipfsHash.substring(0, 8)}...`);
      img.src = cachedGateway;
      return;
    }

    // Try next IPFS gateway
    const nextGateway = getNextIpfsGateway(currentSrc, ipfsHash);
    if (nextGateway) {
      const gatewayName = IPFS_GATEWAYS.find(gw => nextGateway.includes(gw));
      console.log(`🔄 Trying IPFS gateway: ${gatewayName}`);

      // Set up success handler to cache this gateway
      const onLoad = () => {
        console.log(`✅ IPFS gateway ${gatewayName} worked for hash ${ipfsHash.substring(0, 8)}...`);
        cacheGateway(ipfsHash, nextGateway);
        img.removeEventListener('load', onLoad);
      };
      img.addEventListener('load', onLoad, { once: true });

      img.src = nextGateway;
      return;
    }

    // All IPFS gateways failed, log warning
    console.warn(`⚠️ All IPFS gateways failed for hash ${ipfsHash.substring(0, 8)}..., trying token fallbacks`);
  }

  // Fallback chain: try other token properties, then default
  const allSources = [
    ...customFallbacks,
    token?.logo,
    token?.image,
    token?.icon,
    token?.avatar,
    DEFAULT_FALLBACK
  ].filter(Boolean);

  // Find the next source to try
  const currentIndex = allSources.findIndex(src => src === currentSrc);
  const nextSource = allSources[currentIndex + 1] || DEFAULT_FALLBACK;

  // Set the next source
  img.src = nextSource;

  // Add a small delay to prevent rapid cycling
  setTimeout(() => {
    if (img.src === nextSource && !img.complete) {
      img.src = DEFAULT_FALLBACK;
    }
  }, 100);
};

/**
 * Handles image load event
 * @param {Event} event - Image load event
 */
export const handleImageLoad = (event) => {
  if (event && event.target) {
    event.target.style.opacity = '1';
    event.target.style.display = 'block';
  }
};

/**
 * Creates image props for React components with enhanced error handling
 * @param {Object} token - Token object
 * @param {Object} options - Additional options
 * @returns {Object} - Image props object
 */
export const createImageProps = (token, options = {}) => {
  const {
    className = '',
    alt = token?.name || token?.symbol || 'Token',
    customFallbacks = [],
    size = '32px',
    ...otherProps
  } = options;

  const src = getBestImageSource(token);

  return {
    src,
    alt,
    className: `${className} object-cover`,
    onError: (e) => handleImageError(e, token, customFallbacks),
    onLoad: (e) => {
      e.target.style.display = 'block';
    },
    style: {
      minWidth: size,
      minHeight: size,
      maxWidth: size,
      maxHeight: size,
      ...otherProps.style
    },
    ...otherProps
  };
};

/**
 * Validates if an image URL is accessible by actually loading it
 * @param {string} url - Image URL to validate
 * @returns {Promise<Object>} - Validation result with success status
 */
export const validateImageAccessibility = async (url) => {
  if (!url || typeof url !== 'string') {
    return {
      isAccessible: false,
      error: 'Image URL is required'
    };
  }

  // First validate the URL format
  const formatValidation = validateImageUrl(url);
  if (!formatValidation.isValid) {
    return {
      isAccessible: false,
      error: formatValidation.error
    };
  }

  try {
    // Try to load the image to check if it's accessible
    const isAccessible = await preloadImage(url);

    if (isAccessible) {
      return {
        isAccessible: true,
        url: url
      };
    } else {
      return {
        isAccessible: false,
        error: 'Image URL is not accessible or image failed to load'
      };
    }
  } catch (error) {
    return {
      isAccessible: false,
      error: 'Failed to validate image accessibility'
    };
  }
};

/**
 * Preloads an image to check if it's valid
 * @param {string} url - Image URL to preload
 * @returns {Promise<boolean>} - True if image loads successfully
 */
export const preloadImage = (url) => {
  return new Promise((resolve) => {
    if (!isValidImageUrl(url)) {
      resolve(false);
      return;
    }

    const img = new Image();
    img.onload = () => resolve(true);
    img.onerror = () => resolve(false);

    // Set a timeout to prevent hanging
    const timeout = setTimeout(() => {
      resolve(false);
    }, 10000); // 10 second timeout

    img.onload = () => {
      clearTimeout(timeout);
      resolve(true);
    };

    img.onerror = () => {
      clearTimeout(timeout);
      resolve(false);
    };

    img.src = url;
  });
};

/**
 * Batch preloads multiple images
 * @param {Array} urls - Array of image URLs
 * @returns {Promise<Object>} - Object with URL as key and boolean as value
 */
export const preloadImages = async (urls) => {
  const results = {};
  const promises = urls.map(async (url) => {
    results[url] = await preloadImage(url);
  });

  await Promise.all(promises);
  return results;
};

/**
 * Gets image dimensions from URL
 * @param {string} url - Image URL
 * @returns {Promise<{width: number, height: number}>} - Image dimensions
 */
export const getImageDimensions = (url) => {
  return new Promise((resolve) => {
    if (!isValidImageUrl(url)) {
      resolve({ width: 0, height: 0 });
      return;
    }

    const img = new Image();
    img.onload = () => {
      resolve({ width: img.naturalWidth, height: img.naturalHeight });
    };
    img.onerror = () => {
      resolve({ width: 0, height: 0 });
    };
    img.src = url;
  });
};

/**
 * Optimizes image URL for better performance
 * @param {string} url - Original image URL
 * @param {Object} options - Optimization options
 * @returns {string} - Optimized image URL
 */
export const optimizeImageUrl = (url, options = {}) => {
  if (!isValidImageUrl(url)) return url;

  const { width, height, quality = 80, format = 'auto' } = options;

  try {
    // Ensure URL is properly formatted before constructing URL object
    const trimmedUrl = url.trim();
    if (!trimmedUrl) return url;

    // Basic URL format check before using URL constructor
    if (!trimmedUrl.includes('://') && !trimmedUrl.startsWith('//')) {
      return url;
    }

    const urlObj = new URL(trimmedUrl);

    // Add optimization parameters for supported services
    if (urlObj.hostname.includes('cloudinary.com')) {
      urlObj.searchParams.set('f', format);
      urlObj.searchParams.set('q', quality);
      if (width) urlObj.searchParams.set('w', width);
      if (height) urlObj.searchParams.set('h', height);
    } else if (urlObj.hostname.includes('imgur.com')) {
      // Imgur supports size suffixes
      if (width && width <= 640) urlObj.pathname = urlObj.pathname.replace(/\.(jpg|png|gif)$/, 'm.$1');
      else if (width && width <= 1024) urlObj.pathname = urlObj.pathname.replace(/\.(jpg|png|gif)$/, 'l.$1');
    } else if (options.useProxy) {
      // Use wsrv.nl proxy like Raydium does
      // This caches and resizes images from any source
      // Format: https://wsrv.nl/?url=...&w=...&h=...&fit=cover
      const proxyUrl = new URL('https://wsrv.nl/');
      proxyUrl.searchParams.set('url', trimmedUrl);
      proxyUrl.searchParams.set('fit', 'cover');
      if (width) proxyUrl.searchParams.set('w', width);
      if (height) proxyUrl.searchParams.set('h', height);
      return proxyUrl.toString();
    }

    return urlObj.toString();
  } catch (error) {
    console.warn('Failed to optimize image URL:', url, error.message);
    return url;
  }
};

/**
 * Gets image URL using our custom image service
 * @param {string} tokenId - Token ID
 * @param {string} imageHash - IPFS hash
 * @param {string} fallbackUrl - Fallback URL
 * @returns {string} - Image service URL
 */
export const getImageUrl = (tokenId, imageHash, fallbackUrl = null) => {
  if (!imageHash) {
    return fallbackUrl || DEFAULT_FALLBACK;
  }

  // Use our custom image service
  const backendUrl = process.env.NEXT_PUBLIC_BACKEND_URL || 'https://api.Trustfun.xyz';
  const baseUrl = `${backendUrl}/api/images/${tokenId}`;
  const params = new URLSearchParams({
    ipfs: imageHash
    // Don't specify variant by default to avoid resizing
  });

  if (fallbackUrl) {
    params.append('src', encodeURIComponent(fallbackUrl));
  }

  return `${baseUrl}?${params.toString()}`;
};

/**
 * Validates and sanitizes image URL for security
 * @param {string} url - Image URL to validate
 * @returns {Object} - Validation result
 */
export const validateImageUrl = (url) => {
  if (!url || typeof url !== 'string') {
    return { isValid: true, sanitizedUrl: '' };
  }

  const trimmedUrl = url.trim();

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
    // Basic URL format check before using URL constructor
    if (!trimmedUrl.includes('://') && !trimmedUrl.startsWith('//')) {
      return { isValid: false, error: 'Invalid image URL format' };
    }

    const urlObj = new URL(trimmedUrl);

    // Protocol validation - only allow http, https, ipfs, and blob (for previews)
    const allowedProtocols = ['http:', 'https:', 'ipfs:', 'blob:'];
    if (!allowedProtocols.includes(urlObj.protocol)) {
      return { isValid: false, error: 'Image URL must use HTTP, HTTPS, IPFS, or BLOB protocol' };
    }

    // Block common malicious domains and local addresses
    const blockedDomains = [
      'localhost', '127.0.0.1', '0.0.0.0', '::1',
      'file://', 'javascript:', 'vbscript:'
    ];
    for (const blocked of blockedDomains) {
      if (urlObj.hostname.includes(blocked) || urlObj.href.includes(blocked)) {
        return { isValid: false, error: 'Image URL contains blocked domain or protocol' };
      }
    }

    // Block suspicious file extensions (e.g., .exe, .js, .html, .php, .bat, .sh, .msi, .cmd, .scr, .pif, .cpl, .jar, .vbs, .wsf, .ps1, .psm1, .hta, .svgz)
    const blockedExtensions = [
      '.exe', '.js', '.html', '.php', '.bat', '.sh', '.msi', '.cmd', '.scr', '.pif', '.cpl', '.jar', '.vbs', '.wsf', '.ps1', '.psm1', '.hta', '.svgz'
    ];
    const pathname = urlObj.pathname.toLowerCase();
    if (blockedExtensions.some(ext => pathname.endsWith(ext))) {
      return { isValid: false, error: 'Image URL has a potentially dangerous file extension' };
    }

    // Allow any HTTPS or IPFS image URL not matching blocklist or suspicious pattern
    // (No need to require a file extension, but check for suspicious patterns)

  } catch (error) {
    console.warn('Failed to validate image URL:', url, error.message);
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
    /<embed/i,
    /<img/i,
    /<svg/i,
    /base64,/i
  ];
  for (const pattern of injectionPatterns) {
    if (pattern.test(trimmedUrl)) {
      return { isValid: false, error: 'Image URL contains invalid or suspicious content' };
    }
  }

  return {
    isValid: true,
    sanitizedUrl: trimmedUrl,
    originalUrl: url
  };
};

// === NEW MIME TYPE HANDLING FUNCTIONS ===

/**
 * Validate and process image file with proper MIME type handling
 * @param {File} file - The image file to validate
 * @returns {Object} - Validation result with processed file
 */
export const validateAndProcessImageFile = async (file) => {
  try {
    // Validate file using MIME type handler
    const validation = MimeTypeValidator.validateImageFile(file);

    if (!validation.isValid) {
      return {
        success: false,
        errors: validation.errors,
        file: null
      };
    }

    // Get image dimensions
    const dimensions = await MimeTypeValidator.getImageDimensions(file);

    // Process image if needed (resize if too large)
    // Skip resizing for GIFs to preserve animation (Canvas only captures first frame)
    let processedFile = file;
    const isGif = file.type === 'image/gif';

    if (!isGif && (dimensions.width > 1024 || dimensions.height > 1024)) {
      processedFile = await ImageProcessor.resizeImage(file, 1024, 1024, 0.8);
    }

    return {
      success: true,
      file: processedFile,
      dimensions,
      fileInfo: mimeTypeUtils.getFileInfo(processedFile)
    };
  } catch (error) {
    return {
      success: false,
      errors: [error.message],
      file: null
    };
  }
};

/**
 * Upload image with proper MIME type handling
 * @param {File} file - The image file to upload
 * @param {string} endpoint - Upload endpoint
 * @param {Object} options - Upload options
 * @returns {Promise<Object>} - Upload result
 */
export const uploadImageWithMimeHandling = async (file, endpoint, options = {}) => {
  try {
    // Validate and process file first
    const validation = await validateAndProcessImageFile(file);

    if (!validation.success) {
      throw new Error(`File validation failed: ${validation.errors.join(', ')}`);
    }

    // Upload using MIME type handler
    const result = await FileUploadHandler.uploadFile(validation.file, endpoint, options);

    return {
      success: true,
      result,
      fileInfo: validation.fileInfo
    };
  } catch (error) {
    return {
      success: false,
      error: error.message,
      file: null
    };
  }
};

/**
 * Create optimized image for token creation
 * @param {File} file - Original image file
 * @param {Object} options - Processing options
 * @returns {Promise<File>} - Optimized image file
 */
export const createOptimizedTokenImage = async (file, options = {}) => {
  const {
    maxWidth = 512,
    maxHeight = 512,
    quality = 0.8,
    format = 'image/jpeg'
  } = options;

  try {
    // Validate file
    const validation = MimeTypeValidator.validateImageFile(file);
    if (!validation.isValid) {
      throw new Error(`File validation failed: ${validation.errors.join(', ')}`);
    }

    // Resize image
    let processedFile = await ImageProcessor.resizeImage(file, maxWidth, maxHeight, quality);

    // Convert format if needed
    if (format !== file.type) {
      processedFile = await ImageProcessor.convertImageFormat(processedFile, format, quality);
    }

    return processedFile;
  } catch (error) {
    throw new Error(`Image optimization failed: ${error.message}`);
  }
};

/**
 * Get file info with MIME type details
 * @param {File} file - The file to analyze
 * @returns {Object} - File information
 */
export const getFileInfoWithMimeDetails = (file) => {
  const fileInfo = mimeTypeUtils.getFileInfo(file);
  const validation = MimeTypeValidator.validateImageFile(file);

  return {
    ...fileInfo,
    isValid: validation.isValid,
    errors: validation.errors,
    formattedSize: mimeTypeUtils.formatFileSize(file.size),
    isImage: MimeTypeValidator.isImageFile(file)
  };
};

/**
 * Generate unique filename for upload
 * @param {string} originalName - Original filename
 * @param {string} prefix - Optional prefix
 * @returns {string} - Unique filename
 */
export const generateUniqueImageFilename = (originalName, prefix = 'token_') => {
  return mimeTypeUtils.generateUniqueFilename(originalName, prefix);
};

// Export MIME type handler components for direct use
export {
  MimeTypeValidator,
  FileUploadHandler,
  ImageProcessor,
  mimeTypeUtils,
  MIME_TYPES,
  FILE_LIMITS
}; 