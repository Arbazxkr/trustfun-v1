/**
 * WebSocket Signing Client for Fast Custodial Trading
 * Enables sub-second custodial wallet transactions via persistent WebSocket connection
 */

import { io } from 'socket.io-client';

class WebSocketSigningClient {
  constructor() {
    this.socket = null;
    this.isConnected = false;
    this.pendingRequests = new Map();
    this.requestId = 0;
    this.reconnectAttempts = 0;
    this.maxReconnectAttempts = 5;
    this.reconnectDelay = 1000; // Start with 1s, exponential backoff
  }

  /**
   * Connect to WebSocket signing service
   */
  async connect() {
    if (this.socket?.connected) return true;

    const backendUrl = process.env.NEXT_PUBLIC_API_URL || 'https://api.Trustfun.xyz';

    return new Promise((resolve, reject) => {
      try {
        // Connect to the '/signing' namespace for custodial wallet operations
        this.socket = io(`${backendUrl}/signing`, {
          transports: ['websocket', 'polling'],
          timeout: 5000,
          forceNew: true,
          reconnection: true,
          reconnectionAttempts: this.maxReconnectAttempts,
          reconnectionDelay: this.reconnectDelay,
        });

        this.socket.on('connect', () => {
          console.log('🔌 WebSocket signing client connected');
          this.isConnected = true;
          this.reconnectAttempts = 0;
          resolve(true);
        });

        this.socket.on('disconnect', (reason) => {
          console.log('🔌 WebSocket signing client disconnected:', reason);
          this.isConnected = false;
        });

        this.socket.on('connect_error', (error) => {
          console.error('🔌 WebSocket signing connection error:', error);
          this.reconnectAttempts++;

          if (this.reconnectAttempts >= this.maxReconnectAttempts) {
            reject(new Error('Failed to connect to signing service'));
          }
        });

        this.socket.on('signed_transaction', (data) => {
          this.handleSignedTransaction(data);
        });

        this.socket.on('signing_error', (data) => {
          this.handleSigningError(data);
        });

        // Timeout after 10 seconds
        setTimeout(() => {
          if (!this.isConnected) {
            reject(new Error('WebSocket connection timeout'));
          }
        }, 10000);

      } catch (error) {
        reject(error);
      }
    });
  }

  /**
   * Request transaction signing for custodial wallet
   */
  async signTransaction(transactionData, userId, tokenAddress) {
    if (!this.socket?.connected) {
      await this.connect();
    }

    return new Promise((resolve, reject) => {
      const requestId = ++this.requestId;

      // Store promise handlers
      this.pendingRequests.set(requestId, { resolve, reject, timeout: null });

      // Set timeout (15 seconds for custodial signing)
      const timeout = setTimeout(() => {
        this.pendingRequests.delete(requestId);
        reject(new Error('Transaction signing timeout'));
      }, 15000);

      this.pendingRequests.get(requestId).timeout = timeout;

      // Send signing request
      this.socket.emit('sign_transaction', {
        requestId,
        transactionData,
        userId,
        tokenAddress,
        timestamp: Date.now()
      });
    });
  }

  /**
   * Handle signed transaction response
   */
  handleSignedTransaction(data) {
    const { requestId, signedTransaction, signature } = data;
    const request = this.pendingRequests.get(requestId);

    if (request) {
      clearTimeout(request.timeout);
      this.pendingRequests.delete(requestId);
      request.resolve({ signedTransaction, signature });
    }
  }

  /**
   * Handle signing error
   */
  handleSigningError(data) {
    const { requestId, error } = data;
    const request = this.pendingRequests.get(requestId);

    if (request) {
      clearTimeout(request.timeout);
      this.pendingRequests.delete(requestId);
      request.reject(new Error(error || 'Transaction signing failed'));
    }
  }

  /**
   * Check connection status
   */
  getConnectionStatus() {
    return {
      connected: this.isConnected,
      reconnectAttempts: this.reconnectAttempts,
      pendingRequests: this.pendingRequests.size
    };
  }

  /**
   * Disconnect from service
   */
  disconnect() {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
      this.isConnected = false;
    }

    // Reject all pending requests
    for (const [requestId, request] of this.pendingRequests) {
      clearTimeout(request.timeout);
      request.reject(new Error('WebSocket signing service disconnected'));
    }
    this.pendingRequests.clear();
  }
}

// Export singleton instance
const websocketSigningClient = new WebSocketSigningClient();
export default websocketSigningClient;
