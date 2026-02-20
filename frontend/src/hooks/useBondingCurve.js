import { useState, useEffect, useCallback } from 'react';
import { getBondingCurveData, getBondingCurveDataBatch } from '../services/bondingCurveService';
import { useSolPrice } from '../contexts/solPriceContext';

// Hook for single token curve data
export function useBondingCurve(tokenMintAddress, updateInterval = 10000) {
  const [curveData, setCurveData] = useState({
    progress: 0,
    price: 0,
    currentSupply: 0,
    totalSupply: 1000000,
    priceInUSD: 0,
    loading: true,
    error: null
  });

  const { price: solPrice } = useSolPrice();

  const fetchCurveData = useCallback(async () => {
    if (!tokenMintAddress) {
      setCurveData(prev => ({ ...prev, loading: false }));
      return;
    }

    try {
      setCurveData(prev => ({ ...prev, loading: true, error: null }));
      const data = await getBondingCurveData(tokenMintAddress, null, solPrice);
      setCurveData({
        ...data,
        loading: false,
        error: null
      });
    } catch (error) {
      console.error('Error fetching curve data:', error);
      setCurveData(prev => ({
        ...prev,
        loading: false,
        error: error.message
      }));
    }
  }, [tokenMintAddress, solPrice]);

  useEffect(() => {
    fetchCurveData();

    const interval = setInterval(fetchCurveData, updateInterval);
    return () => clearInterval(interval);
  }, [fetchCurveData, updateInterval]);

  return {
    ...curveData,
    refetch: fetchCurveData
  };
}

// Hook for multiple tokens curve data
export function useBondingCurveBatch(tokenMintAddresses, updateInterval = 10000) {
  const [curveDataMap, setCurveDataMap] = useState(new Map());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const { price: solPrice } = useSolPrice();

  const fetchBatchCurveData = useCallback(async () => {
    if (!tokenMintAddresses || tokenMintAddresses.length === 0) {
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError(null);
      const dataMap = await getBondingCurveDataBatch(tokenMintAddresses, null, solPrice);
      setCurveDataMap(dataMap);
      setLoading(false);
    } catch (error) {
      console.error('Error fetching batch curve data:', error);
      setError(error.message);
      setLoading(false);
    }
  }, [tokenMintAddresses, solPrice]);

  useEffect(() => {
    fetchBatchCurveData();

    const interval = setInterval(fetchBatchCurveData, updateInterval);
    return () => clearInterval(interval);
  }, [fetchBatchCurveData, updateInterval]);

  // Helper function to get data for a specific token
  const getTokenCurveData = useCallback((tokenMintAddress) => {
    return curveDataMap.get(tokenMintAddress) || {
      progress: 0,
      price: 0,
      currentSupply: 0,
      totalSupply: 1000000,
      priceInUSD: 0
    };
  }, [curveDataMap]);

  return {
    curveDataMap,
    loading,
    error,
    getTokenCurveData,
    refetch: fetchBatchCurveData
  };
}

// Hook for getting curve data for tokens from store
export function useTokensBondingCurve(tokens, updateInterval = 10000) {
  const tokenMintAddresses = tokens
    .map(token => token.address || token.contractAddress || token.contract || token.placeholderTokenAddress)
    .filter(Boolean);

  return useBondingCurveBatch(tokenMintAddresses, updateInterval);
} 