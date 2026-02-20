/**
 * Live Trades Hook - Handles fetching and managing live trade data
 * Based on Pump.fun's approach with initial API calls and WebSocket updates
 */

import { useState, useEffect, useCallback, useRef } from 'react';
import { useParams } from 'next/navigation';
import apiClient from '../../services/apiClient';
import { safeConsoleLog } from '../../utils/safeErrorDisplay';

export function useLiveTrades(tokenInfo) {
  const { address } = useParams();
  const [liveTrades, setLiveTrades] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const [lastUpdate, setLastUpdate] = useState(null);
  const [isConnected, setIsConnected] = useState(false);
  
  // Refs for managing state
  const tradesRef = useRef([]);
  const isInitializedRef = useRef(false);
  const pollingIntervalRef = useRef(null);
  const reconnectTimeoutRef = useRef(null);

  // Update refs when state changes
  useEffect(() => {
    tradesRef.current = liveTrades;
  }, [liveTrades]);

  // Fetch initial recent trades from API
  const fetchRecentTrades = useCallback(async () => {
    if (!address || !tokenInfo?.address || tokenInfo?.status === 'draft') {
      setLiveTrades([]);
      return;
    }

    try {
      setIsLoading(true);
      setError(null);

      console.log('🔍 Fetching recent trades for token:', address);

      // Fetch recent trades from backend API
      const response = await apiClient.get(`/tokens/${address}/recent-trades`, {
        params: {
          limit: 50,
          includeMetadata: true
        },
        timeout: 10000
      });

      if (response.success && response.data?.trades) {
        const trades = response.data.trades.map(trade => ({
          id: trade._id || trade.id,
          signature: trade.signature,
          type: trade.type || (trade.isBuy ? 'buy' : 'sell'),
          user: trade.user || trade.buyerWallet || trade.sellerWallet,
          amount: trade.tokenAmount || trade.amount,
          price: trade.price || trade.pricePerToken,
          solAmount: trade.solAmount || trade.amountInSol,
          timestamp: trade.timestamp,
          tokenSymbol: trade.tokenSymbol || tokenInfo.symbol,
          imageUri: trade.imageUri || tokenInfo.imageUrl
        }));

        console.log('✅ Fetched', trades.length, 'recent trades');
        setLiveTrades(trades);
        setLastUpdate(Date.now());
        isInitializedRef.current = true;
      } else {
        console.log('📭 No recent trades found');
        setLiveTrades([]);
      }
    } catch (error) {
      console.error('❌ Error fetching recent trades:', error);
      setError(error.message);
      
      // Don't clear existing trades on error, just show error state
      if (!isInitializedRef.current) {
        setLiveTrades([]);
      }
    } finally {
      setIsLoading(false);
    }
  }, [address, tokenInfo?.address, tokenInfo?.status, tokenInfo?.symbol, tokenInfo?.imageUrl]);

  // Add new trade to the list (for WebSocket updates)
  const addLiveTrade = useCallback((newTrade) => {
    if (!newTrade || !address) return;

    console.log('🔄 Adding new live trade:', newTrade);

    const formattedTrade = {
      id: newTrade.id || newTrade._id || Date.now().toString(),
      signature: newTrade.signature,
      type: newTrade.type || (newTrade.isBuy ? 'buy' : 'sell'),
      user: newTrade.user || newTrade.buyerWallet || newTrade.sellerWallet,
      amount: newTrade.tokenAmount || newTrade.amount,
      price: newTrade.price || newTrade.pricePerToken,
      solAmount: newTrade.solAmount || newTrade.amountInSol,
      timestamp: newTrade.timestamp || Date.now(),
      tokenSymbol: newTrade.tokenSymbol || tokenInfo?.symbol,
      imageUri: newTrade.imageUri || tokenInfo?.imageUrl
    };

    setLiveTrades(prevTrades => {
      // Add new trade to the beginning and limit to 50 trades
      const updatedTrades = [formattedTrade, ...prevTrades].slice(0, 50);
      return updatedTrades;
    });

    setLastUpdate(Date.now());
  }, [address, tokenInfo?.symbol, tokenInfo?.imageUrl]);

  // Clear all trades
  const clearLiveTrades = useCallback(() => {
    setLiveTrades([]);
    setLastUpdate(null);
  }, []);

  // Set trades manually (for batch updates)
  const setLiveTradesData = useCallback((trades) => {
    if (!Array.isArray(trades)) return;

    const formattedTrades = trades.map(trade => ({
      id: trade.id || trade._id || Date.now().toString(),
      signature: trade.signature,
      type: trade.type || (trade.isBuy ? 'buy' : 'sell'),
      user: trade.user || trade.buyerWallet || trade.sellerWallet,
      amount: trade.tokenAmount || trade.amount,
      price: trade.price || trade.pricePerToken,
      solAmount: trade.solAmount || trade.amountInSol,
      timestamp: trade.timestamp,
      tokenSymbol: trade.tokenSymbol || tokenInfo?.symbol,
      imageUri: trade.imageUri || tokenInfo?.imageUrl
    }));

    setLiveTrades(formattedTrades.slice(0, 50));
    setLastUpdate(Date.now());
  }, [tokenInfo?.symbol, tokenInfo?.imageUrl]);

  // Initialize and fetch initial data
  useEffect(() => {
    if (!address || !tokenInfo?.address) return;

    // Fetch initial trades
    fetchRecentTrades();

    // Set up polling as fallback (every 30 seconds)
    pollingIntervalRef.current = setInterval(() => {
      if (!isConnected) {
        console.log('🔄 Polling for new trades (WebSocket not connected)');
        fetchRecentTrades();
      }
    }, 30000);

    return () => {
      if (pollingIntervalRef.current) {
        clearInterval(pollingIntervalRef.current);
      }
    };
  }, [address, tokenInfo?.address, tokenInfo?.status, fetchRecentTrades, isConnected]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (pollingIntervalRef.current) {
        clearInterval(pollingIntervalRef.current);
      }
      if (reconnectTimeoutRef.current) {
        clearTimeout(reconnectTimeoutRef.current);
      }
    };
  }, []);

  // Format trade data for display
  const formatTrade = useCallback((trade) => {
    return {
      ...trade,
      formattedAmount: trade.amount ? Number(trade.amount).toLocaleString() : '0',
      formattedPrice: trade.price ? Number(trade.price).toFixed(6) : '0',
      formattedSolAmount: trade.solAmount ? Number(trade.solAmount).toFixed(4) : '0',
      timeAgo: trade.timestamp ? getTimeAgo(trade.timestamp) : 'now',
      userShort: trade.user ? `${trade.user.slice(0, 4)}...${trade.user.slice(-4)}` : 'Unknown'
    };
  }, []);

  // Get time ago string
  const getTimeAgo = useCallback((timestamp) => {
    const now = Date.now();
    const diff = now - timestamp;
    
    if (diff < 60000) return 'just now';
    if (diff < 3600000) return `${Math.floor(diff / 60000)}m ago`;
    if (diff < 86400000) return `${Math.floor(diff / 3600000)}h ago`;
    return `${Math.floor(diff / 86400000)}d ago`;
  }, []);

  return {
    // State
    liveTrades: liveTrades.map(formatTrade),
    isLoading,
    error,
    lastUpdate,
    isConnected,
    
    // Actions
    fetchRecentTrades,
    addLiveTrade,
    clearLiveTrades,
    setLiveTradesData,
    
    // Utilities
    formatTrade,
    getTimeAgo,
    
    // Raw data for WebSocket integration
    rawTrades: liveTrades,
    setConnectionStatus: setIsConnected
  };
}
