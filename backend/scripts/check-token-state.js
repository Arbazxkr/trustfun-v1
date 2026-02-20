import mongoose from 'mongoose';
import envConfig from '../config/env.js';
import tradingService from '../services/trading-service.js';

// Connect to MongoDB
await mongoose.connect(envConfig.getMongoUri());

// Import Token model
const { default: Token } = await import('../models/Token.js');

async function checkTokenState() {
  
  try {
    // Check the specific token that was failing
    const tokenAddress = '9MinirCz4k2PXyVqZQZGcoErK1n72hant6J7JSRJEFUN';
    
    const token = await Token.findOne({ address: tokenAddress });
    
    if (!token) {
      return;
    }
    
    
    if (token.poolHistory && token.poolHistory.length > 0) {
      const recentHistory = token.poolHistory.slice(-5); // Last 5 entries
      recentHistory.forEach((entry, index) => {
        if (entry.reason) {
        }
      });
    }
    
    // Check if pool needs initialization
    if (token.poolBalance === null || token.poolBalance === undefined) {
      
      // Auto-initialize
      token.poolBalance = token.bondingCurveTokensRemaining || 0;
      
      if (!token.poolHistory) {
        token.poolHistory = [];
      }
      
      token.poolHistory.push({
        operation: 'manual_initialize',
        amount: token.poolBalance,
        poolBalanceAfter: token.poolBalance,
        timestamp: new Date(),
        transactionHash: null,
        reason: 'Manual initialization from check script'
      });
      
      // await token.save(); // Removed direct save
      await tradingService.addTokenUpdate(token._id, {
        $set: { poolBalance: token.poolBalance },
        $push: { poolHistory: token.poolHistory[token.poolHistory.length - 1] }
      });
      await tradingService.processBatch();
    } else {
    }
    
  } catch (error) {
    console.error('❌ Error checking token state:', error);
  } finally {
    await mongoose.disconnect();
  }
}

// Run the check
checkTokenState().catch(console.error);
