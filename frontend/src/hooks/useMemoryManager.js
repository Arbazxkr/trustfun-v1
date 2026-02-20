import { useEffect, useRef, useCallback } from 'react';
import memoryManager from '../utils/memoryManager.js';

/**
 * React hook for memory management integration
 * Provides easy registration and cleanup of resources
 */
export function useMemoryManager() {
  const registeredResources = useRef({
    connections: [],
    timers: [],
    eventListeners: [],
    caches: [],
    cleanupCallbacks: []
  });

  // Register a connection
  const registerConnection = useCallback((connection, type = 'websocket') => {
    const connectionId = memoryManager.registerConnection(connection, type);
    registeredResources.current.connections.push(connectionId);
    return connectionId;
  }, []);

  // Register a timer
  const registerTimer = useCallback((timer, type = 'interval') => {
    const timerId = memoryManager.registerTimer(timer, type);
    registeredResources.current.timers.push(timerId);
    return timerId;
  }, []);

  // Register an event listener
  const registerEventListener = useCallback((element, event, listener, options = {}) => {
    const listenerId = memoryManager.registerEventListener(element, event, listener, options);
    registeredResources.current.eventListeners.push(listenerId);
    return listenerId;
  }, []);

  // Register a cache
  const registerCache = useCallback((cache, type = 'generic') => {
    const cacheId = memoryManager.registerCache(cache, type);
    registeredResources.current.caches.push(cacheId);
    return cacheId;
  }, []);

  // Register a cleanup callback
  const registerCleanupCallback = useCallback((callback, priority = 'normal') => {
    const callbackId = memoryManager.registerCleanupCallback(callback, priority);
    registeredResources.current.cleanupCallbacks.push(callbackId);
    return callbackId;
  }, []);

  // Unregister a connection
  const unregisterConnection = useCallback((connectionId) => {
    const success = memoryManager.unregisterConnection(connectionId);
    if (success) {
      registeredResources.current.connections = registeredResources.current.connections.filter(id => id !== connectionId);
    }
    return success;
  }, []);

  // Unregister a timer
  const unregisterTimer = useCallback((timerId) => {
    const success = memoryManager.unregisterTimer(timerId);
    if (success) {
      registeredResources.current.timers = registeredResources.current.timers.filter(id => id !== timerId);
    }
    return success;
  }, []);

  // Unregister an event listener
  const unregisterEventListener = useCallback((element, listenerId) => {
    const success = memoryManager.unregisterEventListener(element, listenerId);
    if (success) {
      registeredResources.current.eventListeners = registeredResources.current.eventListeners.filter(id => id !== listenerId);
    }
    return success;
  }, []);

  // Unregister a cache
  const unregisterCache = useCallback((cacheId) => {
    const success = memoryManager.unregisterCache(cacheId);
    if (success) {
      registeredResources.current.caches = registeredResources.current.caches.filter(id => id !== cacheId);
    }
    return success;
  }, []);

  // Unregister a cleanup callback
  const unregisterCleanupCallback = useCallback((callbackId) => {
    const success = memoryManager.unregisterCleanupCallback(callbackId);
    if (success) {
      registeredResources.current.cleanupCallbacks = registeredResources.current.cleanupCallbacks.filter(id => id !== callbackId);
    }
    return success;
  }, []);

  // Get memory statistics
  const getStats = useCallback(() => {
    return memoryManager.getStats();
  }, []);

  // Cleanup all registered resources
  const cleanup = useCallback(() => {
    console.log('🧹 useMemoryManager: Cleaning up registered resources...');
    
    // Unregister all connections
    registeredResources.current.connections.forEach(connectionId => {
      memoryManager.unregisterConnection(connectionId);
    });
    
    // Unregister all timers
    registeredResources.current.timers.forEach(timerId => {
      memoryManager.unregisterTimer(timerId);
    });
    
    // Unregister all event listeners
    registeredResources.current.eventListeners.forEach(listenerId => {
      memoryManager.unregisterEventListener(window, listenerId);
    });
    
    // Unregister all caches
    registeredResources.current.caches.forEach(cacheId => {
      memoryManager.unregisterCache(cacheId);
    });
    
    // Unregister all cleanup callbacks
    registeredResources.current.cleanupCallbacks.forEach(callbackId => {
      memoryManager.unregisterCleanupCallback(callbackId);
    });
    
    // Clear registered resources
    registeredResources.current = {
      connections: [],
      timers: [],
      eventListeners: [],
      caches: [],
      cleanupCallbacks: []
    };
    
    console.log('✅ useMemoryManager: Cleanup completed');
  }, []);

  // Auto-cleanup on unmount
  useEffect(() => {
    return () => {
      cleanup();
    };
  }, [cleanup]);

  return {
    // Registration methods
    registerConnection,
    registerTimer,
    registerEventListener,
    registerCache,
    registerCleanupCallback,
    
    // Unregistration methods
    unregisterConnection,
    unregisterTimer,
    unregisterEventListener,
    unregisterCache,
    unregisterCleanupCallback,
    
    // Utility methods
    getStats,
    cleanup,
    
    // Current state
    registeredResources: registeredResources.current
  };
}

export default useMemoryManager; 