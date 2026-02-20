import { Connection, PublicKey } from '@solana/web3.js';
import { calculatePrice, calculateBondingCurvePercent } from '../utils/bonding-curve.js';
import cacheService from '../services/cache-service.js';

import logger from '../utils/logger.js';

// Store wallet balances for comparison
const walletBalances = new Map();

// Store token state for real-time updates
const tokenStates = new Map();

// Connection tracking for memory leak prevention
const activeConnections = new Map();
const connectionIntervals = new Map();
const walletSubscriptions = new Map();

// Memory leak prevention: Track all resources
const memoryLeakTracker = {
  socketEventListeners: new Map(), // Track socket event listeners
  roomSubscriptions: new Map(),    // Track room subscriptions
  balanceCheckIntervals: new Set(), // Track balance check intervals
  tokenUpdateIntervals: new Set(),  // Track token update intervals
  connectionTimestamps: new Map(),  // Track connection timestamps
  lastCleanup: Date.now(),
  cleanupInterval: null,
  memoryCheckInterval: null
};

// Memory leak detection thresholds
const MEMORY_THRESHOLDS = {
  MAX_CONNECTIONS: 1000,
  MAX_WALLET_SUBSCRIPTIONS: 500,
  MAX_TOKEN_STATES: 200,
  MAX_INTERVALS: 100,
  CLEANUP_INTERVAL: 30000, // 30 seconds
  MEMORY_CHECK_INTERVAL: 60000, // 1 minute
  CONNECTION_TIMEOUT: 300000, // 5 minutes
  MAX_MEMORY_USAGE: 100 * 1024 * 1024 // 100MB
};

// Helper function to fetch SOL balance
const HELIUS_RPC = process.env.SOLANA_RPC_URL || 'https://api.devnet.solana.com';
const TRITON_RPC = 'https://rpc.triton.one/solana';

async function getSolBalance(wallet) {
  try {
    let connection = new Connection(HELIUS_RPC, 'confirmed');
    const publicKey = new PublicKey(wallet);
    let balanceLamports;
    try {
      balanceLamports = await connection.getBalance(publicKey);
    } catch (e) {
      console.error('❌ [BACKEND] Helius RPC failed, trying Triton...', e);
      connection = new Connection(TRITON_RPC, 'confirmed');
      balanceLamports = await connection.getBalance(publicKey);
    }
    const balanceSol = balanceLamports / 1e9; // Convert lamports to SOL
    // Check for potential decimal issues
    if (balanceLamports > 0 && balanceSol === 0) {
      console.error(`⚠️ [BACKEND] WARNING: Raw balance > 0 but converted SOL = 0! Raw: ${balanceLamports}, Converted: ${balanceSol}`);
    }
    return balanceSol;
  } catch (e) {
    console.error('❌ [BACKEND] Error fetching SOL balance for', wallet, e);
    return 0;
  }
}

// Enhanced cleanup function for wallet resources
function cleanupWalletResources(wallet) {

  // Remove from wallet balances
  walletBalances.delete(wallet);

  // Clear any wallet-specific intervals
  const walletInterval = walletSubscriptions.get(wallet);
  if (walletInterval) {
    clearInterval(walletInterval);
    walletSubscriptions.delete(wallet);
    memoryLeakTracker.balanceCheckIntervals.delete(walletInterval);
  }

  // Remove from active connections tracking
  activeConnections.delete(wallet);

  // Remove from memory leak tracker
  memoryLeakTracker.connectionTimestamps.delete(wallet);
}

// Enhanced cleanup function for token resources
function cleanupTokenResources(tokenAddress, ioInstance) {

  // Clear any token-specific intervals
  const tokenInterval = connectionIntervals.get(tokenAddress);
  if (tokenInterval) {
    clearInterval(tokenInterval);
    connectionIntervals.delete(tokenAddress);
    memoryLeakTracker.tokenUpdateIntervals.delete(tokenInterval);
  }

  // Optionally remove token state if no active subscribers
  if (ioInstance) {
    const rooms = ioInstance.sockets.adapter.rooms;
    const tokenRoom = `token:${tokenAddress}`;
    const bondingCurveRoom = `bondingCurve:${tokenAddress}`;

    if (!rooms.has(tokenRoom) && !rooms.has(bondingCurveRoom)) {
      tokenStates.delete(tokenAddress);
      memoryLeakTracker.roomSubscriptions.delete(tokenAddress);
    }
  }
}

// Handle token address transition (placeholder → real address)
function handleTokenAddressTransition(io, oldAddress, newAddress, tokenData) {

  const rooms = io.sockets.adapter.rooms;
  const oldTokenRoom = `token:${oldAddress}`;
  const oldBondingCurveRoom = `bondingCurve:${oldAddress}`;
  const newTokenRoom = `token:${newAddress}`;
  const newBondingCurveRoom = `bondingCurve:${newAddress}`;

  // Get all sockets in the old rooms
  const oldTokenSockets = rooms.get(oldTokenRoom) || new Set();
  const oldBondingCurveSockets = rooms.get(oldBondingCurveRoom) || new Set();


  // Migrate token room subscribers
  for (const socketId of oldTokenSockets) {
    const socket = io.sockets.sockets.get(socketId);
    if (socket) {
      // Leave old room
      socket.leave(oldTokenRoom);

      // Join new room
      socket.join(newTokenRoom);

      // Update connection info
      const connectionInfo = activeConnections.get(socketId);
      if (connectionInfo) {
        connectionInfo.rooms.delete(oldTokenRoom);
        connectionInfo.rooms.add(newTokenRoom);
        connectionInfo.tokens.delete(oldAddress);
        connectionInfo.tokens.add(newAddress);
      }

      // Notify client about address change
      socket.emit('tokenAddressChanged', {
        oldAddress,
        newAddress,
        tokenData,
        message: 'Token has been deployed with a new address'
      });

    }
  }

  // Migrate bonding curve room subscribers
  for (const socketId of oldBondingCurveSockets) {
    const socket = io.sockets.sockets.get(socketId);
    if (socket) {
      // Leave old room
      socket.leave(oldBondingCurveRoom);

      // Join new room
      socket.join(newBondingCurveRoom);

      // Update connection info
      const connectionInfo = activeConnections.get(socketId);
      if (connectionInfo) {
        connectionInfo.rooms.delete(oldBondingCurveRoom);
        connectionInfo.rooms.add(newBondingCurveRoom);
        connectionInfo.tokens.delete(oldAddress);
        connectionInfo.tokens.add(newAddress);
      }

    }
  }

  // Migrate token state
  const oldState = tokenStates.get(oldAddress);
  if (oldState) {
    tokenStates.set(newAddress, oldState);
    tokenStates.delete(oldAddress);
  }

  // Migrate memory leak tracking
  const oldSubscriptionTime = memoryLeakTracker.roomSubscriptions.get(oldAddress);
  if (oldSubscriptionTime) {
    memoryLeakTracker.roomSubscriptions.set(newAddress, oldSubscriptionTime);
    memoryLeakTracker.roomSubscriptions.delete(oldAddress);
  }

  // Clean up old rooms if empty
  if (oldTokenSockets.size === 0) {
    cleanupTokenResources(oldAddress, io);
  }

}

// Export the transition handler for use in other modules
export { handleTokenAddressTransition };

// Enhanced memory leak monitoring
function logConnectionStats(ioInstance) {
  const stats = {
    activeConnections: activeConnections.size,
    walletBalances: walletBalances.size,
    tokenStates: tokenStates.size,
    walletSubscriptions: walletSubscriptions.size,
    connectionIntervals: connectionIntervals.size,
    totalSockets: ioInstance ? ioInstance.engine.clientsCount : 0,
    // Memory leak tracker stats
    socketEventListeners: memoryLeakTracker.socketEventListeners.size,
    roomSubscriptions: memoryLeakTracker.roomSubscriptions.size,
    balanceCheckIntervals: memoryLeakTracker.balanceCheckIntervals.size,
    tokenUpdateIntervals: memoryLeakTracker.tokenUpdateIntervals.size,
    connectionTimestamps: memoryLeakTracker.connectionTimestamps.size,
    memoryUsage: process.memoryUsage()
  };


  // Alert if memory usage is high
  if (stats.activeConnections > MEMORY_THRESHOLDS.MAX_CONNECTIONS ||
    stats.totalSockets > 500 ||
    stats.memoryUsage.heapUsed > MEMORY_THRESHOLDS.MAX_MEMORY_USAGE) {
    console.warn(`⚠️ [BACKEND] High memory usage detected:`, stats);
    performMemoryLeakCleanup(ioInstance);
  }
}

// Memory leak cleanup function
function performMemoryLeakCleanup(ioInstance) {

  const now = Date.now();
  let cleanedCount = 0;

  // Clean up old connections
  for (const [socketId, timestamp] of memoryLeakTracker.connectionTimestamps.entries()) {
    if (now - timestamp > MEMORY_THRESHOLDS.CONNECTION_TIMEOUT) {
      const connInfo = activeConnections.get(socketId);
      if (connInfo) {
        // Force disconnect old connections
        const socket = ioInstance.sockets.sockets.get(socketId);
        if (socket) {
          socket.disconnect(true);
        }
        activeConnections.delete(socketId);
        memoryLeakTracker.connectionTimestamps.delete(socketId);
        cleanedCount++;
      }
    }
  }

  // Clean up unused token states
  if (ioInstance) {
    const rooms = ioInstance.sockets.adapter.rooms;
    for (const [tokenId] of tokenStates.entries()) {
      const tokenRoom = `token:${tokenId}`;
      const bondingCurveRoom = `bondingCurve:${tokenId}`;

      if (!rooms.has(tokenRoom) && !rooms.has(bondingCurveRoom)) {
        tokenStates.delete(tokenId);
        memoryLeakTracker.roomSubscriptions.delete(tokenId);
        cleanedCount++;
      }
    }
  }

  // Clean up unused wallet balances
  for (const [wallet] of walletBalances.entries()) {
    if (!walletSubscriptions.has(wallet)) {
      walletBalances.delete(wallet);
      cleanedCount++;
    }
  }

  memoryLeakTracker.lastCleanup = now;
}

// Initialize memory leak monitoring
function initializeMemoryLeakMonitoring(ioInstance) {
  // Periodic cleanup
  memoryLeakTracker.cleanupInterval = setInterval(() => {
    performMemoryLeakCleanup(ioInstance);
  }, MEMORY_THRESHOLDS.CLEANUP_INTERVAL);

  // Memory usage monitoring
  memoryLeakTracker.memoryCheckInterval = setInterval(() => {
    const memoryUsage = process.memoryUsage();
    if (memoryUsage.heapUsed > MEMORY_THRESHOLDS.MAX_MEMORY_USAGE) {
      console.warn(`⚠️ [BACKEND] High memory usage detected: ${(memoryUsage.heapUsed / 1024 / 1024).toFixed(2)}MB`);
      performMemoryLeakCleanup(ioInstance);
    }
  }, MEMORY_THRESHOLDS.MEMORY_CHECK_INTERVAL);

}

// Cleanup function to clear intervals
function cleanupMemoryLeakIntervals() {
  if (memoryLeakTracker.cleanupInterval) {
    clearInterval(memoryLeakTracker.cleanupInterval);
    memoryLeakTracker.cleanupInterval = null;
  }
  if (memoryLeakTracker.memoryCheckInterval) {
    clearInterval(memoryLeakTracker.memoryCheckInterval);
    memoryLeakTracker.memoryCheckInterval = null;
  }
}

// Cleanup function for socket event listeners
function cleanupSocketEventListeners(socketId) {
  const listeners = memoryLeakTracker.socketEventListeners.get(socketId);
  if (listeners) {
    listeners.forEach(({ event, listener }) => {
      // Note: Socket.IO automatically removes listeners on disconnect
      // This is just for tracking purposes
    });
    memoryLeakTracker.socketEventListeners.delete(socketId);
  }
}

// Enhanced socket event listener tracking
function trackSocketEventListener(socketId, event, listener) {
  if (!memoryLeakTracker.socketEventListeners.has(socketId)) {
    memoryLeakTracker.socketEventListeners.set(socketId, new Set());
  }

  memoryLeakTracker.socketEventListeners.get(socketId).add({
    event,
    listener,
    timestamp: Date.now()
  });
}

// Function to send token balance update to a specific wallet
function sendTokenBalanceUpdate(io, wallet, balances) {
  io.to(`wallet:${wallet}`).emit('tokenBalanceUpdate', { balances });
}

// Helper function to send SOL balance updates
function sendSolBalanceUpdate(io, wallet, currentBalance, previousBalance) {
  io.to(`wallet:${wallet}`).emit('solBalanceUpdate', {
    wallet,
    balance: currentBalance,
    previousBalance,
    change: currentBalance - previousBalance,
    timestamp: new Date().toISOString()
  });
}

// Helper function to send bonding curve updates
function sendBondingCurveUpdate(io, tokenAddress, state) {
  io.to(`bondingCurve:${tokenAddress}`).emit('bondingCurveState', {
    tokenAddress,
    ...state
  });
}

// Function to send price update with cache invalidation (supports both tokenId and tokenAddress)
function sendPriceUpdate(io, identifier, priceData) {
  // Invalidate all relevant caches for this token
  cacheService.invalidateTokenCache(identifier)
    .then(() => {
      logger.debug(`[WebSocket] Cache invalidated for token ${identifier} due to price update`);
    })
    .catch(error => {
      logger.warn(`[WebSocket] Failed to invalidate cache for token ${identifier}:`, error.message);
    });

  io.to(`token:${identifier}`).emit('priceUpdate', {
    tokenId: identifier,
    timestamp: new Date().toISOString(),
    ...priceData
  });
}

// Function to send supply update (supports both tokenId and tokenAddress)
function sendSupplyUpdate(io, identifier, supplyData) {
  io.to(`token:${identifier}`).emit('supplyUpdate', {
    tokenId: identifier,
    timestamp: new Date().toISOString(),
    ...supplyData
  });
}

// Function to send volume update with cache invalidation (supports both tokenId and tokenAddress)
function sendVolumeUpdate(io, identifier, volumeData) {
  // Invalidate token-related analytics and market caches
  cacheService.invalidateTokenCache(identifier)
    .then(() => {
      logger.debug(`[WebSocket] Token caches invalidated for ${identifier} due to volume update`);
    })
    .catch(error => {
      logger.warn(`[WebSocket] Failed to invalidate caches for token ${identifier}:`, error.message);
    });

  io.to(`token:${identifier}`).emit('volumeUpdate', {
    tokenId: identifier,
    timestamp: new Date().toISOString(),
    ...volumeData
  });
}

// Function to send holder count update (supports both tokenId and tokenAddress)
function sendHolderUpdate(io, identifier, holderData) {
  io.to(`token:${identifier}`).emit('holderUpdate', {
    tokenId: identifier,
    timestamp: new Date().toISOString(),
    ...holderData
  });
}

// Function to send trade event with cache invalidation (supports both tokenId and tokenAddress)
function sendTradeEvent(io, identifier, tradeData) {
  // Invalidate token caches impacted by trades (price, analytics, market)
  cacheService.invalidateTokenCache(identifier)
    .then(() => {
      logger.debug(`[WebSocket] Caches invalidated for token ${identifier} due to trade event`);
    })
    .catch(error => {
      logger.warn(`[WebSocket] Failed to invalidate caches for token ${identifier}:`, error.message);
    });

  io.to(`token:${identifier}`).emit('tradeEvent', {
    tokenId: identifier,
    timestamp: new Date().toISOString(),
    ...tradeData
  });

  // Also emit globally for trade feeds
  io.emit('globalTradeEvent', {
    tokenId: identifier,
    timestamp: new Date().toISOString(),
    ...tradeData
  });
}

// EVENT-DRIVEN FUNCTIONS: Replace polling with event-driven architecture

/**
 * Set up event-driven balance monitoring using Solana account change notifications
 * No more 5-second polling - uses real-time account change subscriptions
 */
function setupEventDrivenBalanceMonitoring(io) {
  const balanceSubscriptions = new Map(); // wallet -> subscription

  // Subscribe to balance changes when wallets join
  io.on('connection', (socket) => {
    socket.on('identify', async (data) => {
      if (data.wallet && !balanceSubscriptions.has(data.wallet)) {
        try {
          const connection = new Connection(HELIUS_RPC, 'confirmed');
          const publicKey = new PublicKey(data.wallet);

          // Subscribe to account changes (event-driven, no polling)
          const subscriptionId = connection.onAccountChange(
            publicKey,
            (accountInfo) => {
              const newBalance = accountInfo.lamports / 1e9;
              const previousBalance = walletBalances.get(data.wallet) || 0;

              if (Math.abs(newBalance - previousBalance) > 0.000001) {
                walletBalances.set(data.wallet, newBalance);
                sendSolBalanceUpdate(io, data.wallet, newBalance, previousBalance);
              }
            },
            'confirmed'
          );

          balanceSubscriptions.set(data.wallet, subscriptionId);

        } catch (error) {
          console.error(`❌ Failed to set up event-driven balance monitoring for ${data.wallet}:`, error);
        }
      }
    });
  });

  // Store subscriptions for cleanup
  connectionIntervals.set('balanceSubscriptions', balanceSubscriptions);
}

/**
 * Set up event-driven bonding curve updates using NATS subscriptions
 * No more 2-second polling - uses real-time trade events
 */
async function setupEventDrivenBondingCurveUpdates(io) {
  // Subscribe to trade events via NATS (event-driven, no polling)
  try {
    // Import NATS service dynamically to avoid circular dependencies
    // const natsService = await import('../services/nats-service.js');

    // natsService.default.subscribe('trustfun.token.*.trade', (data) => {
    //   const { tokenId, solInvested, tradeType } = data;

    //   if (tokenId && solInvested !== undefined) {
    //     const currentState = tokenStates.get(tokenId) || {};
    //     const updatedState = {
    //       ...currentState,
    //       solInvested,
    //       price: calculatePrice(solInvested),
    //       bondingCurvePercent: calculateBondingCurvePercent(solInvested),
    //       lastUpdated: new Date().toISOString()
    //     };
    //     
    //     tokenStates.set(tokenId, updatedState);
    //     sendBondingCurveUpdate(io, tokenId, updatedState);
    //   }
    // });

    console.log('NATS unavailable for event-driven bonding curve updates (DISABLED)');

  } catch (error) {
    console.warn('⚠️ NATS service not available for event-driven bonding curve updates:', error.message);
  }
}

// Setup Socket.IO handlers for real-time balance monitoring and bonding curve updates
export function setupWebSocketHandlers(io) {
  io.on('connection', (socket) => {
    // Performance warning: Logging every connection could cause issues with lakhs of users
    if (activeConnections.size > 10000) {
      throw new Error(`PERFORMANCE WARNING: Too many WebSocket connections (${activeConnections.size}). Logging every connection will cause performance issues.`);
    }

    // Track connection
    const connectionInfo = {
      id: socket.id,
      connectedAt: Date.now(),
      rooms: new Set(),
      wallet: null,
      tokens: new Set()
    };
    activeConnections.set(socket.id, connectionInfo);
    memoryLeakTracker.connectionTimestamps.set(socket.id, Date.now());

    // Handle wallet identification
    socket.on('identify', (data) => {
      if (data.wallet) {
        socket.join(`wallet:${data.wallet}`);
        connectionInfo.rooms.add(`wallet:${data.wallet}`);
        connectionInfo.wallet = data.wallet;
        // Performance warning: Logging every wallet join could cause issues with lakhs of users
        if (activeConnections.size > 10000) {
          throw new Error(`PERFORMANCE WARNING: Too many WebSocket connections (${activeConnections.size}). Logging every wallet join will cause performance issues.`);
        }

        // Send initial balance
        getSolBalance(data.wallet).then(balance => {
          walletBalances.set(data.wallet, balance);
          socket.emit('solBalanceUpdate', {
            wallet: data.wallet,
            balance: balance
          });
        });
      }
    });

    // Handle token room joining (standardized to use tokenAddress)
    socket.on('joinToken', (data) => {
      const tokenAddress = data.tokenAddress || data.tokenId; // Prefer tokenAddress
      if (tokenAddress) {
        socket.join(`token:${tokenAddress}`);
        connectionInfo.rooms.add(`token:${tokenAddress}`);
        connectionInfo.tokens.add(tokenAddress);
        // Performance warning: Logging every token room join could cause issues with lakhs of users
        if (activeConnections.size > 10000) {
          throw new Error(`PERFORMANCE WARNING: Too many WebSocket connections (${activeConnections.size}). Logging every token room join will cause performance issues.`);
        }

        // Send current token state if available
        const currentState = tokenStates.get(tokenAddress);
        if (currentState) {
          socket.emit('tokenState', {
            tokenAddress: tokenAddress,
            ...currentState
          });
        }
      }
    });

    // Handle token room leaving (standardized to use tokenAddress)
    socket.on('leaveToken', (data) => {
      const tokenAddress = data.tokenAddress || data.tokenId; // Prefer tokenAddress
      if (tokenAddress) {
        socket.leave(`token:${tokenAddress}`);
        connectionInfo.rooms.delete(`token:${tokenAddress}`);
        connectionInfo.tokens.delete(tokenAddress);
        // Performance warning: Logging every token room leave could cause issues with lakhs of users
        if (activeConnections.size > 10000) {
          throw new Error(`PERFORMANCE WARNING: Too many WebSocket connections (${activeConnections.size}). Logging every token room leave will cause performance issues.`);
        }

        // Cleanup token resources if no more subscribers
        cleanupTokenResources(tokenAddress, io);
      }
    });

    // Handle bonding curve state subscription (standardized to use tokenAddress)
    socket.on('subscribeBondingCurve', (data) => {
      const tokenAddress = data.tokenAddress || data.tokenId; // Prefer tokenAddress
      if (tokenAddress) {
        socket.join(`bondingCurve:${tokenAddress}`);
        connectionInfo.rooms.add(`bondingCurve:${tokenAddress}`);
        connectionInfo.tokens.add(tokenAddress);
        // Performance warning: Logging every bonding curve subscription could cause issues with lakhs of users
        if (activeConnections.size > 10000) {
          throw new Error(`PERFORMANCE WARNING: Too many WebSocket connections (${activeConnections.size}). Logging every bonding curve subscription will cause performance issues.`);
        }

        // Send current bonding curve state
        const currentState = tokenStates.get(tokenAddress);
        if (currentState) {
          socket.emit('bondingCurveState', {
            tokenAddress: tokenAddress,
            ...currentState
          });
        }
      }
    });

    // Handle bonding curve state unsubscription (standardized to use tokenAddress)
    socket.on('unsubscribeBondingCurve', (data) => {
      const tokenAddress = data.tokenAddress || data.tokenId; // Prefer tokenAddress
      if (tokenAddress) {
        socket.leave(`bondingCurve:${tokenAddress}`);
        connectionInfo.rooms.delete(`bondingCurve:${tokenAddress}`);
        connectionInfo.tokens.delete(tokenAddress);
        // Performance warning: Logging every bonding curve unsubscription could cause issues with lakhs of users
        if (activeConnections.size > 10000) {
          throw new Error(`PERFORMANCE WARNING: Too many WebSocket connections (${activeConnections.size}). Logging every bonding curve unsubscription will cause performance issues.`);
        }

        // Cleanup token resources if no more subscribers
        cleanupTokenResources(tokenAddress, io);
      }
    });

    // Handle disconnect with comprehensive cleanup
    socket.on('disconnect', (reason) => {
      // Performance warning: Logging every disconnection could cause issues with lakhs of users
      if (activeConnections.size > 10000) {
        throw new Error(`PERFORMANCE WARNING: Too many WebSocket connections (${activeConnections.size}). Logging every disconnection will cause performance issues.`);
      }

      // Get connection info before cleanup
      const connInfo = activeConnections.get(socket.id);
      if (connInfo) {

        // Cleanup wallet resources
        if (connInfo.wallet) {
          cleanupWalletResources(connInfo.wallet);
        }

        // Cleanup token resources
        connInfo.tokens.forEach(tokenId => {
          cleanupTokenResources(tokenId, io);
        });

        // Remove from active connections
        activeConnections.delete(socket.id);
      }

      // Log connection stats after cleanup
      logConnectionStats(io);
    });

    // Handle connection errors
    socket.on('error', (error) => {
      console.error(`Socket error for ${socket.id}:`, error);

      // Cleanup on error
      const connInfo = activeConnections.get(socket.id);
      if (connInfo) {
        if (connInfo.wallet) {
          cleanupWalletResources(connInfo.wallet);
        }
        activeConnections.delete(socket.id);
        cleanupSocketEventListeners(socket.id);
      }
    });
  });

  // Initialize memory leak monitoring
  initializeMemoryLeakMonitoring(io);

  // EVENT-DRIVEN UPDATES: Replace polling with event-driven architecture
  // No more polling intervals - using NATS subscriptions and Solana account change notifications

  // Set up event-driven balance monitoring (no polling)
  setupEventDrivenBalanceMonitoring(io);

  // Set up event-driven bonding curve updates (no polling)  
  setupEventDrivenBondingCurveUpdates(io).catch(error => {
    console.error('❌ Failed to set up event-driven bonding curve updates:', error);
  });

  // Log stats periodically (reduced frequency)
  const statsInterval = setInterval(() => {
    logConnectionStats(io);
  }, 60000); // Every minute instead of every 5 seconds

  connectionIntervals.set('stats', statsInterval);

  // Graceful shutdown handler with enhanced cleanup
  process.on('SIGTERM', () => {

    // Clear all intervals
    for (const [name, interval] of connectionIntervals.entries()) {
      clearInterval(interval);
    }

    // Clear all wallet subscriptions
    for (const [wallet, interval] of walletSubscriptions.entries()) {
      clearInterval(interval);
    }

    // Clear memory leak monitoring intervals
    if (memoryLeakTracker.cleanupInterval) {
      clearInterval(memoryLeakTracker.cleanupInterval);
    }
    if (memoryLeakTracker.memoryCheckInterval) {
      clearInterval(memoryLeakTracker.memoryCheckInterval);
    }

    // Clear all data structures
    walletBalances.clear();
    tokenStates.clear();
    activeConnections.clear();
    walletSubscriptions.clear();
    connectionIntervals.clear();

    // Clear memory leak tracker
    memoryLeakTracker.socketEventListeners.clear();
    memoryLeakTracker.roomSubscriptions.clear();
    memoryLeakTracker.balanceCheckIntervals.clear();
    memoryLeakTracker.tokenUpdateIntervals.clear();
    memoryLeakTracker.connectionTimestamps.clear();

    process.exit(0);
  });
}

// Function to update token state (called from controllers)
export function updateTokenState(tokenId, newState) {
  const currentState = tokenStates.get(tokenId) || {};
  const updatedState = {
    ...currentState,
    ...newState,
    lastUpdated: new Date().toISOString()
  };

  tokenStates.set(tokenId, updatedState);
  memoryLeakTracker.roomSubscriptions.set(tokenId, Date.now());
  return updatedState;
}

// Function to broadcast bonding curve update
export function broadcastBondingCurveUpdate(io, tokenId, state) {
  const updatedState = updateTokenState(tokenId, state);
  sendBondingCurveUpdate(io, tokenId, updatedState);
  return updatedState;
}

// Function to broadcast price update
export function broadcastPriceUpdate(io, tokenId, priceData) {
  sendPriceUpdate(io, tokenId, priceData);
  updateTokenState(tokenId, { price: priceData.price });
}

// Function to broadcast supply update
export function broadcastSupplyUpdate(io, tokenId, supplyData) {
  sendSupplyUpdate(io, tokenId, supplyData);
  updateTokenState(tokenId, {
    currentSupply: supplyData.currentSupply,
    solInvested: supplyData.solInvested
  });
}

// Function to broadcast volume update
export function broadcastVolumeUpdate(io, tokenId, volumeData) {
  sendVolumeUpdate(io, tokenId, volumeData);
  updateTokenState(tokenId, { volume: volumeData.volume });
}

// Function to broadcast holder update
export function broadcastHolderUpdate(io, tokenId, holderData) {
  sendHolderUpdate(io, tokenId, holderData);
  // Removed: totalHolders update (now real-time from blockchain)
}

// Function to broadcast trade event
export function broadcastTradeEvent(io, tokenId, tradeData) {
  sendTradeEvent(io, tokenId, tradeData);

  // Update token state with new volume and supply
  const currentState = tokenStates.get(tokenId) || {};
  const updatedState = {
    ...currentState,
    volume: (currentState.volume || 0) + (tradeData.usdValue || 0),
    lastTrade: tradeData,
    lastUpdated: new Date().toISOString()
  };

  tokenStates.set(tokenId, updatedState);
}

export {
  sendTokenBalanceUpdate,
  sendSolBalanceUpdate,
  sendBondingCurveUpdate,
  sendPriceUpdate,
  sendSupplyUpdate,
  sendVolumeUpdate,
  sendHolderUpdate,
  sendTradeEvent
};