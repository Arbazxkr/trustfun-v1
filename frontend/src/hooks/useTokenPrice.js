import { useState, useEffect, useRef } from 'react';
import api from '../services/api';

export const useTokenPrice = (tokenId, updateInterval = 10000) => {
  const [price, setPrice] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const intervalRef = useRef(null);

  const fetchPrice = async () => {
    if (!tokenId) {
      setPrice(null);
      setLoading(false);
      setError(null);
      return;
    }
    
    setLoading(true);
    setError(null);
    
    try {
      const data = await api.getTokenPrice(tokenId);
      setPrice(data);
    } catch (err) {
      console.error('Error fetching token price:', err);
      setError(err.message || 'Failed to fetch price');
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
  }, [tokenId, updateInterval]);

  // Manual refresh function
  const refreshPrice = () => {
    fetchPrice();
  };

  return {
    price,
    loading,
    error,
    refreshPrice
  };
}; 