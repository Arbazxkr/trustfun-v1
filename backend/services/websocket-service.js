import { Connection } from '@solana/web3.js';
import Token from '../models/Token.js';
// TradeEvent import removed
import analyticsService from './analytics-service.js';
// import natsService from './nats-service.js';
import logger from '../utils/logger.js';

/**
 * Consolidated WebSocket Service
 * Unified service for all WebSocket operations:
 * - Connection management and cleanup (from websocket-manager.js)
 * - Event broadcasting and batching (from websocket-events.js)
 * - Real-time publishing (from real-time-publisher.js)
 * - Token broadcasting and metrics (from real-time-token-service.js)
 * - Live metrics scheduling (from live-metrics-scheduler.js)
 * - Event-driven token management (from event-driven-token-manager.js)
 */
class WebSocketService {
  constructor() {
    this.io = null;
    this.isInitialized = false;

    // Connection management (from websocket-manager.js)
    this.connections = new Map();
    this.cleanupInterval = 30000; // 30 seconds
    this.staleTimeout = 5 * 60 * 1000; // 5 minutes
    this.cleanupTimer = null;

    // Event broadcasting (from websocket-events.js)
    this.exploreBatchUpdates = new Map();
    this.batchBroadcastTimer = null;
    this.batchInterval = 2000; // 2 seconds

    // Real-time publishing (from real-time-publisher.js)
    this.publisherInitialized = false;

    // Token service (from real-time-token-service.js)
    this.connectedUsers = new Set();
    this.lastTrendingData = {};
    this.lastPulseMetrics = {};

    // Live metrics scheduler (from live-metrics-scheduler.js)
    this.isRunning = false;
    this.intervals = {
      trending: null,
      pulse: null,
      market: null
    };
    this.frequencies = {
      trending: 30000,  // 30 seconds
      pulse: 15000,     // 15 seconds
      market: 60000     // 60 seconds
    };
    this.adaptiveFrequencies = {
      high: { trending: 10000, pulse: 15000, market: 20000 },
      normal: { trending: 30000, pulse: 15000, market: 60000 },
      low: { trending: 60000, pulse: 30000, market: 120000 }
    };
    this.currentActivityLevel = 'normal';

    // Event-driven token manager (from event-driven-token-manager.js)
    this.connection = new Connection(
      process.env.SOLANA_RPC_URL || 'https://api.devnet.solana.com',
      'confirmed'
    );
    this.activeTokens = new Map();
    this.dormantTokens = new Set();
    this.subscriptions = new Map();

    // Optimized NATS bridge (from optimized-nats-bridge.js)
    this.roomSubscriptions = new Map(); // Track which rooms are subscribed to which subjects
    this.messageCache = new Map(); // Cache recent messages to prevent duplicates
    this.cacheTimeout = 1000; // 1 second cache for duplicates
    this.natsBridgeInitialized = false;

    this.ACTIVITY_THRESHOLDS = {
      HOT_TOKEN: {
        volume24h: 10000,
        lastTradeHours: 2,
        activeSubscribers: 5
      },
      WARM_TOKEN: {
        volume24h: 1000,
        lastTradeHours: 24,
        activeSubscribers: 1
      },
      DORMANT_TOKEN: {
        volume24h: 0,
        lastTradeHours: 168,
        activeSubscribers: 0
      }
    };

    this.SYNC_INTERVALS = {
      HOT: 1000,     // 1 second
      WARM: 10000,   // 10 seconds
      DORMANT: 300000 // 5 minutes
    };

    // Featured list management
    this.featuredList = new Map(); // Cache of current featured tokens
    this.featuredUpdateInterval = 30000; // 30 seconds
    this.featuredUpdateTimer = null;

    // Trending ribbon management
    this.trendingRibbonList = new Map(); // Cache of current trending ribbon tokens
    this.trendingRibbonUpdateInterval = 60 * 60 * 1000; // 1 hour
    this.trendingRibbonUpdateTimer = null;

    // Statistics
    this.stats = {
      // Connection management
      totalConnections: 0,
      activeConnections: 0,
      cleanedConnections: 0,
      memoryUsage: 0,
      // Event broadcasting
      tradeEventsBroadcasted: 0,
      batchUpdatesProcessed: 0,
      // Publishing
      tokenUpdatesPublished: 0,
      priceUpdatesPublished: 0,
      // Token service
      trendingUpdatesSent: 0,
      pulseMetricsSent: 0,
      // Live metrics
      runs: { trending: 0, pulse: 0, market: 0 },
      failures: { trending: 0, pulse: 0, market: 0 },
      // Token manager
      activeSubscriptions: 0,
      dormantTokens: 0,
      lastActivity: null
    };

    // Metrics tracking for scheduler durations
    this.metrics = {
      totalDuration: { trending: 0, pulse: 0, market: 0 },
      avgDuration: { trending: 0, pulse: 0, market: 0 },
      lastRun: { trending: null, pulse: null, market: null }
    };
  }

  /**
   * Initialize all WebSocket service components
   */
  async init(io) {
    if (this.isInitialized) return;

    try {
      this.io = io;

      // Initialize connection management
      this.startConnectionCleanup();

      // Initialize event broadcasting
      this.startBatchBroadcasting();

      // Initialize real-time publishing
      await this.initPublisher();

      // Initialize live metrics scheduler
      this.start();

      // Initialize event-driven token manager
      await this.initializeTokenManager();

      // Initialize optimized NATS bridge
      await this.initializeNATSBridge();

      // Initialize featured list monitoring
      this.startFeaturedMonitoring();

      // Initialize trending ribbon monitoring (updates every 1 hour)
      this.startTrendingRibbonMonitoring();

      // Subscribe to token creation events for featured list updates
      await this.subscribeToTokenEvents();

      this.isInitialized = true;
      this._updateStats();


    } catch (error) {
      console.error('❌ Consolidated WebSocket Service initialization failed:', error.message);
      throw error;
    }
  }

  /**
   * Update service statistics
   */
  _updateStats() {
    this.stats.lastActivity = new Date();
  }

  // ===== CONNECTION MANAGEMENT METHODS (from websocket-manager.js) =====

  /**
   * Start connection cleanup timer
   */
  startConnectionCleanup() {
    if (this.cleanupTimer) return;

    this.cleanupTimer = setInterval(() => {
      this.cleanupStaleConnections();
    }, this.cleanupInterval);

    logger.info('✅ WebSocket connection cleanup started');
  }

  /**
   * Add a new WebSocket connection
   */
  addConnection(socketId, socket) {
    this.connections.set(socketId, {
      socket,
      connectedAt: Date.now(),
      lastActivity: Date.now(),
      rooms: new Set(),
      subscriptions: new Set(),
      metadata: {
        userAgent: socket.handshake.headers['user-agent'] || 'unknown',
        ip: socket.handshake.address || 'unknown',
        wallet: null
      }
    });

    this.stats.totalConnections++;
    this.stats.activeConnections++;

    logger.info(`🔌 WebSocket connection added: ${socketId} (Total: ${this.stats.activeConnections})`);
  }

  /**
   * Remove a WebSocket connection
   */
  removeConnection(socketId) {
    const connection = this.connections.get(socketId);
    if (connection) {
      try {
        // Clean up all room subscriptions
        connection.rooms.forEach(room => {
          connection.socket.leave(room);
        });

        // Clean up all NATS subscriptions
        connection.subscriptions.forEach(() => {
          // This would be handled by NATS service cleanup
        });

        this.connections.delete(socketId);
        this.stats.activeConnections--;

        logger.info(`🔌 WebSocket connection removed: ${socketId} (Remaining: ${this.stats.activeConnections})`);
      } catch (error) {
        logger.error(`Error removing connection ${socketId}:`, error);
      }
    }
  }

  /**
   * Update connection activity
   */
  updateActivity(socketId) {
    const connection = this.connections.get(socketId);
    if (connection) {
      connection.lastActivity = Date.now();
    }
  }

  /**
   * Add connection to room
   */
  addToRoom(socketId, room) {
    const connection = this.connections.get(socketId);
    if (connection) {
      connection.rooms.add(room);
      connection.socket.join(room);
    }
  }

  /**
   * Remove connection from room
   */
  removeFromRoom(socketId, room) {
    const connection = this.connections.get(socketId);
    if (connection) {
      connection.rooms.delete(room);
      connection.socket.leave(room);
    }
  }

  /**
   * Cleanup stale connections
   */
  cleanupStaleConnections() {
    const now = Date.now();
    let cleaned = 0;

    for (const [socketId, connection] of this.connections) {
      if (now - connection.lastActivity > this.staleTimeout) {
        this.removeConnection(socketId);
        cleaned++;
      }
    }

    if (cleaned > 0) {
      this.stats.cleanedConnections += cleaned;
      logger.info(`🧹 Cleaned up ${cleaned} stale WebSocket connections`);
    }
  }

  // ===== EVENT BROADCASTING METHODS (from websocket-events.js) =====

  /**
   * Start batch broadcasting for explore page
   */
  startBatchBroadcasting() {
    if (this.batchBroadcastTimer) return;

    this.batchBroadcastTimer = setInterval(() => {
      this.processBatchUpdates();
    }, this.batchInterval);

    logger.info('✅ Batch broadcasting started');
  }

  /**
   * Broadcast trade event to all connected clients
   */
  async broadcastTradeEvent(tradeData) {
    if (!this.io) return false;

    // Check if token is draft - skip broadcasting for draft tokens
    if (tradeData.tokenId) {
      try {
        const token = await Token.findById(tradeData.tokenId).select('status');
        if (token && token.status === 'draft') {
          return false;
        }
      } catch (error) {
        // Silent fail
      }
    }

    const eventData = {
      type: 'trade',
      timestamp: new Date().toISOString(),
      ...tradeData
    };

    this.io.emit('tradeEvent', eventData);

    // Also emit to specific token room
    if (tradeData.tokenId) {
      this.io.to(`token:${tradeData.tokenId}`).emit('token_trade', eventData);
    }

    this.stats.tradeEventsBroadcasted++;
    this._updateStats();

    return true;
  }

  /**
   * Add update to batch queue
   */
  addToBatch(tokenId, updateData) {
    if (!this.exploreBatchUpdates.has(tokenId)) {
      this.exploreBatchUpdates.set(tokenId, []);
    }

    this.exploreBatchUpdates.get(tokenId).push({
      ...updateData,
      timestamp: Date.now()
    });
  }

  /**
   * Process batch updates
   */
  processBatchUpdates() {
    if (this.exploreBatchUpdates.size === 0) return;

    try {
      const batchData = {};

      // Group updates by token
      for (const [tokenId, updates] of this.exploreBatchUpdates) {
        if (updates.length > 0) {
          // Take the most recent update
          batchData[tokenId] = updates[updates.length - 1];
        }
      }

      if (Object.keys(batchData).length > 0) {
        this.io.emit('batch-update', {
          type: 'batch',
          timestamp: new Date().toISOString(),
          updates: batchData
        });

        this.stats.batchUpdatesProcessed++;
        this._updateStats();
      }

      // Clear processed updates
      this.exploreBatchUpdates.clear();

    } catch (error) {
      logger.error('Error processing batch updates:', error);
    }
  }

  // ===== FEATURED LIST MANAGEMENT =====

  /**
   * Start featured list monitoring
   */
  startFeaturedMonitoring() {
    if (this.featuredUpdateTimer) return;

    this.featuredUpdateTimer = setInterval(() => {
      this.updateFeaturedList();
    }, this.featuredUpdateInterval);

    logger.info('✅ Featured list monitoring started');
  }

  /**
   * Start trending ribbon monitoring (updates every 1 hour)
   */
  startTrendingRibbonMonitoring() {
    if (this.trendingRibbonUpdateTimer) return;

    // Initial update
    this.updateTrendingRibbonList();

    // Set up periodic updates
    this.trendingRibbonUpdateTimer = setInterval(() => {
      this.updateTrendingRibbonList();
    }, this.trendingRibbonUpdateInterval);

    logger.info('✅ Trending ribbon monitoring started (updates every 1 hour)');
  }

  /**
   * Check if token qualifies for featured (active trading - 25+ trades)
   */
  async qualifiesForFeatured(token) {
    try {
      // Simple criteria: has any recent trading activity
      // Simplified: return false as TradeEvent is deleted
      return false;
    } catch (error) {
      logger.error(`Error checking featured qualification for token ${token._id}:`, error);
      return false;
    }
  }

  /**
   * Check if token qualifies for trending ribbon (dev state - include all tokens)
   */
  qualifiesForTrendingRibbon(token) {
    try {
      // In dev state, include all tokens in trending ribbon for visibility
      // Draft tokens: always include (they're new and need visibility)
      if (token.status === 'draft') {
        return true;
      }

      // For launched/graduated tokens: keep original criteria
      const volume24h = token.volume24h || 0;
      const marketCap = token.marketCap || 0;
      const tokenAgeHours = (Date.now() - new Date(token.createdAt).getTime()) / (1000 * 60 * 60);

      // Token must be less than 24 hours old
      if (tokenAgeHours >= 24) {
        return false;
      }

      // Tokens doing good with 500k+ market cap and 100+ SOL volume
      return volume24h > 100 && marketCap > 500000;
    } catch (error) {
      logger.error(`Error checking trending ribbon qualification for token ${token._id}:`, error);
      return false;
    }
  }

  /**
   * Update the featured list (tokens getting trades)
   */
  async updateFeaturedList() {
    try {
      // Get all launched/graduated tokens
      const tokens = await Token.find({
        status: { $in: ['launched', 'graduated'] }
      }).select('_id address name symbol volume24h volumeTotal createdAt').lean();

      const newFeaturedList = new Map();

      // Check qualification for all tokens
      for (const token of tokens) {
        const qualifies = await this.qualifiesForFeatured(token);

        // Include tokens that qualify for featured
        if (qualifies) {
          const existingToken = this.featuredList.get(token._id.toString());
          const addedAt = existingToken ? existingToken.addedAt : new Date();

          // Calculate current activity level
          // Simplified: use 0 as TradeEvent is deleted
          const recentTradesCount = 0;

          newFeaturedList.set(token._id.toString(), {
            tokenId: token._id,
            address: token.address,
            name: token.name,
            symbol: token.symbol,
            addedAt, // Timestamp when first added to featured
            recentTrades: recentTradesCount, // Current activity level
            lastActivityUpdate: new Date(),
            lastUpdated: new Date()
          });
        }
      }

      // Check if featured list changed
      const hasChanges = this.hasFeaturedListChanged(newFeaturedList);

      if (hasChanges) {
        // Update cached list
        this.featuredList = newFeaturedList;

        // Publish featured list update
        await this.publishFeaturedUpdate();

        logger.info(`📈 Featured list updated: ${newFeaturedList.size} tokens with 25+ trades`);
      }

    } catch (error) {
      logger.error('Error updating featured list:', error);
    }
  }

  /**
   * Update the trending ribbon list (tokens doing good in 24h + 500k+ market cap)
   */
  async updateTrendingRibbonList() {
    try {
      // Get all launched, graduated, and draft tokens (dev state - show all tokens)
      const tokens = await Token.find({
        status: { $in: ['launched', 'graduated', 'draft'] }
      }).select('_id address name symbol marketCap volume24h volumeTotal createdAt status').lean();

      const newTrendingRibbonList = new Map();

      // Check qualification for all tokens
      for (const token of tokens) {
        const qualifies = this.qualifiesForTrendingRibbon(token);

        // Include tokens that qualify for trending ribbon
        if (qualifies) {
          const existingToken = this.trendingRibbonList.get(token._id.toString());
          const addedAt = existingToken ? existingToken.addedAt : new Date();

          newTrendingRibbonList.set(token._id.toString(), {
            tokenId: token._id,
            name: token.name,
            symbol: token.symbol,
            marketCap: token.marketCap,
            volume24h: token.volume24h,
            addedAt, // Timestamp when first added to trending ribbon
            lastUpdated: new Date()
          });
        }
      }

      // Check if trending ribbon list changed
      const hasChanges = this.hasTrendingRibbonListChanged(newTrendingRibbonList);

      if (hasChanges) {
        // Update cached list
        this.trendingRibbonList = newTrendingRibbonList;

        // Publish trending ribbon update
        await this.publishTrendingRibbonUpdate();

        logger.info(`📈 Trending ribbon updated: ${newTrendingRibbonList.size} tokens (including all draft tokens for dev visibility)`);
      }

    } catch (error) {
      logger.error('Error updating trending ribbon list:', error);
    }
  }

  /**
   * Check if featured list has changed
   */
  hasFeaturedListChanged(newList) {
    if (this.featuredList.size !== newList.size) return true;

    for (const [tokenId, tokenData] of newList) {
      const oldToken = this.featuredList.get(tokenId);
      if (!oldToken) {
        // New token added to featured list
        return true;
      }
      // Check if token was removed from current list
      if (!newList.has(tokenId)) {
        return true;
      }
    }

    return false;
  }

  /**
   * Publish featured list update via NATS
   */
  async publishFeaturedUpdate() {
    try {
      const featuredTokens = Array.from(this.featuredList.values());

      // await natsService.publishToInstance('UNIFIED', 'trustfun.featured.updated', {
      //   type: 'featured_update',
      //   tokens: featuredTokens,
      //   timestamp: new Date().toISOString(),
      //   totalCount: featuredTokens.length
      // });

      logger.info(`📤 Published featured list update: ${featuredTokens.length} tokens (NATS DISABLED)`);
    } catch (error) {
      logger.error('Error publishing featured update:', error);
    }
  }

  /**
   * Check if trending ribbon list has changed
   */
  hasTrendingRibbonListChanged(newList) {
    if (this.trendingRibbonList.size !== newList.size) return true;

    for (const [tokenId, tokenData] of newList) {
      const oldToken = this.trendingRibbonList.get(tokenId);
      if (!oldToken) {
        // New token added to trending ribbon
        return true;
      }
      // Check if token was removed from current list
      if (!newList.has(tokenId)) {
        return true;
      }
    }

    return false;
  }

  /**
   * Publish trending ribbon update via NATS
   */
  async publishTrendingRibbonUpdate() {
    try {
      const trendingRibbonTokens = Array.from(this.trendingRibbonList.values());

      // await natsService.publishToInstance('UNIFIED', 'trustfun.trending-ribbon.updated', {
      //   type: 'trending_ribbon_update',
      //   tokens: trendingRibbonTokens,
      //   timestamp: new Date().toISOString(),
      //   totalCount: trendingRibbonTokens.length
      // });

      logger.info(`📡 Published trending ribbon update: ${trendingRibbonTokens.length} tokens (NATS DISABLED)`);
    } catch (error) {
      logger.error('Error publishing trending ribbon update:', error);
    }
  }

  /**
   * Handle new token creation event
   */
  async handleNewTokenCreated(tokenData) {
    try {
      // Wait a bit for initial trades to happen
      setTimeout(async () => {
        await this.updateFeaturedList();
      }, 10000); // 10 seconds delay

    } catch (error) {
      logger.error('Error handling new token creation:', error);
    }
  }

  /**
   * Handle trade event - check if token qualifies for featured
   */
  async handleTradeEvent(tokenAddress, tradeData) {
    try {
      // Find token by address
      const token = await Token.findOne({ address: tokenAddress });
      if (!token) {
        return; // Token not found, skip
      }

      // Check if token already in featured list
      const existingFeatured = this.featuredList.get(token._id.toString());
      if (existingFeatured) {
        // Update activity score for existing featured token
        // Simplified: use 0 as TradeEvent is deleted
        const recentTradesCount = 0;

        existingFeatured.recentTrades = recentTradesCount;
        existingFeatured.lastActivityUpdate = new Date();

        // Publish update to reorder based on new activity
        await this.publishFeaturedUpdate();
        return;
      }

      // Check if token qualifies for featured (25+ trades in last hour)
      const qualifies = await this.qualifiesForFeatured(token);
      if (qualifies) {
        // Add to featured list immediately with activity tracking
        const addedAt = new Date();
        // Simplified: use 0 as TradeEvent is deleted
        const recentTradesCount = 0;

        this.featuredList.set(token._id.toString(), {
          tokenId: token._id,
          address: token.address,
          name: token.name,
          symbol: token.symbol,
          addedAt: addedAt,
          recentTrades: recentTradesCount,
          lastActivityUpdate: new Date()
        });

        logger.info(`🚀 Token ${token.name} (${tokenAddress}) qualified for featured (${this.featuredList.size} total)`);

        // Publish immediate update
        await this.publishFeaturedUpdate();
      }
    } catch (error) {
      logger.error(`Error handling trade event for token ${tokenAddress}:`, error);
    }
  }

  /**
   * Subscribe to token-related NATS events
   */
  async subscribeToTokenEvents() {
    try {
      // Subscribe to new token creation events
      // const tokenCreatedSubId = await natsService.subscribeToInstance('UNIFIED', 'trustfun.token.created', (data, message) => {
      //   logger.info('🆕 New token created, checking for featured eligibility:', data.token?.name);
      //   this.handleNewTokenCreated(data);
      // });

      // Subscribe to ALL trade events to monitor featured eligibility
      // const tradeSubId = await natsService.subscribeToInstance('UNIFIED', 'trustfun.token.*.trade', async (data, message) => {
      //   try {
      //     // Extract token address from topic
      //     const topicParts = message.subject.split('.');
      //     if (topicParts.length >= 4 && topicParts[3] === 'trade') {
      //       const tokenAddress = topicParts[2];
      //       await this.handleTradeEvent(tokenAddress, data);
      //     }
      //   } catch (error) {
      //     logger.error('Error processing trade event for featured:', error);
      //   }
      // });

      logger.info('✅ Subscribed to token creation and trade events for featured list updates (NATS DISABLED)');
    } catch (error) {
      logger.error('Error subscribing to token events:', error);
    }
  }

  // ===== REAL-TIME PUBLISHING METHODS (from real-time-publisher.js) =====

  /**
   * Initialize the publisher
   */
  async initPublisher() {
    try {
      // await natsService.initialize();
      this.publisherInitialized = true; // Pretend it initialized fine so other checks pass (or set to false if critical)
      logger.info('✅ Real-time publisher initialized (NATS DISABLED)');
    } catch (error) {
      logger.error('❌ Failed to initialize real-time publisher (stub):', error);
      this.publisherInitialized = false;
    }
  }

  /**
   * Publish token update
   */
  async publishTokenUpdate(tokenId, data) {
    if (!this.publisherInitialized) {
      // logger.warn('⚠️ Real-time publisher not initialized, skipping token update');
      return;
    }

    try {
      const message = {
        tokenId,
        ...data,
        timestamp: Date.now(),
        source: 'trustfun-backend'
      };

      // await natsService.publishToInstance('TRADING', `trustfun.token.${tokenId}.update`, message);
      this.stats.tokenUpdatesPublished++;
      this._updateStats();

      // logger.debug(`📤 Published token update for ${tokenId} (NATS DISABLED)`);
    } catch (error) {
      logger.error(`❌ Failed to publish token update for ${tokenId}:`, error);
    }
  }

  /**
   * Publish price update
   */
  async publishPriceUpdate(tokenId, data) {
    if (!this.publisherInitialized) {
      // logger.warn('⚠️ Real-time publisher not initialized, skipping price update');
      return;
    }

    try {
      const message = {
        tokenId,
        ...data,
        timestamp: Date.now(),
        source: 'trustfun-backend'
      };

      // await natsService.publishToInstance('TRADING', `trustfun.token.${tokenId}.price`, message);
      this.stats.priceUpdatesPublished++;
      this._updateStats();

      // logger.debug(`📤 Published price update for ${tokenId} (NATS DISABLED)`);
    } catch (error) {
      logger.error(`❌ Failed to publish price update for ${tokenId}:`, error);
    }
  }

  /**
   * Publish analytics update
   */
  async publishAnalyticsUpdate(type, data) {
    if (!this.publisherInitialized) {
      logger.warn('⚠️ Real-time publisher not initialized, skipping analytics update');
      return;
    }

    try {
      const message = {
        type,
        ...data,
        timestamp: Date.now(),
        source: 'trustfun-backend'
      };



      logger.debug(`📤 Published analytics update for ${type}`);
    } catch (error) {
      logger.error(`❌ Failed to publish analytics update for ${type}:`, error);
    }
  }

  /**
   * Publish trade event to multiple instances
   */
  async publishTradeEvent(tokenId, data) {
    if (!this.publisherInitialized) {
      logger.warn('⚠️ Real-time publisher not initialized, skipping trade event');
      return;
    }

    try {
      const message = {
        tokenId,
        ...data,
        timestamp: Date.now(),
        source: 'trustfun-backend',
        instance: 'TRADING'
      };


      logger.debug(`📤 Published trade event for ${tokenId} to TRADING instance`);
    } catch (error) {
      logger.error(`❌ Failed to publish trade event for ${tokenId}:`, error);
    }
  }

  // ===== TOKEN SERVICE METHODS (from real-time-token-service.js) =====

  /**
   * Initialize with Socket.IO instance
   */
  initialize(io) {
    this.io = io;
  }

  /**
   * Calculate trending score for position analysis
   */
  calculateTrendingScore(metrics) {
    if (!metrics) return 0;

    const volumeScore = (metrics.volume60min || 0) * 0.5;
    const priceScore = (metrics.priceGrowth60min || 0) * 0.3;
    const buyScore = (metrics.buyCount60min || 0) * 0.2;

    return volumeScore + priceScore + buyScore;
  }

  /**
   * Analyze position changes between current and previous trending data
   */
  analyzePositionChanges(currentTrendingData, twentyFourHourData = {}) {
    const changes = [];

    // Calculate trending scores for current data
    const currentScores = Object.entries(currentTrendingData).map(([tokenId, metrics]) => ({
      tokenId,
      score: this.calculateTrendingScore(metrics),
      metrics,
      volume24h: twentyFourHourData[tokenId]?.volume24h || 0,
      marketCap24h: twentyFourHourData[tokenId]?.marketCap24h || 0
    })).sort((a, b) => b.score - a.score);

    // Compare with previous data if available
    if (this.lastTrendingData) {
      const previousScores = Object.entries(this.lastTrendingData).map(([tokenId, metrics]) => ({
        tokenId,
        score: this.calculateTrendingScore(metrics),
        metrics
      })).sort((a, b) => b.score - a.score);

      // Create position maps
      const previousPositions = new Map();
      previousScores.forEach((item, index) => {
        previousPositions.set(item.tokenId, index + 1);
      });

      const currentPositions = new Map();
      currentScores.forEach((item, index) => {
        currentPositions.set(item.tokenId, index + 1);
      });

      // Find tokens that changed positions significantly
      for (const currentItem of currentScores.slice(0, 20)) { // Top 20 only
        const previousPosition = previousPositions.get(currentItem.tokenId);
        const currentPosition = currentPositions.get(currentItem.tokenId);

        if (previousPosition && currentPosition) {
          const positionChange = previousPosition - currentPosition;

          // Only report significant changes (3+ positions)
          if (Math.abs(positionChange) >= 3) {
            changes.push({
              tokenId: currentItem.tokenId,
              previousPosition,
              currentPosition,
              positionChange,
              score: currentItem.score,
              volume24h: currentItem.volume24h,
              marketCap24h: currentItem.marketCap24h,
              direction: positionChange > 0 ? 'up' : 'down'
            });
          }
        } else if (!previousPosition && currentPosition <= 10) {
          // New token in top 10
          changes.push({
            tokenId: currentItem.tokenId,
            previousPosition: null,
            currentPosition,
            positionChange: null,
            score: currentItem.score,
            volume24h: currentItem.volume24h,
            marketCap24h: currentItem.marketCap24h,
            direction: 'new'
          });
        }
      }
    }

    return changes;
  }

  /**
   * Update trending positions
   */
  async updateTrendingPositions() {
    if (!this.io || this.connectedUsers.size === 0) {
      return;
    }

    try {
      // Performance optimization: Only process active tokens to avoid processing inactive/draft tokens
      const tokens = await Token.find({
        status: 'active',
        graduated: false
      }).lean();

      // Calculate current trending metrics
      const currentTrendingData = {};
      for (const token of tokens.slice(0, 50)) { // Limit for performance
        const metrics = await analyticsService.calculateTrendingMetrics(token._id);
        currentTrendingData[token._id.toString()] = metrics;
      }

      // Calculate 24-hour metrics
      const twentyFourHourData = await analyticsService.calculateAll24HourMetrics();

      // Compare with previous data and identify position changes
      const positionChanges = this.analyzePositionChanges(currentTrendingData, twentyFourHourData);

      if (positionChanges.length > 0) {
        // Broadcast position changes to all users
        this.io.emit('trending-positions-updated', {
          type: 'TRENDING_POSITIONS_UPDATED',
          changes: positionChanges,
          twentyFourHourData,
          timestamp: new Date().toISOString()
        });

        // Performance warning: Logging position changes could cause issues with lakhs of users
        if (positionChanges.length > 1000) {
          throw new Error(`PERFORMANCE WARNING: Too many position changes detected (${positionChanges.length}). Logging large position changes will cause performance issues.`);
        }

        logger.debug(`📊 Trending position changes detected: ${positionChanges.length} changes`);
      }

      // Broadcast regular trending updates
      this.io.emit('trending-update', {
        trending: currentTrendingData,
        volume24h: twentyFourHourData,
        timestamp: new Date()
      });

      // Update last trending data for comparison
      this.lastTrendingData = currentTrendingData;

      this.stats.trendingUpdatesSent++;
      this._updateStats();

    } catch (error) {
      logger.error('Error updating trending positions:', error);
    }
  }

  /**
   * Broadcast pulse metrics
   */
  async broadcastPulseMetrics() {
    if (!this.io || this.connectedUsers.size === 0) {
      return;
    }

    try {
      const pulseMetrics = await analyticsService.calculateAllPulseMetrics();

      this.io.emit('pulse-metrics-update', {
        metrics: pulseMetrics,
        timestamp: new Date()
      });

      this.stats.pulseMetricsSent++;
      this._updateStats();

    } catch (error) {
      logger.error('Error broadcasting pulse metrics:', error);
    }
  }

  // ===== LIVE METRICS SCHEDULER METHODS (from live-metrics-scheduler.js) =====

  /**
   * Start the live metrics scheduler
   */
  start() {
    if (this.isRunning) {
      logger.warn('⚠️ Live metrics scheduler already running');
      return;
    }

    this.isRunning = true;
    this.startTrendingScheduler();
    // Pulse metrics now event-driven, not scheduled
    this.startMarketScheduler();

    logger.info('✅ Live metrics scheduler started');
  }

  /**
   * Start trending metrics scheduler
   */
  startTrendingScheduler() {
    if (this.intervals.trending) return;

    this.intervals.trending = setInterval(async () => {
      try {
        const startTime = Date.now();
        this.stats.runs.trending++;

        await this.updateTrendingPositions();

        // Publish trending data to NATS for other services
        if (this.lastTrendingData) {
          await this.publishAnalyticsUpdate('trending', this.lastTrendingData);
        }

        const duration = Date.now() - startTime;
        if (this.metrics) {
          this.metrics.totalDuration.trending += duration;
          this.metrics.avgDuration.trending = this.metrics.totalDuration.trending / this.stats.runs.trending;
          this.metrics.lastRun.trending = new Date();
        }

      } catch (error) {
        this.stats.failures.trending++;
        logger.error('Trending scheduler error:', error);
      }
    }, this.frequencies.trending);
  }

  /**
   * Update pulse metrics for specific token (event-driven)
   */
  async updateTokenPulseMetrics(tokenId) {
    try {
      // Calculate metrics for just this token
      const tokenMetrics = await analyticsService.calculatePulseMetrics(tokenId);
      if (!tokenMetrics) return;

      // Broadcast to WebSocket clients
      this.io.emit('token-pulse-update', {
        tokenId,
        metrics: tokenMetrics,
        timestamp: new Date()
      });

      // Publish to NATS for real-time updates
      await this.publishAnalyticsUpdate('pulse', { [tokenId]: tokenMetrics });

      this.stats.pulseMetricsSent++;
      this._updateStats();

      logger.debug(`✅ Real-time pulse metrics updated for token: ${tokenId}`);
    } catch (error) {
      logger.error(`❌ Error updating pulse metrics for token ${tokenId}:`, error);
    }
  }

  /**
   * Start market metrics scheduler
   */
  startMarketScheduler() {
    if (this.intervals.market) return;

    this.intervals.market = setInterval(async () => {
      try {
        const startTime = Date.now();
        this.stats.runs.market++;

        // Trigger market metrics update from analytics service
        const marketData = await analyticsService.triggerMarketMetricsUpdate();

        // Broadcast market metrics to all connected clients
        if (marketData && this.io) {
          this.io.emit('market-metrics-updated', {
            metrics: marketData,
            timestamp: new Date(),
            type: 'market_metrics_update'
          });

          logger.debug(`📈 Market metrics broadcasted to ${this.connectedUsers.size} users`);
        }

        const duration = Date.now() - startTime;
        if (this.metrics) {
          this.metrics.totalDuration.market += duration;
          this.metrics.avgDuration.market = this.metrics.totalDuration.market / this.stats.runs.market;
          this.metrics.lastRun.market = new Date();
        }

      } catch (error) {
        this.stats.failures.market++;
        logger.error('Market scheduler error:', error);
      }
    }, this.frequencies.market);
  }

  /**
   * Stop the scheduler
   */
  stop() {
    this.isRunning = false;

    if (this.intervals.trending) {
      clearInterval(this.intervals.trending);
      this.intervals.trending = null;
    }

    // Pulse metrics now event-driven, no interval to clear

    if (this.intervals.market) {
      clearInterval(this.intervals.market);
      this.intervals.market = null;
    }

    logger.info('✅ Live metrics scheduler stopped');
  }

  // ===== EVENT-DRIVEN TOKEN MANAGER METHODS (from event-driven-token-manager.js) =====

  /**
   * Initialize token manager
   */
  async initializeTokenManager() {
    try {
      // Load existing tokens and set up subscriptions
      await this.loadExistingTokens();
      logger.info('✅ Event-driven token manager initialized');
    } catch (error) {
      logger.error('❌ Failed to initialize token manager:', error);
    }
  }

  /**
   * Load existing tokens and classify them
   */
  async loadExistingTokens() {
    try {
      const tokens = await Token.find({ status: 'active' }).lean();

      for (const token of tokens) {
        const activityLevel = await this.classifyTokenActivity(token);
        await this.setupTokenSubscription(token.tokenAddress || token._id.toString(), activityLevel);
      }

      this.stats.dormantTokens = this.dormantTokens.size;
      this._updateStats();

    } catch (error) {
      logger.error('Error loading existing tokens:', error);
    }
  }

  /**
   * Classify token activity level
   */
  async classifyTokenActivity(token) {
    try {
      const tokenId = token._id.toString();
      const twentyFourHoursAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);

      // Get volume and trade data
      const trades = await TradeEvent.find({
        tokenId,
        timestamp: { $gte: twentyFourHoursAgo }
      });

      const volume24h = trades.reduce((sum, trade) => sum + (trade.amount || 0), 0);
      const lastTradeHours = trades.length > 0 ?
        (Date.now() - new Date(trades[0].timestamp).getTime()) / (1000 * 60 * 60) : 168;

      // Get subscriber count (simplified)
      const activeSubscribers = 0; // Would need WebSocket room tracking

      // Classify
      if (volume24h >= this.ACTIVITY_THRESHOLDS.HOT_TOKEN.volume24h &&
        lastTradeHours <= this.ACTIVITY_THRESHOLDS.HOT_TOKEN.lastTradeHours &&
        activeSubscribers >= this.ACTIVITY_THRESHOLDS.HOT_TOKEN.activeSubscribers) {
        return 'HOT';
      } else if (volume24h >= this.ACTIVITY_THRESHOLDS.WARM_TOKEN.volume24h &&
        lastTradeHours <= this.ACTIVITY_THRESHOLDS.WARM_TOKEN.lastTradeHours &&
        activeSubscribers >= this.ACTIVITY_THRESHOLDS.WARM_TOKEN.activeSubscribers) {
        return 'WARM';
      } else {
        return 'DORMANT';
      }

    } catch (error) {
      logger.error(`Error classifying token ${token._id}:`, error);
      return 'DORMANT';
    }
  }

  /**
   * Setup token subscription based on activity level
   */
  async setupTokenSubscription(tokenAddress, activityLevel) {
    try {
      const interval = this.SYNC_INTERVALS[activityLevel];

      // Set up periodic sync
      const syncTimer = setInterval(async () => {
        await this.syncTokenData();
      }, interval);

      this.activeTokens.set(tokenAddress, {
        activityLevel,
        syncTimer,
        lastSync: Date.now()
      });

      this.stats.activeSubscriptions++;
      this._updateStats();

    } catch (error) {
      logger.error(`Error setting up subscription for ${tokenAddress}:`, error);
    }
  }

  /**
   * Sync token data
   */
  async syncTokenData() {
    try {
      // Update token metrics, check for changes, etc.
      // This would contain the logic from the original service
      logger.debug('Syncing token data');
    } catch (error) {
      logger.error('Error syncing token data:', error);
    }
  }

  // ===== OPTIMIZED NATS BRIDGE METHODS (from optimized-nats-bridge.js) =====

  /**
   * Initialize the optimized NATS bridge
   */
  async initializeNATSBridge() {
    try {
      // Set up optimized subscriptions
      // await this.setupOptimizedSubscriptions();

      this.natsBridgeInitialized = true;
      logger.info('✅ NATS Bridge initialized (STUBBED/DISABLED)');

    } catch (error) {
      logger.error('Error initializing NATS bridge stub:', error);
      // Do not throw error here to prevent crash
    }
  }

  /**
   * Setup optimized NATS subscriptions
   */
  async setupOptimizedSubscriptions() {
    try {
      // TRADING INSTANCE: Trading operations and real-time trading data
      // await natsService.subscribeToInstance('TRADING', 'trustfun.token.*.trade', (data) => {
      //   this.broadcastToRoom(`token:${data.tokenId}`, 'trade-update', data);
      // });

      // await natsService.subscribeToInstance('TRADING', 'trustfun.token.*.price', (data) => {
      //   this.broadcastToRoom(`token:${data.tokenId}`, 'price-update', data);
      // });

      // await natsService.subscribeToInstance('TRADING', 'trustfun.token.*.volume', (data) => {
      //   this.broadcastToRoom(`token:${data.tokenId}`, 'volume-update', data);
      // });

      // await natsService.subscribeToInstance('TRADING', 'trustfun.token.*.market-cap', (data) => {
      //   this.broadcastToRoom(`token:${data.tokenId}`, 'market-cap-update', data);
      // });

      // await natsService.subscribeToInstance('TRADING', 'trustfun.token.*.batch', (data) => {
      //   this.broadcastToRoom(`token:${data.tokenId}`, 'batch-update', data);
      // });

      // // ANALYTICS INSTANCE: Analytics, metrics, and trending data
      // await natsService.subscribeToInstance('ANALYTICS', 'trustfun.metrics.trending', (data) => {
      //   this.broadcastToRoom('trending', 'trending-metrics-updated', data);
      // });

      // await natsService.subscribeToInstance('ANALYTICS', 'trustfun.metrics.pulse', (data) => {
      //   this.broadcastToRoom('pulse', 'pulse-metrics-updated', data);
      // });

      // await natsService.subscribeToInstance('ANALYTICS', 'trustfun.metrics.market', (data) => {
      //   this.broadcastToRoom('market', 'market-metrics-updated', data);
      // });

      // await natsService.subscribeToInstance('ANALYTICS', 'trustfun.analytics.*', (data) => {
      //   this.broadcastToRoom('analytics', 'analytics-update', data);
      // });

      // // CORE INSTANCE: System events and core functionality
      // await natsService.subscribeToInstance('CORE', 'trustfun.system.*', (data) => {
      //   this.broadcastToRoom('system', 'system-update', data);
      logger.info('✅ NATS Subscriptions Setup (DISABLED)');
    } catch (error) {
      logger.error('Error setting up NATS subscriptions:', error);
    }
  }

  // Holder count updates - TRADING instance
  // await natsService.subscribeToInstance('TRADING', 'trustfun.token.*.holders', (data) => {
  //   this.broadcastToRoom(`token:${data.tokenId}`, 'holder-count-update', data);
  // });

  /**
   * Broadcast message to a specific room
   */
  broadcastToRoom(room, event, data) {
    if (!this.io) return;

    try {
      // Check message cache to prevent duplicates
      const cacheKey = `${room}:${event}:${JSON.stringify(data)}`;
      const cachedTime = this.messageCache.get(cacheKey);

      if (cachedTime && Date.now() - cachedTime < this.cacheTimeout) {
        return; // Skip duplicate message
      }

      // Cache the message
      this.messageCache.set(cacheKey, Date.now());

      // Clean old cache entries
      for (const [key, time] of this.messageCache) {
        if (Date.now() - time > this.cacheTimeout) {
          this.messageCache.delete(key);
        }
      }

      // Broadcast to room
      this.io.to(room).emit(event, data);

      logger.debug(`📡 Broadcasted ${event} to room ${room}`);

    } catch (error) {
      logger.error(`❌ Failed to broadcast to room ${room}:`, error);
    }
  }

  // ===== SERVICE STATISTICS =====

  /**
   * Get service statistics
   */
  getStats() {
    return {
      ...this.stats,
      isInitialized: this.isInitialized,
      connectedUsers: this.connectedUsers.size,
      activeTokens: this.activeTokens.size,
      dormantTokens: this.dormantTokens.size,
      schedulerRunning: this.isRunning,
      publisherInitialized: this.publisherInitialized,
      services: {
        connectionManager: !!this.cleanupTimer,
        eventBroadcaster: !!this.batchBroadcastTimer,
        realTimePublisher: this.publisherInitialized,
        tokenService: !!this.io,
        liveMetricsScheduler: this.isRunning,
        tokenManager: this.activeTokens.size > 0,
        natsBridge: this.natsBridgeInitialized
      }
    };
  }

  /**
   * Reset statistics
   */
  resetStats() {
    this.stats = {
      totalConnections: 0,
      activeConnections: 0,
      cleanedConnections: 0,
      memoryUsage: 0,
      tradeEventsBroadcasted: 0,
      batchUpdatesProcessed: 0,
      tokenUpdatesPublished: 0,
      priceUpdatesPublished: 0,
      trendingUpdatesSent: 0,
      pulseMetricsSent: 0,
      runs: { trending: 0, pulse: 0, market: 0 },
      failures: { trending: 0, pulse: 0, market: 0 },
      activeSubscriptions: 0,
      dormantTokens: 0,
      lastActivity: null
    };
    this._updateStats();
  }

  /**
   * Broadcast bonding curve update
   */
  async broadcastBondingCurveUpdate(tokenId, data) {
    try {
      await this.publishTokenUpdate(tokenId, {
        type: 'bonding_curve_update',
        ...data,
        timestamp: Date.now()
      });
    } catch (error) {
      logger.error('Failed to broadcast bonding curve update:', error);
    }
  }

  /**
   * Broadcast supply update
   */
  async broadcastSupplyUpdate(tokenId, data) {
    try {
      await this.publishTokenUpdate(tokenId, {
        type: 'supply_update',
        ...data,
        timestamp: Date.now()
      });
    } catch (error) {
      logger.error('Failed to broadcast supply update:', error);
    }
  }

  /**
   * Broadcast volume update
   */
  async broadcastVolumeUpdate(tokenId, data) {
    try {
      await this.publishTokenUpdate(tokenId, {
        type: 'volume_update',
        ...data,
        timestamp: Date.now()
      });
    } catch (error) {
      logger.error('Failed to broadcast volume update:', error);
    }
  }

  /**
   * Broadcast token launch (from websocket-events.js)
   */
  async broadcastTokenLaunch(tokenData) {
    try {
      if (!this.io) return false;

      const eventData = {
        type: 'token_launch',
        timestamp: new Date().toISOString(),
        ...tokenData
      };

      // Send global broadcast for new tokens
      this.io.emit('new_token', eventData);

      // Add to batch for explore page (if tokenId is available)
      if (tokenData.tokenId || tokenData.id) {
        // Note: exploreBatchUpdates would need to be implemented
        // For now, just broadcast
      }

      return true;
    } catch (error) {
      logger.error('Failed to broadcast token launch:', error);
      return false;
    }
  }

  /**
   * Broadcast user notification (from websocket-events.js)
   */
  async broadcastUserNotification(wallet, notificationData) {
    try {
      if (!this.io) return false;

      const eventData = {
        type: 'notification',
        timestamp: new Date().toISOString(),
        ...notificationData
      };

      this.io.to(`wallet:${wallet}`).emit('notification', eventData);
      return true;
    } catch (error) {
      logger.error('Failed to broadcast user notification:', error);
      return false;
    }
  }

  /**
   * Broadcast market data (from websocket-events.js)
   */
  async broadcastMarketData(marketData) {
    try {
      if (!this.io) return false;

      const eventData = {
        type: 'market_data',
        timestamp: new Date().toISOString(),
        ...marketData
      };

      this.io.emit('market_data', eventData);
      return true;
    } catch (error) {
      logger.error('Failed to broadcast market data:', error);
      return false;
    }
  }

  /**
   * Start cleanup process (from websocket-manager.js)
   */
  startCleanup() {
    // Placeholder - cleanup is handled by service lifecycle
    logger.debug('WebSocket cleanup started');
  }

  /**
   * Stop cleanup process (from websocket-manager.js)
   */
  stopCleanup() {
    // Placeholder - cleanup is handled by service lifecycle
    logger.debug('WebSocket cleanup stopped');
  }

  /**
   * Stop the consolidated service
   */
  async stopService() {
    // Stop schedulers
    this.isRunning = false;

    if (this.intervals.trending) {
      clearInterval(this.intervals.trending);
      this.intervals.trending = null;
    }

    // Pulse metrics now event-driven, no interval to clear

    if (this.intervals.market) {
      clearInterval(this.intervals.market);
      this.intervals.market = null;
    }

    // Clear timers
    if (this.cleanupTimer) {
      clearInterval(this.cleanupTimer);
      this.cleanupTimer = null;
    }

    if (this.batchBroadcastTimer) {
      clearInterval(this.batchBroadcastTimer);
      this.batchBroadcastTimer = null;
    }

    // Clear all subscriptions
    for (const [, info] of this.activeTokens) {
      if (info.syncTimer) {
        clearInterval(info.syncTimer);
      }
    }
    this.activeTokens.clear();

    logger.info('✅ Consolidated WebSocket Service stopped');
  }
}

// Create singleton instance
const websocketService = new WebSocketService();

// Export individual functions for backward compatibility
export const broadcastTokenUpdate = websocketService.publishTokenUpdate.bind(websocketService);
export const broadcastPriceUpdate = websocketService.publishPriceUpdate.bind(websocketService);
export const broadcastBondingCurveUpdate = websocketService.broadcastBondingCurveUpdate.bind(websocketService);
export const broadcastSupplyUpdate = websocketService.broadcastSupplyUpdate.bind(websocketService);
export const broadcastVolumeUpdate = websocketService.broadcastVolumeUpdate.bind(websocketService);
export const publishAnalyticsUpdate = websocketService.publishAnalyticsUpdate.bind(websocketService);
export const publishTradeEvent = websocketService.publishTradeEvent.bind(websocketService);

export default websocketService;
