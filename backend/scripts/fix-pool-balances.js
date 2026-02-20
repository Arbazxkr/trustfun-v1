import mongoose from 'mongoose';
import envConfig from '../config/env.js';
import tradingService from '../services/trading-service.js';

// Connect to MongoDB
await mongoose.connect(envConfig.getMongoUri());

// Import Token model
const { default: Token } = await import('../models/Token.js');

async function fixPoolBalances() {
  
  try {
    // Find all tokens with null or undefined poolBalance
    const tokensWithNullPool = await Token.find({
      $or: [
        { poolBalance: null },
        { poolBalance: { $exists: false } }
      ]
    });
    
    
    if (tokensWithNullPool.length === 0) {
      return;
    }
    
    let fixedCount = 0;
    let errorCount = 0;
    
    for (const token of tokensWithNullPool) {
      try {
        
        // Initialize pool with bondingCurveTokensRemaining
        const initialBalance = token.bondingCurveTokensRemaining || 0;
        
        token.poolBalance = initialBalance;
        
        // Initialize poolHistory if it doesn't exist
        if (!token.poolHistory) {
          token.poolHistory = [];
        }
        
        // Log the fix
        token.poolHistory.push({
          operation: 'fix_pool_balance',
          amount: initialBalance,
          poolBalanceAfter: initialBalance,
          timestamp: new Date(),
          transactionHash: null,
          reason: 'Script fix: initialized poolBalance with bondingCurveTokensRemaining'
        });

        // await token.save(); // Removed direct save
        await tradingService.addTokenUpdate(token._id, {
          $set: { poolBalance: initialBalance },
          $push: { poolHistory: token.poolHistory[token.poolHistory.length - 1] }
        });
        await tradingService.processBatch();
        
        fixedCount++;
        
      } catch (error) {
        console.error(`❌ Error fixing token ${token.name}:`, error.message);
        errorCount++;
      }
    }
    
    
    if (errorCount > 0) {
    } else {
    }
    
  } catch (error) {
    console.error('❌ Error in fixPoolBalances:', error);
  } finally {
    await mongoose.disconnect();
  }
}

// Run the fix
fixPoolBalances().catch(console.error);
