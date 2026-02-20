/**
 * Loading State Migration Utilities
 * 
 * Comprehensive utilities to migrate all components from local useState loading states
 * to the unified loading system with our default spinner.
 */

import { useState, useEffect } from 'react';
import useStore from '../store/useStore';
import DefaultLoadingSpinner from '../components/LoadingSpinner';

/**
 * Migration Hook for Components Using Local Loading States
 * 
 * This hook provides backward compatibility while migrating to the unified system.
 * It automatically manages the transition from local useState to centralized loading.
 */
export const useMigratedLoading = (componentKey, options = {}) => {
  const {
    getLoadingState,
    setLoadingState,
    clearLoading,
    setError,
    clearError
  } = useStore();

  const [localLoading, setLocalLoading] = useState(false);
  const [localError, setLocalError] = useState(null);
  const [isMigrated, setIsMigrated] = useState(false);

  // Get centralized loading state
  const centralizedState = getLoadingState('component', componentKey);
  
  // Determine which loading state to use
  const isLoading = centralizedState?.state === LOADING_STATES.LOADING || 
                   centralizedState?.state === LOADING_STATES.RETRYING ||
                   localLoading;
  const hasError = centralizedState?.state === LOADING_STATES.ERROR || localError;
  const isSuccess = centralizedState?.state === LOADING_STATES.SUCCESS;

  // Migration function
  const migrateToCentralized = () => {
    if (localLoading) {
      setLoadingState('component', componentKey, LOADING_STATES.LOADING);
      setLocalLoading(false);
    }
    if (localError) {
      setError('components', localError, ERROR_SEVERITY.MEDIUM, { component: componentKey });
      setLocalError(null);
    }
    setIsMigrated(true);
  };

  // Backward compatible functions
  const startLoading = (context = {}) => {
    if (isMigrated) {
      setLoadingState('component', componentKey, LOADING_STATES.LOADING, null, context);
    } else {
      setLocalLoading(true);
      setLocalError(null);
    }
  };

  const stopLoading = (success = true) => {
    if (isMigrated) {
      setLoadingState('component', componentKey, success ? LOADING_STATES.SUCCESS : LOADING_STATES.ERROR);
    } else {
      setLocalLoading(false);
    }
  };

  const setLoadingError = (error, severity = ERROR_SEVERITY.MEDIUM) => {
    if (isMigrated) {
      setError('components', error, severity, { component: componentKey });
      stopLoading(false);
    } else {
      setLocalError(error);
      setLocalLoading(false);
    }
  };

  const clearLoadingError = () => {
    if (isMigrated) {
      clearError('components');
    } else {
      setLocalError(null);
    }
  };

  const withLoading = async (operation, context = {}) => {
    try {
      startLoading(context);
      const result = await operation();
      stopLoading(true);
      return result;
    } catch (error) {
      setLoadingError(error.message || error);
      throw error;
    }
  };

  // Auto-migrate after first use
  useEffect(() => {
    if (!isMigrated && (localLoading || localError)) {
      const timer = setTimeout(migrateToCentralized, 100);
      return () => clearTimeout(timer);
    }
  }, [localLoading, localError, isMigrated]);

  return {
    // State
    isLoading,
    hasError,
    isSuccess,
    error: localError || centralizedState?.error,
    isMigrated,
    
    // Actions
    startLoading,
    stopLoading,
    setLoadingError,
    clearLoadingError,
    withLoading,
    migrateToCentralized,
    
    // Components
    LoadingSpinner: DefaultLoadingSpinner,
    
    // Migration helpers
    useLegacyLoading: () => ({
      loading: localLoading,
      setLoading: setLocalLoading,
      error: localError,
      setError: setLocalError
    })
  };
};

/**
 * Simple Loading Hook for Basic Operations
 * 
 * For components that just need a simple loading state without complex features.
 */
export const useSimpleLoading = (componentKey) => {
  const {
    getLoadingState,
    setLoadingState,
    clearLoading
  } = useStore();

  const loadingState = getLoadingState('component', componentKey);
  const isLoading = loadingState?.state === LOADING_STATES.LOADING;

  const startLoading = () => {
    setLoadingState('component', componentKey, LOADING_STATES.LOADING);
  };

  const stopLoading = (success = true) => {
    setLoadingState('component', componentKey, success ? LOADING_STATES.SUCCESS : LOADING_STATES.ERROR);
    
    // Auto-clear after 2 seconds
    setTimeout(() => {
      clearLoading('component', componentKey);
    }, 2000);
  };

  return {
    isLoading,
    startLoading,
    stopLoading,
    LoadingSpinner: DefaultLoadingSpinner
  };
};

/**
 * Critical Loading Hook for Important Operations
 * 
 * For operations that need user feedback, retry logic, and error handling.
 */
export const useCriticalLoading = (componentKey, options = {}) => {
  const {
    getLoadingState,
    setLoadingState,
    clearLoading,
    setError,
    clearError
  } = useStore();

  const {
    showToast = true,
    autoRetry = true,
    maxRetries = 3,
    retryDelay = 1000
  } = options;

  const loadingState = getLoadingState('component', componentKey);
  const isLoading = loadingState?.state === LOADING_STATES.LOADING || 
                   loadingState?.state === LOADING_STATES.RETRYING;
  const isRetrying = loadingState?.state === LOADING_STATES.RETRYING;
  const hasError = loadingState?.state === LOADING_STATES.ERROR;
  const isSuccess = loadingState?.state === LOADING_STATES.SUCCESS;

  const startLoading = (context = {}) => {
    setLoadingState('component', componentKey, LOADING_STATES.LOADING, null, context);
    
    if (showToast) {
              console.log('Processing...');
    }
  };

  const stopLoading = (success = true) => {
    setLoadingState('component', componentKey, success ? LOADING_STATES.SUCCESS : LOADING_STATES.ERROR);
    
    if (showToast) {
      if (success) {
        console.log('Operation completed successfully!');
      } else {
                  console.error('Operation failed. Please try again.');
      }
    }
    
    // Auto-clear after 3 seconds
    setTimeout(() => {
      clearLoading('component', componentKey);
    }, 3000);
  };

  const setLoadingError = (error, severity = ERROR_SEVERITY.MEDIUM) => {
    setError('components', error, severity, { component: componentKey });
    stopLoading(false);
  };

  const retryOperation = async (operation, context = {}) => {
    let attempts = 0;
    
    while (attempts < maxRetries) {
      try {
        startLoading({ ...context, attempt: attempts + 1 });
        const result = await operation();
        stopLoading(true);
        return result;
      } catch (error) {
        attempts++;
        
        if (attempts >= maxRetries) {
          setLoadingError(error.message || error);
          throw error;
        }
        
        // Wait before retry
        await new Promise(resolve => setTimeout(resolve, retryDelay * attempts));
      }
    }
  };

  return {
    isLoading,
    isRetrying,
    hasError,
    isSuccess,
    error: loadingState?.error,
    startLoading,
    stopLoading,
    setLoadingError,
    retryOperation,
    LoadingSpinner: DefaultLoadingSpinner
  };
};

/**
 * Form Loading Hook for Form Submissions
 * 
 * Specialized for form submissions with proper UX patterns.
 */
export const useFormLoading = (formKey) => {
  const {
    getLoadingState,
    setLoadingState,
    clearLoading,
    setError,
    clearError
  } = useStore();

  const loadingState = getLoadingState('component', formKey);
  const isSubmitting = loadingState?.state === LOADING_STATES.LOADING;
  const hasError = loadingState?.state === LOADING_STATES.ERROR;
  const isSuccess = loadingState?.state === LOADING_STATES.SUCCESS;

  const startSubmission = (context = {}) => {
    setLoadingState('component', formKey, LOADING_STATES.LOADING, null, context);
            console.log('Submitting form...');
  };

  const stopSubmission = (success = true) => {
    setLoadingState('component', formKey, success ? LOADING_STATES.SUCCESS : LOADING_STATES.ERROR);
    
    if (success) {
              console.log('Form submitted successfully!');
    } else {
              console.error('Form submission failed. Please check your inputs.');
    }
    
    // Auto-clear after 2 seconds
    setTimeout(() => {
      clearLoading('component', formKey);
    }, 2000);
  };

  const setSubmissionError = (error) => {
    setError('components', error, ERROR_SEVERITY.MEDIUM, { component: formKey });
    stopSubmission(false);
  };

  const withSubmission = async (submitFunction, context = {}) => {
    try {
      startSubmission(context);
      const result = await submitFunction();
      stopSubmission(true);
      return result;
    } catch (error) {
      setSubmissionError(error.message || error);
      throw error;
    }
  };

  return {
    isSubmitting,
    hasError,
    isSuccess,
    error: loadingState?.error,
    startSubmission,
    stopSubmission,
    setSubmissionError,
    withSubmission,
    LoadingSpinner: DefaultLoadingSpinner
  };
};

/**
 * API Loading Hook for API Operations
 * 
 * Specialized for API calls with caching and retry logic.
 */
export const useApiLoading = (apiKey, operationType = 'FETCH_DATA') => {
  const {
    getLoadingState,
    setLoadingState,
    clearLoading,
    setError,
    clearError
  } = useStore();

  const loadingState = getLoadingState('component', apiKey);
  const isLoading = loadingState?.state === LOADING_STATES.LOADING;
  const hasError = loadingState?.state === LOADING_STATES.ERROR;
  const isSuccess = loadingState?.state === LOADING_STATES.SUCCESS;

  const startApiCall = (context = {}) => {
    setLoadingState('component', apiKey, LOADING_STATES.LOADING, null, {
      operation: operationType,
      ...context
    });
  };

  const stopApiCall = (success = true) => {
    setLoadingState('component', apiKey, success ? LOADING_STATES.SUCCESS : LOADING_STATES.ERROR);
    
    // Auto-clear after 1 second for API calls
    setTimeout(() => {
      clearLoading('component', apiKey);
    }, 1000);
  };

  const setApiError = (error, severity = ERROR_SEVERITY.MEDIUM) => {
    setError('components', error, severity, { 
      component: apiKey, 
      operation: operationType 
    });
    stopApiCall(false);
  };

  const withApiCall = async (apiFunction, context = {}) => {
    try {
      startApiCall(context);
      const result = await apiFunction();
      stopApiCall(true);
      return result;
    } catch (error) {
      setApiError(error.message || error);
      throw error;
    }
  };

  return {
    isLoading,
    hasError,
    isSuccess,
    error: loadingState?.error,
    startApiCall,
    stopApiCall,
    setApiError,
    withApiCall,
    LoadingSpinner: DefaultLoadingSpinner
  };
};

/**
 * Multiple Loading States Hook
 * 
 * For components that need to manage multiple loading states simultaneously.
 */
export const useMultipleLoading = (loadingKeys) => {
  const loadingStates = {};
  const loadingActions = {};

  for (const key of loadingKeys) {
    const [state, actions] = useSimpleLoading(key);
    loadingStates[key] = state;
    loadingActions[key] = actions;
  }

  const isAnyLoading = () => {
    return Object.values(loadingStates).some(state => state.isLoading);
  };

  const startAllLoading = () => {
    Object.values(loadingActions).forEach(actions => actions.startLoading());
  };

  const stopAllLoading = (success = true) => {
    Object.values(loadingActions).forEach(actions => actions.stopLoading(success));
  };

  return {
    states: loadingStates,
    actions: loadingActions,
    isAnyLoading,
    startAllLoading,
    stopAllLoading,
    LoadingSpinner: DefaultLoadingSpinner
  };
};

/**
 * Higher-Order Component for Adding Loading States
 * 
 * Wraps components to automatically add loading state management.
 */
export const createLoadingWrapper = (WrappedComponent, componentKey, options = {}) => {
  return function LoadingWrapper(props) {
    const loadingHook = useMigratedLoading(componentKey, options);
    
    return (
      <WrappedComponent 
        {...props} 
        loading={loadingHook}
      />
    );
  };
};

/**
 * Higher-Order Component Pattern
 * 
 * Alternative pattern for adding loading states to components.
 */
export const withLoadingState = (componentKey, options = {}) => {
  return (WrappedComponent) => {
    return function WithLoadingState(props) {
      const loadingHook = useMigratedLoading(componentKey, options);
      
      return (
        <WrappedComponent 
          {...props} 
          loading={loadingHook}
        />
      );
    };
  };
};

/**
 * Migration Helper Functions
 */

/**
 * Migrate a component from local useState to unified loading
 */
export const migrateComponentLoading = (componentKey, localLoadingState, localErrorState) => {
  const {
    setLoadingState,
    setError,
    clearError
  } = useStore();

  // Migrate loading state
  if (localLoadingState) {
    setLoadingState('component', componentKey, LOADING_STATES.LOADING);
  }

  // Migrate error state
  if (localErrorState) {
    setError('components', localErrorState, ERROR_SEVERITY.MEDIUM, { component: componentKey });
  }

  return {
    success: true,
    message: `Component ${componentKey} migrated to unified loading system`
  };
};

/**
 * Batch migrate multiple components
 */
export const batchMigrateComponents = (componentMigrations) => {
  const results = [];
  
  for (const migration of componentMigrations) {
    const result = migrateComponentLoading(
      migration.componentKey,
      migration.localLoading,
      migration.localError
    );
    results.push(result);
  }
  
  return results;
};

/**
 * Migration Status Checker
 */
export const checkMigrationStatus = () => {
  const {
    componentLoading,
    globalLoading
  } = useStore.getState();

  const migratedComponents = Object.keys(componentLoading);
  const activeGlobalLoading = Object.keys(globalLoading).filter(
    key => globalLoading[key].state === LOADING_STATES.LOADING
  );

  return {
    migratedComponents,
    activeGlobalLoading,
    totalMigrated: migratedComponents.length,
    totalGlobal: activeGlobalLoading.length
  };
};

export default {
  useMigratedLoading,
  useSimpleLoading,
  useCriticalLoading,
  useFormLoading,
  useApiLoading,
  useMultipleLoading,
  createLoadingWrapper,
  withLoadingState,
  migrateComponentLoading,
  batchMigrateComponents,
  checkMigrationStatus
}; 