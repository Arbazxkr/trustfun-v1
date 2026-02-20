#!/usr/bin/env node

/**
 * Script to update bonding curve progress for all tokens in the database
 * This pre-calculates the progress to avoid expensive calculations on every request
 */

import mongoose from 'mongoose';
import envConfig from '../config/env.js';
import Token from '../models/Token.js';

// Connect to MongoDB
async function connectDB() {
  try {
    await mongoose.connect(envConfig.getMongoUri());
  } catch (error) {
    console.error('❌ MongoDB connection error:', error);
    process.exit(1);
  }
}

// Calculate bonding curve progress
function calculateBondingCurveProgress(token) {
  try {
    const totalTokensForSale = 800_000_000; // 800M tokens available for sale (display units)
    const totalTokensForSaleBase = 800_000_000_000_000; // 800M tokens with 6 decimals (base units)
    
    // bondingCurveTokensRemaining is stored in base units (with 6 decimals)
    // Convert to display units by dividing by 1,000,000
    const tokensRemainingBase = token.bondingCurveTokensRemaining || totalTokensForSaleBase;
    const tokensRemaining = tokensRemainingBase / 1_000_000;
    const tokensSold = totalTokensForSale - tokensRemaining;
    const progressPercentage = Math.max(0, Math.min(100, (tokensSold / totalTokensForSale) * 100));
    
    
    return progressPercentage;
  } catch (error) {
    console.error(`Error calculating progress for token ${token.address}:`, error);
    return 0;
  }
}

// Update bonding curve progress for all tokens
async function updateBondingCurveProgress() {
  try {
    
    // Get all tokens
    const tokens = await Token.find({});
    
    let updatedCount = 0;
    let errorCount = 0;
    
    // Process tokens in batches to avoid memory issues
    const batchSize = 100;
    for (let i = 0; i < tokens.length; i += batchSize) {
      const batch = tokens.slice(i, i + batchSize);
      
      const updatePromises = batch.map(async (token) => {
        try {
          const progress = calculateBondingCurveProgress(token);
          
          await Token.updateOne(
            { _id: token._id },
            { 
              $set: { 
                bondingCurvePercent: progress,
                updatedAt: new Date()
              }
            }
          );
          
          updatedCount++;
          
          if (updatedCount % 50 === 0) {
          }
          
        } catch (error) {
          console.error(`❌ Error updating token ${token.address}:`, error);
          errorCount++;
        }
      });
      
      await Promise.all(updatePromises);
    }
    
    
  } catch (error) {
    console.error('❌ Error updating bonding curve progress:', error);
    throw error;
  }
}

// Main execution
async function main() {
  try {
    await connectDB();
    await updateBondingCurveProgress();
  } catch (error) {
    console.error('💥 Script failed:', error);
    process.exit(1);
  } finally {
    await mongoose.disconnect();
  }
}

// Run the script
if (import.meta.url === `file://${process.argv[1]}`) {
  main();
}

export { updateBondingCurveProgress, calculateBondingCurveProgress };
