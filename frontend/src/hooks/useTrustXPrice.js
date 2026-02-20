import { useState, useEffect, useRef } from 'react';
import trustxPriceService from '../services/trustxPriceService';
import { useWebSocket } from './useWebSocket';

/**
 * React hook for fetching TrustX prices for graduated tokens with real-time updates
 * @param {string} tokenAddress - Token mint address
 * @param {number} updateInterval - Update interval in milliseconds (default: 30000 - 30 seconds)
 * @returns {Object} Price data and loading state
 */
export const useTrustXPrice = (tokenAddress, updateInterval = 30000) => {
  const [priceData, setPriceData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const intervalRef = useRef(null);
  const { socket, isConnected } = useWebSocket(
    process.env.NEXT_PUBLIC_WEBSOCKET_URL || 'https://api.Trustfun.xyz'
  );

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
      const data = await trustxPriceService.getPrice(tokenAddress);

      if (data.error) {
        setError(data.error);
        setPriceData(null);
      } else {
        setPriceData(data);
        setError(null);
      }
    } catch (err) {
      console.error('Error fetching TrustX price:', err);
      setError(err.message || 'Failed to fetch TrustX price');
      setPriceData(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // Initial fetch
    fetchPrice();

    // Set up interval for periodic updates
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

  // Listen for real-time TrustX price updates via WebSocket
  useEffect(() => {
    if (!socket || !isConnected || !tokenAddress) return;

    // Join token room for real-time updates
    socket.emit('joinToken', { tokenAddress });

    // Listen for TrustX price updates
    const handleTrustXPriceUpdate = (data) => {
      if (data.tokenId === tokenAddress || data.tokenAddress === tokenAddress) {
        setPriceData(prevData => ({
          ...prevData,
          price: data.price,
          priceInUSD: data.priceInUSD,
          liquidity: data.liquidity,
          timestamp: data.timestamp,
          source: 'trustx_realtime'
        }));
      }
    };

    // Listen for TrustX trade events
    const handleTrustXTrade = (data) => {
      if (data.tokenId === tokenAddress || data.tokenAddress === tokenAddress) {
        setPriceData(prevData => ({
          ...prevData,
          price: data.price,
          liquidity: data.liquidity,
          timestamp: data.timestamp,
          source: 'trustx_trade'
        }));
      }
    };

    // Listen for standard price updates (fallback)
    const handlePriceUpdate = (data) => {
      if (data.tokenId === tokenAddress || data.tokenAddress === tokenAddress) {
        setPriceData(prevData => ({
          ...prevData,
          price: data.price,
          priceInUSD: data.priceInUSD,
          timestamp: data.timestamp,
          source: 'websocket_update'
        }));
      }
    };

    socket.on('trustx_price_update', handleTrustXPriceUpdate);
    socket.on('trustx_trade', handleTrustXTrade);
    socket.on('price_update', handlePriceUpdate);

    return () => {
      socket.emit('leaveToken', { tokenAddress });
      socket.off('trustx_price_update', handleTrustXPriceUpdate);
      socket.off('trustx_trade', handleTrustXTrade);
      socket.off('price_update', handlePriceUpdate);
    };
  }, [socket, isConnected, tokenAddress]);

  // Manual refresh function
  const refreshPrice = () => {
    fetchPrice();
  };

  return {
    priceData,
    loading,
    error,
    refreshPrice,
    isConnected
  };
};

/**
 * React hook for fetching TrustX market info
 * @param {string} tokenAddress - Token mint address
 * @returns {Object} Market info and loading state
 */
export const useTrustXMarketInfo = (tokenAddress) => {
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
      const data = await trustxPriceService.getMarketInfo(tokenAddress);
      setMarketInfo(data);
      setError(null);
    } catch (err) {
      console.error('Error fetching TrustX market info:', err);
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