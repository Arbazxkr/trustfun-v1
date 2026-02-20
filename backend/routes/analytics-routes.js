import express from 'express';
// cacheService import removed
import logger from '../utils/logger.js';

// Lazy imports to avoid circular deps on startup
// Helpers removed


// function getKlineService() removed

// ===== KLINE DATA TYPES =====
/**
 * KlinePoint represents a single candlestick/kline data point
 * Based on Raydium's KlinePoint interface
 * {
 *   poolId: string,     // Token/pool identifier
 *   t: number,          // Unix timestamp in seconds
 *   o: number,          // Open price
 *   c: number,          // Close price
 *   h: number,          // High price
 *   l: number,          // Low price
 *   v?: number          // Volume (optional)
 * }
 */

/**
 * Supported kline intervals (timeframes)
 */
const KLINE_INTERVALS = ['1m', '5m', '15m', '1h', '4h', '1d'];

const router = express.Router();

// function cache-stats removed

/**
 * POST /api/analytics/performance/clear-cache
 * Clear all cache data (admin only)
 */
// Route removed

/**
 * POST /api/analytics/performance/reset-stats
 * Reset cache performance statistics
 */
// Route removed

/**
 * GET /api/analytics/performance/benchmark
 * Run performance benchmark
 */
// Route removed

// ===== SYSTEM MONITORING =====
// Live metrics, WebSocket, NATS, and health monitoring

/**
 * GET /api/analytics/monitoring/live-metrics
 * Get live metrics scheduler monitoring data
 */
router.get('/monitoring/live-metrics', async (req, res) => {
  try {
    const liveMetricsScheduler = req.app.locals.liveMetricsScheduler;
    if (!liveMetricsScheduler) {
      return res.status(503).json({
        success: false,
        error: 'Live metrics scheduler not available'
      });
    }

    const metrics = liveMetricsScheduler.getMonitoringMetrics();

    res.json({
      success: true,
      data: metrics,
      timestamp: new Date().toISOString()
    });

  } catch (error) {
    logger.error('❌ Failed to get live metrics monitoring data:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get monitoring data',
      details: error.message
    });
  }
});

/**
 * GET /api/analytics/monitoring/websocket-stats
 * Get WebSocket connection statistics
 */
router.get('/monitoring/websocket-stats', async (req, res) => {
  try {
    const io = req.app.get('io');
    if (!io) {
      return res.status(503).json({
        success: false,
        error: 'WebSocket server not available'
      });
    }

    // Get basic connection stats
    const sockets = await io.fetchSockets();
    const stats = {
      totalConnections: sockets.length,
      rooms: {},
      namespaces: Object.keys(io._nsps || {})
    };

    // Count connections per room
    for (const socket of sockets) {
      for (const room of socket.rooms) {
        if (!stats.rooms[room]) {
          stats.rooms[room] = 0;
        }
        stats.rooms[room]++;
      }
    }

    res.json({
      success: true,
      data: stats,
      timestamp: new Date().toISOString()
    });

  } catch (error) {
    logger.error('❌ Failed to get WebSocket stats:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get WebSocket statistics',
      details: error.message
    });
  }
});

/**
 * GET /api/analytics/monitoring/nats-stats
 * Get NATS connection statistics
 */
// Route removed

/**
 * GET /api/analytics/monitoring/health
 * Get comprehensive system health status
 */
router.get('/monitoring/health', async (req, res) => {
  try {
    const health = {
      status: 'healthy',
      timestamp: new Date().toISOString(),
      services: {
        // cache: cacheService.isConnected, // Removed
        database: false, // Would need to check DB connection
        websocket: !!req.app.get('io'),
        // nats: !!req.app.locals.natsService // Removed
      },
      uptime: process.uptime(),
      memory: process.memoryUsage(),
      version: process.version
    };

    // Determine overall health status
    const unhealthyServices = Object.entries(health.services)
      .filter(([_, healthy]) => !healthy)
      .map(([service, _]) => service);

    if (unhealthyServices.length > 0) {
      health.status = unhealthyServices.length === Object.keys(health.services).length
        ? 'critical'
        : 'degraded';
      health.unhealthyServices = unhealthyServices;
    }

    res.json({
      success: true,
      health
    });

  } catch (error) {
    logger.error('❌ Health check failed:', error);
    res.status(500).json({
      success: false,
      error: 'Health check failed',
      details: error.message
    });
  }
});

// Chart routes removed per request

export default router;
