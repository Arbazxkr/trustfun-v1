import React, { useEffect } from 'react';
import LoadingSpinner from './LoadingSpinner';
import useLoadingStore from '../store/stores/loadingStore';

const LoadingSpinnerWithTimeout = () => {
  const { clearAllLoading } = useLoadingStore();

  useEffect(() => {
    // Auto-clear loading state after 2 bounces (about 1.5 seconds) to prevent infinite loading
    const timeout = setTimeout(() => {
      console.log('🔄 Auto-clearing loading state after 2 bounces');
      clearAllLoading();
    }, 1500); // 1.5 seconds (2 bounces)

    return () => clearTimeout(timeout);
  }, [clearAllLoading]);

  return <LoadingSpinner />;
};

export default LoadingSpinnerWithTimeout; 