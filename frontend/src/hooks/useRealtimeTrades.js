import { useState, useEffect, useCallback, useRef } from 'react';
import { useParams } from 'next/navigation';
import { useNats, INSTANCE_TYPES } from './useNats';
import { useSolPrice } from '../contexts/solPriceContext';

// Helper function to format time ago
function getTimeAgo(timestamp) {
  if (!timestamp) return 'now';

  const now = Date.now();
  const tradeTime = new Date(timestamp).getTime();

  // Check if timestamp is valid
  if (isNaN(tradeTime)) return 'now';

  const diff = now - tradeTime;
  const seconds = Math.floor(diff / 1000);
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);
  const days = Math.floor(hours / 24);

  if (days > 0) return `${days}d`;
  if (hours > 0) return `${hours}h`;
  if (minutes > 0) return `${minutes}m`;
  if (seconds > 0) return `${seconds}s`;
  return 'now';
}

// Helper function for number formatting (1k, 100k, 1m)
function formatNumber(num) {
  if (!num || num === 0) return '0';
  return new Intl.NumberFormat('en-US', {
    notation: 'compact',
    maximumFractionDigits: 1
  }).format(num);
}

// Helper function to normalize trade data from NATS
function normalizeTradeFromNATS(tradeData, tokenInfo, solPrice) {
  const user = tradeData.user || tradeData.wallet || 'Unknown';
  const amount = tradeData.amount || 0;
  const solAmount = tradeData.solAmount || 0;
  const usdValue = tradeData.usdValue || (solAmount * (solPrice || 0)) || 0;
  const timestamp = tradeData.timestamp || new Date();

  return {
    id: tradeData.signature || `nats_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
    signature: tradeData.signature,
    type: tradeData.type || 'unknown',
    user: user,
    userShort: user ? `${user.slice(0, 4)}...${user.slice(-4)}` : 'Unknown',
    amount: amount,
    formattedAmount: formatNumber(amount),
    tradeValueUsd: usdValue,
    formattedValue: usdValue ? usdValue.toFixed(2) : '0.00',
    solAmount: solAmount,
    timestamp: timestamp,
    timeAgo: getTimeAgo(timestamp),
    tokenSymbol: tokenInfo?.symbol || '',
    imageUri: tokenInfo?.imageUrl || '',
    source: 'realtime' // Mark as real-time data
  };
}

/**
 * Real-time trades hook - Pump.fun style instant updates
 * Subscribes to NATS trade events instead of polling
 * @param {Object} tokenInfo - Token information object
 * @returns {Object} Real-time trade data and functions
 */
export function useRealtimeTrades(tokenInfo) {
  const { address } = useParams();
  const { price: solPrice } = useSolPrice();
  const [liveTrades, setLiveTrades] = useState([]);
  const [isConnected, setIsConnected] = useState(false);
  const [connectionStatus, setConnectionStatus] = useState('disconnected');
  const [error, setError] = useState(null);
  const [lastUpdate, setLastUpdate] = useState(null);

  // Refs for state management
  const isMountedRef = useRef(true);
  const tradeBufferRef = useRef([]); // Buffer for batch processing
  const bufferTimeoutRef = useRef(null);

  // NATS hook for real-time subscriptions
  const {
    subscribeToTradeEvents,
    isConnected: natsConnected,
    connectionStatus: natsStatus
  } = useNats(
    {},
    {
      onTradeEvent: handleTradeEvent
    },
    INSTANCE_TYPES.UNIFIED
  );

  // Handle incoming trade events from NATS
  function handleTradeEvent(tradeData) {
    if (!isMountedRef.current || !tradeData) return;

    try {
      console.log('🔄 Real-time trade received:', tradeData);

      // Normalize the trade data
      const normalizedTrade = normalizeTradeFromNATS(tradeData, tokenInfo, solPrice);

      // Add to buffer for batch processing to prevent too frequent updates
      tradeBufferRef.current.push(normalizedTrade);

      // Process buffer with debouncing
      if (bufferTimeoutRef.current) {
        clearTimeout(bufferTimeoutRef.current);
      }

      bufferTimeoutRef.current = setTimeout(() => {
        if (!isMountedRef.current) return;

        setLiveTrades(prevTrades => {
          // Add new trades to the beginning (most recent first)
          const newTrades = [...tradeBufferRef.current, ...prevTrades];

          // Keep only the most recent 50 trades to prevent memory issues
          const limitedTrades = newTrades.slice(0, 50);

          return limitedTrades;
        });

        // Clear buffer and update timestamp
        tradeBufferRef.current = [];
        setLastUpdate(Date.now());

        console.log('✅ Real-time trades updated');
      }, 100); // 100ms debounce for smooth UX

    } catch (error) {
      console.error('❌ Error processing real-time trade:', error);
      setError(error.message);
    }
  }

  // Subscribe to trade events when token address is available
  const subscribeToTrades = useCallback(async () => {
    if (!address) {
      console.log('⚠️ No token address available for trade subscription');
      return;
    }

    try {
      console.log(`📡 Subscribing to real-time trades for token: ${address}`);
      await subscribeToTradeEvents(address, handleTradeEvent);
    } catch (error) {
      console.error('❌ Failed to subscribe to real-time trades:', error);
      setError(error.message);
    }
  }, [address, subscribeToTradeEvents]);

  // Initial subscription and cleanup
  useEffect(() => {

    if (address) {
      subscribeToTrades();
    }

    return () => {
      console.log('🧹 useRealtimeTrades: Cleaning up subscriptions');
      isMountedRef.current = false;

      // Clear any pending buffer processing
      if (bufferTimeoutRef.current) {
        clearTimeout(bufferTimeoutRef.current);
        bufferTimeoutRef.current = null;
      }

      tradeBufferRef.current = [];
    };
  }, [address, subscribeToTrades]);

  // Update connection status from NATS
  useEffect(() => {
    setIsConnected(natsConnected);
    setConnectionStatus(natsStatus);
  }, [natsConnected, natsStatus]);

  // Add new trade manually (for fallback or testing)
  const addLiveTrade = useCallback((tradeData) => {
    if (!isMountedRef.current) return;

    const normalizedTrade = normalizeTradeFromNATS(tradeData, tokenInfo, solPrice);

    setLiveTrades(prevTrades => {
      const newTrades = [normalizedTrade, ...prevTrades];
      return newTrades.slice(0, 50); // Keep only 50 most recent
    });

    setLastUpdate(Date.now());
  }, [tokenInfo, solPrice]);

  // Clear all trades
  const clearTrades = useCallback(() => {
    if (!isMountedRef.current) return;
    setLiveTrades([]);
    setLastUpdate(null);
  }, []);

  // Get trade statistics
  const getTradeStats = useCallback(() => {
    const buyTrades = liveTrades.filter(trade => trade.type === 'buy');
    const sellTrades = liveTrades.filter(trade => trade.type === 'sell');

    const totalVolume = liveTrades.reduce((sum, trade) => sum + (trade.tradeValueUsd || 0), 0);
    const buyVolume = buyTrades.reduce((sum, trade) => sum + (trade.tradeValueUsd || 0), 0);
    const sellVolume = sellTrades.reduce((sum, trade) => sum + (trade.tradeValueUsd || 0), 0);

    return {
      totalTrades: liveTrades.length,
      buyTrades: buyTrades.length,
      sellTrades: sellTrades.length,
      totalVolume,
      buyVolume,
      sellVolume,
      lastTradeTime: liveTrades.length > 0 ? liveTrades[0].timestamp : null
    };
  }, [liveTrades]);

  return {
    // State
    liveTrades,
    isConnected,
    connectionStatus,
    error,
    lastUpdate,

    // Computed stats
    stats: getTradeStats(),

    // Actions
    addLiveTrade,
    clearTrades,

    // Utility
    getTimeAgo,
    formatNumber
  };
}
