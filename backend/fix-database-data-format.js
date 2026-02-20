//done
#!/usr/bin / env node

/**
 * Fix Database Data Format Issues
 * Corrects the data storage format inconsistencies between database and on-chain data
 */

import mongoose from 'mongoose';
import { getConnection } from './config/blockchain.js';
import { PublicKey } from '@solana/web3.js';
import priceService from './services/price-service.js';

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

async function fixDatabaseDataFormat(tokenAddress) {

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


    // Get on-chain data using real-time price service

    const realTimePrice = await priceService.getRealTimePrice(tokenAddress);

    if (!realTimePrice) {
      return;
    }


    // Use real-time data directly
    const solInvested = realTimePrice.solInvestedSol;
    const tokensRemainingBaseUnits = realTimePrice.tokensRemaining;
    const tokensRemaining = tokensRemainingBaseUnits / 1e6; // Convert to human-readable tokens for display
    const tokensSold = 800_000_000 - tokensRemaining;
    const currentPriceLamports = realTimePrice.priceLamports;

    // Get creator from database (real-time service doesn't fetch creator)
    const onChainCreator = token.creator || 'unknown';
    const complete = token.graduated || false; // Use database value for graduation status

    // Calculate market cap in USD (fetch SOL price from oracle)
    let solPrice;
    try {
      const solPriceResult = await priceService.getSolPrice();
      if (solPriceResult.success) {
        solPrice = solPriceResult.price;
        if (solPriceResult.staleness) {
        }
      } else {
        throw new Error(`Oracle failed: ${solPriceResult.error || 'Unknown error'}`);
      }
    } catch (error) {
      console.warn(`⚠️ Failed to fetch SOL price from oracle: ${error.message}`);
      throw new Error('Unable to fetch SOL price - no fallback available');
    }

    const marketCapUSD = realTimePrice.priceSol * solPrice * 1_000_000_000; // Market cap in USD (1B tokens)




    // Prepare corrected data
    const correctedData = {
      currentSolInvested: solInvested, // SOL units (already correct format)
      bondingCurveTokensRemaining: tokensRemainingBaseUnits, // Base units with 6 decimals
      currentPrice: currentPriceLamports, // Lamports (already correct format)
      marketCap: marketCapUSD, // USD units (corrected from SOL to USD)
      volumeTotal: solInvested, // SOL units (same as invested for now)
      creator: onChainCreator, // Creator address
      graduated: complete, // Graduation status
      updatedAt: new Date()
    };


    // Update the database
    const updateResult = await Token.updateOne(
      { address: tokenAddress },
      { $set: correctedData }
    );

    if (updateResult.modifiedCount > 0) {

      // Verify the update
      const updatedToken = await Token.findOne({ address: tokenAddress });


      // Final comparison
      const solMatch = Math.abs(updatedToken.currentSolInvested - solInvested) < 0.001;
      const tokensMatch = Math.abs(updatedToken.bondingCurveTokensRemaining - tokensRemainingBaseUnits) < 1000;
      const priceMatch = Math.abs(updatedToken.currentPrice - currentPriceLamports) < 1;
      const creatorMatch = updatedToken.creator === onChainCreator;
      const graduatedMatch = updatedToken.graduated === complete;



      if (solMatch && tokensMatch && priceMatch && creatorMatch && graduatedMatch) {
      } else {
      }

    } else {
    }


  } catch (error) {
    console.error('❌ Error fixing database data format:', error);
  } finally {
    if (mongoose.connection.readyState === 1) {
      await mongoose.disconnect();
    }
  }
}

// Get token address from command line argument or use default
const tokenAddress = process.argv[2] || '8pjMVfLkEhUbZ3NhnXpX71yPmASzdinDZAifHLUy7S9n';

// Run the fix
fixDatabaseDataFormat(tokenAddress).catch(console.error);
