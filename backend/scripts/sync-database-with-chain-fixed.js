import mongoose from 'mongoose';
import { Connection, PublicKey } from '@solana/web3.js';
import { getAccount, getAssociatedTokenAddress, getMint } from '@solana/spl-token';
import envConfig from '../config/env.js';
import tradingService from '../services/trading-service.js';

// Connect to MongoDB
await mongoose.connect(envConfig.getMongoUri());

// Import Token model
const { default: Token } = await import('../models/Token.js');

async function syncDatabaseWithChain() {
  
  try {
    // Connect to devnet
    const connection = new Connection('https://api.devnet.solana.com', 'confirmed');
    
    // Token mint address
    const mintAddress = '9MinirCz4k2PXyVqZQZGcoErK1n72hant6J7JSRJEFUN';
    const mintPubkey = new PublicKey(mintAddress);
    
    // Bonding curve PDA
    const curvePDA = 'DzEGfuuFDTdAyg2jmKd5UDSFEsaPZsfHwxTbaM6F4wSV';
    const curvePubkey = new PublicKey(curvePDA);
    
    
    // 1. Get on-chain data
    
    // Get mint info
    const mintInfo = await getMint(connection, mintPubkey);
    const mintDecimals = mintInfo.decimals;
    const totalSupply = Number(mintInfo.supply) / Math.pow(10, mintDecimals);
    
    
    // Get curve ATA
    const curveATA = await getAssociatedTokenAddress(
      mintPubkey,
      curvePubkey,
      true // allowOwnerOffCurve
    );
    
    // Get curve balance
    const curveAccountInfo = await getAccount(connection, curveATA);
    const curveBalance = Number(curveAccountInfo.amount) / Math.pow(10, mintDecimals);
    
    
    // Calculate tokens sold
    const expectedCurveBalance = 800_000_000; // 800M for trading
    const tokensSold = expectedCurveBalance - curveBalance;
    const soldPercentage = (tokensSold / expectedCurveBalance) * 100;
    
    
    // 2. Get database token
    const token = await Token.findOne({ address: mintAddress });
    
    if (!token) {
      return;
    }
    
    
    // 3. Calculate new values
    
    const newBondingCurveTokensRemaining = Math.floor(curveBalance);
    const newPoolBalance = Math.floor(curveBalance);
    const newCurrentSupply = Math.floor(tokensSold);
    
    // Use existing SOL invested value since it's already correct
    const newSolInvested = token.currentSolInvested || 0;
    
    
    // 4. Update database
    
    // Update the token fields directly
    token.bondingCurveTokensRemaining = newBondingCurveTokensRemaining;
    token.poolBalance = newPoolBalance;
    token.currentSupply = newCurrentSupply;
    token.updatedAt = new Date();
    
    // Initialize poolHistory if it doesn't exist
    if (!token.poolHistory) {
      token.poolHistory = [];
    }
    
    // Log the sync operation
    token.poolHistory.push({
      operation: 'sync_with_chain',
      amount: newPoolBalance,
      poolBalanceAfter: newPoolBalance,
      timestamp: new Date(),
      transactionHash: null,
      reason: `Database synchronized with on-chain state. Curve balance: ${newPoolBalance.toLocaleString()}, Tokens sold: ${newCurrentSupply.toLocaleString()}`
    });
    
    // await token.save(); // Removed direct save
    await tradingService.addTokenUpdate(token._id, {
      $set: {
        bondingCurveTokensRemaining: newBondingCurveTokensRemaining,
        poolBalance: newPoolBalance,
        currentSupply: newCurrentSupply,
        updatedAt: new Date()
      },
      $push: {
        poolHistory: token.poolHistory[token.poolHistory.length - 1]
      }
    });
    await tradingService.processBatch();
    
    
    // 5. Verify the update
    const updatedToken = await Token.findOne({ address: mintAddress });
    
    
    // 6. Summary
    
    
  } catch (error) {
    console.error('❌ Error syncing database with chain:', error);
  } finally {
    await mongoose.disconnect();
  }
}

// Run the sync
syncDatabaseWithChain().catch(console.error);
