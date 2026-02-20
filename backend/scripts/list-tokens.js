#!/usr/bin/env node

/**
 * List all tokens in the database to find the correct one to fix
 */

import mongoose from 'mongoose';
import envConfig from '../config/env.js';

// Connect to MongoDB
await mongoose.connect(envConfig.getMongoUri());

// Import Token model
const { default: Token } = await import('../models/Token.js');

async function listTokens() {
  
  try {
    const tokens = await Token.find({}).select('name address status graduated poolBalance bondingCurveTokensRemaining').limit(10);
    
    
    if (tokens.length === 0) {
      return;
    }
    
    tokens.forEach((token, index) => {
    });
    
    // Check for the specific token that was failing
    const targetAddress = '9MinirCz4k2PXyVqZQZGcoErK1n72hant6J7JSRJEFUN';
    const targetToken = await Token.findOne({ 
      $or: [
        { address: targetAddress },
        { contractAddress: targetAddress },
        { mint: targetAddress }
      ]
    });
    
    if (targetToken) {
    } else {
    }
    
  } catch (error) {
    console.error('❌ Error listing tokens:', error);
  } finally {
    await mongoose.disconnect();
  }
}

// Run the list
listTokens().catch(console.error);
