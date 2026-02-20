import { io } from 'socket.io-client';
import memoryManager from '../utils/memoryManager.js';

// Global flag to prevent multiple connections
let globalSocketInstance = null;
let isConnecting = false;

class SocketService {
  constructor() {
    this.socket = null;
    this.isConnected = false;
    this.reconnectAttempts = 0;
    this.maxReconnectAttempts = 5;
    this.reconnectDelay = 1000;
    this.memoryManagerRefs = {
      connectionId: null,
      timerIds: []
    };
  }

  connect() {
    // Return existing global instance if available
    if (globalSocketInstance && globalSocketInstance.isConnected) {
      this.socket = globalSocketInstance.socket;
      this.isConnected = globalSocketInstance.isConnected;
      return this.socket;
    }

    // Check if window.io already exists (from useWebSocket hook)
    if (window.io && window.io.connected) {
      console.log('🔌 Socket.IO: Using existing window.io instance');
      this.socket = window.io;
      this.isConnected = true;
      globalSocketInstance = {
        socket: this.socket,
        isConnected: true
      };
      return this.socket;
    }

    // Prevent multiple simultaneous connection attempts
    if (isConnecting) {
      console.warn('🔌 Socket.IO: Connection already in progress, skipping');
      return null;
    }

    if (this.socket && this.isConnected) {
      return this.socket;
    }

    try {
      isConnecting = true;

      // Check if we're in a browser environment
      if (typeof window === 'undefined') {
        console.warn('🔌 Socket.IO: Not in browser environment, skipping connection');
        isConnecting = false;
        return null;
      }

      // Use the correct backend URL for WebSocket connections
      const backendUrl = process.env.NEXT_PUBLIC_BACKEND_URL || 'https://api.Trustfun.xyz';

      // Socket.IO will automatically handle WebSocket upgrade from HTTPS
      // No need to convert to WSS manually
      const wsUrl = backendUrl;

      // Skip WebSocket connection if we're on a static page or backend is not available
      if (window.location.pathname.includes('/static/') || !backendUrl) {
        console.warn('🔌 Socket.IO: Skipping connection for static page or missing backend URL');
        isConnecting = false;
        return null;
      }

      // Add a timeout to prevent hanging connections
      const connectionTimeout = setTimeout(() => {
        if (this.socket && !this.isConnected) {
          console.warn('🔌 Socket.IO: Connection timeout, disabling WebSocket');
          this.disconnect();
        }
      }, 15000); // 15 second timeout (increased)

      // Register timeout with memory manager
      const timeoutId = memoryManager.registerTimer(connectionTimeout, 'connection-timeout');
      this.memoryManagerRefs.timerIds.push(timeoutId);

      this.socket = io(wsUrl, {
        path: '/socket.io',
        transports: ['websocket', 'polling'], // Try WebSocket first, then polling
        timeout: 20000, // Increased timeout for better reliability
        reconnection: true,
        reconnectionAttempts: 5, // Increased attempts for better reliability
        reconnectionDelay: 1000, // Start with 1 second delay
        reconnectionDelayMax: 5000, // Max 5 second delay
        maxReconnectionAttempts: 5, // Increased max attempts
        forceNew: false, // Reuse existing connection if available
        withCredentials: true // Include credentials for CORS
      });

      // Register connection with memory manager
      this.memoryManagerRefs.connectionId = memoryManager.registerConnection(this.socket, 'socket.io');

      this.socket.on('connect', () => {
        this.isConnected = true;
        this.reconnectAttempts = 0;
        isConnecting = false;
        clearTimeout(connectionTimeout); // Clear the timeout on successful connection

        // Unregister timeout from memory manager
        memoryManager.unregisterTimer(timeoutId);
        this.memoryManagerRefs.timerIds = this.memoryManagerRefs.timerIds.filter(id => id !== timeoutId);

        // Store global instance
        globalSocketInstance = {
          socket: this.socket,
          isConnected: this.isConnected
        };
      });

      this.socket.on('disconnect', (reason) => {
        this.isConnected = false;
      });

      this.socket.on('connect_error', (error) => {
        // Log connection errors for debugging (keep critical errors)
        this.reconnectAttempts++;
        isConnecting = false;
        // Don't throw errors for connection issues, just log them
        // Set a flag to indicate connection issues without blocking the UI
        this.isConnected = false;
      });

      this.socket.on('reconnect', (attemptNumber) => {
        this.isConnected = true;
      });

      this.socket.on('reconnect_error', (error) => {
        // Reduce reconnection error spam
        if (this.reconnectAttempts < 2) {
        }
      });

      this.socket.on('reconnect_failed', () => {
        console.error('🔌 Socket.IO reconnection failed after', this.maxReconnectAttempts, 'attempts');
      });

      // Make socket available globally
      window.io = this.socket;

      return this.socket;
    } catch (error) {
      console.error('🔌 Failed to initialize Socket.IO:', error);
      isConnecting = false;
      return null;
    }
  }

  disconnect() {
    if (this.socket) {
      try {
        this.socket.disconnect();
      } catch (error) {
        console.error('🔌 Error disconnecting Socket.IO:', error);
      }

      // Unregister from memory manager
      if (this.memoryManagerRefs.connectionId) {
        memoryManager.unregisterConnection(this.memoryManagerRefs.connectionId);
        this.memoryManagerRefs.connectionId = null;
      }

      // Unregister all timers
      this.memoryManagerRefs.timerIds.forEach(timerId => {
        memoryManager.unregisterTimer(timerId);
      });
      this.memoryManagerRefs.timerIds = [];

      this.socket = null;
      this.isConnected = false;
      console.log('🔌 Socket.IO disconnected');
    }
  }

  getSocket() {
    // Return null if socket is not initialized or connected
    if (!this.socket || !this.isConnected) {
      return null;
    }
    return this.socket;
  }

  isSocketConnected() {
    return this.isConnected && this.socket?.connected;
  }

  // Helper method to emit events
  emit(event, data) {
    if (this.socket && this.isConnected) {
      this.socket.emit(event, data);
    } else {
      console.warn('🔌 Socket not connected, cannot emit event:', event);
    }
  }

  // Helper method to listen to events
  on(event, callback) {
    if (this.socket) {
      this.socket.on(event, callback);
    } else {
      console.warn('🔌 Socket not initialized, cannot listen to event:', event);
    }
  }

  // Helper method to remove event listeners
  off(event, callback) {
    if (this.socket) {
      this.socket.off(event, callback);
    }
  }
}

// Create singleton instance
const socketService = new SocketService();

export default socketService; 