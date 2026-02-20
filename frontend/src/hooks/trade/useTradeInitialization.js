import { useState, useEffect } from 'react';
import toast from 'react-hot-toast';

export function useTradeInitialization() {
  const [isInitialized, setIsInitialized] = useState(false);
  const [hasError, setHasError] = useState(false);

  // Set initialized to true after a short delay for now
  useEffect(() => {
    console.log('🔄 Trade initialization starting...');
    const timer = setTimeout(() => {
      console.log('✅ Trade initialization complete');
      setIsInitialized(true);
    }, 1000);
    
    return () => clearTimeout(timer);
  }, []);

  // Global error boundary to catch initialization errors
  useEffect(() => {
    const handleGlobalError = (event) => {
      console.error('🚨 Global error caught in Trade component:', event.error);
      
      // Check if it's any initialization error (th, tg, etc.)
      if (event.error && event.error.message && 
          event.error.message.includes('Cannot access') && 
          event.error.message.includes('before initialization')) {
        
        console.log('🔄 Detected initialization error, preventing crash...');
        event.preventDefault();
        setHasError(true);
        
        // Retry initialization after a delay
        setTimeout(() => {
          console.log('🔄 Retrying initialization...');
          setHasError(false);
          setIsInitialized(false);
          window.location.reload();
        }, 2000);
      }
    };

    const handleUnhandledRejection = (event) => {
      console.error('🚨 Unhandled promise rejection:', event.reason);
      if (event.reason && event.reason.message && 
          event.reason.message.includes('Cannot access') && 
          event.reason.message.includes('before initialization')) {
        event.preventDefault();
        setHasError(true);
      }
    };

    window.addEventListener('error', handleGlobalError);
    window.addEventListener('unhandledrejection', handleUnhandledRejection);

    return () => {
      window.removeEventListener('error', handleGlobalError);
      window.removeEventListener('unhandledrejection', handleUnhandledRejection);
    };
  }, []);

  // Global error handler for low-level errors
  useEffect(() => {
    const handleError = (event) => {
      if (event.error && event.error.message) {
        const errorMessage = event.error.message.toLowerCase();
        if (errorMessage.includes('call') || errorMessage.includes('undefined') || errorMessage.includes('not an object') || errorMessage.includes('cannot access') || errorMessage.includes('before initialization')) {
          console.error('🚨 Low-level error caught:', event.error);
          toast.error('Initialization error. Please refresh the page.');
          event.preventDefault();
        }
      }
    };

    const handleUnhandledRejection = (event) => {
      if (event.reason && typeof event.reason === 'object') {
        const errorMessage = event.reason.message || event.reason.toString();
        if (errorMessage.toLowerCase().includes('call') || errorMessage.toLowerCase().includes('undefined') || errorMessage.includes('cannot access') || errorMessage.includes('before initialization')) {
          console.error('🚨 Unhandled promise rejection caught:', event.reason);
          toast.error('Processing error. Please try again.');
          event.preventDefault();
        }
      }
    };

    window.addEventListener('error', handleError);
    window.addEventListener('unhandledrejection', handleUnhandledRejection);

    return () => {
      window.removeEventListener('error', handleError);
      window.removeEventListener('unhandledrejection', handleUnhandledRejection);
    };
  }, []);

  return {
    isInitialized,
    setIsInitialized,
    hasError,
    setHasError
  };
}
