import { useEffect, useRef, useCallback, useState, useMemo } from 'react';
import { useParams } from 'next/navigation';
import { useWebSocket } from '../useWebSocket';
import { safeConsoleLog } from '../../utils/safeErrorDisplay';
import toast from 'react-hot-toast';

export function useTradeSocket(tokenInfo, setTokenInfo, setRecentTrades, setLivePrice) {
  // Always call useParams first - this is critical for hook order consistency
  const { address } = useParams();

  // Always call all hooks unconditionally - this is the key to fixing the issue
  const addressRef = useRef(address || null);
  const [isConnected, setIsConnected] = useState(false);
  const [connectionStatus, setConnectionStatus] = useState('disconnected');
  const reconnectTimeoutRef = useRef(null);
  const reconnectAttemptsRef = useRef(0);
  const hasJoinedRoomRef = useRef(false);

  // Constants - these don't affect hook order
  const maxReconnectAttempts = 5;
  const reconnectInterval = 3000;

  // Update address ref when address changes
  useEffect(() => {
    const prevAddress = addressRef.current;
    addressRef.current = address || null;

    // Reset room join status if address changed
    if (prevAddress !== address) {
      hasJoinedRoomRef.current = false;
    }
  }, [address]);

  // Memoize event handlers to prevent useWebSocket from receiving different parameters
  const eventHandlers = useMemo(() => ({
    onOptimizedTradeUpdate: (data) => {
      // Defensive check - ensure we have valid data and address
      if (!data || !addressRef.current || data.tokenId !== addressRef.current) {
        return;
      }

      // Defensive check - ensure setTokenInfo is a function
      if (typeof setTokenInfo === 'function') {
        setTokenInfo(prev => ({
          ...prev,
          currentPrice: data.currentPrice,
          totalSupply: data.totalSupply,
          marketCap: data.marketCap,
          volume24h: data.volume24h,
          priceChange24h: data.priceChange24h
        }));
      }

      // Defensive check - ensure setRecentTrades is a function
      if (typeof setRecentTrades === 'function' && data.recentTrades) {
        setRecentTrades(data.recentTrades);
      }

      // Defensive check - ensure setLivePrice is a function
      if (typeof setLivePrice === 'function' && data.livePrice) {
        setLivePrice(data.livePrice);
      }
    },

    onBatchUpdate: (data) => {
      // Defensive check - ensure we have valid data and address
      if (!data || !addressRef.current || data.tokenId !== addressRef.current) {
        return;
      }

      // Defensive check - ensure setTokenInfo is a function
      if (typeof setTokenInfo === 'function') {
        setTokenInfo(prev => ({
          ...prev,
          currentPrice: data.currentPrice,
          totalSupply: data.totalSupply,
          marketCap: data.marketCap,
          volume24h: data.volume24h,
          priceChange24h: data.priceChange24h,
          bondingCurve: data.bondingCurve
        }));
      }

      // Defensive check - ensure setRecentTrades is a function
      if (typeof setRecentTrades === 'function' && data.recentTrades) {
        setRecentTrades(data.recentTrades);
      }

      // Defensive check - ensure setLivePrice is a function
      if (typeof setLivePrice === 'function' && data.livePrice) {
        setLivePrice(data.livePrice);
      }
    },

    onAnalyticsUpdate: (data) => {
      // Defensive check - ensure we have valid data and address
      if (!data || !addressRef.current || data.tokenId !== addressRef.current) {
        return;
      }

      // Defensive check - ensure setTokenInfo is a function
      if (typeof setTokenInfo === 'function') {
        setTokenInfo(prev => ({
          ...prev,
          analytics: data.analytics
        }));
      }
    },

    onSystemUpdate: (data) => {
      // Handle system-wide updates
      console.log('System update received:', data);
    }
  }), [setTokenInfo, setRecentTrades, setLivePrice]);

  // Use the optimized WebSocket hook - always call this unconditionally
  const {
    isConnected: wsConnected,
    joinTokenRoom,
    leaveTokenRoom,
    identifyWallet,
    subscribeBondingCurve,
    unsubscribeBondingCurve,
    handleOptimizedTradeUpdate,
    handleBatchUpdate,
    handleAnalyticsUpdate,
    handleSystemUpdate
  } = useWebSocket(
    process.env.NEXT_PUBLIC_WEBSOCKET_URL || 'wss://Trustfun.onrender.com',
    {
      maxReconnectAttempts,
      reconnectInterval,
      autoConnect: true
    },
    eventHandlers
  );

  // Update connection status
  useEffect(() => {
    setIsConnected(wsConnected);
    setConnectionStatus(wsConnected ? 'connected' : 'disconnected');
  }, [wsConnected]);

  // Join token room when connected and token info is available
  const joinTokenRoomCallback = useCallback(() => {
    if (wsConnected && addressRef.current && !hasJoinedRoomRef.current) {
      joinTokenRoom(addressRef.current);
      hasJoinedRoomRef.current = true;
      console.log('🔌 Joined token room for trading:', addressRef.current);
    }
  }, [wsConnected, joinTokenRoom]);

  // Subscribe to bonding curve updates
  const subscribeBondingCurveCallback = useCallback(() => {
    if (wsConnected && addressRef.current) {
      subscribeBondingCurve(addressRef.current);
      console.log('📈 Subscribed to bonding curve updates:', addressRef.current);
    }
  }, [wsConnected, subscribeBondingCurve]);

  // Cleanup when leaving
  const leaveTokenRoomCallback = useCallback(() => {
    if (wsConnected && addressRef.current && hasJoinedRoomRef.current) {
      leaveTokenRoom(addressRef.current);
      unsubscribeBondingCurve(addressRef.current);
      hasJoinedRoomRef.current = false;
      console.log('🔌 Left token room:', addressRef.current);
    }
  }, [wsConnected, leaveTokenRoom, unsubscribeBondingCurve]);

  // Auto-join room when connected
  useEffect(() => {
    if (wsConnected && addressRef.current) {
      joinTokenRoomCallback();
      subscribeBondingCurveCallback();
    }
  }, [wsConnected, addressRef.current]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (reconnectTimeoutRef.current) {
        clearTimeout(reconnectTimeoutRef.current);
      }
      leaveTokenRoomCallback();
    };
  }, [leaveTokenRoomCallback]);

  return {
    isConnected,
    joinTokenRoom: joinTokenRoomCallback,
    leaveTokenRoom: leaveTokenRoomCallback,
    identifyWallet,
    subscribeBondingCurve: subscribeBondingCurveCallback,
    unsubscribeBondingCurve,
    isUsingFallback: false,
    handleOptimizedTradeUpdate,
    handleBatchUpdate,
    handleAnalyticsUpdate,
    handleSystemUpdate
  };
}
