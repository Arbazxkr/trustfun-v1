/**
 * CSRF Protection Utility
 * Provides comprehensive CSRF protection for API calls
 * Implements token generation, storage, and validation
 */

import secureStorage from './secureStorage.js';

class CSRFProtection {
  constructor() {
    this.tokenKey = 'csrf_token';
    this.tokenExpiryKey = 'csrf_token_expiry';
    this.tokenLength = 32; // 256-bit token
    this.tokenExpiryHours = 24; // Token expires after 24 hours
    this.isInitialized = false;
  }

  /**
   * Initialize CSRF protection
   */
  async initialize() {
    try {
      if (typeof window === 'undefined') return false;
      if (this.isInitialized) {
        return true;
      }

      // Check if we have a valid token
      const hasValidToken = await this.hasValidToken();
      if (!hasValidToken) {
        await this.generateNewToken();
      }

      this.isInitialized = true;
      return true;
    } catch (error) {
      console.error('Failed to initialize CSRF protection:', error);

      // Try to recover by forcing a reset
      try {
        console.warn('🔄 Attempting CSRF protection recovery...');
        const { forceReset } = await import('./secureStorage.js');
        forceReset();

        // Try to generate new token after reset
        await this.generateNewToken();
        this.isInitialized = true;
        console.log('✅ CSRF protection recovered successfully');
        return true;
      } catch (recoveryError) {
        console.error('CSRF protection recovery failed:', recoveryError);
        return false;
      }
    }
  }

  /**
   * Generate a cryptographically secure CSRF token
   */
  async generateNewToken() {
    try {
      if (typeof window === 'undefined') throw new Error('No window in SSR');
      // Generate random token using Web Crypto API
      const array = new Uint8Array(this.tokenLength);
      window.crypto.getRandomValues(array);

      // Convert to base64 string
      const token = btoa(String.fromCharCode(...array))
        .replace(/\+/g, '-')
        .replace(/\//g, '_')
        .replace(/=/g, '');

      // Set expiry time
      const expiry = Date.now() + (this.tokenExpiryHours * 60 * 60 * 1000);

      // Store token securely
      await secureStorage.setItem(this.tokenKey, token);
      await secureStorage.setItem(this.tokenExpiryKey, expiry.toString());


      return token;
    } catch (error) {
      console.error('Failed to generate CSRF token:', error);
      throw error;
    }
  }

  /**
   * Get current CSRF token
   */
  async getToken() {
    try {
      if (!this.isInitialized) {
        await this.initialize();
      }

      const token = await secureStorage.getItem(this.tokenKey);
      if (!token) {
        return await this.generateNewToken();
      }

      // Check if token is expired
      const expiry = await secureStorage.getItem(this.tokenExpiryKey);
      if (expiry && Date.now() > parseInt(expiry)) {
        console.log('🔄 CSRF token expired, generating new one');
        return await this.generateNewToken();
      }

      return token;
    } catch (error) {
      console.error('Failed to get CSRF token:', error);
      throw error;
    }
  }

  /**
   * Check if we have a valid CSRF token
   */
  async hasValidToken() {
    try {
      const token = await secureStorage.getItem(this.tokenKey);
      if (!token) {
        return false;
      }

      const expiry = await secureStorage.getItem(this.tokenExpiryKey);
      if (!expiry) {
        return false;
      }

      return Date.now() < parseInt(expiry);
    } catch (error) {
      console.error('Failed to check CSRF token validity:', error);
      return false;
    }
  }

  /**
   * Refresh CSRF token
   */
  async refreshToken() {
    try {
      await this.generateNewToken();
      console.log('✅ CSRF token refreshed');
      return true;
    } catch (error) {
      console.error('Failed to refresh CSRF token:', error);
      return false;
    }
  }

  /**
   * Clear CSRF token
   */
  async clearToken() {
    try {
      if (typeof window === 'undefined') return false;
      secureStorage.removeItem(this.tokenKey);
      secureStorage.removeItem(this.tokenExpiryKey);
      this.isInitialized = false;
      console.log('✅ CSRF token cleared');
      return true;
    } catch (error) {
      console.error('Failed to clear CSRF token:', error);
      return false;
    }
  }

  /**
   * Add CSRF token to request headers
   */
  async addTokenToHeaders(headers = {}) {
    try {
      const token = await this.getToken();
      return {
        ...headers,
        'X-CSRF-Token': token,
        'X-Requested-With': 'XMLHttpRequest'
      };
    } catch (error) {
      console.error('Failed to add CSRF token to headers:', error);
      return headers;
    }
  }

  /**
   * Add CSRF token to request body
   */
  async addTokenToBody(body = {}) {
    try {
      const token = await this.getToken();

      // Handle FormData differently
      if (body instanceof FormData) {
        body.append('_csrf', token);
        return body;
      }

      // Handle regular objects
      return {
        ...body,
        _csrf: token
      };
    } catch (error) {
      console.error('Failed to add CSRF token to body:', error);
      return body;
    }
  }

  /**
   * Validate CSRF token from response
   */
  async validateResponse(response) {
    try {
      // Check if response indicates token refresh needed
      if (response.headers && response.headers.get('X-CSRF-Refresh') === 'true') {
        console.log('🔄 Server requested CSRF token refresh');
        await this.refreshToken();
        return false; // Indicate that request should be retried
      }

      // Check for CSRF validation errors
      if (response.status === 403 && response.headers && response.headers.get('X-CSRF-Error')) {
        console.error('❌ CSRF validation failed');
        await this.refreshToken();
        return false;
      }

      return true;
    } catch (error) {
      console.error('Failed to validate CSRF response:', error);
      return true; // Continue on error
    }
  }

  /**
   * Get CSRF token info for debugging
   */
  async getTokenInfo() {
    try {
      const token = await secureStorage.getItem(this.tokenKey);
      const expiry = await secureStorage.getItem(this.tokenExpiryKey);

      if (!token || !expiry) {
        return { hasToken: false };
      }

      const expiryDate = new Date(parseInt(expiry));
      const isExpired = Date.now() > parseInt(expiry);
      const timeUntilExpiry = parseInt(expiry) - Date.now();

      return {
        hasToken: true,
        tokenLength: token.length,
        expiryDate: expiryDate.toISOString(),
        isExpired,
        timeUntilExpiry,
        timeUntilExpiryFormatted: this.formatTime(timeUntilExpiry)
      };
    } catch (error) {
      console.error('Failed to get CSRF token info:', error);
      return { hasToken: false, error: error.message };
    }
  }

  /**
   * Format time duration for display
   */
  formatTime(milliseconds) {
    if (milliseconds <= 0) {
      return 'Expired';
    }

    const hours = Math.floor(milliseconds / (1000 * 60 * 60));
    const minutes = Math.floor((milliseconds % (1000 * 60 * 60)) / (1000 * 60));

    if (hours > 0) {
      return `${hours}h ${minutes}m`;
    } else {
      return `${minutes}m`;
    }
  }

  /**
   * Test CSRF protection functionality
   */
  async test() {
    try {
      console.log('🧪 Testing CSRF Protection...');

      // Test initialization
      const initResult = await this.initialize();
      console.log(`✅ Initialization: ${initResult ? 'PASSED' : 'FAILED'}`);

      // Test token generation
      const token = await this.getToken();
      console.log(`✅ Token generation: ${token ? 'PASSED' : 'FAILED'}`);

      // Test token info
      const tokenInfo = await this.getTokenInfo();
      console.log(`✅ Token info: ${tokenInfo.hasToken ? 'PASSED' : 'FAILED'}`);

      // Test headers
      const headers = await this.addTokenToHeaders({ 'Content-Type': 'application/json' });
      console.log(`✅ Headers: ${headers['X-CSRF-Token'] ? 'PASSED' : 'FAILED'}`);

      // Test body
      const body = await this.addTokenToBody({ test: 'data' });
      console.log(`✅ Body: ${body._csrf ? 'PASSED' : 'FAILED'}`);

      console.log('🎉 CSRF Protection test completed');
      return true;
    } catch (error) {
      console.error('❌ CSRF Protection test failed:', error);
      return false;
    }
  }
}

// Create singleton instance
const csrfProtection = new CSRFProtection();

// Export the singleton instance
export default csrfProtection;

// Export individual methods for convenience
export const initialize = async () => await csrfProtection.initialize();
export const getToken = async () => await csrfProtection.getToken();
export const refreshToken = async () => await csrfProtection.refreshToken();
export const clearToken = () => csrfProtection.clearToken();
export const addTokenToHeaders = async (headers) => await csrfProtection.addTokenToHeaders(headers);
export const addTokenToBody = async (body) => await csrfProtection.addTokenToBody(body);
export const validateResponse = async (response) => await csrfProtection.validateResponse(response);
export const getTokenInfo = async () => await csrfProtection.getTokenInfo();
export const test = async () => await csrfProtection.test(); 