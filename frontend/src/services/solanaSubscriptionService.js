import { Connection, PublicKey } from '@solana/web3.js';

// Trustfun Solana Subscription Service
// Based on Raydium's approach but adapted for Trustfun's token structure

class SolanaSubscriptionService {
  constructor() {
    this.connection = null;
    this.subscriptions = new Map(); // tokenAddress -> { subscriptionId, poolId, callbacks }
    this.poolListeners = new Map(); // poolId -> callbacks array
    this.tradeListeners = new Map(); // tokenAddress -> trade callbacks array
    this.holderListeners = new Map(); // tokenAddress -> holder callbacks array
    this.previousPoolStates = new Map(); // poolId -> previous pool state
    this.activityTracker = new Map(); // tokenAddress -> activity data
    this.isInitialized = false;
    this.activeSubscriptions = 0;

  }

  async initialize(rpcUrl = 'https://mainnet.helius-rpc.com/?api-key=27c7be83-a1d6-4853-aea0-84780643f593') {
    try {
      this.connection = new Connection(rpcUrl, 'confirmed');
      this.isInitialized = true;
      console.log('⚡ EVENT-DRIVEN ONLY: No polling - instant updates from every blockchain trade!');
    } catch (error) {
      console.error('❌ Failed to initialize Solana connection:', error);
      throw error;
    }
  }

  // Subscribe to trade events for a token
  subscribeToTrades(tokenAddress, onTrade) {
    if (!this.tradeListeners.has(tokenAddress)) {
      this.tradeListeners.set(tokenAddress, []);
    }
    this.tradeListeners.get(tokenAddress).push(onTrade);

    console.log(`📈 Subscribed to trade events for token ${tokenAddress}`);
  }

  // Unsubscribe from trade events
  unsubscribeFromTrades(tokenAddress, onTrade) {
    const listeners = this.tradeListeners.get(tokenAddress) || [];
    const filtered = listeners.filter(cb => cb !== onTrade);
    if (filtered.length === 0) {
      this.tradeListeners.delete(tokenAddress);
    } else {
      this.tradeListeners.set(tokenAddress, filtered);
    }
  }

  // Subscribe to holder updates
  subscribeToHolders(tokenAddress, onHolderUpdate) {
    if (!this.holderListeners.has(tokenAddress)) {
      this.holderListeners.set(tokenAddress, []);
    }
    this.holderListeners.get(tokenAddress).push(onHolderUpdate);

    console.log(`👥 Subscribed to holder events for token ${tokenAddress}`);
  }

  // Unsubscribe from holder updates
  unsubscribeFromHolders(tokenAddress, onHolderUpdate) {
    const listeners = this.holderListeners.get(tokenAddress) || [];
    const filtered = listeners.filter(cb => cb !== onHolderUpdate);
    if (filtered.length === 0) {
      this.holderListeners.delete(tokenAddress);
    } else {
      this.holderListeners.set(tokenAddress, filtered);
    }
  }

  // Detect trades from pool state changes
  detectTrade(poolId, tokenAddress, currentPoolData, previousPoolData) {
    if (!previousPoolData) return null;

    // Compare virtual reserves to detect trade
    const virtualAChanged = currentPoolData.virtualA !== previousPoolData.virtualA;
    const virtualBChanged = currentPoolData.virtualB !== previousPoolData.virtualB;

    if (virtualAChanged || virtualBChanged) {
      // Calculate trade details
      const currentPrice = this.calculatePrice(currentPoolData);
      const previousPrice = this.calculatePrice(previousPoolData);

      // Determine trade type based on reserve changes
      let tradeType = 'unknown';
      let amount = 0;

      if (currentPoolData.virtualA > previousPoolData.virtualA) {
        // SOL was added (buy)
        tradeType = 'buy';
        amount = currentPoolData.virtualA - previousPoolData.virtualA;
      } else if (currentPoolData.virtualA < previousPoolData.virtualA) {
        // SOL was removed (sell)
        tradeType = 'sell';
        amount = previousPoolData.virtualA - currentPoolData.virtualA;
      }

      return {
        tokenAddress,
        poolId,
        type: tradeType,
        amount: Math.abs(amount),
        price: currentPrice,
        previousPrice,
        timestamp: Date.now(),
        solAmount: Math.abs(currentPoolData.virtualA - previousPoolData.virtualA)
      };
    }

    return null;
  }

  // Subscribe to a token's bonding curve for real-time updates
  async subscribeToToken(tokenAddress, poolId, onUpdate) {
    if (!this.isInitialized || !this.connection) {
      console.warn('⚠️ Solana service not initialized');
      return null;
    }

    try {
      const tokenKey = tokenAddress.toString();

      // Remove existing subscription for this token
      if (this.subscriptions.has(tokenKey)) {
        this.unsubscribeFromToken(tokenAddress);
      }

      console.log(`🔌 Subscribing to token ${tokenKey} on pool ${poolId}`);

      // Subscribe to account changes on the pool
      const subscriptionId = this.connection.onAccountChange(
        new PublicKey(poolId),
        (accountInfo) => {
          try {
            // Decode pool data (simplified - would need Trustfun's pool structure)
            const poolData = this.decodePoolData(accountInfo.data);

            if (poolData) {
              // Get previous pool state for trade detection
              const previousPoolData = this.previousPoolStates.get(poolId);

              // Store current state for next comparison
              this.previousPoolStates.set(poolId, { ...poolData });

              // Calculate real-time price from bonding curve
              const price = this.calculatePrice(poolData);
              const marketCap = this.calculateMarketCap(price, poolData.supply);

              // Detect and notify trade events
              const trade = this.detectTrade(poolId, tokenAddress, poolData, previousPoolData);
              if (trade) {
                console.log(`📈 Trade detected:`, trade);

                // Notify trade event subscribers
                const tradeCallbacks = this.tradeListeners.get(tokenAddress) || [];
                tradeCallbacks.forEach(callback => {
                  try {
                    callback(trade);
                  } catch (error) {
                    console.error('❌ Error in trade callback:', error);
                  }
                });

                // Also notify holder update subscribers (since trades can change holder counts)
                // This will trigger useHolders to refresh
                const holderCallbacks = this.holderListeners.get(tokenAddress) || [];
                holderCallbacks.forEach(callback => {
                  try {
                    callback({
                      tokenAddress,
                      type: 'trade_detected',
                      timestamp: Date.now(),
                      // Include trade info that might affect holders
                      trade: trade
                    });
                  } catch (error) {
                    console.error('❌ Error in holder callback:', error);
                  }
                });
              }

              // Notify price update subscribers
              const callbacks = this.poolListeners.get(poolId) || [];
              callbacks.forEach(callback => {
                callback({
                  tokenAddress,
                  poolId,
                  price,
                  marketCap,
                  supply: poolData.supply,
                  virtualA: poolData.virtualA,
                  virtualB: poolData.virtualB,
                  timestamp: Date.now()
                });
              });

              // Call specific token callback
              if (onUpdate) {
                onUpdate({
                  tokenAddress,
                  price,
                  marketCap,
                  timestamp: Date.now()
                });
              }
            }
          } catch (error) {
            console.error(`❌ Error processing account change for ${tokenKey}:`, error);
          }
        },
        { commitment: 'confirmed' }
      );

      // Store subscription info
      this.subscriptions.set(tokenKey, {
        subscriptionId,
        poolId,
        tokenAddress,
        callbacks: onUpdate ? [onUpdate] : []
      });

      this.activeSubscriptions++;
      console.log(`✅ Subscribed to ${tokenKey} (total: ${this.activeSubscriptions})`);

      return subscriptionId;

    } catch (error) {
      console.error(`❌ Failed to subscribe to token ${tokenAddress}:`, error);
      return null;
    }
  }

  // Unsubscribe from a token
  unsubscribeFromToken(tokenAddress) {
    const tokenKey = tokenAddress.toString();
    const subscription = this.subscriptions.get(tokenKey);

    if (subscription && this.connection) {
      try {
        this.connection.removeAccountChangeListener(subscription.subscriptionId);
        this.subscriptions.delete(tokenKey);
        this.activeSubscriptions--;
        console.log(`🧹 Unsubscribed from ${tokenKey} (remaining: ${this.activeSubscriptions})`);
      } catch (error) {
        console.error(`❌ Error unsubscribing from ${tokenKey}:`, error);
      }
    }
  }

  // Add a listener for pool updates
  addPoolListener(poolId, callback) {
    const current = this.poolListeners.get(poolId) || [];
    this.poolListeners.set(poolId, [...current, callback]);
  }

  // Remove a pool listener
  removePoolListener(poolId, callback) {
    const current = this.poolListeners.get(poolId) || [];
    this.poolListeners.set(poolId, current.filter(cb => cb !== callback));
  }

  // Decode pool data from account info (would need to be adapted for Trustfun's pool structure)
  decodePoolData() {
    try {
      // This is a simplified decoder - would need Trustfun's specific pool layout
      // For now, return mock data structure
      return {
        supply: 1000000000, // Example supply
        virtualA: 1000000,  // Virtual reserves
        virtualB: 500000,
        mintDecimalsA: 6,
        mintDecimalsB: 9
      };
    } catch (error) {
      console.error('❌ Error decoding pool data:', error);
      return null;
    }
  }

  // Calculate price from bonding curve (simplified AMM formula)
  calculatePrice(poolData) {
    try {
      // Price = virtualB / virtualA (simplified)
      // In reality, this would be more complex based on the curve type
      const price = poolData.virtualB / poolData.virtualA;

      // Adjust for decimals
      const adjustedPrice = price * Math.pow(10, poolData.mintDecimalsB - poolData.mintDecimalsA);

      return adjustedPrice;
    } catch (error) {
      console.error('❌ Error calculating price:', error);
      return 0;
    }
  }

  // Calculate market cap
  calculateMarketCap(price, supply) {
    return price * supply;
  }


  // Get subscription stats
  getStats() {
    return {
      activeSubscriptions: this.activeSubscriptions,
      totalTokens: this.subscriptions.size,
      activityTrackedTokens: this.activityTracker.size,
      isInitialized: this.isInitialized
    };
  }

  // Cleanup all subscriptions
  async cleanup() {
    console.log('🧹 Cleaning up Solana subscriptions...');

    for (const [tokenKey, subscription] of this.subscriptions) {
      try {
        if (this.connection) {
          this.connection.removeAccountChangeListener(subscription.subscriptionId);
        }
      } catch (error) {
        console.error(`❌ Error cleaning up subscription for ${tokenKey}:`, error);
      }
    }

    this.subscriptions.clear();
    this.poolListeners.clear();
    this.tradeListeners.clear();
    this.previousPoolStates.clear();
    this.activeSubscriptions = 0;

    console.log('✅ Solana subscriptions cleaned up');
  }
}

// Export singleton instance
const solanaSubscriptionService = new SolanaSubscriptionService();
export default solanaSubscriptionService;
