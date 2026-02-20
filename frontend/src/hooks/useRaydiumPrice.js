import { useState, useEffect, useRef } from 'react';
import raydiumPriceService from '../services/raydiumPriceService';

/**
 * React hook for fetching Raydium prices for graduated tokens
 * @param {string} tokenAddress - Token mint address
 * @param {number} updateInterval - Update interval in milliseconds (default: 10000)
 * @returns {Object} Price data and loading state
 */
export const useRaydiumPrice = (tokenAddress, updateInterval = 10000) => {
  const [priceData, setPriceData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const intervalRef = useRef(null);

  const fetchPrice = async () => {
    if (!tokenAddress) {
      setPriceData(null);
      setLoading(false);
      setError(null);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const data = await raydiumPriceService.getRaydiumPrice(tokenAddress);
      
      if (data.error) {
        setError(data.error);
        setPriceData(null);
      } else {
        setPriceData(data);
        setError(null);
      }
    } catch (err) {
      console.error('Error fetching Raydium price:', err);
      setError(err.message || 'Failed to fetch Raydium price');
      setPriceData(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // Initial fetch
    fetchPrice();

    // Set up interval for real-time updates
    if (updateInterval > 0) {
      intervalRef.current = setInterval(fetchPrice, updateInterval);
    }

    // Cleanup
    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, [tokenAddress, updateInterval]);

  // Manual refresh function
  const refreshPrice = () => {
    fetchPrice();
  };

  return {
    priceData,
    loading,
    error,
    refreshPrice
  };
};

/**
 * React hook for fetching Raydium market info
 * @param {string} tokenAddress - Token mint address
 * @returns {Object} Market info and loading state
 */
export const useRaydiumMarketInfo = (tokenAddress) => {
  const [marketInfo, setMarketInfo] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const fetchMarketInfo = async () => {
    if (!tokenAddress) {
      setMarketInfo(null);
      setLoading(false);
      setError(null);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const data = await raydiumPriceService.getRaydiumMarketInfo(tokenAddress);
      setMarketInfo(data);
      setError(null);
    } catch (err) {
      console.error('Error fetching Raydium market info:', err);
      setError(err.message || 'Failed to fetch market info');
      setMarketInfo(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMarketInfo();
  }, [tokenAddress]);

  return {
    marketInfo,
    loading,
    error,
    refreshMarketInfo: fetchMarketInfo
  };
}; 