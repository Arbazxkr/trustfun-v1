/**
 * Store Middleware Utilities
 * Provides middleware functions for enhanced store functionality
 */

import { STORE_CONFIG } from '../constants';

/**
 * Create store middleware with logging
 */
export const createStoreMiddleware = (storeName) => {
  return (config) => (set, get, api) => {
    const originalSet = set;
    
    // Enhanced set function with logging
    const enhancedSet = (partial, replace) => {
      const prevState = get();
      const result = originalSet(partial, replace);
      const nextState = get();
      
      // Log state changes in development
      if (process.env.NODE_ENV === 'development') {
        console.log(`🔄 [${storeName}] State updated:`, {
          previous: prevState,
          current: nextState,
          changes: partial
        });
      }
      
      return result;
    };
    
    return config(enhancedSet, get, api);
  };
};

/**
 * Create store middleware with persistence validation
 */
export const createPersistenceMiddleware = (storeName, schema) => {
  return (config) => (set, get, api) => {
    const originalSet = set;
    
    // Enhanced set function with validation
    const enhancedSet = (partial, replace) => {
      // Validate data before setting
      if (schema && typeof partial === 'object') {
        try {
          validateData(partial, schema);
        } catch (error) {
          console.error(`❌ [${storeName}] Validation error:`, error);
          throw error;
        }
      }
      
      return originalSet(partial, replace);
    };
    
    return config(enhancedSet, get, api);
  };
};

/**
 * Create store middleware with error handling
 */
export const createErrorHandlingMiddleware = (storeName) => {
  return (config) => (set, get, api) => {
    const originalSet = set;
    
    // Enhanced set function with error handling
    const enhancedSet = (partial, replace) => {
      try {
        return originalSet(partial, replace);
      } catch (error) {
        console.error(`❌ [${storeName}] Set error:`, error);
        
        // Set error state
        originalSet({
          error: error.message,
          errorTimestamp: Date.now()
        });
        
        throw error;
      }
    };
    
    return config(enhancedSet, get, api);
  };
};

/**
 * Create store middleware with performance monitoring
 */
export const createPerformanceMiddleware = (storeName) => {
  return (config) => (set, get, api) => {
    const originalSet = set;
    const performanceMetrics = {
      setCount: 0,
      totalSetTime: 0,
      averageSetTime: 0
    };
    
    // Enhanced set function with performance tracking
    const enhancedSet = (partial, replace) => {
      const startTime = performance.now();
      
      try {
        const result = originalSet(partial, replace);
        
        const endTime = performance.now();
        const setTime = endTime - startTime;
        
        // Update metrics
        performanceMetrics.setCount++;
        performanceMetrics.totalSetTime += setTime;
        performanceMetrics.averageSetTime = performanceMetrics.totalSetTime / performanceMetrics.setCount;
        
        // Log slow operations
        if (setTime > STORE_CONFIG.LOADING.maxLoadingTime) {
          console.warn(`⚠️ [${storeName}] Slow set operation: ${setTime.toFixed(2)}ms`);
        }
        
        return result;
      } catch (error) {
        const endTime = performance.now();
        console.error(`❌ [${storeName}] Set failed after ${(endTime - startTime).toFixed(2)}ms:`, error);
        throw error;
      }
    };
    
    // Add performance metrics to store
    const enhancedConfig = {
      ...config,
      getPerformanceMetrics: () => performanceMetrics
    };
    
    return enhancedConfig(enhancedSet, get, api);
  };
};

/**
 * Create store middleware with caching
 */
export const createCachingMiddleware = (storeName, cacheConfig = {}) => {
  const cache = new Map();
  const { ttl = STORE_CONFIG.CACHE.defaultTTL, maxSize = STORE_CONFIG.CACHE.maxSize } = cacheConfig;
  
  return (config) => (set, get, api) => {
    const originalGet = get;
    
    // Enhanced get function with caching
    const enhancedGet = () => {
      const state = originalGet();
      
      // Cache expensive computations
      if (state.computedData && !cache.has('computedData')) {
        cache.set('computedData', {
          data: state.computedData,
          timestamp: Date.now()
        });
      }
      
      return state;
    };
    
    // Add cache utilities to store
    const enhancedConfig = {
      ...config,
      getCache: () => cache,
      clearCache: () => cache.clear(),
      getCachedData: (key) => {
        const cached = cache.get(key);
        if (cached && Date.now() - cached.timestamp < ttl) {
          return cached.data;
        }
        cache.delete(key);
        return null;
      },
      setCachedData: (key, data) => {
        // Implement LRU eviction
        if (cache.size >= maxSize) {
          const firstKey = cache.keys().next().value;
          cache.delete(firstKey);
        }
        
        cache.set(key, {
          data,
          timestamp: Date.now()
        });
      }
    };
    
    return enhancedConfig(set, enhancedGet, api);
  };
};

/**
 * Create store middleware with debouncing
 */
export const createDebouncingMiddleware = (storeName, delay = STORE_CONFIG.LOADING.debounceDelay) => {
  return (config) => (set, get, api) => {
    const originalSet = set;
    const debounceTimers = new Map();
    
    // Enhanced set function with debouncing
    const enhancedSet = (partial, replace) => {
      // Clear existing timer for this update
      const timerKey = JSON.stringify(partial);
      if (debounceTimers.has(timerKey)) {
        clearTimeout(debounceTimers.get(timerKey));
      }
      
      // Set new timer
      const timer = setTimeout(() => {
        originalSet(partial, replace);
        debounceTimers.delete(timerKey);
      }, delay);
      
      debounceTimers.set(timerKey, timer);
    };
    
    // Add debounce utilities to store
    const enhancedConfig = {
      ...config,
      clearDebounceTimers: () => {
        debounceTimers.forEach(timer => clearTimeout(timer));
        debounceTimers.clear();
      }
    };
    
    return enhancedConfig(enhancedSet, get, api);
  };
};

/**
 * Create store middleware with state synchronization
 */
export const createSyncMiddleware = (storeName, syncConfig = {}) => {
  const { enabled = true, interval = 5000 } = syncConfig;
  let syncInterval = null;
  
  return (config) => (set, get, api) => {
    const originalSet = set;
    
    // Enhanced set function with sync
    const enhancedSet = (partial, replace) => {
      const result = originalSet(partial, replace);
      
      // Trigger sync if enabled
      if (enabled && syncConfig.onSync) {
        syncConfig.onSync(get());
      }
      
      return result;
    };
    
    // Add sync utilities to store
    const enhancedConfig = {
      ...config,
      startSync: () => {
        if (enabled && syncConfig.onSync && !syncInterval) {
          syncInterval = setInterval(() => {
            syncConfig.onSync(get());
          }, interval);
        }
      },
      stopSync: () => {
        if (syncInterval) {
          clearInterval(syncInterval);
          syncInterval = null;
        }
      },
      forceSync: () => {
        if (enabled && syncConfig.onSync) {
          syncConfig.onSync(get());
        }
      }
    };
    
    return enhancedConfig(enhancedSet, get, api);
  };
};

/**
 * Validate data against schema
 */
const validateData = (data, schema) => {
  for (const [key, rules] of Object.entries(schema)) {
    if (rules.required && !(key in data)) {
      throw new Error(`Required field missing: ${key}`);
    }
    
    if (key in data) {
      const value = data[key];
      
      // Type validation
      if (rules.type && typeof value !== rules.type) {
        throw new Error(`Invalid type for ${key}: expected ${rules.type}, got ${typeof value}`);
      }
      
      // Length validation
      if (rules.minLength && value.length < rules.minLength) {
        throw new Error(`Invalid length for ${key}: minimum ${rules.minLength}, got ${value.length}`);
      }
      
      if (rules.maxLength && value.length > rules.maxLength) {
        throw new Error(`Invalid length for ${key}: maximum ${rules.maxLength}, got ${value.length}`);
      }
      
      // Range validation
      if (rules.min !== undefined && value < rules.min) {
        throw new Error(`Invalid value for ${key}: minimum ${rules.min}, got ${value}`);
      }
      
      if (rules.max !== undefined && value > rules.max) {
        throw new Error(`Invalid value for ${key}: maximum ${rules.max}, got ${value}`);
      }
      
      // Enum validation
      if (rules.enum && !rules.enum.includes(value)) {
        throw new Error(`Invalid value for ${key}: expected one of ${rules.enum.join(', ')}, got ${value}`);
      }
      
      // Pattern validation
      if (rules.pattern && !rules.pattern.test(value)) {
        throw new Error(`Invalid format for ${key}: does not match pattern ${rules.pattern}`);
      }
    }
  }
};

/**
 * Combine multiple middlewares
 */
export const combineMiddlewares = (...middlewares) => {
  return (config) => (set, get, api) => {
    let enhancedConfig = config;
    
    // Apply middlewares in reverse order
    for (let i = middlewares.length - 1; i >= 0; i--) {
      enhancedConfig = middlewares[i](enhancedConfig);
    }
    
    return enhancedConfig(set, get, api);
  };
};

export default {
  createStoreMiddleware,
  createPersistenceMiddleware,
  createErrorHandlingMiddleware,
  createPerformanceMiddleware,
  createCachingMiddleware,
  createDebouncingMiddleware,
  createSyncMiddleware,
  combineMiddlewares
}; 