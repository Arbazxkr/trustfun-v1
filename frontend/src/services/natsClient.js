// WebSocket client for real-time updates
class WebSocketClient {
  constructor() {
    this.connection = null;
    this.subscriptions = new Map();
    this.isConnected = false;
    this.reconnectAttempts = 0;
    this.maxReconnectAttempts = 5;
    this.reconnectDelay = 1000;
  }

  async connect() {
    try {
      // Use Socket.IO for real-time updates (not raw WebSocket)
      const backendUrl = process.env.NEXT_PUBLIC_BACKEND_URL || 'https://api.Trustfun.xyz';

      console.log('🔌 Connecting to Socket.IO for real-time updates:', backendUrl);

      // For browser environment, we need to use Socket.IO connection
      if (typeof window === 'undefined') {
        console.log('🔌 Socket.IO: Server-side rendering, skipping connection');
        return false;
      }

      // Import Socket.IO dynamically
      const { io } = await import('socket.io-client');

      // Use Socket.IO for real-time updates
      this.connection = io(backendUrl, {
        path: '/socket.io',
        transports: ['websocket', 'polling'],
        timeout: 10000,
        reconnection: true,
        reconnectionAttempts: 5,
        reconnectionDelay: 1000
      });
      this.isConnected = false;

      this.connection.on('connect', () => {
        console.log('✅ Socket.IO connection established');
        this.isConnected = true;
        this.reconnectAttempts = 0;

        // Emit a ready event so components know when to subscribe
        this.connection.emit('client-ready');
      });

      this.connection.on('disconnect', () => {
        console.log('🔌 Socket.IO connection closed');
        this.isConnected = false;
      });

      this.connection.on('connect_error', (error) => {
        console.error('❌ Socket.IO connection error:', error);
        this.isConnected = false;
      });

      return true;

    } catch (error) {
      console.error('❌ Failed to connect to WebSocket:', error);
      this.isConnected = false;

      // Attempt to reconnect
      if (this.reconnectAttempts < this.maxReconnectAttempts) {
        this.reconnectAttempts++;
        console.log(`🔄 WebSocket reconnect attempt ${this.reconnectAttempts}/${this.maxReconnectAttempts}`);

        setTimeout(() => {
          this.connect();
        }, this.reconnectDelay * this.reconnectAttempts);
      }

      return false;
    }
  }

  async publish(subject, data) {
    try {
      if (!this.isConnected || !this.connection) {
        throw new Error('Socket.IO not connected');
      }

      // Emit to Socket.IO server
      this.connection.emit('publish', {
        subject: subject,
        data: data
      });
      return true;

    } catch (error) {
      console.error(`❌ Failed to publish to ${subject}:`, error);
      throw error;
    }
  }

  async subscribe(subject, callback) {
    try {
      if (!this.isConnected || !this.connection) {
        throw new Error('Socket.IO not connected');
      }

      // Store subscription for cleanup
      this.subscriptions.set(subject, callback);

      // Listen for messages on this subject
      this.connection.on(subject, (data) => {
        try {
          callback(data, { subject });
        } catch (e) {
          console.warn('Socket.IO message handler error:', e);
        }
      });

      // Join the room for this subject
      this.connection.emit('join', { subject });

      return true;

    } catch (error) {
      console.error(`❌ Failed to subscribe to ${subject}:`, error);
      throw error;
    }
  }

  async request(subject, data, timeout = 5000) {
    try {
      if (!this.isConnected) {
        throw new Error('WebSocket not connected');
      }

      console.log(`📤 Request to ${subject}:`, data);

      // Send request message to server
      const requestMessage = {
        type: 'request',
        subject: subject,
        data: data,
        timeout: timeout
      };
      this.connection.send(JSON.stringify(requestMessage));

      // For now, return a simple response (you can implement proper request-response)
      return { success: true, data: { message: 'Request sent' } };

    } catch (error) {
      console.error(`❌ Failed to request from ${subject}:`, error);
      throw error;
    }
  }

  async unsubscribe(subject) {
    try {
      const callback = this.subscriptions.get(subject);
      if (callback) {
        // Leave the room for this subject
        this.connection.emit('leave', { subject });

        // Remove the event listener
        this.connection.off(subject);

        this.subscriptions.delete(subject);
      }
    } catch (error) {
      console.error(`❌ Failed to unsubscribe from ${subject}:`, error);
    }
  }

  async disconnect() {
    try {
      if (this.connection) {
        // Clear all subscriptions
        for (const [subject] of this.subscriptions) {
          this.connection.emit('leave', { subject });
          this.connection.off(subject);
        }
        this.subscriptions.clear();

        // Disconnect Socket.IO
        this.connection.disconnect();
        this.isConnected = false;
      }
    } catch (error) {
      console.error('❌ Error closing Socket.IO connection:', error);
    }
  }

  getConnectionStatus() {
    return {
      isConnected: this.isConnected,
      subscriptions: this.subscriptions.size,
      reconnectAttempts: this.reconnectAttempts
    };
  }

  // Convenience methods for common Trustfun subjects
  async subscribeToTokenUpdates(tokenId, callback) {
    return this.subscribe(`Trustfun.token.${tokenId}.update`, callback);
  }

  async subscribeToPriceUpdates(tokenId, callback) {
    return this.subscribe(`Trustfun.token.${tokenId}.price`, callback);
  }

  async subscribeToTradeEvents(tokenId, callback) {
    return this.subscribe(`Trustfun.token.${tokenId}.trade`, callback);
  }

  async publishTokenUpdate(tokenId, data) {
    return this.publish(`Trustfun.token.${tokenId}.update`, data);
  }

  async publishPriceUpdate(tokenId, data) {
    return this.publish(`Trustfun.token.${tokenId}.price`, data);
  }

  async publishTradeEvent(tokenId, data) {
    return this.publish(`Trustfun.token.${tokenId}.trade`, data);
  }
}

// Create singleton instance
const natsClient = new WebSocketClient();

export default natsClient; 