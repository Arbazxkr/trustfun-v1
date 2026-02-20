/**
 * Memory Management Utility
 * Handles cleanup of WebSocket connections, caching systems, and other potential memory leaks
 */

class MemoryManager {
  constructor() {
    this.activeConnections = new Set();
    this.activeTimers = new Set();
    this.activeEventListeners = new Map();
    this.cacheInstances = new Set();
    this.cleanupCallbacks = new Set();
    this.isInitialized = false;
    this.cleanupInterval = null;
    this.memoryThreshold = 50 * 1024 * 1024; // 50MB threshold
    
    // Enhanced memory leak tracking
    this.memoryLeakTracker = {
      connectionTimestamps: new Map(),    // Track connection creation times
      timerTimestamps: new Map(),         // Track timer creation times
      listenerCounts: new Map(),          // Track event listener counts per element
      cacheSizes: new Map(),              // Track cache sizes
      lastCleanup: Date.now(),
      totalMemoryUsage: 0,
      cleanupInterval: null,
      memoryCheckInterval: null
    };
    
    // Memory leak detection thresholds
    this.memoryThresholds = {
      MAX_CONNECTIONS: 10,
      MAX_TIMERS: 50,
      MAX_EVENT_LISTENERS_PER_ELEMENT: 20,
      MAX_CACHE_SIZE: 1000,
      CONNECTION_TIMEOUT: 300000, // 5 minutes
      TIMER_TIMEOUT: 600000,      // 10 minutes
      CLEANUP_INTERVAL: 30000,    // 30 seconds
      MEMORY_CHECK_INTERVAL: 60000, // 1 minute
      MAX_MEMORY_USAGE: 100 * 1024 * 1024 // 100MB
    };
  }

  /**
   * Initialize memory manager with enhanced monitoring
   */
  initialize() {
    if (this.isInitialized) return;
    
    // Start periodic cleanup
    this.startPeriodicCleanup();
    
    // Setup memory monitoring
    this.setupMemoryMonitoring();
    
    // Setup page visibility monitoring
    this.setupPageVisibilityMonitoring();
    
    // Initialize memory leak monitoring
    this.initializeMemoryLeakMonitoring();
    
    this.isInitialized = true;
  }

  /**
   * Initialize memory leak monitoring
   */
  initializeMemoryLeakMonitoring() {
    // Periodic cleanup
    this.memoryLeakTracker.cleanupInterval = setInterval(() => {
      this.performMemoryLeakCleanup();
    }, this.memoryThresholds.CLEANUP_INTERVAL);
    
    // Memory usage monitoring
    this.memoryLeakTracker.memoryCheckInterval = setInterval(() => {
      this.checkMemoryUsage();
    }, this.memoryThresholds.MEMORY_CHECK_INTERVAL);
  }

  /**
   * Check memory usage and trigger cleanup if needed
   */
  checkMemoryUsage() {
    if (typeof performance !== 'undefined' && performance.memory) {
      const memoryInfo = performance.memory;
      const usedJSHeapSize = memoryInfo.usedJSHeapSize;
      
      if (usedJSHeapSize > this.memoryThresholds.MAX_MEMORY_USAGE) {
        this.performMemoryLeakCleanup();
      }
      
      this.memoryLeakTracker.totalMemoryUsage = usedJSHeapSize;
    }
  }

  /**
   * Perform memory leak cleanup
   */
  performMemoryLeakCleanup() {
    const now = Date.now();
    let cleanedCount = 0;
    
    // Clean up old connections
    for (const connectionInfo of this.activeConnections) {
      const timestamp = this.memoryLeakTracker.connectionTimestamps.get(connectionInfo.id);
      if (timestamp && (now - timestamp) > this.memoryThresholds.CONNECTION_TIMEOUT) {
        try {
          if (connectionInfo.connection && connectionInfo.connection.disconnect) {
            connectionInfo.connection.disconnect();
          }
          this.activeConnections.delete(connectionInfo);
          this.memoryLeakTracker.connectionTimestamps.delete(connectionInfo.id);
          cleanedCount++;
        } catch (error) {
          // Silent error handling
        }
      }
    }
    
    // Clean up old timers
    for (const timerInfo of this.activeTimers) {
      const timestamp = this.memoryLeakTracker.timerTimestamps.get(timerInfo.id);
      if (timestamp && (now - timestamp) > this.memoryThresholds.TIMER_TIMEOUT) {
        try {
          if (timerInfo.timer && typeof clearInterval === 'function') {
            clearInterval(timerInfo.timer);
          }
          this.activeTimers.delete(timerInfo);
          this.memoryLeakTracker.timerTimestamps.delete(timerInfo.id);
          cleanedCount++;
        } catch (error) {
          // Silent error handling
        }
      }
    }
    
    // Clean up excessive event listeners
    for (const [element, listeners] of this.activeEventListeners.entries()) {
      if (listeners.size > this.memoryThresholds.MAX_EVENT_LISTENERS_PER_ELEMENT) {
        const listenerCount = this.memoryLeakTracker.listenerCounts.get(element) || 0;
        if (listenerCount > this.memoryThresholds.MAX_EVENT_LISTENERS_PER_ELEMENT) {
          // Remove oldest listeners
          const sortedListeners = Array.from(listeners).sort((a, b) => a.timestamp - b.timestamp);
          const toRemove = sortedListeners.slice(0, Math.ceil(listeners.size * 0.5)); // Remove 50%
          
          toRemove.forEach(listenerInfo => {
            try {
              if (element && element.removeEventListener) {
                element.removeEventListener(listenerInfo.event, listenerInfo.listener, listenerInfo.options);
              }
              listeners.delete(listenerInfo);
            } catch (error) {
              // Silent error handling
            }
          });
          
          cleanedCount += toRemove.length;
        }
      }
    }
    
    // Clean up large caches
    for (const cacheInfo of this.cacheInstances) {
      const cacheSize = this.memoryLeakTracker.cacheSizes.get(cacheInfo.id);
      if (cacheSize && cacheSize > this.memoryThresholds.MAX_CACHE_SIZE) {
        try {
          if (cacheInfo.cache && cacheInfo.cache.clear) {
            cacheInfo.cache.clear();
          }
          this.memoryLeakTracker.cacheSizes.set(cacheInfo.id, 0);
          cleanedCount++;
        } catch (error) {
          // Silent error handling
        }
      }
    }
    
    this.memoryLeakTracker.lastCleanup = now;
  }

  /**
   * Register a WebSocket connection for cleanup with enhanced tracking
   */
  registerConnection(connection, type = 'websocket') {
    const connectionInfo = {
      connection,
      type,
      timestamp: Date.now(),
      id: Math.random().toString(36).substr(2, 9)
    };
    
    this.activeConnections.add(connectionInfo);
    this.memoryLeakTracker.connectionTimestamps.set(connectionInfo.id, Date.now());
    
    // Check if we have too many connections
    if (this.activeConnections.size > this.memoryThresholds.MAX_CONNECTIONS) {
      this.performMemoryLeakCleanup();
    }
    
    return connectionInfo.id;
  }

  /**
   * Register a timer for cleanup with enhanced tracking
   */
  registerTimer(timer, type = 'interval') {
    const timerInfo = {
      timer,
      type,
      timestamp: Date.now(),
      id: Math.random().toString(36).substr(2, 9)
    };
    
    this.activeTimers.add(timerInfo);
    this.memoryLeakTracker.timerTimestamps.set(timerInfo.id, Date.now());
    
    // Check if we have too many timers
    if (this.activeTimers.size > this.memoryThresholds.MAX_TIMERS) {
      this.performMemoryLeakCleanup();
    }
    
    return timerInfo.id;
  }

  /**
   * Register an event listener for cleanup with enhanced tracking
   */
  registerEventListener(element, event, listener, options = {}) {
    const listenerInfo = {
      element,
      event,
      listener,
      options,
      timestamp: Date.now(),
      id: Math.random().toString(36).substr(2, 9)
    };
    
    if (!this.activeEventListeners.has(element)) {
      this.activeEventListeners.set(element, new Set());
    }
    this.activeEventListeners.get(element).add(listenerInfo);
    
    // Track listener count per element
    const currentCount = this.memoryLeakTracker.listenerCounts.get(element) || 0;
    this.memoryLeakTracker.listenerCounts.set(element, currentCount + 1);
    
    // Check if element has too many listeners
    if (currentCount + 1 > this.memoryThresholds.MAX_EVENT_LISTENERS_PER_ELEMENT) {
      this.performMemoryLeakCleanup();
    }
    
    return listenerInfo.id;
  }

  /**
   * Register a cache instance for cleanup with enhanced tracking
   */
  registerCache(cache, type = 'generic') {
    const cacheInfo = {
      cache,
      type,
      timestamp: Date.now(),
      id: Math.random().toString(36).substr(2, 9)
    };
    
    this.cacheInstances.add(cacheInfo);
    
    // Track cache size
    let cacheSize = 0;
    if (cache && typeof cache.size === 'number') {
      cacheSize = cache.size;
    } else if (cache && typeof cache.length === 'number') {
      cacheSize = cache.length;
    }
    this.memoryLeakTracker.cacheSizes.set(cacheInfo.id, cacheSize);
    
    // Check if cache is too large
    if (cacheSize > this.memoryThresholds.MAX_CACHE_SIZE) {
      this.performMemoryLeakCleanup();
    }
    
    return cacheInfo.id;
  }

  /**
   * Register a cleanup callback
   */
  registerCleanupCallback(callback, priority = 'normal') {
    const callbackInfo = {
      callback,
      priority,
      timestamp: Date.now(),
      id: Math.random().toString(36).substr(2, 9)
    };
    
    this.cleanupCallbacks.add(callbackInfo);
    
    return callbackInfo.id;
  }

  /**
   * Unregister a connection
   */
  unregisterConnection(connectionId) {
    for (const connection of this.activeConnections) {
      if (connection.id === connectionId) {
        this.activeConnections.delete(connection);
        return true;
      }
    }
    return false;
  }

  /**
   * Unregister a timer
   */
  unregisterTimer(timerId) {
    for (const timer of this.activeTimers) {
      if (timer.id === timerId) {
        this.activeTimers.delete(timer);
        return true;
      }
    }
    return false;
  }

  /**
   * Unregister an event listener
   */
  unregisterEventListener(element, listenerId) {
    const elementListeners = this.activeEventListeners.get(element);
    if (elementListeners) {
      for (const listener of elementListeners) {
        if (listener.id === listenerId) {
          elementListeners.delete(listener);
          if (elementListeners.size === 0) {
            this.activeEventListeners.delete(element);
          }
          return true;
        }
      }
    }
    return false;
  }

  /**
   * Unregister a cache
   */
  unregisterCache(cacheId) {
    for (const cache of this.cacheInstances) {
      if (cache.id === cacheId) {
        this.cacheInstances.delete(cache);
        return true;
      }
    }
    return false;
  }

  /**
   * Unregister a cleanup callback
   */
  unregisterCleanupCallback(callbackId) {
    for (const callback of this.cleanupCallbacks) {
      if (callback.id === callbackId) {
        this.cleanupCallbacks.delete(callback);
        return true;
      }
    }
    return false;
  }

  /**
   * Clean up all registered resources
   */
  cleanup() {
    // Execute cleanup callbacks
    this.executeCleanupCallbacks();
    
    // Clean up WebSocket connections
    this.cleanupConnections();
    
    // Clean up timers
    this.cleanupTimers();
    
    // Clean up event listeners
    this.cleanupEventListeners();
    
    // Clean up caches
    this.cleanupCaches();
    
    // Clear localStorage and sessionStorage if needed
    this.cleanupStorage();
  }

  /**
   * Execute cleanup callbacks
   */
  executeCleanupCallbacks() {
    for (const callbackInfo of this.cleanupCallbacks) {
      try {
        callbackInfo.callback();
      } catch (error) {
        // Silent error handling
      }
    }
    
    this.cleanupCallbacks.clear();
  }

  /**
   * Clean up WebSocket connections
   */
  cleanupConnections() {
    for (const connectionInfo of this.activeConnections) {
      try {
        if (connectionInfo.connection) {
          if (connectionInfo.connection.disconnect) {
            connectionInfo.connection.disconnect();
          } else if (connectionInfo.connection.close) {
            connectionInfo.connection.close();
          } else if (connectionInfo.connection.destroy) {
            connectionInfo.connection.destroy();
          }
        }
              } catch (error) {
          // Silent error handling
        }
    }
    
    this.activeConnections.clear();
  }

  /**
   * Clean up timers
   */
  cleanupTimers() {
    for (const timerInfo of this.activeTimers) {
      try {
        if (timerInfo.timer) {
          if (typeof timerInfo.timer === 'number') {
            clearTimeout(timerInfo.timer);
            clearInterval(timerInfo.timer);
          } else if (timerInfo.timer.clear) {
            timerInfo.timer.clear();
          }
        }
              } catch (error) {
          // Silent error handling
        }
    }
    
    this.activeTimers.clear();
  }

  /**
   * Clean up event listeners
   */
  cleanupEventListeners() {
    for (const [element, listeners] of this.activeEventListeners) {
      for (const listenerInfo of listeners) {
        try {
          if (element && element.removeEventListener) {
            element.removeEventListener(listenerInfo.event, listenerInfo.listener, listenerInfo.options);
          }
        } catch (error) {
          // Silent error handling
        }
      }
    }
    
    this.activeEventListeners.clear();
  }

  /**
   * Clean up caches
   */
  cleanupCaches() {
    for (const cacheInfo of this.cacheInstances) {
      try {
        if (cacheInfo.cache) {
          if (cacheInfo.cache.clear) {
            cacheInfo.cache.clear();
          } else if (cacheInfo.cache.cleanup) {
            cacheInfo.cache.cleanup();
          }
        }
              } catch (error) {
          // Silent error handling
        }
    }
    
    this.cacheInstances.clear();
  }

  /**
   * Clean up storage
   */
  cleanupStorage() {
    try {
      // Clear old localStorage items
      const keysToRemove = [];
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key && (key.startsWith('temp_') || key.startsWith('cache_') || key.includes('_old'))) {
          keysToRemove.push(key);
        }
      }
      
      keysToRemove.forEach(key => {
        try {
          localStorage.removeItem(key);
        } catch (error) {
          // Silent error handling
        }
      });
      
      // Clear sessionStorage (optional - more aggressive)
      if (this.shouldClearSessionStorage()) {
        sessionStorage.clear();
      }
      
    } catch (error) {
      // Silent error handling
    }
  }

  /**
   * Start periodic cleanup
   */
  startPeriodicCleanup() {
    if (this.cleanupInterval) {
      clearInterval(this.cleanupInterval);
    }
    
    this.cleanupInterval = setInterval(() => {
      this.performPeriodicCleanup();
    }, 5 * 60 * 1000); // Every 5 minutes
    
    this.registerTimer(this.cleanupInterval, 'cleanup-interval');
  }

  /**
   * Perform periodic cleanup
   */
  performPeriodicCleanup() {
    // Clean up old connections (older than 30 minutes)
    this.cleanupOldConnections();
    
    // Clean up old timers (older than 10 minutes)
    this.cleanupOldTimers();
    
    // Clean up old caches
    this.cleanupOldCaches();
    
    // Check memory usage
    this.checkMemoryUsage();
  }

  /**
   * Clean up old connections
   */
  cleanupOldConnections() {
    const cutoff = Date.now() - (30 * 60 * 1000); // 30 minutes
    const oldConnections = [];
    
    for (const connection of this.activeConnections) {
      if (connection.timestamp < cutoff) {
        oldConnections.push(connection);
      }
    }
    
    if (oldConnections.length > 0) {
      oldConnections.forEach(connection => this.activeConnections.delete(connection));
    }
  }

  /**
   * Clean up old timers
   */
  cleanupOldTimers() {
    const cutoff = Date.now() - (10 * 60 * 1000); // 10 minutes
    const oldTimers = [];
    
    for (const timer of this.activeTimers) {
      if (timer.timestamp < cutoff) {
        oldTimers.push(timer);
      }
    }
    
    if (oldTimers.length > 0) {
      oldTimers.forEach(timer => this.activeTimers.delete(timer));
    }
  }

  /**
   * Clean up old caches
   */
  cleanupOldCaches() {
    const cutoff = Date.now() - (60 * 60 * 1000); // 1 hour
    const oldCaches = [];
    
    for (const cache of this.cacheInstances) {
      if (cache.timestamp < cutoff) {
        oldCaches.push(cache);
      }
    }
    
    if (oldCaches.length > 0) {
      oldCaches.forEach(cache => this.cacheInstances.delete(cache));
    }
  }

  /**
   * Setup memory monitoring
   */
  setupMemoryMonitoring() {
    if ('memory' in performance) {
      setInterval(() => {
        const memoryInfo = performance.memory;
        const usedMemory = memoryInfo.usedJSHeapSize;
        
        if (usedMemory > this.memoryThreshold) {
          // Trigger aggressive cleanup
          this.performAggressiveCleanup();
        }
      }, 30 * 1000); // Check every 30 seconds
    }
  }

  /**
   * Setup page visibility monitoring
   */
  setupPageVisibilityMonitoring() {
    const handleVisibilityChange = () => {
      if (document.hidden) {
        this.performBackgroundCleanup();
      }
    };
    
    document.addEventListener('visibilitychange', handleVisibilityChange);
    this.registerEventListener(document, 'visibilitychange', handleVisibilityChange);
  }

  /**
   * Perform aggressive cleanup
   */
  performAggressiveCleanup() {
    // Clear all caches
    this.cleanupCaches();
    
    // Clear storage
    this.cleanupStorage();
    
    // Force garbage collection if available
    if (window.gc) {
      window.gc();
    }
  }

  /**
   * Perform background cleanup
   */
  performBackgroundCleanup() {
    // Clean up old connections
    this.cleanupOldConnections();
    
    // Clean up old timers
    this.cleanupOldTimers();
    
    // Clean up old caches
    this.cleanupOldCaches();
  }

  /**
   * Should clear session storage
   */
  shouldClearSessionStorage() {
    // Only clear sessionStorage if memory usage is high
    if ('memory' in performance) {
      const memoryInfo = performance.memory;
      const usedMemory = memoryInfo.usedJSHeapSize;
      return usedMemory > this.memoryThreshold * 0.8; // 80% of threshold
    }
    return false;
  }

  /**
   * Format bytes to human readable format
   */
  formatBytes(bytes) {
    if (bytes === 0) return '0 Bytes';
    
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  }

  /**
   * Get memory statistics
   */
  getStats() {
    return {
      connections: this.activeConnections.size,
      timers: this.activeTimers.size,
      eventListeners: this.activeEventListeners.size,
      caches: this.cacheInstances.size,
      cleanupCallbacks: this.cleanupCallbacks.size,
      memory: 'memory' in performance ? {
        used: this.formatBytes(performance.memory.usedJSHeapSize),
        total: this.formatBytes(performance.memory.totalJSHeapSize),
        limit: this.formatBytes(performance.memory.jsHeapSizeLimit)
      } : null
    };
  }

  /**
   * Destroy memory manager
   */
  destroy() {    
    if (this.cleanupInterval) {
      clearInterval(this.cleanupInterval);
      this.cleanupInterval = null;
    }
    
    this.cleanup();
    this.isInitialized = false;
  }
}

// Create singleton instance
const memoryManager = new MemoryManager();

// Auto-initialize on module load
if (typeof window !== 'undefined') {
  memoryManager.initialize();
}

export default memoryManager; 