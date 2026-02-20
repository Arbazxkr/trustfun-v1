/**
 * NATS Manager - Exact pump.fun Implementation
 * Multi-instance NATS connection management with reference counting and handler maps
 */

import { connect, StringCodec } from 'nats.ws';

// Instance types for Trustfun (exact pump.fun approach)
export const INSTANCE_TYPES = {
  CORE: 'CORE',
  TRADING: 'TRADING',
  ANALYTICS: 'ANALYTICS',
  UNIFIED: 'UNIFIED'
};

// Pump.fun style subscription subjects
export const SUBJECTS = {
  UNIFIED_TRADE: 'Trustfun.token.{tokenAddress}.trade',
  TOKEN_UPDATE: 'Trustfun.token.{tokenAddress}.update',
  PRICE_UPDATE: 'Trustfun.token.{tokenAddress}.price',
  BATCH_UPDATE: 'Trustfun.token.{tokenAddress}.batch',
  TRENDING_METRICS: 'Trustfun.metrics.trending',
  PULSE_METRICS: 'Trustfun.metrics.pulse',
  MARKET_METRICS: 'Trustfun.metrics.market'
};

// Connection states
export const CONNECTION_STATES = {
  DISCONNECTED: 'DISCONNECTED',
  CONNECTING: 'CONNECTING',
  CONNECTED: 'CONNECTED'
};

class NatsManager {
  constructor() {
    // OPTIMIZED: Single shared connection per instance type (like pump.fun)
    this.connections = new Map(); // instanceType -> {status, natsConnection, jetstream}
    this.subscriptions = new Map(); // "instanceType:channel" -> {subscription, handlers, instance, channel}
    this.handlerSubscriptions = new Map(); // handlerId -> {subscription, handler, instance, channel}
    this.pendingSubscriptions = new Map(); // instanceType -> [{id, instance, channel, handler}]
    this.statusListeners = new Map(); // listenerId -> callback
    this.isInitialized = false;
    this.isInitializing = false;
    this.reinitAttempts = new Map(); // instanceType -> timestamp of last attempt

    // JetStream specific maps
    this.jetstreamInstances = new Map(); // instanceType -> {js, jsm}
    this.jetstreamSubscriptions = new Map(); // "instanceType:stream:consumer" -> {subscription, consumer, instance}
    this.jetstreamConsumers = new Map(); // "instanceType:stream:consumer" -> consumer info

    // OPTIMIZED: Enhanced reference counting for connection reuse
    this.connectionRefs = new Map(); // instanceType -> refCount
    this.componentConnections = new Map(); // componentId -> Set of instanceTypes
    this.connectionPool = new Map(); // instanceType -> {connection, refCount, lastUsed}
    this.maxConnectionsPerInstance = 1; // Single shared connection per instance

    // Server configurations exactly matching pump.fun
    const baseOptions = {
      waitOnFirstConnect: true,
      reconnect: true,
      reconnectTimeWait: 1000,
      maxReconnectAttempts: -1,
      pingInterval: 5000,
      maxPingOut: 2
    };

    // No authentication needed - matches backend configuration
    this.serverConfigs = {
      [INSTANCE_TYPES.CORE]: {
        ...baseOptions,
        servers: 'wss://Trustfun-nats-server.fly.dev/'
      },
      [INSTANCE_TYPES.TRADING]: {
        ...baseOptions,
        servers: 'wss://Trustfun-nats-server.fly.dev/'
      },
      [INSTANCE_TYPES.ANALYTICS]: {
        ...baseOptions,
        servers: 'wss://Trustfun-nats-server.fly.dev/'
      },
      [INSTANCE_TYPES.UNIFIED]: {
        ...baseOptions,
        servers: 'wss://Trustfun-nats-server.fly.dev/'
      }
    };
  }

  // OPTIMIZED: Enhanced initialization with shared connections
  async initialize() {
    // Prevent multiple simultaneous initializations
    if (this.isInitialized) return;
    if (this.isInitializing) {
      // Wait for the ongoing initialization to complete
      return new Promise((resolve) => {
        const checkInitialized = () => {
          if (this.isInitialized) {
            resolve();
          } else {
            setTimeout(checkInitialized, 100);
          }
        };
        checkInitialized();
      });
    }

    this.isInitializing = true;

    try {
      // Add connection throttling to prevent overwhelming the server
      this.connectionThrottle = new Map(); // instanceType -> lastAttempt
      this.maxConnectionAttempts = 3; // Max attempts per instance
      this.connectionCooldown = 5000; // 5 second cooldown between attempts

      // Initialize shared connections for all instance types with throttling
      await this.initializeSharedConnectionsThrottled();

      // Global cleanup on page unload
      window.addEventListener('beforeunload', () => this.cleanup());
      document.addEventListener('visibilitychange', () => {
        // Handle visibility changes if needed
      });
      window.addEventListener('unload', () => this.cleanup());
      window.addEventListener('pagehide', () => this.cleanup());

      this.isInitialized = true;
    } catch (error) {
      console.warn('Error initializing NATS manager:', error);
    } finally {
      this.isInitializing = false;
    }
  }

  // OPTIMIZED: Initialize shared connections with throttling to prevent server overload
  async initializeSharedConnectionsThrottled() {
    // NATS service has been dropped - disable connections


    // Mark all instance types as disabled
    const instanceTypes = Object.values(INSTANCE_TYPES);
    for (const instanceType of instanceTypes) {
      this.connections.set(instanceType, { status: 'disabled' });
      this.connectionPool.set(instanceType, {
        connection: null,
        refCount: 0,
        lastUsed: Date.now(),
        status: 'disabled'
      });
    }

    this.isInitializing = false;
    return;
  }

  // OPTIMIZED: Initialize shared connections (single connection per instance type)
  async initializeSharedConnections() {
    const instanceTypes = Object.values(INSTANCE_TYPES);

    for (const instanceType of instanceTypes) {
      try {
        const config = this.serverConfigs[instanceType];

        const connection = await connect(config);

        // Store shared connection with reference counting
        this.connectionPool.set(instanceType, {
          connection,
          refCount: 0,
          lastUsed: Date.now(),
          status: 'connected'
        });

        // Store in main connections map for compatibility
        this.connections.set(instanceType, {
          status: 'connected',
          natsConnection: connection,
          jetstream: connection.jetstream?.() || null
        });

        console.log(`✅ Shared connection established for ${instanceType}`);

      } catch (error) {
        console.error(`❌ Failed to initialize shared connection for ${instanceType}:`, error);
        console.error(`❌ Error details:`, {
          message: error.message,
          code: error.code,
          stack: error.stack
        });
        this.connections.set(instanceType, { status: 'failed' });
        this.connectionPool.set(instanceType, {
          connection: null,
          refCount: 0,
          lastUsed: Date.now(),
          status: 'failed'
        });
      }
    }
  }

  // OPTIMIZED: Get shared connection with reference counting
  getSharedConnection(instanceType, componentId) {
    const poolEntry = this.connectionPool.get(instanceType);
    if (!poolEntry || poolEntry.status !== 'connected') {
      // Only try to reinitialize if we're not already initializing and haven't tried recently
      const lastAttempt = this.reinitAttempts.get(instanceType) || 0;
      const now = Date.now();
      const timeSinceLastAttempt = now - lastAttempt;

      if ((!poolEntry || poolEntry.status === 'failed') &&
        !this.isInitializing &&
        timeSinceLastAttempt > 5000) { // 5 second debounce

        this.reinitAttempts.set(instanceType, now);
        console.log(`🔄 Attempting to reinitialize connection for ${instanceType}`);
        this.initializeSharedConnectionsThrottled().catch(error => {
          console.error(`❌ Failed to reinitialize connection for ${instanceType}:`, error);
        });
      }
      return null;
    }

    // Increment reference count
    poolEntry.refCount++;
    poolEntry.lastUsed = Date.now();

    // Track component connection only if componentId is provided
    if (componentId && typeof componentId === 'string') {
      if (!this.componentConnections.has(componentId)) {
        this.componentConnections.set(componentId, new Set());
      }
      this.componentConnections.get(componentId).add(instanceType);
    }

    // Only log occasionally to avoid spam
    if (poolEntry.refCount % 50 === 0) {
      console.log(`📊 ${instanceType} connection refCount: ${poolEntry.refCount}`);
    }
    return poolEntry.connection;
  }

  // OPTIMIZED: Release shared connection reference
  releaseSharedConnection(instanceType, componentId) {
    const poolEntry = this.connectionPool.get(instanceType);
    if (!poolEntry) {
      return;
    }

    // Decrement reference count
    poolEntry.refCount = Math.max(0, poolEntry.refCount - 1);

    // Remove component tracking only if componentId is provided
    if (componentId && typeof componentId === 'string') {
      const setForComponent = this.componentConnections.get(componentId);
      if (setForComponent && setForComponent.delete) {
        setForComponent.delete(instanceType);
      }
    }

    // Only log occasionally to avoid spam
    if (poolEntry.refCount % 50 === 0) {
      console.log(`📊 ${instanceType} connection refCount: ${poolEntry.refCount}`);
    }
  }

  // Remove component reference from connection tracking
  removeComponentReference(instanceType, componentId) {
    if (this.componentConnections.has(componentId)) {
      const setForComponent = this.componentConnections.get(componentId);
      if (setForComponent && setForComponent.delete) {
        setForComponent.delete(instanceType);
        // If component has no more connections, remove it entirely
        if (setForComponent.size === 0) {
          this.componentConnections.delete(componentId);
        }
      }
    }
  }

  // Cleanup all connections (pump.fun style) with better error handling
  cleanup() {
    try {

      // Unsubscribe all subscriptions with timeout
      const unsubscribePromises = [];
      this.subscriptions.forEach(subscription => {
        try {
          if (subscription && subscription.subscription && typeof subscription.subscription.unsubscribe === 'function') {
            unsubscribePromises.push(
              Promise.race([
                Promise.resolve(subscription.subscription.unsubscribe()),
                new Promise((_, reject) =>
                  setTimeout(() => reject(new Error('Unsubscribe timeout')), 1000)
                )
              ]).catch(error => {
                console.warn('Subscription unsubscribe error:', error);
              })
            );
          }
        } catch (error) {
          console.warn('Subscription cleanup error:', error);
        }
      });

      // Wait for all unsubscribes to complete or timeout
      Promise.allSettled(unsubscribePromises).then(() => {
        this.subscriptions.clear();
        this.handlerSubscriptions.clear();
      });

      // Close all connections with timeout
      const closePromises = [];
      this.connections.forEach(connection => {
        try {
          if (connection && connection.status === CONNECTION_STATES.CONNECTED && connection.natsConnection) {
            if (typeof connection.natsConnection.close === 'function') {
              closePromises.push(
                Promise.race([
                  Promise.resolve(connection.natsConnection.close()),
                  new Promise((_, reject) =>
                    setTimeout(() => reject(new Error('Close timeout')), 1000)
                  )
                ]).catch(error => {
                  console.warn('Connection close error:', error);
                })
              );
            }
          }
        } catch (error) {
          console.warn('Connection cleanup error:', error);
        }
      });

      // Wait for all connections to close or timeout
      Promise.allSettled(closePromises).then(() => {
        this.connections.clear();
        this.connectionRefs.clear();
        this.componentConnections.clear();
        this.pendingSubscriptions.clear();
        this.statusListeners.clear();
      });

    } catch (error) {
      console.warn('NatsManager cleanup error:', error);
    }
  }

  // Get connection status (pump.fun style)
  getConnectionStatus(instanceType) {
    const connection = this.connections.get(instanceType);
    return connection?.status || CONNECTION_STATES.DISCONNECTED;
  }

  // Generate unique ID (exactly like pump.fun)
  generateId() {
    return `handler-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  }

  // Add status listener (exactly like pump.fun)
  addStatusListener(callback) {
    const id = this.generateId();
    this.statusListeners.set(id, callback);
    return id;
  }

  // Remove status listener
  removeStatusListener(id) {
    this.statusListeners.delete(id);
  }

  // Notify status listeners (pump.fun style)
  notifyStatusListeners(instanceType, status) {
    this.statusListeners.forEach(callback => {
      try {
        callback(instanceType, status);
      } catch (error) {
        // Silent error handling
      }
    });
  }

  // Add component reference (pump.fun style reference counting)
  addComponentReference(instanceType, componentId) {
    // Increment reference count
    const currentRefs = this.connectionRefs.get(instanceType) || 0;
    this.connectionRefs.set(instanceType, currentRefs + 1);

    // Track component connections
    if (!this.componentConnections.has(componentId)) {
      this.componentConnections.set(componentId, new Set());
    }
    this.componentConnections.get(componentId).add(instanceType);
  }

  // Remove component reference (pump.fun style reference counting)
  removeComponentReference(instanceType, componentId) {
    // Decrement reference count
    const currentRefs = this.connectionRefs.get(instanceType) || 0;
    const newRefs = Math.max(0, currentRefs - 1);
    this.connectionRefs.set(instanceType, newRefs);

    // Remove from component connections
    if (this.componentConnections.has(componentId)) {
      const setForComponent = this.componentConnections.get(componentId);
      if (setForComponent && setForComponent.delete) {
        setForComponent.delete(instanceType);
      }
      if (this.componentConnections.get(componentId).size === 0) {
        this.componentConnections.delete(componentId);
      }
    }

    // If no more references, consider disconnecting
    if (newRefs === 0) {
    }
  }

  // Connect to NATS instance (pump.fun style with reference counting)
  async connect(instanceType, componentId = null, maxRetries = 5) {
    this.initialize();

    // Check if connection already exists and is connected
    if (this.connections.has(instanceType)) {
      const connection = this.connections.get(instanceType);
      if (connection.status === CONNECTION_STATES.CONNECTED) {
        // Increment reference count for this component
        if (componentId) {
          this.addComponentReference(instanceType, componentId);
        }
        return connection.natsConnection;
      }
    }

    // Set connecting state
    this.connections.set(instanceType, {
      status: CONNECTION_STATES.CONNECTING
    });

    this.notifyStatusListeners(instanceType, CONNECTION_STATES.CONNECTING);

    const config = this.serverConfigs[instanceType];

    try {
      const connection = await connect(config);

      // JetStream disabled - we don't use it
      let jetstream = null;
      let jetstreamManager = null;
      console.log(`✅ Connection established for ${instanceType} (JetStream disabled)`);

      // Store connection with reference counting
      this.connections.set(instanceType, {
        status: CONNECTION_STATES.CONNECTED,
        natsConnection: connection,
        jetstream: jetstream
      });

      // Initialize reference count
      this.connectionRefs.set(instanceType, 0);

      // Store JetStream instances separately
      this.jetstreamInstances.set(instanceType, {
        js: jetstream,
        jsm: jetstreamManager
      });

      // Add component reference if provided
      if (componentId) {
        this.addComponentReference(instanceType, componentId);
      }

      this.notifyStatusListeners(instanceType, CONNECTION_STATES.CONNECTED);

      // Process pending subscriptions
      const pending = this.pendingSubscriptions.get(instanceType);
      if (pending && pending.length > 0) {
        const codec = StringCodec();
        const pendingMap = new Map();

        pending.forEach(sub => {
          if (!pendingMap.has(sub.channel)) {
            pendingMap.set(sub.channel, []);
          }
          pendingMap.get(sub.channel).push(sub);
        });

        pendingMap.forEach((subs, channel) => {
          const subscriptionKey = `${instanceType}:${channel}`;
          const natsSubscription = connection.subscribe(channel);
          const handlers = new Map();

          subs.forEach(sub => {
            handlers.set(sub.id, sub.handler);
            this.handlerSubscriptions.set(sub.id, {
              subscription: natsSubscription,
              handler: sub.handler,
              instance: instanceType,
              channel: channel
            });
          });

          this.subscriptions.set(subscriptionKey, {
            subscription: natsSubscription,
            handlers: handlers,
            instance: instanceType,
            channel: channel
          });

          // Start message processing loop
          this.processMessages(natsSubscription, subscriptionKey, codec);
        });

        if (this.pendingSubscriptions && this.pendingSubscriptions.delete) {
          this.pendingSubscriptions.delete(instanceType);
        }
      }

      // Handle connection close
      connection.closed().then(async () => {
        // Clean up subscriptions for this instance
        const subscriptionsToDelete = [];
        this.subscriptions.forEach((sub, key) => {
          if (sub.instance === instanceType) {
            subscriptionsToDelete.push(key);
          }
        });
        subscriptionsToDelete.forEach(key => {
          if (this.subscriptions && this.subscriptions.delete) {
            this.subscriptions.delete(key);
          }
        });

        const handlersToDelete = [];
        this.handlerSubscriptions.forEach((handler, id) => {
          if (handler.instance === instanceType) {
            handlersToDelete.push(id);
          }
        });
        handlersToDelete.forEach(id => {
          if (this.handlerSubscriptions && this.handlerSubscriptions.delete) {
            this.handlerSubscriptions.delete(id);
          }
        });

        if (this.instances && this.instances.delete) {
          this.instances.delete(instanceType);
        }
        this.notifyStatusListeners(instanceType, CONNECTION_STATES.DISCONNECTED);

        // Auto-reconnect if there are active subscriptions
        if (this.subscriptions.size > 0 || this.handlerSubscriptions.size > 0) {
          await this.delay(1000);
          this.connect(instanceType);
        }
      });

      return connection;
    } catch (error) {
      this.instances.set(instanceType, {
        status: CONNECTION_STATES.DISCONNECTED
      });

      this.notifyStatusListeners(instanceType, CONNECTION_STATES.DISCONNECTED);

      if (maxRetries > 0) {
        await this.delay(1000);
        return this.connect(instanceType, maxRetries - 1);
      }

      throw error;
    }
  }

  // Process messages (exactly like pump.fun)
  async processMessages(subscription, subscriptionKey, codec) {
    try {
      for await (const message of subscription) {
        try {
          const data = codec.decode(message.data);
          let parsedData = data;

          // Try to parse as JSON if not already an object
          if (typeof data === 'string') {
            try {
              parsedData = JSON.parse(data);
            } catch {
              // Keep as string if not valid JSON
            }
          }

          const subscriptionInfo = this.subscriptions.get(subscriptionKey);
          if (subscriptionInfo && subscriptionInfo.handlers) {
            subscriptionInfo.handlers.forEach(handler => {
              try {
                handler(parsedData);
              } catch (error) {
                // Silent error handling
              }
            });
          }
        } catch (error) {
          // Silent error handling
        }
      }
    } catch (error) {
      // Silent error handling
    }
  }

  // OPTIMIZED: Subscribe with shared connections (pump.fun style)
  subscribe(instanceType, channel, handler, componentId = null) {
    const handlerId = this.generateId();

    try {
      // Use shared connection instead of instance map
      const connection = this.getSharedConnection(instanceType, componentId);
      const subscriptionKey = `${instanceType}:${channel}`;

      if (connection) {
        if (this.subscriptions.has(subscriptionKey)) {
          // Add handler to existing subscription
          const subscription = this.subscriptions.get(subscriptionKey);
          if (subscription.handlers.has(handlerId)) {
            return handlerId; // Already subscribed
          }
          subscription.handlers.set(handlerId, handler);
        } else {
          // Create new subscription using shared connection
          const codec = StringCodec();
          const natsSubscription = connection.subscribe(channel);
          const handlers = new Map();
          handlers.set(handlerId, handler);

          this.subscriptions.set(subscriptionKey, {
            subscription: natsSubscription,
            handlers: handlers,
            instance: instanceType,
            channel: channel
          });

          // Start message processing loop
          this.processMessages(natsSubscription, subscriptionKey, codec);
        }

        this.handlerSubscriptions.set(handlerId, {
          subscription: this.subscriptions.get(subscriptionKey).subscription,
          handler: handler,
          instance: instanceType,
          channel: channel,
          componentId: componentId
        });
      } else {
        // Queue subscription for when connection is established
        if (!this.pendingSubscriptions.has(instanceType)) {
          this.pendingSubscriptions.set(instanceType, []);
        }

        const pending = this.pendingSubscriptions.get(instanceType);
        if (!pending.find(sub => sub.channel === channel && sub.id === handlerId)) {
          pending.push({
            id: handlerId,
            instance: instanceType,
            channel: channel,
            handler: handler
          });
        }

        // Start connection if not already connecting
        if (!instance || instance.status !== CONNECTION_STATES.CONNECTING) {
          this.connect(instanceType);
        }
      }
    } catch (error) {
      // Silent error handling
    }

    return handlerId;
  }

  // OPTIMIZED: Unsubscribe with shared connection cleanup (pump.fun style)
  unsubscribe(instanceType, channel, componentId) {
    try {
      const instance = this.instances.get(instanceType);
      const handlerInfo = this.handlerSubscriptions.get(componentId);

      if (!handlerInfo) return;

      const subscriptionKey = `${instanceType}:${channel}`;

      if (!instance || instance.status !== CONNECTION_STATES.CONNECTED) {
        // Remove from pending subscriptions
        if (this.pendingSubscriptions.has(instanceType)) {
          const pending = this.pendingSubscriptions.get(instanceType);
          const index = pending.findIndex(sub => sub.id === componentId);
          if (index !== -1) {
            pending.splice(index, 1);
          }
        }
        if (this.handlerSubscriptions && this.handlerSubscriptions.delete) {
          this.handlerSubscriptions.delete(componentId);
        }
        return;
      }

      const subscription = this.subscriptions.get(subscriptionKey);
      if (subscription) {
        if (subscription && subscription.handlers && subscription.handlers.delete) {
          subscription.handlers.delete(componentId);
        }

        if (subscription.handlers.size === 0) {
          subscription.subscription.unsubscribe();
          if (this.subscriptions && this.subscriptions.delete) {
            this.subscriptions.delete(subscriptionKey);
          }
        }
      }

      // Release shared connection reference
      this.releaseSharedConnection(instanceType, componentId);

      if (this.handlerSubscriptions && this.handlerSubscriptions.delete) {
        this.handlerSubscriptions.delete(componentId);
      }
    } catch (error) {
      // Silent error handling
    }
  }

  // Cleanup component subscriptions
  async cleanupComponent(componentId) {
    try {
      const handlerInfo = this.handlerSubscriptions.get(componentId);
      if (handlerInfo) {
        this.unsubscribe(handlerInfo.instance, handlerInfo.channel, componentId);
      }
    } catch (error) {
      // Silent error handling
    }
  }

  // Disconnect instance
  async disconnect(instanceType) {
    try {
      const instance = this.instances.get(instanceType);
      if (instance && instance.natsConnection) {
        await instance.natsConnection.close();
      }
      this.instances.delete(instanceType);
    } catch (error) {
      // Silent error handling
    }
  }

  // Utility delay function
  delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  // Get subscription statistics (exactly like pump.fun)
  getSubscriptionStats() {
    const stats = {
      totalSubjectSubscriptions: this.subscriptions.size,
      totalHandlers: 0,
      byInstance: {},
      duplicateChannels: []
    };

    // Initialize instance stats
    Object.values(INSTANCE_TYPES).forEach(instanceType => {
      stats.byInstance[instanceType] = {
        subjects: 0,
        handlers: 0
      };
    });

    // Count subscriptions and handlers
    const channelCounts = new Map();
    this.subscriptions.forEach(subscription => {
      const handlerCount = subscription.handlers.size;
      stats.totalHandlers += handlerCount;
      stats.byInstance[subscription.instance].subjects++;
      stats.byInstance[subscription.instance].handlers += handlerCount;

      const channel = subscription.channel;
      channelCounts.set(channel, (channelCounts.get(channel) || 0) + 1);
    });

    // Find duplicate channels
    channelCounts.forEach((count, channel) => {
      if (count > 1) {
        stats.duplicateChannels.push(channel);
      }
    });

    return stats;
  }

  // Get connection states
  getConnectionStates() {
    const states = {};
    Object.values(INSTANCE_TYPES).forEach(instanceType => {
      states[instanceType] = this.getConnectionStatus(instanceType);
    });
    return states;
  }

  // Get stats for monitoring
  getStats() {
    return {
      connectionStates: this.getConnectionStates(),
      subscriptionStats: this.getSubscriptionStats(),
      totalInstances: this.instances.size,
      totalSubscriptions: this.subscriptions.size,
      totalHandlers: this.handlerSubscriptions.size,
      jetstreamInstances: this.jetstreamInstances.size,
      jetstreamSubscriptions: this.jetstreamSubscriptions.size,
      jetstreamConsumers: this.jetstreamConsumers.size
    };
  }

  // ===== JETSTREAM METHODS =====

  /**
   * Get JetStream context for an instance
   */
  getJetStream(instanceType) {
    const jetstreamInstance = this.jetstreamInstances.get(instanceType);
    return jetstreamInstance?.js || null;
  }

  /**
   * Get JetStream manager for an instance
   */
  getJetStreamManager(instanceType) {
    const jetstreamInstance = this.jetstreamInstances.get(instanceType);
    return jetstreamInstance?.jsm || null;
  }

  /**
   * Create a JetStream consumer
   */
  async createJetStreamConsumer(instanceType, streamName, consumerName, options = {}) {
    const js = this.getJetStream(instanceType);
    if (!js) {
      throw new Error(`JetStream not available for instance ${instanceType}`);
    }

    try {
      const consumerConfig = {
        durable_name: consumerName,
        deliver_policy: 'all',
        ack_policy: 'explicit',
        replay_policy: 'instant',
        ...options
      };

      const consumer = await js.consumers.add(streamName, consumerConfig);
      const key = `${instanceType}:${streamName}:${consumerName}`;
      this.jetstreamConsumers.set(key, consumer);

      console.log(`✅ JetStream consumer created: ${streamName}/${consumerName} on ${instanceType}`);
      return consumer;
    } catch (error) {
      console.error(`❌ Failed to create JetStream consumer ${streamName}/${consumerName}:`, error);
      throw error;
    }
  }

  /**
   * Subscribe to a JetStream stream
   */
  async subscribeToJetStream(instanceType, streamName, consumerName, callback, options = {}) {
    const js = this.getJetStream(instanceType);
    if (!js) {
      throw new Error(`JetStream not available for instance ${instanceType}`);
    }

    try {
      // Create or get consumer
      let consumer;
      const key = `${instanceType}:${streamName}:${consumerName}`;

      if (this.jetstreamConsumers.has(key)) {
        consumer = this.jetstreamConsumers.get(key);
      } else {
        consumer = await this.createJetStreamConsumer(instanceType, streamName, consumerName, options);
      }

      // Subscribe to consumer
      const subscription = await consumer.consume({
        callback: async (message) => {
          try {
            const data = JSON.parse(new TextDecoder().decode(message.data));
            await callback(data, message);

            // Acknowledge message
            message.ack();
          } catch (error) {
            console.error('❌ Error processing JetStream message:', error);
            // Negative acknowledge on error
            message.nak();
          }
        },
        ...options
      });

      // Store subscription
      this.jetstreamSubscriptions.set(key, {
        subscription,
        consumer,
        instance: instanceType,
        stream: streamName,
        consumerName
      });

      console.log(`✅ Subscribed to JetStream stream: ${streamName}/${consumerName} on ${instanceType}`);
      return subscription;
    } catch (error) {
      console.error(`❌ Failed to subscribe to JetStream stream ${streamName}/${consumerName}:`, error);
      throw error;
    }
  }

  /**
   * Publish message to JetStream stream
   */
  async publishToJetStream(instanceType, streamName, subject, data, options = {}) {
    const js = this.getJetStream(instanceType);
    if (!js) {
      throw new Error(`JetStream not available for instance ${instanceType}`);
    }

    try {
      const payload = typeof data === 'string'
        ? new TextEncoder().encode(data)
        : new TextEncoder().encode(JSON.stringify(data));

      const ack = await js.publish(subject, payload, {
        stream: streamName,
        ...options
      });

      console.log(`📤 Published to JetStream stream ${streamName}: ${subject}`);
      return ack;
    } catch (error) {
      console.error(`❌ Failed to publish to JetStream stream ${streamName}:`, error);
      throw error;
    }
  }

  /**
   * Get stream information
   */
  async getJetStreamInfo(instanceType, streamName) {
    const jsm = this.getJetStreamManager(instanceType);
    if (!jsm) {
      // During build time, return null instead of throwing error
      if (typeof window === 'undefined') {
        return null;
      }
      throw new Error(`JetStream manager not available for instance ${instanceType}`);
    }

    try {
      const info = await jsm.streams.info(streamName);
      return info;
    } catch (error) {
      console.error(`❌ Failed to get stream info for ${streamName}:`, error);
      throw error;
    }
  }

  /**
   * List all streams
   */
  async listJetStreams(instanceType) {
    const jsm = this.getJetStreamManager(instanceType);
    if (!jsm) {
      // During build time, return empty array instead of throwing error
      if (typeof window === 'undefined') {
        return [];
      }
      throw new Error(`JetStream manager not available for instance ${instanceType}`);
    }

    try {
      const streams = await jsm.streams.list();
      return streams;
    } catch (error) {
      console.error('❌ Failed to list streams:', error);
      throw error;
    }
  }

  /**
   * Unsubscribe from JetStream
   */
  async unsubscribeFromJetStream(instanceType, streamName, consumerName) {
    const key = `${instanceType}:${streamName}:${consumerName}`;
    const subscriptionInfo = this.jetstreamSubscriptions.get(key);

    if (subscriptionInfo) {
      try {
        await subscriptionInfo.subscription.unsubscribe();
        this.jetstreamSubscriptions.delete(key);
        console.log(`✅ Unsubscribed from JetStream: ${streamName}/${consumerName}`);
      } catch (error) {
        console.error(`❌ Failed to unsubscribe from JetStream ${streamName}/${consumerName}:`, error);
      }
    }
  }

  /**
   * Cleanup JetStream subscriptions for a component
   */
  async cleanupJetStreamComponent(componentId) {
    // This would need to be implemented based on how component IDs are tracked
    // For now, we'll clean up all JetStream subscriptions
    const keysToDelete = [];

    this.jetstreamSubscriptions.forEach((subscriptionInfo, key) => {
      try {
        subscriptionInfo.subscription.unsubscribe();
        keysToDelete.push(key);
      } catch (error) {
        console.error(`❌ Error cleaning up JetStream subscription ${key}:`, error);
      }
    });

    keysToDelete.forEach(key => {
      this.jetstreamSubscriptions.delete(key);
    });

    if (keysToDelete.length > 0) {
      console.log(`🧹 Cleaned up ${keysToDelete.length} JetStream subscriptions for component ${componentId}`);
    }
  }

  /**
   * Get JetStream statistics
   */
  async getJetStreamStats(instanceType) {
    const jsm = this.getJetStreamManager(instanceType);
    if (!jsm) {
      return { available: false };
    }

    try {
      const streams = await this.listJetStreams(instanceType);
      const stats = {
        available: true,
        totalStreams: streams.length,
        streams: streams.map(stream => ({
          name: stream.config.name,
          subjects: stream.config.subjects,
          messages: stream.state.messages,
          bytes: stream.state.bytes,
          consumers: stream.state.consumers
        })),
        activeSubscriptions: this.jetstreamSubscriptions.size,
        activeConsumers: this.jetstreamConsumers.size
      };

      return stats;
    } catch (error) {
      console.error('❌ Failed to get JetStream stats:', error);
      return { available: false, error: error.message };
    }
  }

  // Disconnect from NATS instance (pump.fun style with reference counting)
  async disconnect(instanceType, componentId = null) {
    if (!this.connections.has(instanceType)) {
      return;
    }

    // If componentId provided, remove reference instead of disconnecting
    if (componentId) {
      this.removeComponentReference(instanceType, componentId);

      // Check if we should actually disconnect
      const refs = this.connectionRefs.get(instanceType) || 0;
      if (refs > 0) {
        return;
      }
    }

    const connection = this.connections.get(instanceType);

    try {
      // Unsubscribe all subscriptions for this instance
      const instanceSubscriptions = Array.from(this.subscriptions.entries())
        .filter(([key]) => key.startsWith(instanceType));

      for (const [key, subscription] of instanceSubscriptions) {
        try {
          subscription.subscription.unsubscribe();
          this.subscriptions.delete(key);
        } catch (error) {
          console.warn(`Error unsubscribing from ${key}:`, error);
        }
      }

      // Close the connection
      if (connection.natsConnection) {
        await connection.natsConnection.close();
      }

      if (this.connections && this.connections.delete) {
        this.connections.delete(instanceType);
      }
      if (this.connectionRefs && this.connectionRefs.delete) {
        this.connectionRefs.delete(instanceType);
      }
      this.notifyStatusListeners(instanceType, CONNECTION_STATES.DISCONNECTED);
    } catch (error) {
      console.error(`❌ NATS: Error disconnecting from ${instanceType}:`, error);
      throw error;
    }
  }

  // Cleanup component connections (pump.fun style)
  async cleanupComponent(componentId) {
    if (!componentId || !this.componentConnections.has(componentId)) {
      return;
    }

    const instanceTypes = this.componentConnections.get(componentId);

    for (const instanceType of instanceTypes) {
      // Remove all subscriptions for this component
      const componentSubscriptions = Array.from(this.handlerSubscriptions.entries())
        .filter(([id, sub]) => sub.componentId === componentId);

      for (const [id, subscription] of componentSubscriptions) {
        try {
          subscription.subscription.unsubscribe();
          this.handlerSubscriptions.delete(id);
        } catch (error) {
          console.warn(`Error cleaning up subscription ${id}:`, error);
        }
      }

      // Release shared connection reference
      this.releaseSharedConnection(instanceType, componentId);
    }

    if (this.componentConnections && this.componentConnections.delete) {
      this.componentConnections.delete(componentId);
    }
  }

  // PUMP.FUN STYLE SUBSCRIPTION METHODS

  /**
   * Subscribe to token-specific trade updates (exact pump.fun pattern)
   * @param {string} tokenAddress - The token address to subscribe to
   * @param {function} callback - Callback function for trade updates
   * @param {string} componentId - Component ID for cleanup tracking
   * @returns {Promise<string>} - Subscription ID for cleanup
   */
  async subscribeToTokenTrades(tokenAddress, callback, componentId = null) {
    const instanceType = INSTANCE_TYPES.UNIFIED;
    const subject = SUBJECTS.UNIFIED_TRADE.replace('{tokenAddress}', tokenAddress);

    return await this.subscribe(instanceType, subject, callback, componentId);
  }

  /**
   * Subscribe to token price updates (exact pump.fun pattern)
   * @param {string} tokenAddress - The token address to subscribe to
   * @param {function} callback - Callback function for price updates
   * @param {string} componentId - Component ID for cleanup tracking
   * @returns {Promise<string>} - Subscription ID for cleanup
   */
  async subscribeToTokenPrice(tokenAddress, callback, componentId = null) {
    const instanceType = INSTANCE_TYPES.UNIFIED;
    const subject = SUBJECTS.PRICE_UPDATE.replace('{tokenAddress}', tokenAddress);

    return await this.subscribe(instanceType, subject, callback, componentId);
  }

  /**
   * Subscribe to trending metrics updates (exact pump.fun pattern)
   * @param {function} callback - Callback function for trending updates
   * @param {string} componentId - Component ID for cleanup tracking
   * @returns {Promise<string>} - Subscription ID for cleanup
   */
  async subscribeToTrendingMetrics(callback, componentId = null) {
    const instanceType = INSTANCE_TYPES.ANALYTICS;
    const subject = SUBJECTS.TRENDING_METRICS;

    return await this.subscribe(instanceType, subject, callback, componentId);
  }

  /**
   * Subscribe to pulse metrics updates (exact pump.fun pattern)
   * @param {function} callback - Callback function for pulse updates
   * @param {string} componentId - Component ID for cleanup tracking
   * @returns {Promise<string>} - Subscription ID for cleanup
   */
  async subscribeToPulseMetrics(callback, componentId = null) {
    const instanceType = INSTANCE_TYPES.ANALYTICS;
    const subject = SUBJECTS.PULSE_METRICS;

    return await this.subscribe(instanceType, subject, callback, componentId);
  }

  /**
   * Subscribe to market metrics updates (exact pump.fun pattern)
   * @param {function} callback - Callback function for market updates
   * @param {string} componentId - Component ID for cleanup tracking
   * @returns {Promise<string>} - Subscription ID for cleanup
   */
  async subscribeToMarketMetrics(callback, componentId = null) {
    const instanceType = INSTANCE_TYPES.ANALYTICS;
    const subject = SUBJECTS.MARKET_METRICS;

    return await this.subscribe(instanceType, subject, callback, componentId);
  }

  /**
   * Pump.fun style subscription cleanup for component
   * @param {string} componentId - Component ID to cleanup
   */
  async cleanupComponentSubscriptions(componentId) {
    console.log(`🧹 PUMP.FUN STYLE: Cleaning up subscriptions for component ${componentId}`);

    // Clean up all subscriptions for this component
    for (const [handlerId, subscription] of this.handlerSubscriptions.entries()) {
      if (subscription.componentId === componentId) {
        try {
          await this.unsubscribe(subscription.instance, handlerId);
          console.log(`🧹 PUMP.FUN STYLE: Cleaned up subscription ${handlerId}`);
        } catch (error) {
          console.warn(`⚠️ Error cleaning up subscription ${handlerId}:`, error);
        }
      }
    }

    // Clean up component connections
    this.cleanupComponentConnections(componentId);
  }
}

// Export singleton instance
const natsManager = new NatsManager();
export default natsManager;