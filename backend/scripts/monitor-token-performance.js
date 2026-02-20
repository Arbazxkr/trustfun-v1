import mongoose from 'mongoose';
import '../config/db.js';

/**
 * Token Performance Monitor for High-Frequency Scenarios
 * 
 * This script monitors token creation rates and database performance
 * to ensure the system can handle lakhs of users creating tokens every second.
 */

class TokenPerformanceMonitor {
  constructor() {
    this.stats = {
      tokensCreated: 0,
      tokensDeployed: 0,
      avgCreationTime: 0,
      peakCreationRate: 0,
      currentCreationRate: 0,
      databaseQueryTime: 0,
      cacheHitRate: 0
    };
    
    this.creationTimes = [];
    this.lastMinuteCreations = [];
  }
  
  async startMonitoring() {
    
    // Monitor token creation rate
    setInterval(() => this.calculateCreationRate(), 60000); // Every minute
    
    // Monitor database performance
    setInterval(() => this.monitorDatabasePerformance(), 30000); // Every 30 seconds
    
    // Monitor system health
    setInterval(() => this.monitorSystemHealth(), 60000); // Every minute
    
  }
  
  recordTokenCreation(creationTime) {
    this.stats.tokensCreated++;
    this.creationTimes.push(creationTime);
    
    // Keep only last 1000 creation times for memory efficiency
    if (this.creationTimes.length > 1000) {
      this.creationTimes.shift();
    }
    
    // Record for rate calculation
    this.lastMinuteCreations.push(Date.now());
    
    // Remove old entries (older than 1 minute)
    const oneMinuteAgo = Date.now() - 60000;
    this.lastMinuteCreations = this.lastMinuteCreations.filter(time => time > oneMinuteAgo);
  }
  
  recordTokenDeployment() {
    this.stats.tokensDeployed++;
  }
  
  calculateCreationRate() {
    const now = Date.now();
    const oneMinuteAgo = now - 60000;
    
    // Calculate current creation rate (tokens per minute)
    const recentCreations = this.lastMinuteCreations.filter(time => time > oneMinuteAgo);
    this.stats.currentCreationRate = recentCreations.length;
    
    // Update peak rate
    if (this.stats.currentCreationRate > this.stats.peakCreationRate) {
      this.stats.peakCreationRate = this.stats.currentCreationRate;
    }
    
    // Calculate average creation time
    if (this.creationTimes.length > 0) {
      this.stats.avgCreationTime = this.creationTimes.reduce((sum, time) => sum + time, 0) / this.creationTimes.length;
    }
    
    this.logPerformanceStats();
  }
  
  async monitorDatabasePerformance() {
    try {
      const startTime = Date.now();
      
      // Test database query performance
      // const tokens = await mongoose.model('Token').find({}) // Removed unused variable
      await mongoose.model('Token').find({})
        .sort({ createdAt: -1 })
        .limit(100)
        .lean()
        .exec();
      
      const queryTime = Date.now() - startTime;
      this.stats.databaseQueryTime = queryTime;
      
      // Log performance warnings
      if (queryTime > 1000) {
        console.warn(`⚠️  Slow database query: ${queryTime}ms for 100 tokens`);
      }
      
      if (this.stats.currentCreationRate > 100) {
        console.warn(`⚠️  High creation rate: ${this.stats.currentCreationRate} tokens/minute`);
      }
      
    } catch (error) {
      console.error('❌ Database performance monitoring error:', error);
    }
  }
  
  async monitorSystemHealth() {
    try {
      const db = mongoose.connection;
      
      // Get database stats
      const dbStats = await db.db.stats();
      
      // Get collection stats
      const tokenStats = await db.collection('tokens').stats();
      
      
      // Performance recommendations
      if (this.stats.currentCreationRate > 50) {
      }
      
      if (this.stats.databaseQueryTime > 500) {
      }
      
    } catch (error) {
      console.error('❌ System health monitoring error:', error);
    }
  }
  
  logPerformanceStats() {
  }
  
  getStats() {
    return { ...this.stats };
  }
}

// Create singleton instance
const performanceMonitor = new TokenPerformanceMonitor();

// Export for use in other modules
export default performanceMonitor;

// Run monitoring if called directly
if (import.meta.url === `file://${process.argv[1]}`) {
  performanceMonitor.startMonitoring()
    .then(() => {
      // Keep the process running
      process.on('SIGINT', () => {
        performanceMonitor.logPerformanceStats();
        process.exit(0);
      });
    })
    .catch((error) => {
      console.error('❌ Failed to start performance monitoring:', error);
      process.exit(1);
    });
} 