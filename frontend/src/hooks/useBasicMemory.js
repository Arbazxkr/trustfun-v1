/**
 * useBasicMemory Hook - Simple Memory Management
 * Replaces comprehensive memory management with basic cleanup
 * Following pump.fun pattern for simplicity
 */

import { useCallback, useRef, useEffect } from 'react';

/**
 * Basic memory cleanup hook
 * Simple cleanup of connections, timers, and event listeners
 */
export const useBasicMemory = () => {
  const cleanupRef = useRef({
    connections: [],
    timers: [],
    eventListeners: [],
    abortControllers: []
  });

  // Register a connection for cleanup
  const registerConnection = useCallback((connection) => {
    if (connection && typeof connection.close === 'function') {
      cleanupRef.current.connections.push(connection);
      return connection;
    }
    return null;
  }, []);

  // Register a timer for cleanup
  const registerTimer = useCallback((timer) => {
    if (timer) {
      cleanupRef.current.timers.push(timer);
      return timer;
    }
    return null;
  }, []);

  // Register an event listener for cleanup
  const registerEventListener = useCallback((element, event, listener, options = {}) => {
    if (element && event && listener) {
      element.addEventListener(event, listener, options);
      cleanupRef.current.eventListeners.push({ element, event, listener, options });
      return { element, event, listener, options };
    }
    return null;
  }, []);

  // Register an abort controller for cleanup
  const registerAbortController = useCallback((controller) => {
    if (controller && typeof controller.abort === 'function') {
      cleanupRef.current.abortControllers.push(controller);
      return controller;
    }
    return null;
  }, []);

  // Clean up a specific connection
  const cleanupConnection = useCallback((connection) => {
    try {
      if (connection && typeof connection.close === 'function') {
        connection.close();
      }
    } catch (error) {
      console.warn('Error closing connection:', error);
    }
  }, []);

  // Clean up a specific timer
  const cleanupTimer = useCallback((timer) => {
    try {
      if (timer) {
        if (typeof timer === 'number') {
          clearTimeout(timer);
          clearInterval(timer);
        } else if (typeof timer.clear === 'function') {
          timer.clear();
        }
      }
    } catch (error) {
      console.warn('Error clearing timer:', error);
    }
  }, []);

  // Clean up a specific event listener
  const cleanupEventListener = useCallback(({ element, event, listener, options }) => {
    try {
      if (element && event && listener) {
        element.removeEventListener(event, listener, options);
      }
    } catch (error) {
      console.warn('Error removing event listener:', error);
    }
  }, []);

  // Clean up a specific abort controller
  const cleanupAbortController = useCallback((controller) => {
    try {
      if (controller && typeof controller.abort === 'function') {
        controller.abort();
      }
    } catch (error) {
      console.warn('Error aborting controller:', error);
    }
  }, []);

  // Clean up all registered resources
  const cleanup = useCallback(() => {
    console.log('🧹 Basic memory cleanup: Cleaning up resources...');
    
    // Clean up connections
    cleanupRef.current.connections.forEach(cleanupConnection);
    
    // Clean up timers
    cleanupRef.current.timers.forEach(cleanupTimer);
    
    // Clean up event listeners
    cleanupRef.current.eventListeners.forEach(cleanupEventListener);
    
    // Clean up abort controllers
    cleanupRef.current.abortControllers.forEach(cleanupAbortController);
    
    // Clear all arrays
    cleanupRef.current.connections = [];
    cleanupRef.current.timers = [];
    cleanupRef.current.eventListeners = [];
    cleanupRef.current.abortControllers = [];
    
    console.log('✅ Basic memory cleanup: Completed');
  }, [cleanupConnection, cleanupTimer, cleanupEventListener, cleanupAbortController]);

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
    registerAbortController,
    
    // Cleanup methods
    cleanupConnection,
    cleanupTimer,
    cleanupEventListener,
    cleanupAbortController,
    cleanup,
    
    // Stats
    getStats: () => ({
      connections: cleanupRef.current.connections.length,
      timers: cleanupRef.current.timers.length,
      eventListeners: cleanupRef.current.eventListeners.length,
      abortControllers: cleanupRef.current.abortControllers.length
    })
  };
};

/**
 * Hook for WebSocket connections with basic cleanup
 */
export const useWebSocketCleanup = () => {
  const { registerConnection, cleanup } = useBasicMemory();
  
  const connectWebSocket = useCallback((url, options = {}) => {
    try {
      const socket = new WebSocket(url);
      registerConnection(socket);
      return socket;
    } catch (error) {
      console.error('Failed to create WebSocket:', error);
      return null;
    }
  }, [registerConnection]);

  return {
    connectWebSocket,
    cleanup
  };
};

/**
 * Hook for intervals with basic cleanup
 */
export const useIntervalCleanup = () => {
  const { registerTimer, cleanup } = useBasicMemory();
  
  const setIntervalSafe = useCallback((callback, delay) => {
    const timer = setInterval(callback, delay);
    registerTimer(timer);
    return timer;
  }, [registerTimer]);

  const setTimeoutSafe = useCallback((callback, delay) => {
    const timer = setTimeout(callback, delay);
    registerTimer(timer);
    return timer;
  }, [registerTimer]);

  return {
    setInterval: setIntervalSafe,
    setTimeout: setTimeoutSafe,
    cleanup
  };
};

/**
 * Hook for event listeners with basic cleanup
 */
export const useEventListenerCleanup = () => {
  const { registerEventListener, cleanup } = useBasicMemory();
  
  const addEventListenerSafe = useCallback((element, event, listener, options = {}) => {
    return registerEventListener(element, event, listener, options);
  }, [registerEventListener]);

  return {
    addEventListener: addEventListenerSafe,
    cleanup
  };
};

export default useBasicMemory;
