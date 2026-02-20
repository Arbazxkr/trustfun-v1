import { useState, useCallback } from 'react';
import { handleError, getErrorInfo, isRetryableError, getRetryDelay } from '../utils/errorHandler';
import toast from 'react-hot-toast';

/**
 * React hook for centralized error handling
 * @param {Object} options - Configuration options
 * @returns {Object} - Error handling utilities
 */
export const useErrorHandler = (options = {}) => {
  const [errors, setErrors] = useState({});
  const [isHandling, setIsHandling] = useState(false);

  // Default options
  const {
    autoClear = true,
    autoClearDelay = 5000,
    showToast = true,
    logToConsole = true,
    onError = null
  } = options;

  /**
   * Handle an error with consistent processing
   * @param {Error|string} error - The error to handle
   * @param {Object} context - Additional context
   * @param {string} key - Optional key for the error
   */
  const handleErrorWithContext = useCallback((error, context = {}, key = 'default') => {
    setIsHandling(true);
    
    try {
      // Get error information
      const errorInfo = getErrorInfo(error);
      
      // Log to console if enabled
      if (logToConsole) {
        console.error('Error handled by useErrorHandler:', {
          key,
          errorInfo,
          context,
          originalError: error
        });
      }
      
      // Store error in state
      setErrors(prev => ({
        ...prev,
        [key]: {
          ...errorInfo,
          context,
          timestamp: new Date().toISOString(),
          id: Date.now().toString()
        }
      }));
      
      // Show toast notification if enabled
      if (showToast) {
        const toastType = errorInfo.severity === 'critical' ? 'error' : 
                         errorInfo.severity === 'high' ? 'error' : 
                         errorInfo.severity === 'medium' ? 'error' : 'success';
        
        if (toastType === 'error') {
          toast.error(errorInfo.message, {
            duration: autoClearDelay,
          });
        } else {
          toast.success(errorInfo.message, {
            duration: autoClearDelay,
          });
        }
      }
      
      // Call custom error handler if provided
      if (onError && typeof onError === 'function') {
        onError(errorInfo, context, key);
      }
      
      // Auto-clear error if enabled
      if (autoClear && errorInfo.severity !== 'critical') {
        setTimeout(() => {
          clearError(key);
        }, autoClearDelay);
      }
      
    } catch (handlingError) {
      console.error('Error in error handler:', handlingError);
    } finally {
      setIsHandling(false);
    }
  }, [autoClear, autoClearDelay, showToast, logToConsole, onError]);

  /**
   * Clear a specific error
   * @param {string} key - The error key to clear
   */
  const clearError = useCallback((key = 'default') => {
    setErrors(prev => {
      const newErrors = { ...prev };
      delete newErrors[key];
      return newErrors;
    });
  }, []);

  /**
   * Clear all errors
   */
  const clearAllErrors = useCallback(() => {
    setErrors({});
  }, []);

  /**
   * Check if an error is retryable
   * @param {Error|string} error - The error to check
   * @returns {boolean} - Whether the error is retryable
   */
  const checkRetryable = useCallback((error) => {
    return isRetryableError(error);
  }, []);

  /**
   * Get retry delay for an error
   * @param {Error|string} error - The error to get retry delay for
   * @param {number} attempt - Current retry attempt
   * @returns {number} - Retry delay in milliseconds
   */
  const getRetryDelayForError = useCallback((error, attempt = 1) => {
    return getRetryDelay(error, attempt);
  }, []);

  /**
   * Retry an operation with exponential backoff
   * @param {Function} operation - The operation to retry
   * @param {Object} options - Retry options
   * @returns {Promise} - Promise that resolves with operation result
   */
  const retryOperation = useCallback(async (operation, options = {}) => {
    const {
      maxAttempts = 3,
      onRetry = null,
      onMaxAttemptsReached = null
    } = options;

    let lastError = null;
    
    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      try {
        const result = await operation();
        return result;
      } catch (error) {
        lastError = error;
        
        // Check if error is retryable
        if (!isRetryableError(error)) {
          throw error;
        }
        
        // Call retry callback if provided
        if (onRetry && typeof onRetry === 'function') {
          onRetry(error, attempt, maxAttempts);
        }
        
        // If this is the last attempt, throw the error
        if (attempt === maxAttempts) {
          if (onMaxAttemptsReached && typeof onMaxAttemptsReached === 'function') {
            onMaxAttemptsReached(error, maxAttempts);
          }
          throw error;
        }
        
        // Wait before retrying
        const delay = getRetryDelay(error, attempt);
        await new Promise(resolve => setTimeout(resolve, delay));
      }
    }
    
    throw lastError;
  }, []);

  /**
   * Handle async operations with automatic error handling
   * @param {Function} operation - The async operation to execute
   * @param {Object} options - Options for error handling
   * @returns {Promise} - Promise that resolves with operation result
   */
  const withErrorHandling = useCallback(async (operation, options = {}) => {
    const {
      context = {},
      key = 'default',
      retry = false,
      retryOptions = {}
    } = options;

    try {
      if (retry) {
        return await retryOperation(operation, retryOptions);
      } else {
        return await operation();
      }
    } catch (error) {
      handleErrorWithContext(error, context, key);
      throw error;
    }
  }, [handleErrorWithContext, retryOperation]);

  /**
   * Get current error for a specific key
   * @param {string} key - The error key
   * @returns {Object|null} - The error object or null
   */
  const getError = useCallback((key = 'default') => {
    return errors[key] || null;
  }, [errors]);

  /**
   * Check if there are any errors
   * @returns {boolean} - Whether there are any errors
   */
  const hasErrors = useCallback(() => {
    return Object.keys(errors).length > 0;
  }, [errors]);

  /**
   * Get all current errors
   * @returns {Object} - All current errors
   */
  const getAllErrors = useCallback(() => {
    return errors;
  }, [errors]);

  return {
    // Error handling functions
    handleError: handleErrorWithContext,
    withErrorHandling,
    retryOperation,
    
    // Error state management
    errors,
    getError,
    getAllErrors,
    hasErrors,
    clearError,
    clearAllErrors,
    
    // Utility functions
    checkRetryable,
    getRetryDelay: getRetryDelayForError,
    isHandling
  };
};

export default useErrorHandler; 