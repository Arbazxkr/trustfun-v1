import { useState, useEffect, useRef } from 'react';
import { io } from 'socket.io-client';
import memoryManager from '../utils/memoryManager.js';

// Convert TypeScript interface to JSDoc comment
/**
 * @typedef {Object} UseWebSocketReturn
 * @property {boolean} isConnected - Whether the Socket.IO is connected
 * @property {string|null} lastMessage - The last message received
 * @property {Function} sendMessage - Function to send a message
 * @property {Function} joinTokenRoom - Function to join a token room
 * @property {Function} leaveTokenRoom - Function to leave a token room
 * @property {Function} identifyWallet - Function to identify wallet
 * @property {Function} subscribeBondingCurve - Function to subscribe to bonding curve updates
 * @property {Function} unsubscribeBondingCurve - Function to unsubscribe from bonding curve updates
 */

/**
 * Custom hook for Socket.IO functionality
 * @param {string} url - Socket.IO URL
 * @param {Object} options - Socket.IO options
 * @param {Object} eventHandlers - Event handlers for different events
 * @returns {UseWebSocketReturn} Socket.IO state and functions
 */
export const useWebSocket = (url, options = {}, eventHandlers = {}) => {
  // ALWAYS call all hooks first - this is critical for hook order consistency
  const [isConnected, setIsConnected] = useState(false);
  const [lastMessage, setLastMessage] = useState(null);
  const [isUsingFallback, setIsUsingFallback] = useState(false);
  const socketRef = useRef(null);
  const reconnectTimeoutRef = useRef(null);
  const reconnectAttemptsRef = useRef(0);
  
  // Constants - these don't affect hook order
  const maxReconnectAttempts = options.maxReconnectAttempts || 5;
  const reconnectInterval = options.reconnectInterval || 3000;

  // Now check if we should actually connect - but all hooks have been called
  const shouldConnect = url && typeof window !== 'undefined';

  const connect = () => {
    try {
      // SSR guard - don't connect during server-side rendering
      if (typeof window === 'undefined') {
        console.log('🔌 useWebSocket: Skipping connection during SSR');
        return;
      }
      
      // Check if there's already a global Socket.IO instance from socketService
      if (window.io && window.io.connected) {
        console.log('🔌 useWebSocket: Using existing global Socket.IO instance');
        socketRef.current = window.io;
        setIsConnected(true);
        return;
      }
      
      // Convert wss:// to https:// for Socket.IO
      const socketUrl = url.replace('wss://', 'https://').replace('ws://', 'http://');
      
      const socket = io(socketUrl, {
        transports: ['websocket', 'polling'],
        autoConnect: options.autoConnect !== false,
        reconnection: true, // Always enable reconnection
        reconnectionAttempts: 5, // Reduced from Infinity to prevent server suspension
        reconnectionDelay: 2000, // Increased delay to be less aggressive
        reconnectionDelayMax: 10000, // Increased max delay
        timeout: 30000, // Reduced timeout to 30 seconds
        forceNew: false, // Don't force new connection
        upgrade: true, // Allow transport upgrade
        rememberUpgrade: true, // Remember transport preference
        pingTimeout: 30000, // Reduced ping timeout
        pingInterval: 10000, // Reduced ping frequency to be less aggressive
        maxReconnectionAttempts: 5 // Match reconnectionAttempts
      });
      
      socketRef.current = socket;

      socket.on('connect', () => {
        setIsConnected(true);
        reconnectAttemptsRef.current = 0;
        setIsUsingFallback(false);
        console.log('✅ Socket.IO connected successfully');
      });

      socket.on('disconnect', (reason) => {
        setIsConnected(false);
        console.log('🔌 Socket.IO disconnected:', reason);
        
        // Don't reconnect for manual disconnects
        if (reason === 'io client disconnect') {
          console.log('🔌 Manual disconnect - not reconnecting');
          return;
        }
        
        // Always attempt to reconnect for any other reason
        console.log('🔄 Connection lost, will attempt to reconnect automatically...');
      });

      socket.on('reconnect', (attemptNumber) => {
        console.log(`✅ Socket.IO reconnected after ${attemptNumber} attempts`);
        setIsConnected(true);
        reconnectAttemptsRef.current = 0;
      });

      socket.on('reconnect_attempt', (attemptNumber) => {
        console.log(`🔄 Socket.IO reconnection attempt ${attemptNumber}`);
      });

      socket.on('reconnect_error', (error) => {
        console.error('❌ Socket.IO reconnection error:', error);
      });

      socket.on('reconnect_failed', () => {
        console.error('❌ Socket.IO reconnection failed - will keep trying');
      });

      socket.on('connect_error', (error) => {
        console.error('❌ Socket.IO connection error:', error);
        setIsConnected(false);
        setIsUsingFallback(true);
      });

      // Set up event handlers
      if (eventHandlers.onBondingCurveUpdate) {
        socket.on('bonding-curve-update', eventHandlers.onBondingCurveUpdate);
      }
      if (eventHandlers.onPriceUpdate) {
        socket.on('price-update', eventHandlers.onPriceUpdate);
      }
      if (eventHandlers.onSupplyUpdate) {
        socket.on('supply-update', eventHandlers.onSupplyUpdate);
      }
      if (eventHandlers.onVolumeUpdate) {
        socket.on('volume-update', eventHandlers.onVolumeUpdate);
      }
      if (eventHandlers.onTradeEvent) {
        socket.on('trade-event', eventHandlers.onTradeEvent);
      }
      if (eventHandlers.onHolderUpdate) {
        socket.on('holder-update', eventHandlers.onHolderUpdate);
      }
      if (eventHandlers.onPulseMetricsUpdate) {
        socket.on('pulse-metrics-update', eventHandlers.onPulseMetricsUpdate);
      }
      if (eventHandlers.onGlobalTradeEvent) {
        socket.on('global-trade-event', eventHandlers.onGlobalTradeEvent);
      }

      // Optimized event handlers for new backend system
      if (eventHandlers.onOptimizedTradeUpdate) {
        socket.on('trade-update', eventHandlers.onOptimizedTradeUpdate);
      }
      if (eventHandlers.onBatchUpdate) {
        socket.on('batch-update', eventHandlers.onBatchUpdate);
      }
      if (eventHandlers.onAnalyticsUpdate) {
        socket.on('analytics-update', eventHandlers.onAnalyticsUpdate);
      }
      if (eventHandlers.onSystemUpdate) {
        socket.on('system-update', eventHandlers.onSystemUpdate);
      }

    } catch (error) {
      console.error('❌ Error creating Socket.IO connection:', error);
      setIsConnected(false);
    }
  };

  const disconnect = () => {
    if (reconnectTimeoutRef.current) {
      clearTimeout(reconnectTimeoutRef.current);
      reconnectTimeoutRef.current = null;
    }
    
    if (socketRef.current) {
      socketRef.current.disconnect();
      socketRef.current = null;
    }
    
    setIsConnected(false);
    reconnectAttemptsRef.current = 0;
  };

  const sendMessage = (message) => {
    if (socketRef.current && socketRef.current.connected) {
      try {
        socketRef.current.emit('message', message);
        
        // Memory management for sent messages
        memoryManager.trackWebSocketMessage(message);
      } catch (error) {
        console.error('❌ Error sending Socket.IO message:', error);
      }
    } else {
      console.warn('⚠️ Socket.IO is not connected');
    }
  };

  const joinTokenRoom = (tokenId) => {
    if (socketRef.current && socketRef.current.connected) {
      socketRef.current.emit('join-token-room', { tokenId });
      console.log('🔌 Joined token room:', tokenId);
    }
  };

  const leaveTokenRoom = (tokenId) => {
    if (socketRef.current && socketRef.current.connected) {
      socketRef.current.emit('leave-token-room', { tokenId });
      console.log('🔌 Left token room:', tokenId);
    }
  };

  const identifyWallet = (walletAddress) => {
    if (socketRef.current && socketRef.current.connected) {
      socketRef.current.emit('identify-wallet', { walletAddress });
      console.log('🔌 Identified wallet:', walletAddress);
    }
  };

  const subscribeBondingCurve = (tokenId) => {
    if (socketRef.current && socketRef.current.connected) {
      socketRef.current.emit('subscribe-bonding-curve', { tokenId });
      console.log('🔌 Subscribed to bonding curve:', tokenId);
    }
  };

  const unsubscribeBondingCurve = (tokenId) => {
    if (socketRef.current && socketRef.current.connected) {
      socketRef.current.emit('unsubscribe-bonding-curve', { tokenId });
      console.log('🔌 Unsubscribed from bonding curve:', tokenId);
    }
  };

  // Optimized event handlers
  const handleOptimizedTradeUpdate = (data) => {
    console.log('🚀 Optimized trade update received:', data);
    if (eventHandlers.onOptimizedTradeUpdate) {
      eventHandlers.onOptimizedTradeUpdate(data);
    }
  };

  const handleBatchUpdate = (data) => {
    console.log('📦 Batch update received:', data);
    if (eventHandlers.onBatchUpdate) {
      eventHandlers.onBatchUpdate(data);
    }
  };

  const handleAnalyticsUpdate = (data) => {
    console.log('📊 Analytics update received:', data);
    if (eventHandlers.onAnalyticsUpdate) {
      eventHandlers.onAnalyticsUpdate(data);
    }
  };

  const handleSystemUpdate = (data) => {
    console.log('⚙️ System update received:', data);
    if (eventHandlers.onSystemUpdate) {
      eventHandlers.onSystemUpdate(data);
    }
  };

  useEffect(() => {
    // Only connect if we have a valid URL and are in browser environment
    if (!shouldConnect) {
      console.log('⚠️ useWebSocket: URL is null/undefined or SSR, skipping connection');
      return;
    }

    // SSR guard - don't initialize during server-side rendering
    if (typeof window === 'undefined' || typeof document === 'undefined') {
      console.log('🔌 useWebSocket: Skipping initialization during SSR');
      return;
    }

    // Initialize connection
    connect();

    // Handle page visibility changes
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        console.log('📱 Page became visible - ensuring Socket.IO connection');
        if (socketRef.current && !socketRef.current.connected) {
          console.log('🔄 Reconnecting Socket.IO after page became visible');
          socketRef.current.connect();
        }
      }
    };

    // Handle online/offline events
    const handleOnline = () => {
      console.log('🌐 Network came back online - reconnecting Socket.IO');
      if (socketRef.current && !socketRef.current.connected) {
        socketRef.current.connect();
      }
    };

    const handleOffline = () => {
      console.log('📡 Network went offline');
    };

    // Add event listeners
    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    // Cleanup function
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      
      if (reconnectTimeoutRef.current) {
        clearTimeout(reconnectTimeoutRef.current);
      }
      
      if (socketRef.current) {
        socketRef.current.disconnect();
      }
    };
  }, [url]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      disconnect();
    };
  }, []);

  // Return the interface - if we shouldn't connect, return no-op functions
  if (!shouldConnect) {
    return {
      isConnected: false,
      lastMessage: null,
      sendMessage: () => console.warn('WebSocket not connected - URL is null'),
      joinTokenRoom: () => console.warn('WebSocket not connected - URL is null'),
      leaveTokenRoom: () => console.warn('WebSocket not connected - URL is null'),
      identifyWallet: () => console.warn('WebSocket not connected - URL is null'),
      subscribeBondingCurve: () => console.warn('WebSocket not connected - URL is null'),
      unsubscribeBondingCurve: () => console.warn('WebSocket not connected - URL is null'),
      disconnect: () => console.warn('WebSocket not connected - URL is null'),
      connect: () => console.warn('WebSocket not connected - URL is null'),
      isUsingFallback: false,
      handleOptimizedTradeUpdate: () => {},
      handleBatchUpdate: () => {},
      handleAnalyticsUpdate: () => {},
      handleSystemUpdate: () => {}
    };
  }

  return {
    isConnected,
    lastMessage,
    sendMessage,
    disconnect,
    connect,
    joinTokenRoom,
    leaveTokenRoom,
    identifyWallet,
    subscribeBondingCurve,
    unsubscribeBondingCurve,
    isUsingFallback,
    handleOptimizedTradeUpdate,
    handleBatchUpdate,
    handleAnalyticsUpdate,
    handleSystemUpdate
  };
}; 