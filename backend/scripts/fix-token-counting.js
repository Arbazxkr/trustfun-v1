#!/usr/bin/env node

/**
 * Fix Token Counting Discrepancy
 * 
 * This script fixes the critical bug where the backend was overcounting tokens sold
 * by 274 million tokens. It updates the database to reflect the actual blockchain state.
 * 
 * Problem: Backend showed 607M tokens sold, but blockchain shows only 333M tokens sold
 * Solution: Update bondingCurveTokensRemaining to match blockchain reality
 */

import mongoose from 'mongoose';
import '../config/db.js';

// Import Token model
const { default: Token } = await import('../models/Token.js');

async function fixTokenCounting() {
  try {

    // Connect to database
    await mongoose.connect(process.env.MONGODB_URI);

    // Find the specific token with mint address 9MinirCz4k2PXyVqZQZGcoErK1n72hant6J7JSRJEFUN
    const token = await Token.findOne({
      address: '9MinirCz4k2PXyVqZQZGcoErK1n72hant6J7JSRJEFUN'
    });

    if (!token) {
      return;
    }


    // Blockchain reality (from Solana explorer):
    // - Total supply: 1B tokens
    // - Tokens in bonding curve: 666,329,618
    // - Tokens sold: 333,670,382
    // - Graduation threshold: 800M tokens

    const BLOCKCHAIN_TOKENS_IN_CURVE = 666_329_618;
    const BLOCKCHAIN_TOKENS_SOLD = 333_670_382;
    const TOTAL_SUPPLY = 1_000_000_000; // 1B total tokens
    const GRADUATION_THRESHOLD = 800_000_000; // 800M graduation threshold


    // Calculate what the database should show
    const CORRECT_TOKENS_REMAINING = BLOCKCHAIN_TOKENS_IN_CURVE;
    const CORRECT_CURRENT_SUPPLY = CORRECT_TOKENS_REMAINING;
    const CORRECT_TOKENS_SOLD = TOTAL_SUPPLY - CORRECT_TOKENS_REMAINING; // 1B - remaining = sold


    // Update the token with correct values
    const updateResult = await Token.findByIdAndUpdate(token._id, {
      bondingCurveTokensRemaining: CORRECT_TOKENS_REMAINING,
      currentSupply: CORRECT_CURRENT_SUPPLY,
      updatedAt: new Date()
    }, { new: true });

    if (updateResult) {

      // Verify the fix
      const actualTokensSold = TOTAL_SUPPLY - updateResult.bondingCurveTokensRemaining;
      const blockchainTokensSold = BLOCKCHAIN_TOKENS_SOLD;
      const difference = Math.abs(actualTokensSold - blockchainTokensSold);

      if (difference < 1000) { // Allow small rounding differences
      } else {
      }
    } else {
    }

    // Also check for other tokens that might have similar issues
    const allTokens = await Token.find({
      status: 'launched',
      bondingCurveTokensRemaining: { $exists: true }
    });

    let tokensWithIssues = 0;
    for (const t of allTokens) {
      if (t.bondingCurveTokensRemaining > 800_000_000) {
        tokensWithIssues++;
      }
    }

    if (tokensWithIssues === 0) {
    } else {
    }

    await mongoose.disconnect();

  } catch (error) {
    console.error('❌ Error fixing token counting:', error);
    process.exit(1);
  }
}

// Run the fix
fixTokenCounting().then(() => {
  process.exit(0);
}).catch((error) => {
  console.error('❌ Fatal error:', error);
  process.exit(1);
});
