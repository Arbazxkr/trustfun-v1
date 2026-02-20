import { useState, useEffect, useCallback, useRef } from 'react';
import realTimePriceSyncService from '../services/real-time-price-sync.js';

/**
 * React hook for real-time price synchronization
 * Provides synchronized prices with automatic validation and correction
 */
export function useRealTimePriceSync() {
  const [isInitialized, setIsInitialized] = useState(false);
  const [isSynchronized, setIsSynchronized] = useState(true);
  const [syncStats, setSyncStats] = useState({});
  const [lastError, setLastError] = useState(null);
  const [lastCorrection, setLastCorrection] = useState(null);
  const abortControllerRef = useRef(null);

  // Initialize service on mount
  useEffect(() => {
    const initializeService = async () => {
      try {
        await realTimePriceSyncService.initialize();
        setIsInitialized(true);
      } catch (error) {
        console.error('Failed to initialize price sync service:', error);
        setLastError(error.message);
      }
    };

    initializeService();

    // Cleanup on unmount
    return () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
      realTimePriceSyncService.cleanup();
    };
  }, []);

  // Listen to service events
  useEffect(() => {
    if (!isInitialized) return;

    const handlePriceSynced = (data) => {
      setIsSynchronized(true);
      setLastError(null);
      setSyncStats(realTimePriceSyncService.getSyncStats());
    };

    const handlePriceInconsistent = (data) => {
      setIsSynchronized(false);
      setLastError(`Price inconsistency detected: ${data.difference}`);
      setSyncStats(realTimePriceSyncService.getSyncStats());
    };

    const handlePricesCorrected = (data) => {
      setLastCorrection({
        timestamp: data.timestamp,
        corrections: data.corrections
      });
      setSyncStats(realTimePriceSyncService.getSyncStats());
    };

    const handleSyncError = (error) => {
      setLastError(error.message);
      setSyncStats(realTimePriceSyncService.getSyncStats());
    };

    const handleValidationError = (error) => {
      setLastError(`Validation error: ${error.message}`);
      setSyncStats(realTimePriceSyncService.getSyncStats());
    };

    // Add event listeners
    realTimePriceSyncService.on('priceSynced', handlePriceSynced);
    realTimePriceSyncService.on('priceInconsistent', handlePriceInconsistent);
    realTimePriceSyncService.on('pricesCorrected', handlePricesCorrected);
    realTimePriceSyncService.on('syncError', handleSyncError);
    realTimePriceSyncService.on('validationError', handleValidationError);

    // Initial stats
    setSyncStats(realTimePriceSyncService.getSyncStats());

    // Cleanup event listeners
    return () => {
      realTimePriceSyncService.off('priceSynced', handlePriceSynced);
      realTimePriceSyncService.off('priceInconsistent', handlePriceInconsistent);
      realTimePriceSyncService.off('pricesCorrected', handlePricesCorrected);
      realTimePriceSyncService.off('syncError', handleSyncError);
      realTimePriceSyncService.off('validationError', handleValidationError);
    };
  }, [isInitialized]);

  // Get synchronized price
  const getSynchronizedPrice = useCallback((solInvested = 0) => {
    if (!isInitialized) {
      return null;
    }
    return realTimePriceSyncService.getSynchronizedPrice(solInvested);
  }, [isInitialized]);

  // Get synchronized tokens for SOL
  const getSynchronizedTokensForSol = useCallback((solAmount, currentSolInvested = 0) => {
    if (!isInitialized) {
      return null;
    }
    return realTimePriceSyncService.getSynchronizedTokensForSol(solAmount, currentSolInvested);
  }, [isInitialized]);

  // Get synchronized SOL for tokens
  const getSynchronizedSolForTokens = useCallback((tokenAmount, currentSolInvested = 0) => {
    if (!isInitialized) {
      return null;
    }
    return realTimePriceSyncService.getSynchronizedSolForTokens(tokenAmount, currentSolInvested);
  }, [isInitialized]);

  // Force synchronization
  const forceSync = useCallback(async () => {
    if (!isInitialized) {
      throw new Error('Service not initialized');
    }

    try {
      await realTimePriceSyncService.forceSync();
    } catch (error) {
      setLastError(error.message);
      throw error;
    }
  }, [isInitialized]);

  // Validate price consistency
  const validateConsistency = useCallback(async () => {
    if (!isInitialized) {
      throw new Error('Service not initialized');
    }

    try {
      return await realTimePriceSyncService.validatePriceConsistency();
    } catch (error) {
      setLastError(error.message);
      throw error;
    }
  }, [isInitialized]);

  // Get current state
  const getCurrentState = useCallback(() => {
    if (!isInitialized) {
      return null;
    }
    return realTimePriceSyncService.getCurrentState();
  }, [isInitialized]);

  // Update configuration
  const updateConfig = useCallback((newConfig) => {
    if (!isInitialized) {
      throw new Error('Service not initialized');
    }
    realTimePriceSyncService.updateConfig(newConfig);
  }, [isInitialized]);

  // Clear cache
  const clearCache = useCallback(() => {
    if (!isInitialized) {
      throw new Error('Service not initialized');
    }
    realTimePriceSyncService.clearCache();
  }, [isInitialized]);

  return {
    // State
    isInitialized,
    isSynchronized,
    syncStats,
    lastError,
    lastCorrection,
    
    // Methods
    getSynchronizedPrice,
    getSynchronizedTokensForSol,
    getSynchronizedSolForTokens,
    forceSync,
    validateConsistency,
    getCurrentState,
    updateConfig,
    clearCache
  };
}

/**
 * Hook for price display with automatic synchronization
 */
export function useSynchronizedPriceDisplay(solInvested = 0) {
  const [price, setPrice] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  
  const {
    isInitialized,
    isSynchronized,
    getSynchronizedPrice,
    lastError
  } = useRealTimePriceSync();

  // Update price when solInvested changes or service syncs
  useEffect(() => {
    if (!isInitialized) {
      setIsLoading(true);
      return;
    }

    try {
      const synchronizedPrice = getSynchronizedPrice(solInvested);
      
      if (synchronizedPrice !== null) {
        setPrice(synchronizedPrice);
        setError(null);
      } else {
        setError('Price not available');
      }
      
      setIsLoading(false);
    } catch (err) {
      setError(err.message);
      setIsLoading(false);
    }
  }, [isInitialized, solInvested, getSynchronizedPrice]);

  // Update error state when service reports errors
  useEffect(() => {
    if (lastError) {
      setError(lastError);
    }
  }, [lastError]);

  return {
    price,
    isLoading,
    error,
    isSynchronized,
    isInitialized
  };
}

/**
 * Hook for token calculation with automatic synchronization
 */
export function useSynchronizedTokenCalculation() {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  
  const {
    isInitialized,
    isSynchronized,
    getSynchronizedTokensForSol,
    getSynchronizedSolForTokens,
    lastError
  } = useRealTimePriceSync();

  // Calculate tokens for SOL
  const calculateTokensForSol = useCallback(async (solAmount, currentSolInvested = 0) => {
    if (!isInitialized) {
      throw new Error('Service not initialized');
    }

    setIsLoading(true);
    setError(null);

    try {
      const result = getSynchronizedTokensForSol(solAmount, currentSolInvested);
      
      if (result === null) {
        throw new Error('Token calculation not available');
      }
      
      return result;
    } catch (err) {
      setError(err.message);
      throw err;
    } finally {
      setIsLoading(false);
    }
  }, [isInitialized, getSynchronizedTokensForSol]);

  // Calculate SOL for tokens
  const calculateSolForTokens = useCallback(async (tokenAmount, currentSolInvested = 0) => {
    if (!isInitialized) {
      throw new Error('Service not initialized');
    }

    setIsLoading(true);
    setError(null);

    try {
      const result = getSynchronizedSolForTokens(tokenAmount, currentSolInvested);
      
      if (result === null) {
        throw new Error('SOL calculation not available');
      }
      
      return result;
    } catch (err) {
      setError(err.message);
      throw err;
    } finally {
      setIsLoading(false);
    }
  }, [isInitialized, getSynchronizedSolForTokens]);

  // Update error state when service reports errors
  useEffect(() => {
    if (lastError) {
      setError(lastError);
    }
  }, [lastError]);

  return {
    calculateTokensForSol,
    calculateSolForTokens,
    isLoading,
    error,
    isSynchronized,
    isInitialized
  };
}

/**
 * Hook for price monitoring and alerts
 */
export function usePriceMonitoring() {
  const [alerts, setAlerts] = useState([]);
  const [isMonitoring, setIsMonitoring] = useState(false);
  
  const {
    isInitialized,
    isSynchronized,
    syncStats,
    lastError,
    lastCorrection,
    validateConsistency
  } = useRealTimePriceSync();

  // Monitor price consistency
  useEffect(() => {
    if (!isInitialized) return;

    const monitorInterval = setInterval(async () => {
      try {
        const validation = await validateConsistency();
        
        if (!validation.isConsistent) {
          const alert = {
            id: Date.now(),
            type: 'inconsistency',
            message: `Price inconsistency detected: ${validation.reason}`,
            timestamp: Date.now(),
            details: validation
          };
          
          setAlerts(prev => [alert, ...(prev || []).slice(0, 9)]); // Keep last 10 alerts
        }
      } catch (error) {
        const alert = {
          id: Date.now(),
          type: 'error',
          message: `Monitoring error: ${error.message}`,
          timestamp: Date.now(),
          details: error
        };
        
        setAlerts(prev => [alert, ...(prev || []).slice(0, 9)]);
      }
    }, 10000); // Check every 10 seconds

    setIsMonitoring(true);

    return () => {
      clearInterval(monitorInterval);
      setIsMonitoring(false);
    };
  }, [isInitialized, validateConsistency]);

  // Add alerts for corrections
  useEffect(() => {
    if (lastCorrection) {
      const alert = {
        id: Date.now(),
        type: 'correction',
        message: `Auto-corrected ${lastCorrection.corrections.length} price inconsistencies`,
        timestamp: lastCorrection.timestamp,
        details: lastCorrection
      };
      
      setAlerts(prev => [alert, ...(prev || []).slice(0, 9)]);
    }
  }, [lastCorrection]);

  // Add alerts for errors
  useEffect(() => {
    if (lastError) {
      const alert = {
        id: Date.now(),
        type: 'error',
        message: `Sync error: ${lastError}`,
        timestamp: Date.now(),
        details: { error: lastError }
      };
      
      setAlerts(prev => [alert, ...(prev || []).slice(0, 9)]);
    }
  }, [lastError]);

  // Clear alerts
  const clearAlerts = useCallback(() => {
    setAlerts([]);
  }, []);

  // Dismiss specific alert
  const dismissAlert = useCallback((alertId) => {
    setAlerts(prev => prev.filter(alert => alert.id !== alertId));
  }, []);

  return {
    alerts,
    isMonitoring,
    isSynchronized,
    syncStats,
    clearAlerts,
    dismissAlert
  };
} 