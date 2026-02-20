/**
 * Direct Fetch Utilities
 * Replaces custom useApi hooks with simple, direct fetch calls
 * Following pump.fun pattern for simplicity
 */

// === CONFIGURATION ===
const API_CONFIG = {
  baseURL: '/api', // Use Next.js proxy instead of direct backend calls
  timeout: 30000, // 30 seconds
  retryAttempts: 3,
  retryDelay: 1000, // 1 second
};

// === ERROR HANDLING ===
class FetchError extends Error {
  constructor(message, status, data = null) {
    super(message);
    this.name = 'FetchError';
    this.status = status;
    this.data = data;
  }
}

// === BASIC FETCH WRAPPER ===
export const directFetch = async (url, options = {}) => {
  const {
    method = 'GET',
    headers = {},
    body = null,
    timeout = API_CONFIG.timeout,
    retryAttempts = API_CONFIG.retryAttempts,
    retryDelay = API_CONFIG.retryDelay,
    ...fetchOptions
  } = options;

  // Create abort controller for timeout
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeout);

  // Prepare request
  const requestUrl = url.startsWith('http') ? url : `${API_CONFIG.baseURL}${url}`;
  const requestOptions = {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...headers,
    },
    body: body ? JSON.stringify(body) : null,
    signal: controller.signal,
    ...fetchOptions,
  };

  let lastError;
  
  // Retry logic
  for (let attempt = 0; attempt <= retryAttempts; attempt++) {
    try {
      const response = await fetch(requestUrl, requestOptions);
      
      // Clear timeout
      clearTimeout(timeoutId);
      
      // Check if response is ok
      if (!response.ok) {
        const errorData = await response.text().catch(() => null);
        throw new FetchError(
          `HTTP ${response.status}: ${response.statusText}`,
          response.status,
          errorData
        );
      }
      
      // Parse response
      const contentType = response.headers.get('content-type');
      if (contentType && contentType.includes('application/json')) {
        return await response.json();
      }
      
      return await response.text();
      
    } catch (error) {
      lastError = error;
      
      // Don't retry on abort or if it's the last attempt
      if (error.name === 'AbortError' || attempt === retryAttempts) {
        break;
      }
      
      // Wait before retry
      await new Promise(resolve => setTimeout(resolve, retryDelay * (attempt + 1)));
    }
  }
  
  // Clear timeout if still active
  clearTimeout(timeoutId);
  
  throw lastError;
};

// === HTTP METHOD HELPERS ===
export const get = (url, options = {}) => 
  directFetch(url, { ...options, method: 'GET' });

export const post = (url, data, options = {}) => 
  directFetch(url, { ...options, method: 'POST', body: data });

export const put = (url, data, options = {}) => 
  directFetch(url, { ...options, method: 'PUT', body: data });

export const patch = (url, data, options = {}) => 
  directFetch(url, { ...options, method: 'PATCH', body: data });

export const del = (url, options = {}) => 
  directFetch(url, { ...options, method: 'DELETE' });

// === API ENDPOINT HELPERS ===
export const api = {
  // Token endpoints - using proxy paths
  getTokens: (params = {}) => get('/tokens', { params }),
  getToken: (id) => get(`/tokens/${id}`),
  createToken: (data) => post('/tokens', data),
  updateToken: (id, data) => put(`/tokens/${id}`, data),
  deleteToken: (id) => del(`/tokens/${id}`),
  
  // Trading endpoints - using proxy paths
  buyToken: (tokenId, amount, options = {}) => 
    post(`/tokens/${tokenId}/buy`, { amount, ...options }),
  sellToken: (tokenId, amount, options = {}) => 
    post(`/tokens/${tokenId}/sell`, { amount, ...options }),
  getTrades: (tokenId, params = {}) => 
    get(`/tokens/${tokenId}/trades`, { params }),
  
  // User endpoints - using proxy paths
  getUser: (id) => get(`/users/${id}`),
  getUserProfile: (id) => get(`/users/${id}/profile`),
  updateUser: (id, data) => put(`/users/${id}`, data),
  
  // Wallet endpoints - using proxy paths
  getWallet: (address) => get(`/wallets/${address}`),
  getWalletBalance: (address) => get(`/wallets/${address}/balance`),
  getWalletTokens: (address, params = {}) => 
    get(`/wallets/${address}/tokens`, { params }),
  
  // Analytics endpoints - using proxy paths
  getAnalytics: (type, params = {}) => get(`/analytics/${type}`, { params }),
  getMetrics: (tokenId, params = {}) => 
    get(`/tokens/${tokenId}/metrics`, { params }),
  
  // Health check - using proxy path
  health: () => get('/health'),
};

// === CACHING HELPERS ===
const cache = new Map();
const CACHE_TTL = 5 * 60 * 1000; // 5 minutes

export const cachedFetch = async (key, fetchFn, ttl = CACHE_TTL) => {
  const now = Date.now();
  const cached = cache.get(key);
  
  if (cached && (now - cached.timestamp) < ttl) {
    return cached.data;
  }
  
  const data = await fetchFn();
  cache.set(key, { data, timestamp: now });
  
  return data;
};

export const clearCache = (key) => {
  if (key) {
    cache.delete(key);
  } else {
    cache.clear();
  }
};

// === REACT INTEGRATION HELPERS ===
export const useDirectFetch = () => {
  const fetchWithLoading = async (fetchFn, setLoading, setError, setData) => {
    setLoading(true);
    setError(null);
    
    try {
      const result = await fetchFn();
      setData(result);
      return result;
    } catch (error) {
      setError(error);
      throw error;
    } finally {
      setLoading(false);
    }
  };
  
  const fetchWithState = async (fetchFn, state) => {
    return fetchWithLoading(
      fetchFn,
      state.setLoading,
      state.setError,
      state.setData
    );
  };
  
  return {
    fetchWithLoading,
    fetchWithState,
  };
};

// === EXPORTS ===
export default {
  directFetch,
  get,
  post,
  put,
  patch,
  del,
  api,
  cachedFetch,
  clearCache,
  useDirectFetch,
  FetchError,
};
