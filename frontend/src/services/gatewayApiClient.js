/**
 * Gateway API Client - Enhanced API client for API Gateway
 * Provides versioning, caching, and improved error handling
 */

import secureStorage from '../utils/secureStorage';
import csrfProtection from '../utils/csrfProtection';
import memoryManager from '../utils/memoryManager.js';

// === CONFIGURATION ===
const GATEWAY_CONFIG = {
  baseURL: '/api',
  timeout: 30000, // 30 seconds
  retryAttempts: 3,
  retryDelay: 1000, // 1 second
  defaultVersion: 'v2', // Default API version
  enableCache: true,
  cacheTTL: 5 * 60 * 1000, // 5 minutes
  enableCompression: true
};

// === ERROR HANDLING ===
export class GatewayAPIError extends Error {
  constructor(message, status, code, details = {}) {
    super(message);
    this.name = 'GatewayAPIError';
    this.status = status;
    this.code = code;
    this.details = details;
    this.timestamp = new Date().toISOString();
  }
}

export const GATEWAY_ERROR_TYPES = {
  NETWORK: 'NETWORK_ERROR',
  AUTHENTICATION: 'AUTHENTICATION_ERROR',
  AUTHORIZATION: 'AUTHORIZATION_ERROR',
  VALIDATION: 'VALIDATION_ERROR',
  NOT_FOUND: 'NOT_FOUND_ERROR',
  SERVER: 'SERVER_ERROR',
  BUSINESS_LOGIC: 'BUSINESS_LOGIC_ERROR',
  RATE_LIMIT: 'RATE_LIMIT_ERROR',
  VERSION_DEPRECATED: 'VERSION_DEPRECATED_ERROR',
  TIMEOUT: 'TIMEOUT_ERROR',
  CACHE_ERROR: 'CACHE_ERROR'
};

const GATEWAY_ERROR_CODES = {
  400: GATEWAY_ERROR_TYPES.VALIDATION,
  401: GATEWAY_ERROR_TYPES.AUTHENTICATION,
  403: GATEWAY_ERROR_TYPES.AUTHORIZATION,
  404: GATEWAY_ERROR_TYPES.NOT_FOUND,
  429: GATEWAY_ERROR_TYPES.RATE_LIMIT,
  500: GATEWAY_ERROR_TYPES.SERVER,
  502: GATEWAY_ERROR_TYPES.SERVER,
  503: GATEWAY_ERROR_TYPES.SERVER,
  504: GATEWAY_ERROR_TYPES.SERVER
};

// === CACHE MANAGEMENT ===
class GatewayCache {
  constructor() {
    this.cache = new Map();
    this.isEnabled = GATEWAY_CONFIG.enableCache;
    this.cacheId = null;
    
    // Register cache with memory manager
    this.cacheId = memoryManager.registerCache(this.cache, 'gateway-cache');
  }

  get(key) {
    if (!this.isEnabled) return null;
    
    const cached = this.cache.get(key);
    if (!cached) return null;
    
    if (Date.now() > cached.expiresAt) {
      this.cache.delete(key);
      return null;
    }
    
    return cached.data;
  }

  set(key, data, ttl = GATEWAY_CONFIG.cacheTTL) {
    if (!this.isEnabled) return;
    
    this.cache.set(key, {
      data,
      expiresAt: Date.now() + ttl
    });
  }

  delete(key) {
    return this.cache.delete(key);
  }

  clear() {
    this.cache.clear();
  }

  generateKey(method, url, params = {}) {
    const keyData = {
      method: method.toUpperCase(),
      url,
      params: this.sortObject(params)
    };
    
    return `gateway_${this.hashObject(keyData)}`;
  }

  sortObject(obj) {
    if (obj === null || typeof obj !== 'object') {
      return obj;
    }

    if (Array.isArray(obj)) {
      return obj.map(item => this.sortObject(item));
    }

    const sorted = {};
    Object.keys(obj).sort().forEach(key => {
      sorted[key] = this.sortObject(obj[key]);
    });

    return sorted;
  }

  hashObject(obj) {
    const str = JSON.stringify(obj);
    let hash = 0;
    
    for (let i = 0; i < str.length; i++) {
      const char = str.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash;
    }
    
    return Math.abs(hash);
  }

  /**
   * Cleanup cache and unregister from memory manager
   */
  cleanup() {
    this.clear();
    if (this.cacheId) {
      memoryManager.unregisterCache(this.cacheId);
      this.cacheId = null;
    }
  }
}

// === REQUEST/RESPONSE MODELS ===
export class GatewayRequest {
  constructor(method, endpoint, data = null, options = {}) {
    this.method = method.toUpperCase();
    this.endpoint = endpoint;
    this.data = data;
    this.options = {
      version: GATEWAY_CONFIG.defaultVersion,
      timeout: GATEWAY_CONFIG.timeout,
      retryAttempts: GATEWAY_CONFIG.retryAttempts,
      enableCache: GATEWAY_CONFIG.enableCache,
      ...options
    };
  }

  get url() {
    const version = this.options.version;
    return `${GATEWAY_CONFIG.baseURL}/api/${version}${this.endpoint}`;
  }

  get cacheKey() {
    return this.cache.generateKey(this.method, this.endpoint, this.data);
  }
}

export class GatewayResponse {
  constructor(data, status, headers = {}) {
    this.data = data;
    this.status = status;
    this.headers = headers;
    this.success = status >= 200 && status < 300;
    this.timestamp = new Date().toISOString();
    this.version = headers['x-api-version'] || 'unknown';
  }
}

// === CORE GATEWAY API CLIENT ===
class GatewayAPIClient {
  constructor() {
    this.cache = new GatewayCache();
    this.requestQueue = [];
    this.isInitialized = false;
    this.currentVersion = GATEWAY_CONFIG.defaultVersion;
  }

  async initialize() {
    if (this.isInitialized) return;
    
    try {
      await csrfProtection.initialize();
      this.isInitialized = true;
    } catch (error) {
      console.error('Failed to initialize Gateway API client:', error);
      throw error;
    }
  }

  async request(request) {
    if (!this.isInitialized) {
      await this.initialize();
    }

    // Check cache for GET requests
    if (request.method === 'GET' && request.options.enableCache) {
      const cached = this.cache.get(request.cacheKey);
      if (cached) {
        return new GatewayResponse(cached, 200, { 'x-cache': 'HIT' });
      }
    }

    let lastError;
    
    for (let attempt = 0; attempt <= request.options.retryAttempts; attempt++) {
      try {
        const response = await this._makeRequest(request);
        
        // Cache successful GET responses
        if (request.method === 'GET' && response.success && request.options.enableCache) {
          this.cache.set(request.cacheKey, response.data);
        }
        
        return response;
        
      } catch (error) {
        lastError = error;
        
        // Don't retry on certain errors
        if (this._shouldNotRetry(error)) {
          break;
        }
        
        if (attempt < request.options.retryAttempts) {
          await this._delay(request.options.retryDelay * Math.pow(2, attempt));
        }
      }
    }
    
    throw lastError;
  }

  async _makeRequest(request) {
    const headers = await this._prepareHeaders(request);
    const body = await this._prepareBody(request);
    
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), request.options.timeout);
    
    try {
      const response = await fetch(request.url, {
        method: request.method,
        headers,
        body,
        signal: controller.signal,
        credentials: 'include'
      });
      
      clearTimeout(timeoutId);
      
      return await this._handleResponse(response, request);
      
    } catch (error) {
      clearTimeout(timeoutId);
      
      if (error.name === 'AbortError') {
        throw new GatewayAPIError(
          'Request timeout',
          408,
          GATEWAY_ERROR_TYPES.TIMEOUT,
          { timeout: request.options.timeout }
        );
      }
      
      throw new GatewayAPIError(
        'Network error',
        0,
        GATEWAY_ERROR_TYPES.NETWORK,
        { originalError: error.message }
      );
    }
  }

  async _prepareHeaders(request) {
    const headers = {
      'Content-Type': 'application/json',
      'Accept': 'application/json',
      'X-API-Version': request.options.version,
      'X-Request-ID': this._generateRequestId()
    };

    // Add CSRF token
    const csrfToken = await csrfProtection.getToken();
    if (csrfToken) {
      headers['X-CSRF-Token'] = csrfToken;
    }

    // Add authorization if available
    const authToken = await secureStorage.getItem('authToken');
    if (authToken) {
      headers['Authorization'] = `Bearer ${authToken}`;
    }

    // Add API key if available
    const apiKey = await secureStorage.getItem('apiKey');
    if (apiKey) {
      headers['X-API-Key'] = apiKey;
    }

    return headers;
  }

  async _prepareBody(request) {
    if (!request.data || request.method === 'GET') {
      return null;
    }

    return JSON.stringify(request.data);
  }

  async _handleResponse(response, request) {
    const headers = {};
    response.headers.forEach((value, key) => {
      headers[key.toLowerCase()] = value;
    });

    let data;
    try {
      data = await response.json();
    } catch (error) {
      data = await response.text();
    }

    // Check for API version deprecation
    if (headers['x-api-version-deprecated']) {
      console.warn(`API version ${request.options.version} is deprecated. Please upgrade.`);
    }

    // Check for rate limiting
    if (response.status === 429) {
      const retryAfter = headers['retry-after'] || 60;
      throw new GatewayAPIError(
        'Rate limit exceeded',
        429,
        GATEWAY_ERROR_TYPES.RATE_LIMIT,
        { retryAfter: parseInt(retryAfter) }
      );
    }

    // Handle different response formats
    if (response.ok) {
      return new GatewayResponse(data, response.status, headers);
    } else {
      const errorType = GATEWAY_ERROR_CODES[response.status] || GATEWAY_ERROR_TYPES.SERVER;
      const errorMessage = data.message || `HTTP ${response.status}`;
      
      throw new GatewayAPIError(
        errorMessage,
        response.status,
        errorType,
        { response: data }
      );
    }
  }

  _shouldNotRetry(error) {
    // Don't retry on client errors (4xx) except 429
    if (error.status >= 400 && error.status < 500 && error.status !== 429) {
      return true;
    }
    
    // Don't retry on authentication errors
    if (error.code === GATEWAY_ERROR_TYPES.AUTHENTICATION) {
      return true;
    }
    
    return false;
  }

  async _delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  _generateRequestId() {
    return `req_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  // === HTTP METHODS ===
  async get(endpoint, options = {}) {
    const request = new GatewayRequest('GET', endpoint, null, options);
    return this.request(request);
  }

  async post(endpoint, data = null, options = {}) {
    const request = new GatewayRequest('POST', endpoint, data, options);
    return this.request(request);
  }

  async put(endpoint, data = null, options = {}) {
    const request = new GatewayRequest('PUT', endpoint, data, options);
    return this.request(request);
  }

  async patch(endpoint, data = null, options = {}) {
    const request = new GatewayRequest('PATCH', endpoint, data, options);
    return this.request(request);
  }

  async delete(endpoint, options = {}) {
    const request = new GatewayRequest('DELETE', endpoint, null, options);
    return this.request(request);
  }

  // === VERSION MANAGEMENT ===
  setVersion(version) {
    this.currentVersion = version;
  }

  getVersion() {
    return this.currentVersion;
  }

  // === CACHE MANAGEMENT ===
  clearCache() {
    this.cache.clear();
  }

  invalidateCache(pattern) {
    // Implementation for pattern-based cache invalidation
    for (const key of this.cache.cache.keys()) {
      if (key.includes(pattern)) {
        this.cache.delete(key);
      }
    }
  }

  // === STATUS AND DIAGNOSTICS ===
  getStatus() {
    return {
      isInitialized: this.isInitialized,
      currentVersion: this.currentVersion,
      cacheEnabled: this.cache.isEnabled,
      cacheSize: this.cache.cache.size
    };
  }
}

// Export singleton instance
const gatewayApiClient = new GatewayAPIClient();
export default gatewayApiClient; 