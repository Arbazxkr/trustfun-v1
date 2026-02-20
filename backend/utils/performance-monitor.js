/**
 * Performance Monitoring System
 * Tracks cache effectiveness, expensive operations, and system performance
 * Provides insights for optimization and monitoring
 */

import { getCacheStats } from './cacheManager.js';
import logger from './logger.js';

// Performance metrics storage
const performanceMetrics = {
  // Cache performance
  cacheHits: 0,
  cacheMisses: 0,
  cacheHitRate: 0,
  
  // Operation timing
  operationTimings: new Map(), // operation -> { count, totalTime, avgTime, minTime, maxTime }
  
  // Expensive operations tracking
  expensiveOperations: new Map(), // operation -> { count, totalTime, lastExecuted }
  
  // System performance
  memoryUsage: [],
  cpuUsage: [],
  
  // Start time for uptime calculation
  startTime: Date.now(),
  
  // Last reset time
  lastReset: Date.now()
};

/**
 * Track operation timing
 * @param {string} operation - Operation name
 * @param {Function} operationFunction - Function to execute and time
 * @returns {Promise<any>} - Result of the operation
 */
export async function trackOperation(operation, operationFunction) {
  const startTime = Date.now();
  
  try {
    const result = await operationFunction();
    const endTime = Date.now();
    const duration = endTime - startTime;
    
    // Record timing
    recordOperationTiming(operation, duration);
    
    // Check if it's an expensive operation (>100ms)
    if (duration > 100) {
      recordExpensiveOperation(operation, duration);
    }
    
    return result;
  } catch (error) {
    const endTime = Date.now();
    const duration = endTime - startTime;
    
    // Record timing even for failed operations
    recordOperationTiming(operation, duration);
    
    logger.error(`[PerformanceMonitor] Operation ${operation} failed after ${duration}ms:`, error);
    throw error;
  }
}

/**
 * Record operation timing metrics
 * @param {string} operation - Operation name
 * @param {number} duration - Duration in milliseconds
 */
function recordOperationTiming(operation, duration) {
  const metrics = performanceMetrics.operationTimings.get(operation) || {
    count: 0,
    totalTime: 0,
    avgTime: 0,
    minTime: Infinity,
    maxTime: 0
  };
  
  metrics.count++;
  metrics.totalTime += duration;
  metrics.avgTime = metrics.totalTime / metrics.count;
  metrics.minTime = Math.min(metrics.minTime, duration);
  metrics.maxTime = Math.max(metrics.maxTime, duration);
  
  performanceMetrics.operationTimings.set(operation, metrics);
}

/**
 * Record expensive operation
 * @param {string} operation - Operation name
 * @param {number} duration - Duration in milliseconds
 */
function recordExpensiveOperation(operation, duration) {
  const metrics = performanceMetrics.expensiveOperations.get(operation) || {
    count: 0,
    totalTime: 0,
    lastExecuted: null
  };
  
  metrics.count++;
  metrics.totalTime += duration;
  metrics.lastExecuted = new Date();
  
  performanceMetrics.expensiveOperations.set(operation, metrics);
  
  logger.warn(`[PerformanceMonitor] Expensive operation detected: ${operation} took ${duration}ms`);
}

/**
 * Track cache performance
 * @param {boolean} isHit - Whether it was a cache hit
 */
export function trackCachePerformance(isHit) {
  if (isHit) {
    performanceMetrics.cacheHits++;
  } else {
    performanceMetrics.cacheMisses++;
  }
  
  // Calculate hit rate
  const total = performanceMetrics.cacheHits + performanceMetrics.cacheMisses;
  performanceMetrics.cacheHitRate = total > 0 ? (performanceMetrics.cacheHits / total) * 100 : 0;
}

/**
 * Get comprehensive performance report
 * @returns {Object} - Performance metrics report
 */
export function getPerformanceReport() {
  const cacheStats = getCacheStats();
  const uptime = Date.now() - performanceMetrics.startTime;
  
  // Convert operation timings to array for easier processing
  const operationTimingsArray = Array.from(performanceMetrics.operationTimings.entries()).map(([operation, metrics]) => ({
    operation,
    ...metrics
  }));
  
  // Convert expensive operations to array
  const expensiveOperationsArray = Array.from(performanceMetrics.expensiveOperations.entries()).map(([operation, metrics]) => ({
    operation,
    ...metrics
  }));
  
  // Sort by average time (most expensive first)
  operationTimingsArray.sort((a, b) => b.avgTime - a.avgTime);
  
  return {
    // Cache performance
    cache: {
      hits: performanceMetrics.cacheHits,
      misses: performanceMetrics.cacheMisses,
      hitRate: performanceMetrics.cacheHitRate,
      memoryCacheStats: cacheStats
    },
    
    // Operation performance
    operations: {
      total: operationTimingsArray.length,
      topExpensive: operationTimingsArray.slice(0, 10), // Top 10 most expensive
      expensiveOperations: expensiveOperationsArray
    },
    
    // System metrics
    system: {
      uptime: uptime,
      uptimeFormatted: formatUptime(uptime),
      memoryUsage: performanceMetrics.memoryUsage.slice(-10), // Last 10 measurements
      cpuUsage: performanceMetrics.cpuUsage.slice(-10) // Last 10 measurements
    },
    
    // Summary
    summary: {
      totalOperations: operationTimingsArray.reduce((sum, op) => sum + op.count, 0),
      averageOperationTime: operationTimingsArray.length > 0 
        ? operationTimingsArray.reduce((sum, op) => sum + op.avgTime, 0) / operationTimingsArray.length 
        : 0,
      expensiveOperationCount: expensiveOperationsArray.length,
      cacheEffectiveness: performanceMetrics.cacheHitRate > 80 ? 'Excellent' : 
                         performanceMetrics.cacheHitRate > 60 ? 'Good' : 
                         performanceMetrics.cacheHitRate > 40 ? 'Fair' : 'Poor'
    }
  };
}

/**
 * Get performance alerts
 * @returns {Array} - Array of performance alerts
 */
export function getPerformanceAlerts() {
  const alerts = [];
  const report = getPerformanceReport();
  
  // Cache hit rate alerts
  if (report.cache.hitRate < 50) {
    alerts.push({
      type: 'CACHE_PERFORMANCE',
      severity: 'HIGH',
      message: `Cache hit rate is low: ${report.cache.hitRate.toFixed(1)}%`,
      recommendation: 'Consider increasing cache TTL or adding more cacheable operations'
    });
  }
  
  // Expensive operation alerts
  report.operations.topExpensive.forEach(op => {
    if (op.avgTime > 1000) { // > 1 second
      alerts.push({
        type: 'EXPENSIVE_OPERATION',
        severity: 'HIGH',
        message: `Operation ${op.operation} is very slow: ${op.avgTime.toFixed(0)}ms average`,
        recommendation: 'Consider caching, optimization, or async processing'
      });
    } else if (op.avgTime > 500) { // > 500ms
      alerts.push({
        type: 'EXPENSIVE_OPERATION',
        severity: 'MEDIUM',
        message: `Operation ${op.operation} is slow: ${op.avgTime.toFixed(0)}ms average`,
        recommendation: 'Consider caching or optimization'
      });
    }
  });
  
  // Memory usage alerts
  if (report.system.memoryUsage.length > 0) {
    const latestMemory = report.system.memoryUsage[report.system.memoryUsage.length - 1];
    if (latestMemory && latestMemory.used > 80) { // > 80% memory usage
      alerts.push({
        type: 'MEMORY_USAGE',
        severity: 'HIGH',
        message: `High memory usage: ${latestMemory.used}%`,
        recommendation: 'Consider clearing cache or optimizing memory usage'
      });
    }
  }
  
  return alerts;
}

/**
 * Reset performance metrics
 */
export function resetPerformanceMetrics() {
  performanceMetrics.cacheHits = 0;
  performanceMetrics.cacheMisses = 0;
  performanceMetrics.cacheHitRate = 0;
  performanceMetrics.operationTimings.clear();
  performanceMetrics.expensiveOperations.clear();
  performanceMetrics.memoryUsage = [];
  performanceMetrics.cpuUsage = [];
  performanceMetrics.lastReset = Date.now();
  
  logger.info('[PerformanceMonitor] Performance metrics reset');
}

/**
 * Format uptime in human readable format
 * @param {number} uptime - Uptime in milliseconds
 * @returns {string} - Formatted uptime
 */
function formatUptime(uptime) {
  const seconds = Math.floor(uptime / 1000);
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);
  const days = Math.floor(hours / 24);
  
  if (days > 0) {
    return `${days}d ${hours % 24}h ${minutes % 60}m`;
  } else if (hours > 0) {
    return `${hours}h ${minutes % 60}m`;
  } else if (minutes > 0) {
    return `${minutes}m ${seconds % 60}s`;
  } else {
    return `${seconds}s`;
  }
}

/**
 * Monitor memory usage
 */
export function monitorMemoryUsage() {
  const memUsage = process.memoryUsage();
  const total = memUsage.heapTotal;
  const used = memUsage.heapUsed;
  const usagePercent = (used / total) * 100;
  
  performanceMetrics.memoryUsage.push({
    timestamp: Date.now(),
    total: total,
    used: used,
    usagePercent: usagePercent
  });
  
  // Keep only last 100 measurements
  if (performanceMetrics.memoryUsage.length > 100) {
    performanceMetrics.memoryUsage.shift();
  }
  
  // Log high memory usage
  if (usagePercent > 80) {
    logger.warn(`[PerformanceMonitor] High memory usage: ${usagePercent.toFixed(1)}%`);
  }
}

/**
 * Start performance monitoring
 */
export function startPerformanceMonitoring() {
  // Monitor memory usage every 30 seconds
  setInterval(monitorMemoryUsage, 30000);
  
  // Log performance report every 5 minutes
  setInterval(() => {
    const report = getPerformanceReport();
    const alerts = getPerformanceAlerts();
    
    if (alerts.length > 0) {
      logger.warn('[PerformanceMonitor] Performance alerts:', alerts);
    }
    
    logger.info('[PerformanceMonitor] Performance report:', {
      cacheHitRate: `${report.cache.hitRate.toFixed(1)}%`,
      totalOperations: report.summary.totalOperations,
      averageOperationTime: `${report.summary.averageOperationTime.toFixed(0)}ms`,
      expensiveOperations: report.operations.expensiveOperations.length
    });
  }, 300000); // 5 minutes
  
  logger.info('[PerformanceMonitor] Performance monitoring started');
}

export default {
  trackOperation,
  trackCachePerformance,
  getPerformanceReport,
  getPerformanceAlerts,
  resetPerformanceMetrics,
  monitorMemoryUsage,
  startPerformanceMonitoring
}; 