#!/usr/bin/env node

/**
 * Fix Market Cap Format
 * Corrects market cap to be stored in USD instead of SOL
 */

import mongoose from 'mongoose';
import { getConnection } from './config/blockchain.js';
import { PublicKey } from '@solana/web3.js';

// MongoDB connection string
const MONGODB_URI = process.env.MONGODB_URI;

// Token schema
const TokenSchema = new mongoose.Schema({
  name: String,
  symbol: String,
  address: { type: String, required: true, unique: true },
  creator: String,
  totalSupply: { type: Number, default: 1_000_000_000 },
  currentSupply: { type: Number, default: 800_000_000 },
  currentSolInvested: { type: Number, default: 0 },
  volumeTotal: { type: Number, default: 0 },
  currentPrice: { type: Number, default: 28 },
  marketCap: { type: Number, default: 0 },
  bondingCurveTokensRemaining: { type: Number, default: 800_000_000 },
  raydiumTokensReserved: { type: Number, default: 200_000_000 },
  poolBalance: { type: Number, default: null },
  graduated: { type: Boolean, default: false },
  graduationTriggered: { type: Boolean, default: false },
  tradingPaused: { type: Boolean, default: false },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
});

const Token = mongoose.model('Token', TokenSchema);

async function fixMarketCapFormat(tokenAddress) {

  try {
    // Connect to MongoDB
    await mongoose.connect(MONGODB_URI, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });

    // Find token in database
    const token = await Token.findOne({ address: tokenAddress });

    if (!token) {
      return;
    }


    // Get current SOL price from price oracle service
    let SOL_PRICE_USD;
    try {
      const { default: priceService } = await import('./services/price-service.js');
      const priceResult = await priceService.getSolPrice();
      if (priceResult.success) {
        SOL_PRICE_USD = priceResult.price;
      } else {
        throw new Error(`Oracle failed: ${priceResult.error || 'Unknown error'}`);
      }
    } catch (error) {
      console.error(`❌ Failed to fetch SOL price: ${error.message}`);
      throw new Error('Unable to fetch SOL price - no fallback available');
    }


    // Calculate correct market cap in USD
    const priceInLamports = token.currentPrice;
    const priceInSOL = priceInLamports / 1_000_000_000; // Convert lamports to SOL
    const priceInUSD = priceInSOL * SOL_PRICE_USD; // Convert SOL to USD
    const marketCapUSD = priceInUSD * token.totalSupply; // Market cap in USD



    // Update the database with correct market cap in USD
    const updateResult = await Token.updateOne(
      { address: tokenAddress },
      {
        $set: {
          marketCap: marketCapUSD,
          updatedAt: new Date()
        }
      }
    );

    if (updateResult.modifiedCount > 0) {

      // Verify the update
      const updatedToken = await Token.findOne({ address: tokenAddress });


      // Show the conversion breakdown

    } else {
    }

  } catch (error) {
    console.error('❌ Error fixing market cap format:', error);
  } finally {
    if (mongoose.connection.readyState === 1) {
      await mongoose.disconnect();
    }
  }
}

// Get token address from command line argument or use default
const tokenAddress = process.argv[2] || '8pjMVfLkEhUbZ3NhnXpX71yPmASzdinDZAifHLUy7S9n';

// Run the fix
fixMarketCapFormat(tokenAddress).catch(console.error);
