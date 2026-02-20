/**
 * Error Store - Domain-specific store for error management
 * Handles error states, retry logic, and error recovery
 */

import { create } from 'zustand';
import { ERROR_SEVERITY } from '../types';

const useErrorStore = create((set, get) => ({
  // === STATE ===
  
  // Error states with severity and context
  errors: {
    global: null,
    components: {},
    network: null,
    blockchain: null,
    user: null,
    wallet: null,
    tokens: null,
    trades: null
  },

  // Retry states
  retryStates: {
    attempts: {},
    maxAttempts: 3,
    backoffMultiplier: 1.5,
    retryDelays: {}
  },

  // Error history for debugging
  errorHistory: [],

  // Error analytics
  errorAnalytics: {
    totalErrors: 0,
    errorsByType: {},
    errorsBySeverity: {},
    lastErrorTime: null
  },

  // Timeout IDs for cleanup
  timeoutIds: {},

  // === ACTIONS ===
  
  // Set error with severity and context
  setError: (type, error, severity = ERROR_SEVERITY.MEDIUM, context = {}) => {
    const errorData = {
      message: error.message || error,
      severity,
      timestamp: Date.now(),
      context,
      id: Date.now().toString(),
      retryCount: 0
    };

    set((state) => {
      const newState = { ...state };
      
      // Update error state
      newState.errors[type] = errorData;
      
      // Add to error history
      newState.errorHistory = [errorData, ...(state.errorHistory || []).slice(0, 99)]; // Keep last 100 errors
      
      // Update analytics
      newState.errorAnalytics.totalErrors += 1;
      newState.errorAnalytics.lastErrorTime = Date.now();
      
      if (!newState.errorAnalytics.errorsByType[type]) {
        newState.errorAnalytics.errorsByType[type] = 0;
      }
      newState.errorAnalytics.errorsByType[type] += 1;
      
      if (!newState.errorAnalytics.errorsBySeverity[severity]) {
        newState.errorAnalytics.errorsBySeverity[severity] = 0;
      }
      newState.errorAnalytics.errorsBySeverity[severity] += 1;
      
      return newState;
    });

    // Auto-clear low severity errors after 5 seconds
    if (severity === ERROR_SEVERITY.LOW) {
      // Clear existing timeout if any
      const existingTimeout = get().timeoutIds[type];
      if (existingTimeout) {
        clearTimeout(existingTimeout);
      }
      
      const timeoutId = setTimeout(() => get().clearError(type), 5000);
      set((state) => ({
        timeoutIds: {
          ...state.timeoutIds,
          [type]: timeoutId
        }
      }));
    }

    // Auto-clear medium severity errors after 10 seconds
    if (severity === ERROR_SEVERITY.MEDIUM) {
      // Clear existing timeout if any
      const existingTimeout = get().timeoutIds[type];
      if (existingTimeout) {
        clearTimeout(existingTimeout);
      }
      
      const timeoutId = setTimeout(() => get().clearError(type), 10000);
      set((state) => ({
        timeoutIds: {
          ...state.timeoutIds,
          [type]: timeoutId
        }
      }));
    }

    console.error(`❌ Error [${type}]:`, errorData);
  },

  // Clear specific error
  clearError: (type) => {
    // Clear timeout for this error type
    const state = get();
    const timeoutId = state.timeoutIds[type];
    if (timeoutId) {
      clearTimeout(timeoutId);
    }
    
    set((state) => ({
      errors: {
        ...state.errors,
        [type]: null
      },
      timeoutIds: {
        ...state.timeoutIds,
        [type]: undefined
      }
    }));
  },

  // Clear all errors
  clearAllErrors: () => {
    // Clear all timeouts
    const state = get();
    Object.values(state.timeoutIds).forEach(timeoutId => {
      clearTimeout(timeoutId);
    });
    
    set({
      errors: {
        global: null,
        components: {},
        network: null,
        blockchain: null,
        user: null,
        wallet: null,
        tokens: null,
        trades: null
      },
      timeoutIds: {}
    });
  },

  // Clear errors by severity
  clearErrorsBySeverity: (severity) => {
    set((state) => {
      const newErrors = { ...state.errors };
      
      Object.keys(newErrors).forEach(key => {
        if (newErrors[key] && newErrors[key].severity === severity) {
          newErrors[key] = null;
        }
      });
      
      return { errors: newErrors };
    });
  },

  // === RETRY LOGIC ===
  
  // Track retry attempts
  incrementRetryAttempt: (key) => {
    set((state) => ({
      retryStates: {
        ...state.retryStates,
        attempts: {
          ...state.retryStates.attempts,
          [key]: (state.retryStates.attempts[key] || 0) + 1
        }
      }
    }));
  },

  // Reset retry attempts
  resetRetryAttempts: (key) => {
    set((state) => ({
      retryStates: {
        ...state.retryStates,
        attempts: {
          ...state.retryStates.attempts,
          [key]: 0
        }
      }
    }));
  },

  // Check if can retry
  canRetry: (key) => {
    const state = get();
    return state.retryStates.attempts[key] < state.retryStates.maxAttempts;
  },

  // Get retry delay with exponential backoff
  getRetryDelay: (key) => {
    const state = get();
    const attempts = state.retryStates.attempts[key] || 0;
    const baseDelay = 1000; // 1 second
    const delay = baseDelay * Math.pow(state.retryStates.backoffMultiplier, attempts);
    return Math.min(delay, 30000); // Max 30 seconds
  },

  // Set retry delay for specific operation
  setRetryDelay: (key, delay) => {
    set((state) => ({
      retryStates: {
        ...state.retryStates,
        retryDelays: {
          ...state.retryStates.retryDelays,
          [key]: delay
        }
      }
    }));
  },

  // Retry operation with exponential backoff
  retryOperation: async (key, operation, context = {}) => {
    const state = get();
    
    if (!state.canRetry(key)) {
      throw new Error(`Max retry attempts (${state.retryStates.maxAttempts}) exceeded for ${key}`);
    }

    // Increment retry attempt
    state.incrementRetryAttempt(key);
    
    // Get delay with exponential backoff
    const delay = state.getRetryDelay(key);
    
    // Wait before retrying
    await new Promise(resolve => setTimeout(resolve, delay));
    
    try {
      const result = await operation();
      
      // Reset retry attempts on success
      state.resetRetryAttempts(key);
      
      return result;
    } catch (error) {
      // Update error with retry context
      const currentError = state.errors[key];
      if (currentError) {
        state.setError(key, error, currentError.severity, {
          ...currentError.context,
          retryAttempt: state.retryStates.attempts[key],
          maxRetries: state.retryStates.maxAttempts
        });
      }
      
      throw error;
    }
  },

  // === ERROR RECOVERY ===
  
  // Attempt to recover from error
  attemptRecovery: async (type, recoveryOperation) => {
    const state = get();
    const error = state.errors[type];
    
    if (!error) {
      return true; // No error to recover from
    }

    try {
      await recoveryOperation();
      state.clearError(type);
      return true;
    } catch (recoveryError) {
      console.error(`❌ Recovery failed for ${type}:`, recoveryError);
      return false;
    }
  },

  // Auto-recovery for common errors
  autoRecover: async () => {
    const state = get();
    const recoveryResults = {};

    // Network error recovery
    if (state.errors.network) {
      recoveryResults.network = await state.attemptRecovery('network', async () => {
        // Try to reconnect or refresh
        await new Promise(resolve => setTimeout(resolve, 2000));
      });
    }

    // Wallet error recovery
    if (state.errors.wallet) {
      recoveryResults.wallet = await state.attemptRecovery('wallet', async () => {
        // Try to reconnect wallet
        await new Promise(resolve => setTimeout(resolve, 1000));
      });
    }

    return recoveryResults;
  },

  // === COMPUTED SELECTORS ===
  
  // Check if there are any errors
  hasErrors: () => {
    const state = get();
    return Object.values(state.errors).some(error => error !== null);
  },

  // Get errors by severity
  getErrorsBySeverity: (severity) => {
    const state = get();
    return Object.entries(state.errors)
      .filter(([_, error]) => error && error.severity === severity)
      .map(([type, error]) => ({ type, ...error }));
  },

  // Get critical errors
  getCriticalErrors: () => {
    return get().getErrorsBySeverity(ERROR_SEVERITY.CRITICAL);
  },

  // Get high severity errors
  getHighSeverityErrors: () => {
    return get().getErrorsBySeverity(ERROR_SEVERITY.HIGH);
  },

  // Get error count by type
  getErrorCount: (type) => {
    const state = get();
    return state.errorAnalytics.errorsByType[type] || 0;
  },

  // Get total error count
  getTotalErrorCount: () => {
    return get().errorAnalytics.totalErrors;
  },

  // Get error rate (errors per minute)
  getErrorRate: () => {
    const state = get();
    const now = Date.now();
    const oneMinuteAgo = now - 60000;
    
    const recentErrors = state.errorHistory.filter(
      error => error.timestamp > oneMinuteAgo
    );
    
    return recentErrors.length;
  },

  // Get error summary
  getErrorSummary: () => {
    const state = get();
    return {
      total: state.errorAnalytics.totalErrors,
      byType: state.errorAnalytics.errorsByType,
      bySeverity: state.errorAnalytics.errorsBySeverity,
      currentErrors: Object.entries(state.errors)
        .filter(([_, error]) => error !== null)
        .map(([type, error]) => ({ type, ...error })),
      retryStats: state.retryStates.attempts
    };
  },

  // Check if specific error type exists
  hasError: (type) => {
    return get().errors[type] !== null;
  },

  // Get error message for specific type
  getErrorMessage: (type) => {
    const error = get().errors[type];
    return error ? error.message : null;
  },

  // Get error severity for specific type
  getErrorSeverity: (type) => {
    const error = get().errors[type];
    return error ? error.severity : null;
  },

  // === ERROR ANALYTICS ===
  
  // Get error trends
  getErrorTrends: (timeWindow = 60000) => { // Default 1 minute
    const state = get();
    const now = Date.now();
    const windowStart = now - timeWindow;
    
    const errorsInWindow = state.errorHistory.filter(
      error => error.timestamp > windowStart
    );
    
    return {
      count: errorsInWindow.length,
      byType: errorsInWindow.reduce((acc, error) => {
        const type = error.context?.type || 'unknown';
        acc[type] = (acc[type] || 0) + 1;
        return acc;
      }, {}),
      bySeverity: errorsInWindow.reduce((acc, error) => {
        acc[error.severity] = (acc[error.severity] || 0) + 1;
        return acc;
      }, {})
    };
  },

  // Clear error history
  clearErrorHistory: () => {
    set({ errorHistory: [] });
  },

  // Reset error analytics
  resetErrorAnalytics: () => {
    set({
      errorAnalytics: {
        totalErrors: 0,
        errorsByType: {},
        errorsBySeverity: {},
        lastErrorTime: null
      }
    });
  }
}));

export default useErrorStore; 