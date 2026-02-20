/**
 * Sniper Detection Hook
 * React hook for sniper detection functionality
 */

import { useState, useEffect, useCallback } from 'react';
import sniperDetectionService from '../services/sniperDetectionService.js';

/**
 * Hook for analyzing a specific wallet for sniper behavior
 * @param {string} wallet - Wallet address to analyze
 * @param {string} tokenAddress - Optional token address for token-specific analysis
 * @returns {Object} Hook state and functions
 */
export const useWalletSniperAnalysis = (wallet, tokenAddress = null) => {
  const [analysis, setAnalysis] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const analyzeWallet = useCallback(async () => {
    if (!wallet) return;

    setLoading(true);
    setError(null);

    try {
      const result = await sniperDetectionService.analyzeWallet(wallet, tokenAddress);
      setAnalysis(result.data);
    } catch (err) {
      setError(err.message || 'Failed to analyze wallet');
    } finally {
      setLoading(false);
    }
  }, [wallet, tokenAddress]);

  useEffect(() => {
    analyzeWallet();
  }, [analyzeWallet]);

  return {
    analysis,
    loading,
    error,
    refetch: analyzeWallet
  };
};

/**
 * Hook for getting sniper analysis for a specific token
 * @param {string} tokenAddress - Token address to analyze
 * @returns {Object} Hook state and functions
 */
export const useTokenSniperAnalysis = (tokenAddress) => {
  const [snipers, setSnipers] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const getTokenSnipers = useCallback(async () => {
    if (!tokenAddress) return;

    setLoading(true);
    setError(null);

    try {
      const result = await sniperDetectionService.getTokenSnipers(tokenAddress);
      setSnipers(result.data);
    } catch (err) {
      setError(err.message || 'Failed to get token snipers');
    } finally {
      setLoading(false);
    }
  }, [tokenAddress]);

  useEffect(() => {
    getTokenSnipers();
  }, [getTokenSnipers]);

  return {
    snipers,
    loading,
    error,
    refetch: getTokenSnipers
  };
};

/**
 * Hook for sniper detection statistics
 * @returns {Object} Hook state and functions
 */
export const useSniperStats = () => {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const getStats = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const result = await sniperDetectionService.getStats();
      setStats(result.data);
    } catch (err) {
      setError(err.message || 'Failed to get sniper stats');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    getStats();
  }, [getStats]);

  return {
    stats,
    loading,
    error,
    refetch: getStats
  };
};

/**
 * Hook for sniper detection health check
 * @returns {Object} Hook state and functions
 */
export const useSniperHealth = () => {
  const [health, setHealth] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const checkHealth = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const result = await sniperDetectionService.healthCheck();
      setHealth(result.data);
    } catch (err) {
      setError(err.message || 'Failed to check sniper detection health');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    checkHealth();
  }, [checkHealth]);

  return {
    health,
    loading,
    error,
    refetch: checkHealth
  };
};

/**
 * Hook for managing sniper detection cache
 * @returns {Object} Hook state and functions
 */
export const useSniperCache = () => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const clearCache = useCallback(async (wallet = null) => {
    setLoading(true);
    setError(null);

    try {
      const result = await sniperDetectionService.clearCache(wallet);
      return result;
    } catch (err) {
      setError(err.message || 'Failed to clear cache');
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  return {
    loading,
    error,
    clearCache
  };
};

/**
 * Hook for updating sniper detection configuration
 * @returns {Object} Hook state and functions
 */
export const useSniperConfig = () => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const updateConfig = useCallback(async (config) => {
    setLoading(true);
    setError(null);

    try {
      const result = await sniperDetectionService.updateConfig(config);
      return result;
    } catch (err) {
      setError(err.message || 'Failed to update configuration');
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  return {
    loading,
    error,
    updateConfig
  };
};
