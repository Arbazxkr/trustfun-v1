/**
 * Event Handling Example
 *
 * This example demonstrates:
 * - Setting up event listeners
 * - Processing real-time events
 * - Handling different event types
 */

import { createTrustfunSDK, TrustfunEvents } from '../src';
import { Connection, Keypair, PublicKey, clusterApiUrl } from '@solana/web3.js';
import BN from 'bn.js';

async function eventHandlingExample() {
  // Create connection
  const connection = new Connection(clusterApiUrl('devnet'));

  // Create SDK instance
  const sdk = createTrustfunSDK(connection);

  // Set up event listeners
  sdk.addEventListener({
    onCreateEvent: (event) => {
      console.log('🎉 New token created!');
      console.log('  Name:', event.name);
      console.log('  Symbol:', event.symbol);
      console.log('  Mint:', event.mint.toString());
      console.log('  Creator:', event.creator.toString());
      console.log('  Timestamp:', new Date(event.timestamp.toNumber() * 1000).toISOString());
    },

    onTradeEvent: (event) => {
      const isBuy = event.isBuy;
      const solAmount = event.solAmount.toNumber() / 1e9; // Convert lamports to SOL
      const tokenAmount = event.tokenAmount.toNumber() / 1e6; // Convert to token units (6 decimals)

      console.log(`${isBuy ? '🛒' : '💸'} Trade executed!`);
      console.log(`  ${isBuy ? 'Bought' : 'Sold'}: ${tokenAmount.toFixed(2)} tokens`);
      console.log(`  For: ${solAmount.toFixed(4)} SOL`);
      console.log(`  Mint: ${event.mint.toString()}`);
      console.log(`  User: ${event.user.toString()}`);
      console.log(`  Timestamp: ${new Date(event.timestamp.toNumber() * 1000).toISOString()}`);
    },

    onMigrateToTrustXEvent: (event) => {
      console.log('🚀 Token migrated to TrustX DEX!');
      console.log('  Mint:', event.mint.toString());
      console.log('  DEX Pool:', event.trustxPool.toString());
      console.log('  SOL Amount:', event.dexSolAmount.toString(), 'lamports');
      console.log('  Token Amount:', event.dexTokenAmount.toString(), 'base units');
    },

    onError: (error) => {
      console.error('❌ Program error:', TrustfunEvents.getErrorMessage(error));
    }
  });

  console.log('📡 Event listeners set up. Listening for events...');

  // Example: Create a token and watch for events
  const userKeypair = Keypair.generate();

  try {
    // Airdrop SOL for testing
    const airdropSignature = await connection.requestAirdrop(
      userKeypair.publicKey,
      2 * 10 ** 9 // 2 SOL
    );
    await connection.confirmTransaction(airdropSignature);
    console.log('💰 Airdrop completed');

    // Create token (this will trigger a CreateEvent)
    console.log('\n🚀 Creating token...');
    const { mint } = await sdk.createToken(
      userKeypair,
      'Event Test Token',
      'ETT',
      'https://example.com/metadata.json',
      userKeypair.publicKey
    );

    console.log('✅ Token created, waiting for confirmation...');

    // Wait for transaction confirmation
    await new Promise(resolve => setTimeout(resolve, 3000));

    // Buy some tokens (this will trigger a TradeEvent)
    console.log('\n🛒 Buying tokens...');
    const buyQuote = await sdk.getBuyQuote(mint, new BN(10 ** 7)); // 0.01 SOL

    await sdk.buyTokens(
      userKeypair,
      mint,
      buyQuote.tokensReceived!,
      buyQuote.totalCost,
      { createAtaIfNeeded: true }
    );

    console.log('✅ Buy transaction sent');

    // Wait and then sell tokens (another TradeEvent)
    await new Promise(resolve => setTimeout(resolve, 3000));

    console.log('\n💸 Selling tokens...');
    const sellQuote = await sdk.getSellQuote(mint, new BN(500000)); // 0.5 tokens

    const trustxAccounts =
      process.env.TRUSTX_POOL_WSOL &&
        process.env.TRUSTX_POOL_TOKEN &&
        process.env.TRUSTX_LP_ACCOUNT &&
        process.env.TRUSTX_LP_MINT
        ? {
          poolWsol: new PublicKey(process.env.TRUSTX_POOL_WSOL),
          poolToken: new PublicKey(process.env.TRUSTX_POOL_TOKEN),
          lpTokenAccount: new PublicKey(process.env.TRUSTX_LP_ACCOUNT),
          lpTokenMint: new PublicKey(process.env.TRUSTX_LP_MINT),
        }
        : null;

    if (trustxAccounts) {
      await sdk.sellTokens(
        userKeypair,
        mint,
        new BN(500000),
        sellQuote.solReceived!,
        { trustxAccounts }
      );

      console.log('✅ Sell transaction sent');
    } else {
      console.log('⚠️ Skipping sellTokens - configure TRUSTX_* env variables to execute sell after migration.');
    }

    // Monitor for a few more seconds
    console.log('\n⏳ Monitoring for events...');
    await new Promise(resolve => setTimeout(resolve, 5000));

  } catch (error) {
    console.error('❌ Error in example:', error.message);
  }
}

/**
 * Manual Event Processing Example
 *
 * Shows how to manually process transaction logs
 */
async function manualEventProcessing() {
  // Simulate some transaction logs (in real usage, get these from connection.getTransaction)
  const mockLogs = [
    'Program data: 9p8V7c6B5n4M3l2K1j0H9g8F7e6D5c4B3a29180F6e5D4c3B2a1908',
    'Program 2vxgwXFWX623e4TimDmpiNm87BYZs5deQEhRzoZPHVrc invoke [1]',
    'Program log: create_token: enter',
    'Program data: 9p8V7c6B5n4M3l2K1j0H9g8F7e6D5c4B3a29180F6e5D4c3B2a1908'
  ];

  console.log('🔍 Processing mock transaction logs...');

  // Parse events from logs
  const events = TrustfunEvents.parseLogs(mockLogs);

  console.log(`Found ${events.length} events:`);
  events.forEach((event, index) => {
    console.log(`${index + 1}. ${event.constructor.name}:`, event);
  });

  // Check for errors
  const error = TrustfunEvents.parseError(mockLogs);
  if (error) {
    console.log('❌ Error found:', TrustfunEvents.getErrorMessage(error));
  } else {
    console.log('✅ No errors found');
  }
}

// Run examples
if (require.main === module) {
  console.log('=== Event Handling Example ===\n');
  eventHandlingExample()
    .then(() => {
      console.log('\n=== Manual Event Processing Example ===\n');
      return manualEventProcessing();
    })
    .then(() => console.log('\n✨ All examples completed'))
    .catch(console.error);
}

export { eventHandlingExample, manualEventProcessing };
