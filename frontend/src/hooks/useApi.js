// useApi Hook - Custom hook for managing API state and operations
// Provides consistent loading states, error handling, and data management

import { useState, useCallback, useRef, useEffect } from 'react';
import { APIError, ERROR_TYPES } from '../services/apiClient';
import memoryManager from '../utils/memoryManager.js';

// === API STATE MANAGEMENT ===
export const useApiState = (initialData = null) => {
  const [data, setData] = useState(initialData);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [lastUpdated, setLastUpdated] = useState(null);

  const reset = useCallback(() => {
    setData(initialData);
    setLoading(false);
    setError(null);
    setLastUpdated(null);
  }, [initialData]);

  return {
    data,
    setData,
    loading,
    setLoading,
    error,
    setError,
    lastUpdated,
    setLastUpdated,
    reset
  };
};

// === API OPERATION HOOK ===
export const useApiOperation = (operation, options = {}) => {
  const {
    onSuccess,
    onError,
    onFinally,
    autoExecute = false,
    initialData = null,
    retryOnError = false,
    maxRetries = 3,
    requestId = null // 🔒 CRITICAL: Add request ID for tracking
  } = options;

  const {
    data,
    setData,
    loading,
    setLoading,
    error,
    setError,
    lastUpdated,
    setLastUpdated,
    reset
  } = useApiState(initialData);

  const retryCount = useRef(0);
  const abortController = useRef(null);
  const currentRequestId = useRef(null); // 🔒 CRITICAL: Track current request
  const isMounted = useRef(true); // 🔒 CRITICAL: Prevent updates on unmounted component

  // 🔒 CRITICAL: Cleanup on unmount
  useEffect(() => {
    return () => {
      isMounted.current = false;
      if (abortController.current) {
        abortController.current.abort();
      }
    };
  }, []);

  const execute = useCallback(async (...args) => {
    // 🔒 CRITICAL: Cancel previous request if still running
    if (abortController.current) {
      abortController.current.abort();
    }

    // 🔒 CRITICAL: Create new abort controller and request ID
    abortController.current = new AbortController();
    const newRequestId = requestId || `req_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    currentRequestId.current = newRequestId;

    // 🔒 CRITICAL: Only update state if component is still mounted
    if (!isMounted.current) return;

    setLoading(true);
    setError(null);

    try {
      const result = await operation(...args, abortController.current.signal);
      
      // 🔒 CRITICAL: Check if request was cancelled or component unmounted
      if (abortController.current.signal.aborted || !isMounted.current) {
        console.log('🔄 Request cancelled or component unmounted, ignoring result');
        return;
      }

      // 🔒 CRITICAL: Verify this is still the current request
      if (currentRequestId.current !== newRequestId) {
        console.log('🔄 Request superseded by newer request, ignoring result');
        return;
      }

      setData(result);
      setLastUpdated(new Date());
      retryCount.current = 0;

      if (onSuccess) {
        onSuccess(result, ...args);
      }

      return result;
    } catch (err) {
      // 🔒 CRITICAL: Check if request was cancelled or component unmounted
      if (abortController.current.signal.aborted || !isMounted.current) {
        if (process.env.NODE_ENV === "development") {
          console.log('🔄 Request cancelled or component unmounted, ignoring error');
        }
        return;
      }

      // 🔒 CRITICAL: Verify this is still the current request
      if (currentRequestId.current !== newRequestId) {
        if (process.env.NODE_ENV === "development") {
          console.log('🔄 Request superseded by newer request, ignoring error');
        }
        return;
      }

      const apiError = err instanceof APIError ? err : new APIError(
        err.message || 'Unknown error occurred',
        0,
        ERROR_TYPES.SERVER,
        { originalError: err }
      );

      setError(apiError);

      // 🔒 CRITICAL: Handle retry logic with request ID validation
      if (retryOnError && retryCount.current < maxRetries) {
        retryCount.current++;
        if (process.env.NODE_ENV === "development") {
          console.log(`🔄 Retrying operation (${retryCount.current}/${maxRetries})...`);
        }
        
        // Wait before retry
        await new Promise(resolve => setTimeout(resolve, 1000 * retryCount.current));
        
        // 🔒 CRITICAL: Only retry if this is still the current request
        if (currentRequestId.current === newRequestId && isMounted.current) {
          return execute(...args);
        }
      }

      if (onError) {
        onError(apiError, ...args);
      }

      throw apiError;
    } finally {
      // 🔒 CRITICAL: Only update loading state if this is still the current request
      if (currentRequestId.current === newRequestId && !abortController.current?.signal.aborted && isMounted.current) {
        setLoading(false);
      }

      if (onFinally) {
        onFinally(...args);
      }
    }
  }, [operation, onSuccess, onError, onFinally, retryOnError, maxRetries, requestId, setData, setLoading, setError, setLastUpdated]);

  const cancel = useCallback(() => {
    if (abortController.current) {
      abortController.current.abort();
      currentRequestId.current = null; // 🔒 CRITICAL: Clear current request ID
      if (isMounted.current) {
        setLoading(false);
      }
    }
  }, [setLoading]);

  // 🔒 CRITICAL: Auto-execute with proper cleanup
  useEffect(() => {
    if (autoExecute && !loading && !data && !error && isMounted.current) {
      execute();
    }
  }, [autoExecute, loading, data, error, execute]);

  return {
    data,
    loading,
    error,
    lastUpdated,
    execute,
    cancel,
    reset,
    requestId: currentRequestId.current // 🔒 CRITICAL: Expose current request ID
  };
};

// === API QUERY HOOK ===
export const useApiQuery = (queryFn, options = {}) => {
  const {
    enabled = true,
    refetchInterval = null,
    refetchOnWindowFocus = true,
    staleTime = 5 * 60 * 1000, // 5 minutes
    ...operationOptions
  } = options;

  const {
    data,
    setData,
    loading,
    setLoading,
    error,
    setError,
    lastUpdated,
    setLastUpdated,
    reset
  } = useApiState(options.initialData);

  const intervalRef = useRef(null);
  const abortController = useRef(null); // 🔒 CRITICAL: Add abort controller
  const currentRequestId = useRef(null); // 🔒 CRITICAL: Track current request
  const isMounted = useRef(true); // 🔒 CRITICAL: Prevent updates on unmounted component
  const isStale = !lastUpdated || (Date.now() - lastUpdated.getTime()) > staleTime;

  // 🔒 CRITICAL: Cleanup on unmount
  useEffect(() => {
    return () => {
      isMounted.current = false;
      if (abortController.current) {
        abortController.current.abort();
      }
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, []);

  const refetch = useCallback(async () => {
    if (!enabled || !isMounted.current) return;

    // 🔒 CRITICAL: Cancel previous request if still running
    if (abortController.current) {
      abortController.current.abort();
    }

    // 🔒 CRITICAL: Create new abort controller and request ID
    abortController.current = new AbortController();
    const newRequestId = `query_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    currentRequestId.current = newRequestId;

    setLoading(true);
    setError(null);

    try {
      const result = await queryFn(abortController.current.signal);
      
      // 🔒 CRITICAL: Check if request was cancelled or component unmounted
      if (abortController.current.signal.aborted || !isMounted.current) {
        console.log('🔄 Query cancelled or component unmounted, ignoring result');
        return;
      }

      // 🔒 CRITICAL: Verify this is still the current request
      if (currentRequestId.current !== newRequestId) {
        console.log('🔄 Query superseded by newer request, ignoring result');
        return;
      }

      setData(result);
      setLastUpdated(new Date());
    } catch (err) {
      // 🔒 CRITICAL: Check if request was cancelled or component unmounted
      if (abortController.current.signal.aborted || !isMounted.current) {
        console.log('🔄 Query cancelled or component unmounted, ignoring error');
        return;
      }

      // 🔒 CRITICAL: Verify this is still the current request
      if (currentRequestId.current !== newRequestId) {
        console.log('🔄 Query superseded by newer request, ignoring error');
        return;
      }

      const apiError = err instanceof APIError ? err : new APIError(
        err.message || 'Query failed',
        0,
        ERROR_TYPES.SERVER,
        { originalError: err }
      );
      setError(apiError);
    } finally {
      // 🔒 CRITICAL: Only update loading state if this is still the current request
      if (currentRequestId.current === newRequestId && !abortController.current?.signal.aborted && isMounted.current) {
        setLoading(false);
      }
    }
  }, [queryFn, enabled, setData, setLoading, setError, setLastUpdated]);

  // 🔒 CRITICAL: Set up refetch interval with proper cleanup
  useEffect(() => {
    if (refetchInterval && enabled && isMounted.current) {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
      intervalRef.current = setInterval(() => {
        if (isMounted.current) {
          refetch();
        }
      }, refetchInterval);
    }

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    };
  }, [refetchInterval, enabled, refetch]);

  // 🔒 CRITICAL: Set up window focus refetch with proper cleanup
  useEffect(() => {
    if (refetchOnWindowFocus && enabled && isMounted.current) {
      const handleFocus = () => {
        if (isStale && isMounted.current) {
          refetch();
        }
      };
      window.addEventListener('focus', handleFocus);
      
      return () => {
        window.removeEventListener('focus', handleFocus);
      };
    }
  }, [refetchOnWindowFocus, enabled, isStale, refetch]);

  // 🔒 CRITICAL: Initial fetch with proper cleanup
  useEffect(() => {
    if (enabled && (!data || isStale) && isMounted.current) {
      refetch();
    }
  }, [enabled, data, isStale, refetch]);

  const cancel = useCallback(() => {
    if (abortController.current) {
      abortController.current.abort();
      currentRequestId.current = null; // 🔒 CRITICAL: Clear current request ID
      if (isMounted.current) {
        setLoading(false);
      }
    }
  }, [setLoading]);

  return {
    data,
    loading,
    error,
    lastUpdated,
    refetch,
    reset,
    cancel,
    requestId: currentRequestId.current // 🔒 CRITICAL: Expose current request ID
  };
};

// === API MUTATION HOOK ===
export const useApiMutation = (mutationFn, options = {}) => {
  return useApiOperation(mutationFn, {
    retryOnError: false, // Don't retry mutations by default
    ...options
  });
};

// === BATCH API OPERATIONS ===
export const useBatchApiOperations = (operations, options = {}) => {
  const {
    onAllSuccess,
    onAllError,
    onPartialSuccess,
    continueOnError = false
  } = options;

  const [results, setResults] = useState({});
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});

  const executeAll = useCallback(async (...args) => {
    setLoading(true);
    setErrors({});

    const operationResults = {};
    const operationErrors = {};

    for (const [key, operation] of Object.entries(operations)) {
      try {
        const result = await operation(...args);
        operationResults[key] = result;
      } catch (error) {
        operationErrors[key] = error;
        
        if (!continueOnError) {
          break;
        }
      }
    }

    setResults(operationResults);
    setErrors(operationErrors);
    setLoading(false);

    const hasErrors = Object.keys(operationErrors).length > 0;
    const hasSuccesses = Object.keys(operationResults).length > 0;

    if (hasSuccesses && !hasErrors && onAllSuccess) {
      onAllSuccess(operationResults);
    } else if (hasErrors && !hasSuccesses && onAllError) {
      onAllError(operationErrors);
    } else if (hasSuccesses && hasErrors && onPartialSuccess) {
      onPartialSuccess(operationResults, operationErrors);
    }

    return { results: operationResults, errors: operationErrors };
  }, [operations, onAllSuccess, onAllError, onPartialSuccess, continueOnError]);

  return {
    results,
    loading,
    errors,
    executeAll
  };
};

// === ERROR HANDLING UTILITIES ===
export const useErrorHandler = () => {
  const handleError = useCallback((error, context = '') => {
    if (error instanceof APIError) {
      console.error(`API Error in ${context}:`, {
        message: error.message,
        status: error.status,
        code: error.code,
        details: error.details
      });

      // Handle specific error types
      switch (error.code) {
        case ERROR_TYPES.AUTHENTICATION:
          // Redirect to login or show auth modal
          console.log('Authentication required');
          break;
        case ERROR_TYPES.AUTHORIZATION:
          // Show access denied message
          console.log('Access denied');
          break;
        case ERROR_TYPES.RATE_LIMIT:
          // Show rate limit message
          console.log('Rate limit exceeded');
          break;
        case ERROR_TYPES.NETWORK:
          // Show network error message
          console.log('Network error');
          break;
        default:
          // Show generic error message
          console.log('An error occurred');
      }
    } else {
      console.error(`Unexpected error in ${context}:`, error);
    }
  }, []);

  return { handleError };
};

// === CACHE MANAGEMENT ===
export const useApiCache = () => {
  const cache = useRef(new Map());
  const cacheTimestamps = useRef(new Map());
  const defaultTTL = 5 * 60 * 1000; // 5 minutes
  const cacheId = useRef(null);

  // Register cache with memory manager
  useEffect(() => {
    cacheId.current = memoryManager.registerCache(cache.current, 'api-cache');
    
    return () => {
      if (cacheId.current) {
        memoryManager.unregisterCache(cacheId.current);
      }
    };
  }, []);

  const get = useCallback((key) => {
    const timestamp = cacheTimestamps.current.get(key);
    if (!timestamp || Date.now() - timestamp > defaultTTL) {
      cache.current.delete(key);
      cacheTimestamps.current.delete(key);
      return null;
    }
    return cache.current.get(key);
  }, []);

  const set = useCallback((key, value, ttl = defaultTTL) => {
    cache.current.set(key, value);
    cacheTimestamps.current.set(key, Date.now());
  }, []);

  const clear = useCallback(() => {
    cache.current.clear();
    cacheTimestamps.current.clear();
  }, []);

  const invalidate = useCallback((key) => {
    cache.current.delete(key);
    cacheTimestamps.current.delete(key);
  }, []);

  return { get, set, clear, invalidate };
}; 