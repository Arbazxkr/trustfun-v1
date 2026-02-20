#!/usr/bin/env node

/**
 * Script to fetch current SOL invested and curve percent of a token on Solana devnet
 * Usage: node fetch-token-data.js <tokenAddress>
 */

import { Connection, PublicKey } from '@solana/web3.js';
import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

// Import bonding curve utilities
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Load bonding curve utilities
const bondingCurveUtils = await import('./backend/utils/bonding-curve.js');

// Trustfun program ID
const Trustfun_PROGRAM_ID = '2vxgwXFWX623e4TimDmpiNm87BYZs5deQEhRzoZPHVrc';

/**
 * Fetch token data from Solana devnet
 * @param {string} tokenAddress - Token mint address
 * @returns {Promise<Object>} Token data with SOL invested and curve percent
 */
async function fetchTokenData(tokenAddress) {
  try {
    // Validate token address
    if (!tokenAddress) {
      throw new Error('Token address is required');
    }

    let mintPk;
    try {
      mintPk = new PublicKey(tokenAddress);
    } catch (error) {
      throw new Error('Invalid token address format');
    }

    console.log(`🔍 Fetching data for token: ${tokenAddress}`);

    // Connect to Solana devnet
    const connection = new Connection('https://api.devnet.solana.com', 'confirmed');

    // Derive bonding curve PDA
    const [bondingCurvePda] = PublicKey.findProgramAddressSync(
      [Buffer.from('bonding_curve'), mintPk.toBytes()],
      new PublicKey(Trustfun_PROGRAM_ID)
    );

    console.log(`📍 Bonding Curve PDA: ${bondingCurvePda.toString()}`);

    // Fetch bonding curve account data
    const accountInfo = await connection.getAccountInfo(bondingCurvePda);

    if (!accountInfo) {
      throw new Error('Bonding curve account not found. Token may not exist or may have graduated.');
    }

    // Deserialize the bonding curve account data
    // The BondingCurve struct has the following layout:
    // - realTokenReserves: u64 (8 bytes)
    // - realSolReserves: u64 (8 bytes)
    // - currentSolInvested: u64 (8 bytes) - This is what we want!
    // - complete: bool (1 byte)
    // - bump: u8 (1 byte)
    // - padding: [u8; 6] (6 bytes)
    // - creator: publicKey (32 bytes)

    const data = accountInfo.data;
    let offset = 0;

    // Skip realTokenReserves (8 bytes)
    offset += 8;

    // Skip realSolReserves (8 bytes)
    offset += 8;

    // Read currentSolInvested (8 bytes) - this is stored as u64 in lamports
    const currentSolInvestedLamports = data.readBigUInt64LE(offset);
    const currentSolInvested = Number(currentSolInvestedLamports) / 1e9; // Convert lamports to SOL

    console.log(`💰 Current SOL invested: ${currentSolInvested.toFixed(4)} SOL (${currentSolInvestedLamports.toString()} lamports)`);

    // Calculate curve percent using the correct formula: (SOL invested / 800 SOL) * 100
    // This is the Trustfun standard - graduation happens at 800 SOL invested
    const curvePercent = (currentSolInvested / 800) * 100;

    console.log(`📊 Curve percent: ${curvePercent.toFixed(2)}%`);

    // Also fetch basic token info
    const mintInfo = await connection.getAccountInfo(mintPk);
    let tokenName = 'Unknown';
    let tokenSymbol = '???';

    if (mintInfo) {
      // Try to get token metadata (this is simplified - in practice you'd use Metaplex)
      try {
        const metadataPda = PublicKey.findProgramAddressSync(
          [Buffer.from('metadata'), new PublicKey('metaqbxxUerdq28cj1RbAWkYQm3ybzjb6a8bt518x1s').toBytes(), mintPk.toBytes()],
          new PublicKey('metaqbxxUerdq28cj1RbAWkYQm3ybzjb6a8bt518x1s')
        )[0];

        const metadataAccount = await connection.getAccountInfo(metadataPda[0]);
        if (metadataAccount) {
          // This would require proper metadata parsing - simplified for now
          console.log('📝 Metadata found but parsing not implemented in this script');
        }
      } catch (error) {
        // Metadata not found or not accessible
      }
    }

    return {
      tokenAddress,
      bondingCurveAddress: bondingCurvePda.toString(),
      currentSolInvested,
      currentSolInvestedLamports: currentSolInvestedLamports.toString(),
      curvePercent,
      timestamp: new Date().toISOString(),
      network: 'devnet'
    };

  } catch (error) {
    console.error(`❌ Error fetching token data: ${error.message}`);
    throw error;
  }
}

/**
 * Main function
 */
async function main() {
  const args = process.argv.slice(2);

  if (args.length === 0) {
    console.log('Usage: node fetch-token-data.js <tokenAddress>');
    console.log('Example: node fetch-token-data.js 7BgBvyjrZX1YKz4oh9mjb8ZScatkkwb8DzFx4LZHNdLp');
    process.exit(1);
  }

  const tokenAddress = args[0];

  try {
    const result = await fetchTokenData(tokenAddress);

    console.log('\n✅ Token Data Retrieved Successfully:');
    console.log('='.repeat(50));
    console.log(`Token Address: ${result.tokenAddress}`);
    console.log(`Bonding Curve: ${result.bondingCurveAddress}`);
    console.log(`SOL Invested: ${result.currentSolInvested.toFixed(4)} SOL`);
    console.log(`Curve Percent: ${result.curvePercent.toFixed(2)}%`);
    console.log(`Network: ${result.network}`);
    console.log(`Timestamp: ${result.timestamp}`);

    // Output JSON for programmatic use
    console.log('\n📤 JSON Output:');
    console.log(JSON.stringify(result, null, 2));

  } catch (error) {
    console.error(`\n❌ Failed to fetch token data: ${error.message}`);
    process.exit(1);
  }
}

// Run the script if called directly
if (import.meta.url === `file://${process.argv[1]}`) {
  main();
}

export { fetchTokenData };
