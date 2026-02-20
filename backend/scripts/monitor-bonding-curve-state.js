#!/usr/bin/env node

/**
 * Bonding Curve State Monitor
 * 
 * This script continuously monitors all tokens for state discrepancies
 * and automatically corrects them to prevent future disruptions.
 * 
 * Run this as a cron job or background service to ensure data integrity.
 */

import mongoose from 'mongoose';
import bondingCurveService from '../services/bonding-curve-service.js';

// Import Token model
const { default: Token } = await import('../models/Token.js');

async function monitorBondingCurveState() {
  try {
    
    // Connect to database
    await mongoose.connect(process.env.MONGODB_URI);
    
    // Find all launched tokens
    const tokens = await Token.find({ 
      status: 'launched',
      address: { $exists: true, $ne: null }
    }).lean();
    
    
    if (tokens.length === 0) {
      return;
    }
    
    // Monitor all tokens
    const monitoringResults = await bondingCurveService.monitorAllTokens(tokens);
    
    
    // Process results and apply corrections
    if (monitoringResults.corrections > 0) {
      
      for (const result of monitoringResults.results) {
        if (result.correction && result.correction.corrected) {
          try {
            const updateResult = await Token.findByIdAndUpdate(
              result.tokenId,
              result.correction.updateData,
              { new: true }
            );
            
            if (updateResult) {
            }
          } catch (error) {
            console.error(`❌ Failed to correct token ${result.mintAddress}:`, error.message);
          }
        }
      }
    }
    
    // Generate detailed report
    for (const result of monitoringResults.results) {
      if (result.error) {
        continue;
      }
      
      const status = result.validation.valid ? '✅' : 
                    result.validation.severity === 'critical' ? '🚨' : '⚠️';
      
      
      if (result.validation.recommendations.length > 0) {
      }
    }
    
    // Store monitoring results for audit trail
    const monitoringRecord = {
      timestamp: new Date(),
      summary: {
        totalTokens: monitoringResults.totalTokens,
        criticalIssues: monitoringResults.criticalIssues,
        warnings: monitoringResults.warnings,
        corrections: monitoringResults.corrections
      },
      results: monitoringResults.results.map(r => ({
        tokenId: r.tokenId,
        mintAddress: r.mintAddress,
        validation: r.validation,
        correction: r.correction
      }))
    };
    
    // You could save this to a separate collection for audit purposes
    
    await mongoose.disconnect();
    
    // Exit with appropriate code based on issues found
    if (monitoringResults.criticalIssues > 0) {
      process.exit(2);
    } else if (monitoringResults.warnings > 0) {
      process.exit(1);
    } else {
      process.exit(0);
    }
    
  } catch (error) {
    console.error('❌ Monitoring failed:', error);
    await mongoose.disconnect();
    process.exit(1);
  }
}

// Run monitoring
monitorBondingCurveState().catch((error) => {
  console.error('❌ Fatal error:', error);
  process.exit(1);
});
