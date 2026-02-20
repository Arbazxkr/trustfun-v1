#!/usr/bin/env node

/**
 * Test Non-Blocking Validation System
 * 
 * This script tests the new enterprise-grade validation system that
 * prevents token counting discrepancies without creating transaction bottlenecks.
 */

import mongoose from 'mongoose';
import bondingCurveService from '../services/bonding-curve-service.js';

// Import Token model
const { default: Token } = await import('../models/Token.js');

async function testNonBlockingValidation() {
  try {

    // Connect to database
    await mongoose.connect(process.env.MONGODB_URI);

    // Find a test token
    const token = await Token.findOne({
      status: 'launched',
      address: { $exists: true, $ne: null }
    }).lean();

    if (!token) {
      return;
    }


    // Test 1: Fast validation (should be non-blocking)
    const startTime = Date.now();

    const validation = await bondingCurveService.validateTokenStateFast(token);
    const endTime = Date.now();
    const duration = endTime - startTime;


    // Test 2: Cache performance
    const cacheStart = Date.now();

    // First call (cache miss)
    const balance1 = await bondingCurveService.getBlockchainTokenBalance(token.address, true);
    const cacheMissTime = Date.now() - cacheStart;

    // Second call (cache hit)
    const cacheHitStart = Date.now();
    const balance2 = await bondingCurveService.getBlockchainTokenBalance(token.address, true);
    const cacheHitTime = Date.now() - cacheHitStart;


    // Test 3: Background reconciliation queue

    // Simulate a critical discrepancy
    const mockValidation = {
      valid: false,
      severity: 'critical',
      discrepancy: 500_000_000
    };

    bondingCurveService.queueReconciliation(token, mockValidation);

    // Check queue status
    const stats = bondingCurveService.getCacheStats();

    // Test 4: Comprehensive state (non-blocking)
    const compStart = Date.now();

    const comprehensiveState = await bondingCurveService.getComprehensiveState(token);
    const compTime = Date.now() - compStart;


    // Test 5: Performance under load

    const tradeSimulations = 10;
    const tradeStart = Date.now();

    const tradePromises = Array.from({ length: tradeSimulations }, async (_, i) => {
      const tradeStart = Date.now();
      const tradeValidation = await bondingCurveService.validateTokenStateFast(token);
      const tradeTime = Date.now() - tradeStart;

      return { trade: i + 1, time: tradeTime, valid: tradeValidation.valid };
    });

    const tradeResults = await Promise.all(tradePromises);
    const totalTradeTime = Date.now() - tradeStart;


    // Test 6: Cache statistics
    const finalStats = bondingCurveService.getCacheStats();

    // Performance summary

    // Check if performance targets are met
    const performanceChecks = [
      { name: 'Fast validation', time: duration, target: 100, passed: duration < 100 },
      { name: 'Cache hit', time: cacheHitTime, target: 10, passed: cacheHitTime < 10 },
      { name: 'Comprehensive state', time: compTime, target: 200, passed: compTime < 200 },
      { name: 'Trade simulation', time: Math.round(totalTradeTime / tradeSimulations), target: 50, passed: Math.round(totalTradeTime / tradeSimulations) < 50 }
    ];

    performanceChecks.forEach(check => {
      const status = check.passed ? '✅' : '❌';
    });

    const allPassed = performanceChecks.every(check => check.passed);

    if (allPassed) {
    } else {
    }

    await mongoose.disconnect();

  } catch (error) {
    console.error('❌ Test failed:', error);
    process.exit(1);
  }
}

// Run tests
testNonBlockingValidation().then(() => {
  process.exit(0);
}).catch((error) => {
  console.error('❌ Fatal error:', error);
  process.exit(1);
});
