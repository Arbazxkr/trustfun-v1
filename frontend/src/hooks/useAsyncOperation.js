import { useState, useEffect, useCallback, useRef } from 'react';
import useStore, { requestManager, OPERATION_TYPES, LOADING_STATES } from '../store/useStore';

/**
 * Custom hook for handling async operations with race condition protection
 * @param {string} operationType - The type of operation (from OPERATION_TYPES)
 * @param {string} loadingKey - The key for loading state tracking
 * @param {string} loadingType - 'global' or 'component'
 * @param {Object} options - Additional options
 */
export const useAsyncOperation = (
  operationType,
  loadingKey,
  loadingType = 'component',
  options = {}
) => {
  const {
    startOperation,
    completeOperation,
    cancelOperation,
    isOperationCancelled,
    setLoadingState,
    setError,
    clearError,
    getLoadingState,
    canRetry,
    incrementRetryAttempt,
    resetRetryAttempts
  } = useStore();

  const [data, setData] = useState(null);
  const [error, setLocalError] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  
  const abortControllerRef = useRef(null);
  const currentRequestIdRef = useRef(null);
  const operationFnRef = useRef(null);

  // Get current loading state from store
  const storeLoadingState = getLoadingState(loadingType, loadingKey);

  // Update local state based on store state
  useEffect(() => {
    if (storeLoadingState) {
      setIsLoading(storeLoadingState.state === LOADING_STATES.LOADING || storeLoadingState.state === LOADING_STATES.RETRYING);
      setIsSuccess(storeLoadingState.state === LOADING_STATES.SUCCESS);
      
      if (storeLoadingState.state === LOADING_STATES.ERROR) {
        setLocalError('Operation failed');
      } else if (storeLoadingState.state === LOADING_STATES.CANCELLED) {
        setLocalError('Operation cancelled');
      } else {
        setLocalError(null);
      }
    }
  }, [storeLoadingState]);

  // Execute async operation with race condition protection
  const execute = useCallback(async (operationFn, params = {}) => {
    // Cancel any existing operation
    if (currentRequestIdRef.current) {
      cancelOperation(operationType, currentRequestIdRef.current);
    }

    // Create new abort controller
    abortControllerRef.current = new AbortController();
    
    // Start operation and get request ID
    const requestId = startOperation(operationType);
    currentRequestIdRef.current = requestId;

    // Cancel previous requests for this operation
    requestManager.cancelPreviousRequests(operationType);
    
    // Add request to manager
    requestManager.addRequest(operationType, abortControllerRef.current);

    try {
      // Set loading state
      setLoadingState(loadingType, loadingKey, LOADING_STATES.LOADING, requestId);
      setIsLoading(true);
      setIsSuccess(false);
      setLocalError(null);
      clearError(loadingKey);

      // Execute operation with queue protection
      const result = await requestManager.queueOperation(operationType, async () => {
        // Check if operation was cancelled
        if (isOperationCancelled(requestId)) {
          throw new Error('Operation cancelled');
        }

        // Execute the actual operation
        const operationResult = await operationFn(params, abortControllerRef.current.signal);
        
        // Check again if operation was cancelled
        if (isOperationCancelled(requestId)) {
          throw new Error('Operation cancelled');
        }

        return operationResult;
      });

      // Final check if operation was cancelled
      if (isOperationCancelled(requestId)) {
        return;
      }

      // Success
      setData(result);
      setIsSuccess(true);
      completeOperation(operationType, requestId, true);
      setLoadingState(loadingType, loadingKey, LOADING_STATES.SUCCESS, null);
      resetRetryAttempts(operationType);

    } catch (error) {
      // Handle different types of errors
      if (error.name === 'AbortError' || isOperationCancelled(requestId)) {
        setLoadingState(loadingType, loadingKey, LOADING_STATES.CANCELLED, null);
        setLocalError('Operation cancelled');
        return;
      }

      // Handle retry logic
      if (canRetry(operationType) && options.retryOnError !== false) {
        incrementRetryAttempt(operationType);
        setLoadingState(loadingType, loadingKey, LOADING_STATES.RETRYING, requestId);
        
        // Auto-retry with exponential backoff
        const retryDelay = Math.pow(2, useStore.getState().retryStates.attempts[operationType]) * 1000;
        
        setTimeout(() => {
          if (!isOperationCancelled(requestId)) {
            execute(operationFn, params);
          }
        }, retryDelay);
        
        return;
      }

      // Final error handling
      setLocalError(error.message || 'Operation failed');
      setError(loadingKey, error, 'medium', { operationType, requestId });
      completeOperation(operationType, requestId, false);
      setLoadingState(loadingType, loadingKey, LOADING_STATES.ERROR, null);

    } finally {
      // Cleanup
      if (abortControllerRef.current) {
        requestManager.removeRequest(operationType, abortControllerRef.current);
        abortControllerRef.current = null;
      }
      currentRequestIdRef.current = null;
    }
  }, [
    operationType,
    loadingKey,
    loadingType,
    startOperation,
    completeOperation,
    cancelOperation,
    isOperationCancelled,
    setLoadingState,
    setError,
    clearError,
    canRetry,
    incrementRetryAttempt,
    resetRetryAttempts,
    options.retryOnError
  ]);

  // Cancel current operation
  const cancel = useCallback(() => {
    if (currentRequestIdRef.current) {
      cancelOperation(operationType, currentRequestIdRef.current);
    }
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
  }, [operationType, cancelOperation]);

  // Reset operation state
  const reset = useCallback(() => {
    setData(null);
    setLocalError(null);
    setIsLoading(false);
    setIsSuccess(false);
    clearError(loadingKey);
    resetRetryAttempts(operationType);
    setLoadingState(loadingType, loadingKey, LOADING_STATES.IDLE, null);
  }, [loadingKey, loadingType, clearError, resetRetryAttempts, setLoadingState]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (currentRequestIdRef.current) {
        cancelOperation(operationType, currentRequestIdRef.current);
      }
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };
  }, [operationType, cancelOperation]);

  return {
    data,
    error,
    isLoading,
    isSuccess,
    execute,
    cancel,
    reset,
    requestId: currentRequestIdRef.current
  };
};

/**
 * Hook for handling API calls with race condition protection
 * @param {string} operationType - The type of operation
 * @param {string} loadingKey - The loading state key
 * @param {string} loadingType - 'global' or 'component'
 */
export const useApiOperation = (operationType, loadingKey, loadingType = 'component') => {
  return useAsyncOperation(operationType, loadingKey, loadingType, {
    retryOnError: true
  });
};

/**
 * Hook for handling one-time operations (no retry)
 * @param {string} operationType - The type of operation
 * @param {string} loadingKey - The loading state key
 * @param {string} loadingType - 'global' or 'component'
 */
export const useOneTimeOperation = (operationType, loadingKey, loadingType = 'component') => {
  return useAsyncOperation(operationType, loadingKey, loadingType, {
    retryOnError: false
  });
};

/**
 * Hook for handling critical operations with high retry count
 * @param {string} operationType - The type of operation
 * @param {string} loadingKey - The loading state key
 * @param {string} loadingType - 'global' or 'component'
 */
export const useCriticalOperation = (operationType, loadingKey, loadingType = 'component') => {
  const { retryStates } = useStore();
  
  // Temporarily increase max attempts for critical operations
  const originalMaxAttempts = retryStates.maxAttempts;
  retryStates.maxAttempts = 5;
  
  const result = useAsyncOperation(operationType, loadingKey, loadingType, {
    retryOnError: true
  });
  
  // Restore original max attempts
  retryStates.maxAttempts = originalMaxAttempts;
  
  return result;
};

/**
 * Hook for handling debounced operations
 * @param {string} operationType - The type of operation
 * @param {string} loadingKey - The loading state key
 * @param {string} loadingType - 'global' or 'component'
 * @param {number} delay - Debounce delay in milliseconds
 */
export const useDebouncedOperation = (operationType, loadingKey, loadingType = 'component', delay = 300) => {
  const [debouncedParams, setDebouncedParams] = useState(null);
  const timeoutRef = useRef(null);
  
  const operation = useAsyncOperation(operationType, loadingKey, loadingType, {
    retryOnError: false
  });

  const executeDebounced = useCallback((operationFn, params) => {
    // Clear existing timeout
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }

    // Set new timeout
    timeoutRef.current = setTimeout(() => {
      setDebouncedParams({ operationFn, params });
    }, delay);
  }, [delay]);

  // Execute operation when debounced params change
  useEffect(() => {
    if (debouncedParams) {
      operation.execute(debouncedParams.operationFn, debouncedParams.params);
      setDebouncedParams(null);
    }
  }, [debouncedParams, operation]);

  // Cleanup timeout on unmount
  useEffect(() => {
    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, []);

  return {
    ...operation,
    execute: executeDebounced
  };
};

export default useAsyncOperation; 