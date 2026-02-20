import { useState, useCallback, useRef } from 'react';
import priceCalculationService from '../services/priceCalculationService.js';

/**
 * React hook for unified price calculations
 * Provides synchronized frontend/backend calculations with caching
 */
export function usePriceCalculation() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const abortControllerRef = useRef(null);

  // Clear error after 5 seconds
  const clearError = useCallback(() => {
    setTimeout(() => setError(null), 5000);
  }, []);

  // Calculate current token price
  const calculatePrice = useCallback(async (solInvested = 0, preferBackend = true) => {
    try {
      setLoading(true);
      setError(null);
      
      // Cancel previous request if still pending
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
      
      abortControllerRef.current = new AbortController();
      
      const price = await priceCalculationService.calculatePrice(solInvested, preferBackend);
      return price;
    } catch (err) {
      if (err.name === 'AbortError') {
        return null; // Request was cancelled
      }
      
      console.error('[usePriceCalculation] Price calculation error:', err);
      setError(err.message);
      clearError();
      throw err;
    } finally {
      setLoading(false);
      abortControllerRef.current = null;
    }
  }, [clearError]);

  // Calculate tokens received for SOL amount
  const calculateTokensForSol = useCallback(async (solAmount, currentSolInvested = 0, preferBackend = true) => {
    try {
      setLoading(true);
      setError(null);
      
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
      
      abortControllerRef.current = new AbortController();
      
      const tokens = await priceCalculationService.calculateTokensForSol(solAmount, currentSolInvested, preferBackend);
      return tokens;
    } catch (err) {
      if (err.name === 'AbortError') {
        return null;
      }
      
      console.error('[usePriceCalculation] Tokens calculation error:', err);
      setError(err.message);
      clearError();
      throw err;
    } finally {
      setLoading(false);
      abortControllerRef.current = null;
    }
  }, [clearError]);

  // Calculate SOL received for token amount
  const calculateSolForTokens = useCallback(async (tokenAmount, currentSolInvested = 0, preferBackend = true) => {
    try {
      setLoading(true);
      setError(null);
      
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
      
      abortControllerRef.current = new AbortController();
      
      const sol = await priceCalculationService.calculateSolForTokens(tokenAmount, currentSolInvested, preferBackend);
      return sol;
    } catch (err) {
      if (err.name === 'AbortError') {
        return null;
      }
      
      console.error('[usePriceCalculation] SOL calculation error:', err);
      setError(err.message);
      clearError();
      throw err;
    } finally {
      setLoading(false);
      abortControllerRef.current = null;
    }
  }, [clearError]);

  // Calculate buy cost with fees
  const calculateBuyCost = useCallback(async (solAmount, currentSolInvested, volume, creatorWallet, referrerWallet = null, graduated = false) => {
    try {
      setLoading(true);
      setError(null);
      
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
      
      abortControllerRef.current = new AbortController();
      
      const result = await priceCalculationService.calculateBuyCost(solAmount, currentSolInvested, volume, creatorWallet, referrerWallet, graduated);
      return result;
    } catch (err) {
      if (err.name === 'AbortError') {
        return null;
      }
      
      console.error('[usePriceCalculation] Buy cost calculation error:', err);
      setError(err.message);
      clearError();
      throw err;
    } finally {
      setLoading(false);
      abortControllerRef.current = null;
    }
  }, [clearError]);

  // Calculate sell payout with fees
  const calculateSellPayout = useCallback(async (tokenAmount, currentSolInvested, volume, creatorWallet, referrerWallet = null, graduated = false) => {
    try {
      setLoading(true);
      setError(null);
      
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
      
      abortControllerRef.current = new AbortController();
      
      const result = await priceCalculationService.calculateSellPayout(tokenAmount, currentSolInvested, volume, creatorWallet, referrerWallet, graduated);
      return result;
    } catch (err) {
      if (err.name === 'AbortError') {
        return null;
      }
      
      console.error('[usePriceCalculation] Sell payout calculation error:', err);
      setError(err.message);
      clearError();
      throw err;
    } finally {
      setLoading(false);
      abortControllerRef.current = null;
    }
  }, [clearError]);

  // Calculate bonding curve progress
  const calculateBondingCurvePercent = useCallback((solInvested = 0) => {
    try {
      return priceCalculationService.calculateBondingCurvePercent(solInvested);
    } catch (err) {
      console.error('[usePriceCalculation] Bonding curve percent calculation error:', err);
      setError(err.message);
      clearError();
      return 0;
    }
  }, [clearError]);

  // Validate price synchronization
  const validateSynchronization = useCallback(async (solInvested = 0) => {
    try {
      setLoading(true);
      setError(null);
      
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
      
      abortControllerRef.current = new AbortController();
      
      const result = await priceCalculationService.validatePriceSynchronization(solInvested);
      return result;
    } catch (err) {
      if (err.name === 'AbortError') {
        return null;
      }
      
      console.error('[usePriceCalculation] Synchronization validation error:', err);
      setError(err.message);
      clearError();
      throw err;
    } finally {
      setLoading(false);
      abortControllerRef.current = null;
    }
  }, [clearError]);

  // Utility functions
  const lamportsToSol = useCallback((lamports) => {
    return priceCalculationService.lamportsToSol(lamports);
  }, []);

  const solToLamports = useCallback((sol) => {
    return priceCalculationService.solToLamports(sol);
  }, []);

  const formatPrice = useCallback((lamports) => {
    return priceCalculationService.formatPrice(lamports);
  }, []);

  // Clear calculation cache
  const clearCache = useCallback(() => {
    priceCalculationService.clearCalculationCache();
  }, []);

  // Get cache statistics
  const getCacheStats = useCallback(() => {
    return priceCalculationService.getCacheStats();
  }, []);

  // Cleanup on unmount
  const cleanup = useCallback(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
  }, []);

  return {
    // State
    loading,
    error,
    
    // Calculations
    calculatePrice,
    calculateTokensForSol,
    calculateSolForTokens,
    calculateBuyCost,
    calculateSellPayout,
    calculateBondingCurvePercent,
    validateSynchronization,
    
    // Utilities
    lamportsToSol,
    solToLamports,
    formatPrice,
    
    // Cache management
    clearCache,
    getCacheStats,
    
    // Cleanup
    cleanup
  };
}

export default usePriceCalculation; 