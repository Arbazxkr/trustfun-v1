import React, { useEffect, useState } from 'react';
import useStore from '../store/useStore';
import toast from 'react-hot-toast';

// Loading state types
const LOADING_STATES = {
  IDLE: 'idle',
  LOADING: 'loading',
  SUCCESS: 'success',  ERROR: 'error',
  RETRYING: 'retrying'
};

// Error severity levels
const ERROR_SEVERITY = {
  LOW: 'low',
  MEDIUM: 'medium',
  HIGH: 'high',
  CRITICAL: 'critical'
};

// Loading spinner component
const LoadingSpinner = ({ size = 'md', color = 'accent',text = 'Loading...' }) => {
  const sizeClasses = {
    sm: 'w-4 h-4',
    md: 'w-6 h-6',
    lg: 'w-8 h-8',
    xl: 'w-12 h-12'
  };

  const colorClasses = {
    accent: 'text-accent',
    primary: 'text-primary',
    white: 'text-white',  gray: 'text-gray-400'
  };

  return (
    <div className="flex items-center justify-center">
      <div className={`animate-spin rounded-full border-2 border-current border-t-transparent ${sizeClasses[size]} ${colorClasses[color]}`} />
    </div>
  );
};

// Global loading overlay
const GlobalLoadingOverlay = () => {
  const { isAnyLoading, globalLoading } = useStore();

  if (!isAnyLoading()) return null;

  // Find the most critical loading state
  const criticalLoading = Object.entries(globalLoading).find(
    ([key, loading]) => loading.state === LOADING_STATES.LOADING || loading.state === LOADING_STATES.RETRYING
  );

  if (!criticalLoading) return null;

  const [key, loading] = criticalLoading;
  const loadingTexts = {
    app: 'Initializing application...',
    wallet: 'Connecting wallet...',
    tokens: 'Loading tokens...',
    trades: 'Processing trade...', userData: 'Loading user data...',
    blockchain: 'Connecting to blockchain...'
  };

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-[9999999] flex items-center justify-center">
      <div className="bg-[#101112] border border-accent/20 rounded-2xl p-8 mx-4">
        <LoadingSpinner size="xl" />
      </div>
    </div>
  );
};

// Component loading wrapper
export const withLoadingState = (WrappedComponent, componentKey) => {
  return function LoadingWrapper(props) {
    const { getLoadingState, setComponentLoading, clearLoading, setError } = useStore();
    const loadingState = getLoadingState('component', componentKey);

    // Helper function to wrap async operations
    const withLoading = async (operation, context = {}) => {
      try {
        setComponentLoading(componentKey, LOADING_STATES.LOADING, context);
        const result = await operation();
        setComponentLoading(componentKey, LOADING_STATES.SUCCESS);
        return result;
      } catch (error) {
        setComponentLoading(componentKey, LOADING_STATES.ERROR);
        setError('components', 'error', ERROR_SEVERITY.MEDIUM, { component: componentKey });
        throw error;
      } finally {
        // Clear success/error states after a delay
        setTimeout(() => {
          clearLoading('component', componentKey);
        }, 2000);
      }
    };

    return (
      <WrappedComponent
        {...props}
        loadingState={loadingState}
        withLoading={withLoading}
      />
    );
  };
};

// Loading state hook
export const useLoadingState = (componentKey) => {
  const { getLoadingState, setComponentLoading, clearLoading, setError } = useStore();
  const loadingState = getLoadingState('component', componentKey);

  const withLoading = async (operation, context = {}) => {
    try {
      setComponentLoading(componentKey, LOADING_STATES.LOADING, context);
      const result = await operation();
      setComponentLoading(componentKey, LOADING_STATES.SUCCESS);
      return result;
    } catch (error) {
      setComponentLoading(componentKey, LOADING_STATES.ERROR);
      setError('components', 'error', ERROR_SEVERITY.MEDIUM, { component: componentKey });
      throw error;
    } finally {
      setTimeout(() => {
        clearLoading('component', componentKey);
      }, 200);
    }
  };

  return {
    loadingState,
    withLoading,
    isLoading: loadingState?.state === LOADING_STATES.LOADING,
    isRetrying: loadingState?.state === LOADING_STATES.RETRYING,
    hasError: loadingState?.state === LOADING_STATES.ERROR,
    isSuccess: loadingState?.state === LOADING_STATES.SUCCESS
  };
};

// Error boundary component
export const ErrorBoundary = ({ children, fallback }) => {
  const [hasError, setHasError] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    const handleError = (error) => {
      setHasError(true);
      setError(error);
    };

    window.addEventListener('error', handleError);
    window.addEventListener('unhandledrejection', (event) => handleError(event.reason));

    return () => {
      window.removeEventListener('error', handleError);
      window.removeEventListener('unhandledrejection', handleError);
    };
  }, []);

  if (hasError) {
    return fallback ? fallback(error) : (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <div className="text-center">
          <div className="text-red-500 text-6xl mb-4">🚨</div>
          <h1 className="text-2xl font-bold text-white mb-2">Something went wrong</h1>
          <p className="text-gray-400 mb-4">We're sorry, but something unexpected happened.</p>
          <button
            onClick={() => window.location.reload()}
            className="px-6 py-2 bg-accent text-black rounded-lg hover:bg-accent/80 transition-colors"
          >
            Reload Page
          </button>
        </div>
      </div>
    );
  }

  return children;
};

// Main loading state manager component
const LoadingStateManager = ({ children }) => {
  const { errors, clearError } = useStore();

  // Removed automatic toast notifications for errors
  // Users can still see errors in the error display components



  return (
    <>
      <GlobalLoadingOverlay />
      <ErrorBoundary>
        {children}
      </ErrorBoundary>
      
    </>
  );
};

export default LoadingStateManager;
export { LoadingSpinner, LOADING_STATES, ERROR_SEVERITY }; 