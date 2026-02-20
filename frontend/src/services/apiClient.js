// API Client Service - Centralized API abstraction layer
// This service provides a clean interface for all backend communication
// and reduces tight coupling between frontend and backend

// === CONFIGURATION ===
const API_CONFIG = {
  baseURL: process.env.NEXT_PUBLIC_BACKEND_URL || 'https://api.Trustfun.xyz',
  timeout: 120000, // 120 seconds - increased for large image uploads
  retryAttempts: 3,
  retryDelay: 2000, // 2 seconds - increased delay
};

// === ERROR HANDLING ===
export class APIError extends Error {
  constructor(message, status, code, details = {}) {
    super(message);
    this.name = 'APIError';
    this.status = status;
    this.code = code;
    this.details = details;
    this.timestamp = new Date().toISOString();
  }
}

export const ERROR_TYPES = {
  NETWORK: 'NETWORK_ERROR',
  AUTHENTICATION: 'AUTHENTICATION_ERROR',
  AUTHORIZATION: 'AUTHORIZATION_ERROR',
  VALIDATION: 'VALIDATION_ERROR',
  NOT_FOUND: 'NOT_FOUND_ERROR',
  SERVER: 'SERVER_ERROR',
  BUSINESS_LOGIC: 'BUSINESS_LOGIC_ERROR',
  RATE_LIMIT: 'RATE_LIMIT_ERROR',
  GRADUATED_TOKEN: 'GRADUATED_TOKEN_ERROR',
  TIMEOUT: 'TIMEOUT_ERROR'
};

const ERROR_CODES = {
  400: ERROR_TYPES.VALIDATION,
  401: ERROR_TYPES.AUTHENTICATION,
  403: ERROR_TYPES.AUTHORIZATION,
  404: ERROR_TYPES.NOT_FOUND,
  429: ERROR_TYPES.RATE_LIMIT,
  500: ERROR_TYPES.SERVER,
  502: ERROR_TYPES.SERVER,
  503: ERROR_TYPES.SERVER,
  504: ERROR_TYPES.SERVER
};

// === REQUEST/RESPONSE MODELS ===
export class APIRequest {
  constructor(method, endpoint, data = null, options = {}) {
    this.method = method.toUpperCase();
    this.endpoint = endpoint;
    this.data = data;
    this.options = {
      timeout: API_CONFIG.timeout,
      retryAttempts: API_CONFIG.retryAttempts,
      ...options
    };
  }

  get url() {
    // Check if baseURL already contains /api to avoid double /api/api/
    const baseURL = API_CONFIG.baseURL.endsWith('/api')
      ? API_CONFIG.baseURL
      : `${API_CONFIG.baseURL}/api`;
    return `${baseURL}${this.endpoint}`;
  }
}

export class APIResponse {
  constructor(data, status, headers = {}) {
    this.data = data;
    this.status = status;
    this.headers = headers;
    this.success = status >= 200 && status < 300;
    this.timestamp = new Date().toISOString();
  }
}

// === CORE API CLIENT ===
class APIClient {
  constructor() {
    this.requestQueue = [];
    this.isInitialized = false;
  }

  async initialize() {
    if (this.isInitialized) return;
    this.isInitialized = true;
  }

  // Standardized request method with retry logic
  async request(request) {
    await this.initialize();

    let lastError;

    for (let attempt = 0; attempt <= request.options.retryAttempts; attempt++) {
      try {
        const response = await this._makeRequest(request);
        return response;
      } catch (error) {
        lastError = error;

        // Don't retry on certain error types
        if (error.code === ERROR_TYPES.AUTHENTICATION ||
          error.code === ERROR_TYPES.AUTHORIZATION ||
          error.code === ERROR_TYPES.VALIDATION ||
          error.code === ERROR_TYPES.RATE_LIMIT) {
          throw error;
        }

        // Wait before retry (except on last attempt)
        if (attempt < request.options.retryAttempts) {
          await this._delay(request.options.retryDelay * (attempt + 1));
        }
      }
    }

    throw lastError;
  }

  async _makeRequest(request) {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), request.options.timeout);

    try {
      // Prepare headers
      const headers = await this._prepareHeaders(request);

      // Prepare body
      const body = await this._prepareBody(request);

      // Make the request
      const response = await fetch(request.url, {
        method: request.method,
        headers,
        body,
        signal: controller.signal,
        credentials: 'include',
        mode: 'cors'
      });

      clearTimeout(timeoutId);

      // Handle response
      return await this._handleResponse(response, request.endpoint);


    } catch (error) {
      clearTimeout(timeoutId);

      if (error.name === 'AbortError') {
        throw new APIError('Request timeout', 0, ERROR_TYPES.TIMEOUT);
      }

      throw error;
    }
  }

  async _prepareHeaders(request) {
    // If the data is FormData, do not set Content-Type (let browser set it)
    const isFormData = (typeof FormData !== 'undefined') && request.data instanceof FormData;
    const headers = isFormData
      ? { ...request.options.headers } // No Content-Type for FormData
      : { 'Content-Type': 'application/json', ...request.options.headers };

    // Add JWT authentication token if available
    try {
      const authToken = localStorage.getItem('authToken');
      if (authToken) {
        headers['Authorization'] = `Bearer ${authToken}`;
      }
    } catch (error) {
      console.warn('Failed to add auth token to headers:', error);
    }

    return headers;
  }

  async _prepareBody(request) {
    if (!request.data || ['GET', 'HEAD'].includes(request.method)) {
      return null;
    }

    // If data is FormData, return it directly (don't stringify)
    if (request.data instanceof FormData) {
      return request.data;
    }

    return JSON.stringify(request.data);
  }

  async _handleResponse(response, context) {
    try {
      const data = await response.json();

      // Handle graduated token errors
      if (data.graduated && data.error) {
        throw new APIError(
          data.error,
          response.status,
          ERROR_TYPES.GRADUATED_TOKEN,
          { graduated: true, context }
        );
      }

      // Handle successful responses
      if (response.ok) {
        return new APIResponse(data, response.status, response.headers);
      }

      // Special handling for 409 (Conflict) - return data instead of throwing error
      if (response.status === 409) {
        return new APIResponse(data, response.status, response.headers);
      }

      // Handle error responses
      const errorCode = ERROR_CODES[response.status] || ERROR_TYPES.SERVER;
      const errorMessage = data.message || data.error || `Request failed with status ${response.status}`;

      throw new APIError(
        errorMessage,
        response.status,
        errorCode,
        { context, originalData: data, url: response.url }
      );

    } catch (error) {
      if (error instanceof APIError) {
        throw error;
      }

      // Handle JSON parsing errors
      if (error instanceof SyntaxError) {
        if (process.env.NODE_ENV === 'development') {
          console.warn('⚠️ API Response parsing failed:', {
            status: response.status,
            statusText: response.statusText,
            url: response.url,
            context
          });
        }

        throw new APIError(
          'Invalid response format',
          response.status,
          ERROR_TYPES.SERVER,
          { context, originalError: error.message }
        );
      }

      // Handle network errors
      if (error.name === 'TypeError' && error.message.includes('fetch')) {
        throw new APIError(
          'Network connection failed',
          0,
          ERROR_TYPES.NETWORK,
          { context, originalError: error.message }
        );
      }

      throw new APIError(
        'Unexpected error occurred',
        0,
        ERROR_TYPES.SERVER,
        { context, originalError: error.message }
      );
    }
  }

  async _delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  // Convenience methods
  async get(endpoint, options = {}) {
    const request = new APIRequest('GET', endpoint, null, options);
    return this.request(request);
  }

  async post(endpoint, data = null, options = {}) {
    const request = new APIRequest('POST', endpoint, data, options);
    return this.request(request);
  }

  async put(endpoint, data = null, options = {}) {
    const request = new APIRequest('PUT', endpoint, data, options);
    return this.request(request);
  }

  async patch(endpoint, data = null, options = {}) {
    const request = new APIRequest('PATCH', endpoint, data, options);
    return this.request(request);
  }

  async delete(endpoint, options = {}) {
    const request = new APIRequest('DELETE', endpoint, null, options);
    return this.request(request);
  }
}

// === SINGLETON INSTANCE ===
const apiClient = new APIClient();

export default apiClient; 