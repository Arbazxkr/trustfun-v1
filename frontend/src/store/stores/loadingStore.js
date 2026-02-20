/**
 * Loading Store - Domain-specific store for loading state management
 * Handles global and component-specific loading states with request tracking
 */

import { create } from 'zustand';
import { LOADING_STATES, OPERATION_TYPES } from '../types';

// Request cancellation and race condition handling
class RequestManager {
  constructor() {
    this.pendingRequests = new Map();
    this.operationQueue = new Map();
    this.requestCounters = new Map();
  }

  // Generate unique request ID
  generateRequestId(operation) {
    const counter = this.requestCounters.get(operation) || 0;
    this.requestCounters.set(operation, counter + 1);
    return `${operation}_${Date.now()}_${counter}`;
  }

  // Cancel previous requests for the same operation
  cancelPreviousRequests(operation) {
    const requests = this.pendingRequests.get(operation) || [];
    requests.forEach(controller => {
      if (controller && !controller.signal.aborted) {
        controller.abort();
      }
    });
    this.pendingRequests.set(operation, []);
  }

  // Add new request
  addRequest(operation, controller) {
    if (!this.pendingRequests.has(operation)) {
      this.pendingRequests.set(operation, []);
    }
    this.pendingRequests.get(operation).push(controller);
  }

  // Remove completed request
  removeRequest(operation, controller) {
    const requests = this.pendingRequests.get(operation) || [];
    const filtered = requests.filter(req => req !== controller);
    this.pendingRequests.set(operation, filtered);
  }

  // Check if operation is in progress
  isOperationInProgress(operation) {
    const requests = this.pendingRequests.get(operation) || [];
    return requests.length > 0;
  }

  // Queue operation to prevent conflicts
  async queueOperation(operation, operationFn) {
    if (this.operationQueue.has(operation)) {
      // Wait for existing operation to complete
      await this.operationQueue.get(operation);
    }

    const operationPromise = operationFn();
    this.operationQueue.set(operation, operationPromise);

    try {
      const result = await operationPromise;
      return result;
    } finally {
      this.operationQueue.delete(operation);
    }
  }

  // Abort all pending requests
  abortAll() {
    this.pendingRequests.forEach(requests => {
      requests.forEach(controller => {
        if (controller && !controller.signal.aborted) {
          controller.abort();
        }
      });
    });
    this.pendingRequests.clear();
  }
}

// Create global request manager instance
const requestManager = new RequestManager();

const useLoadingStore = create((set, get) => ({
  // === STATE ===
  
  // Request tracking
  requestState: {
    pendingRequests: new Map(),
    lastRequestId: null,
    operationTimestamps: {},
    cancelledOperations: new Set()
  },

  // Global loading states with request IDs
  globalLoading: {
    app: { state: LOADING_STATES.IDLE, requestId: null },
    wallet: { state: LOADING_STATES.IDLE, requestId: null },
    tokens: { state: LOADING_STATES.IDLE, requestId: null },
    trades: { state: LOADING_STATES.IDLE, requestId: null },
    userData: { state: LOADING_STATES.IDLE, requestId: null },
    blockchain: { state: LOADING_STATES.IDLE, requestId: null }
  },

  // Component-specific loading states with request IDs
  componentLoading: {
    tokenList: { state: LOADING_STATES.IDLE, requestId: null },
    tokenDetails: { state: LOADING_STATES.IDLE, requestId: null },
    buySell: { state: LOADING_STATES.IDLE, requestId: null },
    dashboard: { state: LOADING_STATES.IDLE, requestId: null },
    explorer: { state: LOADING_STATES.IDLE, requestId: null },
    pulse: { state: LOADING_STATES.IDLE, requestId: null },
    rating: { state: LOADING_STATES.IDLE, requestId: null },
    referrals: { state: LOADING_STATES.IDLE, requestId: null },
    admin: { state: LOADING_STATES.IDLE, requestId: null },
    settings: { state: LOADING_STATES.IDLE, requestId: null }
  },

  // Token creation loading states
  tokenCreation: {
    isCreatingToken: false,
    isDeployingToken: false,
    isUploadingMetadata: false
  },

  // Smart loading detection - track what's already loaded
  loadedContent: {
    tokens: false,
    pulseMetrics: false,
    userData: false,
    wallet: false,
    blockchain: false
  },

  // === ACTIONS ===
  
  // Start operation with request ID
  startOperation: (operation, requestId = null) => {
    const id = requestId || requestManager.generateRequestId(operation);
    
    set((state) => ({
      requestState: {
        ...state.requestState,
        lastRequestId: id,
        operationTimestamps: {
          ...state.requestState.operationTimestamps,
          [operation]: Date.now()
        }
      }
    }));

    return id;
  },

  // Complete operation
  completeOperation: (operation, requestId, success = true) => {
    set((state) => {
      const newState = { ...state };
      
      // Update global loading if this was a global operation
      if (state.globalLoading[operation]) {
        newState.globalLoading[operation] = {
          state: success ? LOADING_STATES.SUCCESS : LOADING_STATES.ERROR,
          requestId: null
        };
      }

      // Update component loading if this was a component operation
      if (state.componentLoading[operation]) {
        newState.componentLoading[operation] = {
          state: success ? LOADING_STATES.SUCCESS : LOADING_STATES.ERROR,
          requestId: null
        };
      }

      // Clear operation timestamp
      const { [operation]: removed, ...remainingTimestamps } = state.requestState.operationTimestamps;
      newState.requestState.operationTimestamps = remainingTimestamps;

      return newState;
    });
  },

  // Cancel operation
  cancelOperation: (operation, requestId) => {
    set((state) => ({
      requestState: {
        ...state.requestState,
        cancelledOperations: new Set([...state.requestState.cancelledOperations, requestId])
      }
    }));

    // Cancel requests in request manager
    requestManager.cancelPreviousRequests(operation);
  },

  // Check if operation was cancelled
  isOperationCancelled: (requestId) => {
    const state = get();
    return state.requestState.cancelledOperations.has(requestId);
  },

  // Set loading state with request ID
  setLoadingState: (type, key, state, requestId = null) => {
    const loadingState = {
      state,
      requestId,
      timestamp: Date.now()
    };

    if (type === 'global') {
      set((state) => ({
        globalLoading: {
          ...state.globalLoading,
          [key]: loadingState
        }
      }));
    } else if (type === 'component') {
      set((state) => ({
        componentLoading: {
          ...state.componentLoading,
          [key]: loadingState
        }
      }));
    }
  },

  // Clear loading state
  clearLoading: (type, key) => {
    if (type === 'global') {
      set((state) => ({
        globalLoading: {
          ...state.globalLoading,
          [key]: { state: LOADING_STATES.IDLE, requestId: null }
        }
      }));
    } else if (type === 'component') {
      set((state) => ({
        componentLoading: {
          ...state.componentLoading,
          [key]: { state: LOADING_STATES.IDLE, requestId: null }
        }
      }));
    }
  },

  // Clear all loading states
  clearAllLoading: () => {
    set({
      globalLoading: {
        app: { state: LOADING_STATES.IDLE, requestId: null },
        wallet: { state: LOADING_STATES.IDLE, requestId: null },
        tokens: { state: LOADING_STATES.IDLE, requestId: null },
        trades: { state: LOADING_STATES.IDLE, requestId: null },
        userData: { state: LOADING_STATES.IDLE, requestId: null },
        blockchain: { state: LOADING_STATES.IDLE, requestId: null }
      },
      componentLoading: {
        tokenList: { state: LOADING_STATES.IDLE, requestId: null },
        tokenDetails: { state: LOADING_STATES.IDLE, requestId: null },
        buySell: { state: LOADING_STATES.IDLE, requestId: null },
        dashboard: { state: LOADING_STATES.IDLE, requestId: null },
        explorer: { state: LOADING_STATES.IDLE, requestId: null },
        pulse: { state: LOADING_STATES.IDLE, requestId: null },
        rating: { state: LOADING_STATES.IDLE, requestId: null },
        referrals: { state: LOADING_STATES.IDLE, requestId: null },
        admin: { state: LOADING_STATES.IDLE, requestId: null },
        settings: { state: LOADING_STATES.IDLE, requestId: null }
      }
    });
  },

  // Mark content as loaded
  markContentLoaded: (contentType) => {
    set((state) => ({
      loadedContent: {
        ...state.loadedContent,
        [contentType]: true
      }
    }));
  },

  // Check if content is already loaded
  isContentLoaded: (contentType) => {
    const state = get();
    return state.loadedContent[contentType] || false;
  },

  // Reset loaded content (for testing or when data becomes stale)
  resetLoadedContent: (contentType = null) => {
    if (contentType) {
      set((state) => ({
        loadedContent: {
          ...state.loadedContent,
          [contentType]: false
        }
      }));
    } else {
      set({
        loadedContent: {
          tokens: false,
          pulseMetrics: false,
          userData: false,
          wallet: false,
          blockchain: false
        }
      });
    }
  },

  // Token creation loading states (legacy compatibility)
  setIsCreatingToken: (value) => {
    set(state => ({
      tokenCreation: {
        ...state.tokenCreation,
        isCreatingToken: value
      }
    }));
  },

  setIsDeployingToken: (value) => {
    set(state => ({
      tokenCreation: {
        ...state.tokenCreation,
        isDeployingToken: value
      }
    }));
  },

  setIsUploadingMetadata: (value) => {
    set(state => ({
      tokenCreation: {
        ...state.tokenCreation,
        isUploadingMetadata: value
      }
    }));
  },

  // === COMPUTED SELECTORS ===
  
  // Smart loading check - only show loading if content is not already loaded
  isAnyLoading: () => {
    const state = get();
    
    // Check global loading states
    const globalLoading = Object.entries(state.globalLoading).some(([key, loading]) => {
      if (loading.state === LOADING_STATES.LOADING || loading.state === LOADING_STATES.RETRYING) {
        // Only show loading if content is not already loaded
        return !state.loadedContent[key];
      }
      return false;
    });

    // Check component loading states
    const componentLoading = Object.entries(state.componentLoading).some(([key, loading]) => {
      if (loading.state === LOADING_STATES.LOADING || loading.state === LOADING_STATES.RETRYING) {
        // Only show loading if content is not already loaded
        const contentType = key === 'pulse' ? 'pulseMetrics' : key;
        return !state.loadedContent[contentType];
      }
      return false;
    });

    // Check token creation loading
    const tokenCreationLoading = Object.values(state.tokenCreation).some(Boolean);
    
    return globalLoading || componentLoading || tokenCreationLoading;
  },

  // Get loading state for specific key
  getLoadingState: (type, key) => {
    const state = get();
    if (type === 'global') {
      return state.globalLoading[key];
    } else if (type === 'component') {
      return state.componentLoading[key];
    }
    return null;
  },

  // Check if specific operation is loading
  isOperationLoading: (operation) => {
    const state = get();
    
    // Check global loading
    if (state.globalLoading[operation]) {
      const loading = state.globalLoading[operation];
      if (loading.state === LOADING_STATES.LOADING) {
        // Only show loading if content is not already loaded
        return !state.loadedContent[operation];
      }
    }
    
    // Check component loading
    if (state.componentLoading[operation]) {
      const loading = state.componentLoading[operation];
      if (loading.state === LOADING_STATES.LOADING) {
        // Only show loading if content is not already loaded
        const contentType = operation === 'pulse' ? 'pulseMetrics' : operation;
        return !state.loadedContent[contentType];
      }
    }
    
    return false;
  },

  // Get all loading operations
  getLoadingOperations: () => {
    const state = get();
    const loadingOperations = [];
    
    // Check global loading
    Object.entries(state.globalLoading).forEach(([key, loading]) => {
      if (loading.state === LOADING_STATES.LOADING && !state.loadedContent[key]) {
        loadingOperations.push({ type: 'global', key, ...loading });
      }
    });
    
    // Check component loading
    Object.entries(state.componentLoading).forEach(([key, loading]) => {
      if (loading.state === LOADING_STATES.LOADING) {
        const contentType = key === 'pulse' ? 'pulseMetrics' : key;
        if (!state.loadedContent[contentType]) {
          loadingOperations.push({ type: 'component', key, ...loading });
        }
      }
    });
    
    return loadingOperations;
  },

  // Get loading statistics
  getLoadingStats: () => {
    const state = get();
    
    const globalLoadingCount = Object.entries(state.globalLoading).filter(
      ([key, loading]) => loading.state === LOADING_STATES.LOADING && !state.loadedContent[key]
    ).length;
    
    const componentLoadingCount = Object.entries(state.componentLoading).filter(
      ([key, loading]) => {
        if (loading.state === LOADING_STATES.LOADING) {
          const contentType = key === 'pulse' ? 'pulseMetrics' : key;
          return !state.loadedContent[contentType];
        }
        return false;
      }
    ).length;
    
    const tokenCreationLoadingCount = Object.values(state.tokenCreation).filter(Boolean).length;
    
    return {
      global: globalLoadingCount,
      component: componentLoadingCount,
      tokenCreation: tokenCreationLoadingCount,
      total: globalLoadingCount + componentLoadingCount + tokenCreationLoadingCount
    };
  },

  // Legacy compatibility getters
  get isCreatingToken() {
    return get().tokenCreation.isCreatingToken;
  },

  get isDeployingToken() {
    return get().tokenCreation.isDeployingToken;
  },

  get isUploadingMetadata() {
    return get().tokenCreation.isUploadingMetadata;
  }
}));

// Export request manager for external use
export { requestManager };

export default useLoadingStore; 