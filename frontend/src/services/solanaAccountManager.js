/**
 * Solana Account Change Manager
 * Handles native Solana account change subscriptions for real-time balance updates
 * Based on pump.fun architecture patterns
 */

import { Connection, PublicKey } from '@solana/web3.js';

class SolanaAccountManager {
  constructor() {
    this.connection = null;
    this.isConnected = false;

    // Subscription tracking with reference counting
    this.accountSubscriptions = new Map(); // accountAddress -> {subscriptionId, handlers, refCount}
    this.componentSubscriptions = new Map(); // componentId -> Set of accountAddresses
    this.handlers = new Map(); // componentId -> {accountAddress, handler}

    // Connection configuration
    this.rpcUrl = process.env.NEXT_PUBLIC_SOLANA_RPC_URL || 'https://mainnet.helius-rpc.com/?api-key=27c7be83-a1d6-4853-aea0-84780643f593';
    this.connectionOptions = {
      commitment: 'confirmed',
      wsEndpoint: this.rpcUrl.replace('https://', 'wss://').replace('http://', 'ws://')
    };
  }

  async connect() {
    if (this.isConnected) {
      return this.connection;
    }

    try {
      console.log('🔌 Solana Account Manager: Connecting to', this.rpcUrl);

      this.connection = new Connection(this.rpcUrl, this.connectionOptions);
      this.isConnected = true;

      console.log('✅ Solana Account Manager: Connected successfully');
      return this.connection;
    } catch (error) {
      console.error('❌ Solana Account Manager: Connection failed:', error);
      this.isConnected = false;
      throw error;
    }
  }

  async subscribeToAccountChanges(accountAddress, handler, componentId) {
    if (!this.isConnected) {
      console.warn('⚠️ Solana Account Manager: Not connected, cannot subscribe to account changes');
      return null;
    }

    if (!componentId) {
      console.error('❌ Solana Account Manager: Component ID required for subscription');
      return null;
    }

    try {
      const publicKey = new PublicKey(accountAddress);

      if (this.accountSubscriptions.has(accountAddress)) {
        // Add handler to existing subscription
        const subscription = this.accountSubscriptions.get(accountAddress);
        subscription.handlers.set(componentId, handler);
        subscription.refCount++;

        // Track component subscription
        if (!this.componentSubscriptions.has(componentId)) {
          this.componentSubscriptions.set(componentId, new Set());
        }
        this.componentSubscriptions.get(componentId).add(accountAddress);

        return componentId;
      } else {
        // Create new subscription
        const subscriptionId = this.connection.onAccountChange(publicKey, (accountInfo) => {
          const subscription = this.accountSubscriptions.get(accountAddress);
          if (subscription) {
            // Broadcast to all handlers
            subscription.handlers.forEach((handler, componentId) => {
              try {
                const balance = accountInfo.lamports / 1e9; // Convert lamports to SOL
                handler({
                  address: accountAddress,
                  balance,
                  lamports: accountInfo.lamports,
                  accountInfo,
                  timestamp: Date.now()
                });
              } catch (error) {
                console.error(`❌ Solana Account Manager: Handler error for ${componentId} on ${accountAddress}:`, error);
              }
            });
          }
        });

        const handlers = new Map();
        handlers.set(componentId, handler);

        this.accountSubscriptions.set(accountAddress, {
          subscriptionId,
          handlers,
          refCount: 1
        });

        // Track component subscription
        if (!this.componentSubscriptions.has(componentId)) {
          this.componentSubscriptions.set(componentId, new Set());
        }
        this.componentSubscriptions.get(componentId).add(accountAddress);

        return componentId;
      }
    } catch (error) {
      console.error(`❌ Solana Account Manager: Failed to subscribe to account ${accountAddress}:`, error);
      return null;
    }
  }

  async unsubscribeFromAccountChanges(accountAddress, componentId) {
    if (!componentId) {
      console.error('❌ Solana Account Manager: Component ID required for unsubscription');
      return;
    }

    const subscription = this.accountSubscriptions.get(accountAddress);
    if (!subscription) {
      console.warn('⚠️ Solana Account Manager: No subscription found for', accountAddress);
      return;
    }

    // Remove handler
    const hadHandler = subscription.handlers.has(componentId);
    subscription.handlers.delete(componentId);

    if (hadHandler) {
      subscription.refCount--;

      // Remove from component tracking
      const componentAccounts = this.componentSubscriptions.get(componentId);
      if (componentAccounts) {
        componentAccounts.delete(accountAddress);
        if (componentAccounts.size === 0) {
          this.componentSubscriptions.delete(componentId);
        }
      }
    }

    // Only unsubscribe if no more handlers
    if (subscription.handlers.size === 0) {
      try {
        this.connection.removeAccountChangeListener(subscription.subscriptionId);
        this.accountSubscriptions.delete(accountAddress);
        console.log(`✅ Solana Account Manager: Unsubscribed from: ${accountAddress}`);
      } catch (error) {
        console.warn('⚠️ Solana Account Manager: Error unsubscribing from', accountAddress, error);
        // Clean up anyway
        this.accountSubscriptions.delete(accountAddress);
      }
    } else {
    }
  }

  // Clean up all subscriptions for a component
  async cleanupComponent(componentId) {
    const componentAccounts = this.componentSubscriptions.get(componentId);
    if (!componentAccounts) return;

    console.log(`🧹 Solana Account Manager: Cleaning up ${componentAccounts.size} account subscriptions for component: ${componentId}`);

    const unsubscribePromises = Array.from(componentAccounts).map(accountAddress =>
      this.unsubscribeFromAccountChanges(accountAddress, componentId)
    );

    await Promise.all(unsubscribePromises);
  }

  // Get subscription statistics
  getStats() {
    const stats = {
      isConnected: this.isConnected,
      totalAccountSubscriptions: this.accountSubscriptions.size,
      totalHandlers: 0,
      totalComponents: this.componentSubscriptions.size,
      subscriptions: {}
    };

    this.accountSubscriptions.forEach((subscription, accountAddress) => {
      stats.totalHandlers += subscription.handlers.size;
      stats.subscriptions[accountAddress] = {
        refCount: subscription.refCount,
        handlerCount: subscription.handlers.size,
        componentIds: Array.from(subscription.handlers.keys())
      };
    });

    return stats;
  }

  // Disconnect
  async disconnect() {
    if (this.connection) {
      // Clean up all subscriptions
      this.accountSubscriptions.forEach((subscription, accountAddress) => {
        try {
          this.connection.removeAccountChangeListener(subscription.subscriptionId);
        } catch (error) {
          console.warn('⚠️ Solana Account Manager: Error removing listener for', accountAddress, error);
        }
      });

      this.accountSubscriptions.clear();
      this.componentSubscriptions.clear();
      this.handlers.clear();
    }

    this.connection = null;
    this.isConnected = false;
    console.log('🔌 Solana Account Manager: Disconnected');
  }
}

// Create singleton instance
const solanaAccountManager = new SolanaAccountManager();

export { solanaAccountManager };
