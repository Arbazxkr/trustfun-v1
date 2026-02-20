/**
 * useBasicRequest Hook - Simple Request Handling
 * Replaces complex RequestManager with basic request handling
 * Following pump.fun pattern for simplicity
 */

import { useCallback, useRef } from 'react';

/**
 * Basic request handling hook
 * @param {string} operationName - Name of the operation for debugging
 */
export const useBasicRequest = (operationName) => {
  const isLoadingRef = useRef(false);
  const abortControllerRef = useRef(null);

  // Start request
  const startRequest = useCallback(() => {
    // Cancel previous request if still running
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }

    // Create new abort controller
    abortControllerRef.current = new AbortController();
    isLoadingRef.current = true;

    return abortControllerRef.current.signal;
  }, []);

  // End request
  const endRequest = useCallback(() => {
    isLoadingRef.current = false;
    abortControllerRef.current = null;
  }, []);

  // Check if request is in progress
  const isRequestInProgress = useCallback(() => {
    return isLoadingRef.current;
  }, []);

  // Abort current request
  const abortRequest = useCallback(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      endRequest();
    }
  }, [endRequest]);

  // Execute request with basic error handling
  const executeRequest = useCallback(async (requestFn) => {
    try {
      const signal = startRequest();
      
      // Add abort signal to request function if it accepts it
      const result = await requestFn(signal);
      
      endRequest();
      return result;
    } catch (error) {
      endRequest();
      
      // Don't throw abort errors
      if (error.name === 'AbortError') {
        console.log(`Request ${operationName} was aborted`);
        return null;
      }
      
      throw error;
    }
  }, [startRequest, endRequest, operationName]);

  return {
    startRequest,
    endRequest,
    isRequestInProgress,
    abortRequest,
    executeRequest,
    isLoading: isLoadingRef.current
  };
};

/**
 * Hook for multiple concurrent requests
 */
export const useMultipleRequests = () => {
  const requestsRef = useRef({});

  // Start request
  const startRequest = useCallback((requestId) => {
    requestsRef.current[requestId] = {
      isLoading: true,
      abortController: new AbortController()
    };
  }, []);

  // End request
  const endRequest = useCallback((requestId) => {
    delete requestsRef.current[requestId];
  }, []);

  // Check if any request is in progress
  const isAnyRequestInProgress = useCallback(() => {
    return Object.keys(requestsRef.current).length > 0;
  }, []);

  // Check if specific request is in progress
  const isRequestInProgress = useCallback((requestId) => {
    return requestId in requestsRef.current;
  }, []);

  // Abort specific request
  const abortRequest = useCallback((requestId) => {
    const request = requestsRef.current[requestId];
    if (request) {
      request.abortController.abort();
      delete requestsRef.current[requestId];
    }
  }, []);

  // Abort all requests
  const abortAllRequests = useCallback(() => {
    Object.values(requestsRef.current).forEach((request) => {
      request.abortController.abort();
    });
    requestsRef.current = {};
  }, []);

  // Execute request with basic error handling
  const executeRequest = useCallback(async (requestId, requestFn) => {
    try {
      startRequest(requestId);
      const signal = requestsRef.current[requestId]?.abortController.signal;
      
      const result = await requestFn(signal);
      
      endRequest(requestId);
      return result;
    } catch (error) {
      endRequest(requestId);
      
      // Don't throw abort errors
      if (error.name === 'AbortError') {
        console.log(`Request ${requestId} was aborted`);
        return null;
      }
      
      throw error;
    }
  }, [startRequest, endRequest]);

  return {
    startRequest,
    endRequest,
    isAnyRequestInProgress,
    isRequestInProgress,
    abortRequest,
    abortAllRequests,
    executeRequest,
    activeRequests: Object.keys(requestsRef.current)
  };
};

/**
 * Simple loading state hook
 */
export const useLoadingState = (initialState = false) => {
  const loadingRef = useRef(initialState);

  const setLoading = useCallback((isLoading) => {
    loadingRef.current = isLoading;
  }, []);

  const isLoading = useCallback(() => {
    return loadingRef.current;
  }, []);

  return {
    isLoading: loadingRef.current,
    setLoading,
    isLoadingFn: isLoading
  };
};

export default useBasicRequest;
