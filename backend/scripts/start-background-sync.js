import bondingCurveService from '../services/bonding-curve-service.js';
import logger from '../utils/logger.js';


// Start background sync with configurable interval (default: 5 seconds)
const syncInterval = parseInt(process.env.SYNC_INTERVAL_MS) || 5000;
bondingCurveService.startPeriodicSync();

// Log status every minute
setInterval(() => {
  const status = bondingCurveService.getStats();
  logger.info('📊 Background Sync Status:', status);
}, 60000);

// Handle graceful shutdown
process.on('SIGINT', () => {
  bondingCurveService.stopPeriodicSync();
  process.exit(0);
});

process.on('SIGTERM', () => {
  bondingCurveService.stopPeriodicSync();
  process.exit(0);
});


// Keep the process running
process.stdin.resume();
