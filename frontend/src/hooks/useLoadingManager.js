/**
 * Comprehensive Loading State Manager
 * Centralized loading state management with error handling and race condition protection
 */

import { useCallback, useRef } from 'react';
import useStore, { LOADING_STATES, ERROR_SEVERITY, OPERATION_TYPES } from '../store/useStore';
import { toast } from 'react-hot-toast';

/**
 * Enhanced Loading State Hook
 * Provides consistent loading state management for all components
 */
export const useLoadingManager = (componentKey, options = {}) => {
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

  const {
    operationType = OPERATION_TYPES.FETCH_USER_DATA,
    loadingType = 'component',
    autoRetry = false,
    maxRetries = 3,
    retryDelay = 1000,
    showToast = true,
    critical = false
  } = options;

  const abortControllerRef = useRef(null);
  const currentRequestIdRef = useRef(null);
  const retryCountRef = useRef(0);

  // Get current loading state
  const loadingState = getLoadingState(loadingType, componentKey);
  const isLoading = loadingState?.state === LOADING_STATES.LOADING || 
                   loadingState?.state === LOADING_STATES.RETRYING;
  const isRetrying = loadingState?.state === LOADING_STATES.RETRYING;
  const hasError = loadingState?.state === LOADING_STATES.ERROR;
  const isSuccess = loadingState?.state === LOADING_STATES.SUCCESS;
  const isCancelled = loadingState?.state === LOADING_STATES.CANCELLED;

  /**
   * Start loading operation
   */
  const startLoading = useCallback((context = {}) => {
    // Cancel any existing operation
    if (currentRequestIdRef.current) {
      cancelOperation(operationType, currentRequestIdRef.current);
    }

    // Create new abort controller
    abortControllerRef.current = new AbortController();
    
    // Start operation and get request ID
    const requestId = startOperation(operationType);
    currentRequestIdRef.current = requestId;

    // Set loading state
    setLoadingState(loadingType, componentKey, LOADING_STATES.LOADING, requestId, {
      ...context,
      critical,
      timestamp: Date.now()
    });

    // Clear any previous errors
    clearError(componentKey);

    if (showToast && critical) {
      toast.loading('Processing critical operation...', {
        id: `loading-${componentKey}`,
        duration: Infinity
      });
    }

    return requestId;
  }, [operationType, loadingType, componentKey, critical, showToast, startOperation, cancelOperation, setLoadingState, clearError]);

  /**
   * Complete loading operation
   */
  const completeLoading = useCallback((success = true, data = null, context = {}) => {
    const requestId = currentRequestIdRef.current;
    
    if (!requestId) return;

    // Check if operation was cancelled
    if (isOperationCancelled(requestId)) {
      return;
    }

    // Complete operation
    completeOperation(operationType, requestId, success);

    // Set final state
    const finalState = success ? LOADING_STATES.SUCCESS : LOADING_STATES.ERROR;
    setLoadingState(loadingType, componentKey, finalState, null, {
      ...context,
      data,
      completedAt: Date.now()
    });

    // Reset retry count on success
    if (success) {
      retryCountRef.current = 0;
    }

    // Clean up
    currentRequestIdRef.current = null;
    if (abortControllerRef.current) {
      abortControllerRef.current = null;
    }

    // Show toast notifications
    if (showToast) {
      if (!success) {
        toast.error('Operation failed', {
          id: `error-${componentKey}`,
          duration: 5000
        });
      }
    }

    // Dismiss loading toast
    if (critical) {
      toast.dismiss(`loading-${componentKey}`);
    }
  }, [operationType, loadingType, componentKey, showToast, critical, completeOperation, isOperationCancelled, setLoadingState]);

  /**
   * Set loading error
   */
  const setLoadingError = useCallback((error, severity = ERROR_SEVERITY.MEDIUM, context = {}) => {
    const errorMessage = error?.message || error || 'An error occurred';
    
    // Set error in store
    setError(componentKey, {
      message: errorMessage,
      severity,
      timestamp: Date.now(),
      context
    });

    // Set loading state to error
    setLoadingState(loadingType, componentKey, LOADING_STATES.ERROR, null, {
      error: errorMessage,
      severity,
      context
    });

    // Show error toast
    if (showToast) {
      const toastId = `error-${componentKey}-${Date.now()}`;
      toast.error(errorMessage, {
        id: toastId,
        duration: severity === ERROR_SEVERITY.CRITICAL ? 10000 : 5000
      });
    }

    // Dismiss loading toast
    if (critical) {
      toast.dismiss(`loading-${componentKey}`);
    }
  }, [componentKey, loadingType, showToast, critical, setError, setLoadingState]);

  /**
   * Retry operation
   */
  const retryOperation = useCallback(async (operationFn, context = {}) => {
    if (retryCountRef.current >= maxRetries) {
      setLoadingError('Maximum retry attempts reached', ERROR_SEVERITY.HIGH);
      return;
    }

    retryCountRef.current++;
    incrementRetryAttempt(componentKey);

    // Set retrying state
    setLoadingState(loadingType, componentKey, LOADING_STATES.RETRYING, null, {
      ...context,
      retryCount: retryCountRef.current,
      maxRetries
    });

    // Wait before retrying
    await new Promise(resolve => setTimeout(resolve, retryDelay));

    // Execute operation again
    try {
      const result = await operationFn();
      completeLoading(true, result, context);
    } catch (error) {
      if (autoRetry && retryCountRef.current < maxRetries) {
        retryOperation(operationFn, context);
      } else {
        setLoadingError(error, ERROR_SEVERITY.MEDIUM, context);
      }
    }
  }, [maxRetries, retryDelay, autoRetry, componentKey, loadingType, incrementRetryAttempt, setLoadingState, completeLoading, setLoadingError]);

  /**
   * Execute operation with loading state management
   */
  const executeOperation = useCallback(async (operationFn, context = {}) => {
    const requestId = startLoading(context);

    try {
      // Check if operation was cancelled
      if (isOperationCancelled(requestId)) {
        throw new Error('Operation cancelled');
      }

      // Execute the operation
      const result = await operationFn(abortControllerRef.current?.signal);

      // Check again if operation was cancelled
      if (isOperationCancelled(requestId)) {
        throw new Error('Operation cancelled');
      }

      completeLoading(true, result, context);
      return result;

    } catch (error) {
      // Handle cancellation
      if (error.name === 'AbortError' || error.message === 'Operation cancelled') {
        setLoadingState(loadingType, componentKey, LOADING_STATES.CANCELLED, null, context);
        return;
      }

      // Handle retry logic
      if (autoRetry && retryCountRef.current < maxRetries) {
        retryOperation(operationFn, context);
      } else {
        setLoadingError(error, ERROR_SEVERITY.MEDIUM, context);
      }

      throw error;
    }
  }, [startLoading, completeLoading, setLoadingError, retryOperation, autoRetry, maxRetries, componentKey, loadingType, isOperationCancelled, setLoadingState]);

  /**
   * Cancel current operation
   */
  const cancelLoading = useCallback(() => {
    if (currentRequestIdRef.current) {
      cancelOperation(operationType, currentRequestIdRef.current);
      
      // Abort the request
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }

      // Set cancelled state
      setLoadingState(loadingType, componentKey, LOADING_STATES.CANCELLED, null);

      // Clean up
      currentRequestIdRef.current = null;
      abortControllerRef.current = null;

      // Dismiss loading toast
      if (critical) {
        toast.dismiss(`loading-${componentKey}`);
      }
    }
  }, [operationType, componentKey, loadingType, critical, cancelOperation, setLoadingState]);

  /**
   * Clear loading state
   */
  const clearLoading = useCallback(() => {
    setLoadingState(loadingType, componentKey, LOADING_STATES.IDLE, null);
    clearError(componentKey);
    retryCountRef.current = 0;
    resetRetryAttempts(componentKey);
  }, [loadingType, componentKey, setLoadingState, clearError, resetRetryAttempts]);

  return {
    // State
    isLoading,
    isRetrying,
    hasError,
    isSuccess,
    isCancelled,
    loadingState,
    retryCount: retryCountRef.current,
    maxRetries,

    // Actions
    startLoading,
    completeLoading,
    setLoadingError,
    retryOperation,
    executeOperation,
    cancelLoading,
    clearLoading,

    // Utilities
    canRetry: retryCountRef.current < maxRetries,
    abortController: abortControllerRef.current
  };
};

/**
 * Simplified loading hook for basic operations
 */
export const useSimpleLoading = (componentKey, options = {}) => {
  const loadingManager = useLoadingManager(componentKey, {
    ...options,
    autoRetry: false,
    showToast: false
  });

  return {
    isLoading: loadingManager.isLoading,
    hasError: loadingManager.hasError,
    isSuccess: loadingManager.isSuccess,
    execute: loadingManager.executeOperation,
    clear: loadingManager.clearLoading
  };
};

/**
 * Critical operation loading hook
 */
export const useCriticalLoading = (componentKey, options = {}) => {
  return useLoadingManager(componentKey, {
    ...options,
    critical: true,
    showToast: true,
    autoRetry: true,
    maxRetries: 2
  });
};

/**
 * Form submission loading hook
 */
export const useFormLoading = (componentKey, options = {}) => {
  const loadingManager = useLoadingManager(componentKey, {
    ...options,
    showToast: true,
    autoRetry: false
  });

  return {
    ...loadingManager,
    isSubmitting: loadingManager.isLoading,
    submit: loadingManager.executeOperation
  };
};

export default useLoadingManager; 