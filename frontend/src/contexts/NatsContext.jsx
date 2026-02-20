"use client";

import React, { createContext, useContext, useReducer, useCallback, useRef, useEffect } from 'react';
import natsManager from '../services/natsManager.js';
import { INSTANCE_TYPES, CONNECTION_STATES } from '../services/natsManager.js';
import { useNatsPersistence } from '../hooks/usePersistence';

// Simplified initial state (pump.fun style)
const initialState = {
  // Connection states for each instance
  connectionStates: {
    [INSTANCE_TYPES.CORE]: CONNECTION_STATES.DISCONNECTED,
    [INSTANCE_TYPES.TRADING]: CONNECTION_STATES.DISCONNECTED,
    [INSTANCE_TYPES.ANALYTICS]: CONNECTION_STATES.DISCONNECTED,
    [INSTANCE_TYPES.ANALYTICS]: CONNECTION_STATES.DISCONNECTED,
  },

  // Simplified subscription tracking
  activeSubscriptions: 0,
  totalComponents: 0,

  // Basic connection health
  isConnected: false,
  lastError: null,

  // JetStream state
  jetstreamAvailable: false,
  jetstreamState: {
    available: false,
    streams: {}
  },

  // Error tracking
  errors: {},
  isLoading: false
};

// Simplified action types (pump.fun style)
const NatsActionTypes = {
  SET_CONNECTION_STATE: 'SET_CONNECTION_STATE',
  SET_SUBSCRIPTION_COUNT: 'SET_SUBSCRIPTION_COUNT',
  SET_COMPONENT_COUNT: 'SET_COMPONENT_COUNT',
  SET_CONNECTED: 'SET_CONNECTED',
  SET_ERROR: 'SET_ERROR',
  CLEAR_ERROR: 'CLEAR_ERROR',
  SET_LOADING: 'SET_LOADING',
  SET_JETSTREAM_AVAILABLE: 'SET_JETSTREAM_AVAILABLE',
  UPDATE_JETSTREAM_STATE: 'UPDATE_JETSTREAM_STATE',
  RESET_STATE: 'RESET_STATE',
  SET_STATE: 'SET_STATE'
};

// Simplified reducer (pump.fun style)
function natsReducer(state, action) {
  switch (action.type) {
    case NatsActionTypes.SET_CONNECTION_STATE:
      return {
        ...state,
        connectionStates: {
          ...state.connectionStates,
          [action.payload.instanceType]: action.payload.state
        }
      };

    case NatsActionTypes.SET_SUBSCRIPTION_COUNT:
      return { ...state, activeSubscriptions: action.payload };

    case NatsActionTypes.SET_COMPONENT_COUNT:
      return { ...state, totalComponents: action.payload };

    case NatsActionTypes.SET_CONNECTED:
      return { ...state, isConnected: action.payload };

    case NatsActionTypes.SET_ERROR:
      return { ...state, lastError: action.payload };

    case NatsActionTypes.CLEAR_ERROR:
      return { ...state, lastError: null };

    case NatsActionTypes.SET_LOADING:
      return { ...state, isLoading: action.payload };

    case NatsActionTypes.SET_JETSTREAM_AVAILABLE:
      return { ...state, jetstreamAvailable: action.payload };

    case NatsActionTypes.UPDATE_JETSTREAM_STATE:
      return {
        ...state,
        jetstreamState: {
          ...state.jetstreamState,
          ...action.payload
        }
      };

    case NatsActionTypes.RESET_STATE:
      return { ...initialState };

    case NatsActionTypes.SET_STATE:
      return { ...state, ...action.payload };

    default:
      return state;
  }
}

// Context
const NatsContext = createContext();

// Provider component
export function NatsProvider({ children }) {
  const [state, dispatch] = useReducer(natsReducer, initialState);
  const natsManagerRef = useRef(null);

  // Persistence integration
  const { saveState, loadState, clearState } = useNatsPersistence(state, (newState) => {
    dispatch({ type: NatsActionTypes.SET_STATE, payload: newState });
  });

  // Simplified action creators (pump.fun style)
  const setConnectionState = useCallback((instanceType, connectionState) => {
    dispatch({
      type: NatsActionTypes.SET_CONNECTION_STATE,
      payload: { instanceType, state: connectionState }
    });
  }, []);

  const setSubscriptionCount = useCallback((count) => {
    dispatch({ type: NatsActionTypes.SET_SUBSCRIPTION_COUNT, payload: count });
  }, []);

  const setComponentCount = useCallback((count) => {
    dispatch({ type: NatsActionTypes.SET_COMPONENT_COUNT, payload: count });
  }, []);

  const setConnected = useCallback((connected) => {
    dispatch({ type: NatsActionTypes.SET_CONNECTED, payload: connected });
  }, []);

  const setError = useCallback((error) => {
    dispatch({ type: NatsActionTypes.SET_ERROR, payload: error });
  }, []);

  const clearError = useCallback(() => {
    dispatch({ type: NatsActionTypes.CLEAR_ERROR });
  }, []);

  const setLoading = useCallback((loading) => {
    dispatch({ type: NatsActionTypes.SET_LOADING, payload: loading });
  }, []);

  const setJetstreamAvailable = useCallback((available) => {
    dispatch({ type: NatsActionTypes.SET_JETSTREAM_AVAILABLE, payload: available });
  }, []);

  // NATS connection functions (pump.fun style)
  const connect = useCallback(async (instanceType, componentId) => {
    try {
      setLoading(true);
      setConnectionState(instanceType, CONNECTION_STATES.CONNECTING);

      if (!natsManagerRef.current) {
        throw new Error('NATS manager not initialized');
      }

      await natsManagerRef.current.connect(instanceType, componentId);

      setConnectionState(instanceType, CONNECTION_STATES.CONNECTED);
      setConnected(true);
      clearError();
    } catch (error) {
      setConnectionState(instanceType, CONNECTION_STATES.DISCONNECTED);
      setError(error.message);
      throw error;
    } finally {
      setLoading(false);
    }
  }, [setLoading, setConnectionState, setConnected, setError, clearError]);

  const disconnect = useCallback(async (instanceType, componentId) => {
    try {
      if (!natsManagerRef.current) {
        throw new Error('NATS manager not initialized');
      }

      await natsManagerRef.current.disconnect(instanceType, componentId);

      // Check if any connections are still active
      const hasActiveConnections = Object.values(state.connectionStates)
        .some(status => status === CONNECTION_STATES.CONNECTED);

      if (!hasActiveConnections) {
        setConnected(false);
        setConnectionState(instanceType, CONNECTION_STATES.DISCONNECTED);
      }
    } catch (error) {
      setError(error.message);
      throw error;
    }
  }, [setConnectionState, setConnected, setError, state.connectionStates]);

  const subscribe = useCallback(async (instanceType, channel, handler, componentId) => {
    try {
      if (!natsManagerRef.current) {
        throw new Error('NATS manager not initialized');
      }

      const subscription = await natsManagerRef.current.subscribe(instanceType, channel, handler, componentId);

      // Update subscription count
      setSubscriptionCount(state.activeSubscriptions + 1);

      return subscription;
    } catch (error) {
      setError(error.message);
      throw error;
    }
  }, [setSubscriptionCount, setError, state.activeSubscriptions]);

  const unsubscribe = useCallback(async (instanceType, subscription) => {
    try {
      if (!natsManagerRef.current) {
        throw new Error('NATS manager not initialized');
      }

      await natsManagerRef.current.unsubscribe(instanceType, subscription);

      // Update subscription count
      setSubscriptionCount(Math.max(0, state.activeSubscriptions - 1));
    } catch (error) {
      setError(error.message);
      throw error;
    }
  }, [setSubscriptionCount, setError, state.activeSubscriptions]);

  // Specific subscription functions for compatibility
  const subscribeToPriceUpdates = useCallback((tokenAddress, handler, componentId) => {
    return subscribe('TRADING', `Trustfun.token.${tokenAddress}.price`, handler, componentId);
  }, [subscribe]);

  const subscribeToVolumeUpdates = useCallback((tokenAddress, handler, componentId) => {
    return subscribe('TRADING', `Trustfun.token.${tokenAddress}.volume`, handler, componentId);
  }, [subscribe]);

  const subscribeToMarketCapUpdates = useCallback((tokenAddress, handler, componentId) => {
    return subscribe('TRADING', `Trustfun.token.${tokenAddress}.market-cap`, handler, componentId);
  }, [subscribe]);

  const subscribeToHolderCountUpdates = useCallback((tokenAddress, handler, componentId) => {
    return subscribe('TRADING', `Trustfun.token.${tokenAddress}.holders`, handler, componentId);
  }, [subscribe]);

  const subscribeToTrendingUpdates = useCallback((handler, componentId) => {
    return subscribe('ANALYTICS', 'Trustfun.metrics.trending', handler, componentId);
  }, [subscribe]);

  const subscribeToPulseMetrics = useCallback((handler, componentId) => {
    return subscribe('ANALYTICS', 'Trustfun.metrics.pulse', handler, componentId);
  }, [subscribe]);

  const subscribeToAnalyticsUpdates = useCallback((handler, componentId) => {
    return subscribe('ANALYTICS', 'Trustfun.analytics.*', handler, componentId);
  }, [subscribe]);

  const subscribeToSystemUpdates = useCallback((handler, componentId) => {
    return subscribe('CORE', 'Trustfun.system.*', handler, componentId);
  }, [subscribe]);

  const subscribeToTradeEvents = useCallback((tokenAddress, handler, componentId) => {
    return subscribe('TRADING', `Trustfun.token.${tokenAddress}.trade`, handler, componentId);
  }, [subscribe]);

  const subscribeToChartDataUpdates = useCallback((tokenAddress, handler, componentId) => {
    return subscribe('TRADING', `Trustfun.token.${tokenAddress}.chart`, handler, componentId);
  }, [subscribe]);

  const subscribeToBondingCurveUpdates = useCallback((tokenAddress, handler, componentId) => {
    return subscribe('TRADING', `Trustfun.token.${tokenAddress}.bonding-curve`, handler, componentId);
  }, [subscribe]);

  // Unsubscribe functions
  const unsubscribeFromPriceUpdates = useCallback((subscription) => {
    return unsubscribe('TRADING', subscription);
  }, [unsubscribe]);

  const unsubscribeFromVolumeUpdates = useCallback((subscription) => {
    return unsubscribe('TRADING', subscription);
  }, [unsubscribe]);

  const unsubscribeFromMarketCapUpdates = useCallback((subscription) => {
    return unsubscribe('TRADING', subscription);
  }, [unsubscribe]);

  const unsubscribeFromHolderCountUpdates = useCallback((subscription) => {
    return unsubscribe('TRADING', subscription);
  }, [unsubscribe]);

  const unsubscribeFromTrendingUpdates = useCallback((subscription) => {
    return unsubscribe('ANALYTICS', subscription);
  }, [unsubscribe]);

  const unsubscribeFromPulseMetrics = useCallback((subscription) => {
    return unsubscribe('ANALYTICS', subscription);
  }, [unsubscribe]);

  const unsubscribeFromAnalyticsUpdates = useCallback((subscription) => {
    return unsubscribe('ANALYTICS', subscription);
  }, [unsubscribe]);

  const unsubscribeFromSystemUpdates = useCallback((subscription) => {
    return unsubscribe('CORE', subscription);
  }, [unsubscribe]);

  const unsubscribeFromTradeEvents = useCallback((subscription) => {
    return unsubscribe('TRADING', subscription);
  }, [unsubscribe]);

  const unsubscribeFromChartDataUpdates = useCallback((subscription) => {
    return unsubscribe('TRADING', subscription);
  }, [unsubscribe]);

  const unsubscribeFromBondingCurveUpdates = useCallback((subscription) => {
    return unsubscribe('TRADING', subscription);
  }, [unsubscribe]);

  const publish = useCallback(async (instanceType, channel, data) => {
    try {
      if (!natsManagerRef.current) {
        throw new Error('NATS manager not initialized');
      }

      await natsManagerRef.current.publish(instanceType, channel, data);
    } catch (error) {
      setError(error.message);
      throw error;
    }
  }, [setError]);

  // Component cleanup function (pump.fun style)
  const cleanupComponent = useCallback(async (componentId) => {
    try {
      if (!natsManagerRef.current) {
        throw new Error('NATS manager not initialized');
      }

      await natsManagerRef.current.cleanupComponent(componentId);

      // Update component count
      setComponentCount(Math.max(0, state.totalComponents - 1));
    } catch (error) {
      setError(error.message);
      throw error;
    }
  }, [setComponentCount, setError, state.totalComponents]);

  const getConnectionState = useCallback((instanceType) => {
    return state.connectionStates[instanceType] || CONNECTION_STATES.DISCONNECTED;
  }, [state.connectionStates]);

  const isConnected = useCallback((instanceType) => {
    if (instanceType) {
      return getConnectionState(instanceType) === CONNECTION_STATES.CONNECTED;
    }
    // If no instance type specified, return global connection status
    return state.isConnected;
  }, [getConnectionState, state.isConnected]);

  const getSubscriptionCount = useCallback((instanceType) => {
    return Object.keys(state.activeSubscriptions)
      .filter(key => key.startsWith(instanceType)).length;
  }, [state.activeSubscriptions]);

  const getHealthStatus = useCallback(() => {
    const connectedInstances = Object.values(state.connectionStates)
      .filter(state => state === CONNECTION_STATES.CONNECTED).length;

    return {
      isHealthy: connectedInstances > 0,
      connectedInstances,
      totalInstances: Object.keys(state.connectionStates).length,
      lastHeartbeat: state.connectionHealth.lastHeartbeat,
      errorCount: state.connectionHealth.errorCount
    };
  }, [state.connectionStates, state.connectionHealth]);

  // Get detailed connection info for all 4 instances
  const getConnectionInfo = useCallback(() => {
    const info = {};
    Object.values(INSTANCE_TYPES).forEach(instanceType => {
      const connection = natsManagerRef.current?.connections?.get(instanceType);
      const state = getConnectionState(instanceType);

      info[instanceType] = {
        state,
        isConnected: state === CONNECTION_STATES.CONNECTED,
        hasConnection: !!connection,
        connectionStatus: connection?.status || 'unknown',
        natsConnection: !!connection?.natsConnection,
        jetstream: !!connection?.jetstream,
        subscriptionCount: getSubscriptionCount(instanceType)
      };
    });

    return info;
  }, [getConnectionState, getSubscriptionCount]);

  // JetStream functions
  const setJetStreamAvailable = useCallback((available) => {
    dispatch({
      type: NatsActionTypes.UPDATE_JETSTREAM_STATE,
      payload: { available }
    });
  }, []);

  const addJetStreamStream = useCallback((streamName, streamInfo) => {
    dispatch({
      type: NatsActionTypes.UPDATE_JETSTREAM_STATE,
      payload: { streams: { ...state.jetstreamState.streams, [streamName]: streamInfo } }
    });
  }, [state.jetstreamState.streams]);

  const removeJetStreamStream = useCallback((streamName) => {
    const newStreams = { ...state.jetstreamState.streams };
    delete newStreams[streamName];
    dispatch({
      type: NatsActionTypes.UPDATE_JETSTREAM_STATE,
      payload: { streams: newStreams }
    });
  }, [state.jetstreamState.streams]);

  // Settings management
  const updateNatsSettings = useCallback((settings) => {
    dispatch({
      type: NatsActionTypes.UPDATE_NATS_SETTINGS,
      payload: settings
    });
  }, []);

  const resetNatsSettings = useCallback(() => {
    dispatch({
      type: NatsActionTypes.RESET_NATS_SETTINGS
    });
  }, []);

  // Get stats
  const getStats = useCallback(() => {
    return {
      connectionStates: state.connectionStates,
      subscriptionStats: state.subscriptionStats,
      connectionHealth: state.connectionHealth,
      performanceMetrics: state.performanceMetrics,
      activeSubscriptions: state.activeSubscriptions.size,
      componentConnections: state.componentConnections.size,
    };
  }, [state]);

  // Initialize NATS manager and monitor connection states
  const previousStatesRef = useRef({});

  useEffect(() => {
    // Lazy load natsManager to avoid hoisting issues
    if (!natsManagerRef.current) {
      natsManagerRef.current = natsManager;
      natsManagerRef.current.initialize();
    }

    // Monitor connection states for all 4 instances
    const monitorConnections = () => {
      let anyConnected = false;
      let stateChanged = false;

      Object.values(INSTANCE_TYPES).forEach(instanceType => {
        const connection = natsManagerRef.current?.connections?.get(instanceType);
        if (connection) {
          const isConnected = connection.status === 'connected' && connection.natsConnection?.isClosed() === false;
          const currentState = isConnected ? CONNECTION_STATES.CONNECTED : CONNECTION_STATES.DISCONNECTED;

          // Only update state if it actually changed
          const previousState = previousStatesRef.current[instanceType];
          if (previousState !== currentState) {
            setConnectionState(instanceType, currentState);
            previousStatesRef.current[instanceType] = currentState;
            stateChanged = true;
          }

          if (isConnected) {
            anyConnected = true;
          }
        }
      });

      // Only update global connection status if it changed
      const previousGlobalState = previousStatesRef.current.global;
      if (previousGlobalState !== anyConnected) {
        setConnected(anyConnected);
        previousStatesRef.current.global = anyConnected;
        stateChanged = true;
      }

    };

    // Initial check
    monitorConnections();

    // Set up periodic monitoring
    const interval = setInterval(monitorConnections, 2000); // Check every 2 seconds

    return () => {
      clearInterval(interval);
    };
  }, [setConnectionState, setConnected]); // Remove state dependencies to prevent loops

  // Cleanup on unmount with better error handling
  useEffect(() => {
    return () => {
      // CRITICAL FIX: Properly cleanup all connections and references
      if (natsManagerRef.current) {
        try {
          // Add timeout to prevent hanging cleanup
          const cleanupPromise = Promise.race([
            natsManagerRef.current.cleanup(),
            new Promise((_, reject) =>
              setTimeout(() => reject(new Error('Cleanup timeout')), 2000)
            )
          ]);

          cleanupPromise.catch(error => {
            console.warn('NATS cleanup timeout or error:', error);
          });
        } catch (error) {
          console.warn('Error during NATS context cleanup:', error);
        }
      }
    };
  }, []);

  const contextValue = {
    // Simplified state (pump.fun style)
    ...state,

    // Simplified actions
    setConnectionState,
    setSubscriptionCount,
    setComponentCount,
    setConnected,
    setError,
    clearError,
    setLoading,
    setJetstreamAvailable,

    // NATS functions with component tracking
    connect,
    disconnect,
    subscribe,
    unsubscribe,
    publish,
    cleanupComponent,

    // Specific subscription functions with component tracking
    subscribeToPriceUpdates,
    subscribeToVolumeUpdates,
    subscribeToMarketCapUpdates,
    subscribeToHolderCountUpdates,
    subscribeToTrendingUpdates,
    subscribeToPulseMetrics,
    subscribeToAnalyticsUpdates,
    subscribeToSystemUpdates,
    subscribeToTradeEvents,
    subscribeToChartDataUpdates,
    subscribeToBondingCurveUpdates,

    // Specific unsubscribe functions
    unsubscribeFromPriceUpdates,
    unsubscribeFromVolumeUpdates,
    unsubscribeFromMarketCapUpdates,
    unsubscribeFromHolderCountUpdates,
    unsubscribeFromTrendingUpdates,
    unsubscribeFromPulseMetrics,
    unsubscribeFromAnalyticsUpdates,
    unsubscribeFromSystemUpdates,
    unsubscribeFromTradeEvents,
    unsubscribeFromChartDataUpdates,
    unsubscribeFromBondingCurveUpdates,

    getConnectionState,
    isConnected,
    getSubscriptionCount,
    getHealthStatus,
    getConnectionInfo,

    // JetStream functions
    setJetStreamAvailable,
    addJetStreamStream,
    removeJetStreamStream,

    // Settings management
    updateNatsSettings,
    resetNatsSettings,

    // Stats
    getStats,

    // Manager reference
    natsManager: natsManagerRef.current
  };

  return (
    <NatsContext.Provider value={contextValue}>
      {children}
    </NatsContext.Provider>
  );
}

// Hook to use the context
export function useNatsContext() {
  const context = useContext(NatsContext);
  if (!context) {
    throw new Error('useNatsContext must be used within a NatsProvider');
  }
  return context;
}

// Legacy compatibility hooks
export function useNatsStore() {
  return useNatsContext();
}

export function useNats() {
  return useNatsContext();
}
