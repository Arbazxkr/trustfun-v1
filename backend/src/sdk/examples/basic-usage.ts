/**
 * Basic TrustFUN SDK Usage Example
 *
 * This example demonstrates:
 * - Creating a TrustFunSDK instance
 * - Creating a new token
 * - Getting quotes for buying/selling
 * - Executing trades
 */

import { createTrustFunSDK } from '../src';
import { Connection, Keypair, PublicKey, clusterApiUrl } from '@solana/web3.js';
import BN from 'bn.js';

async function basicUsageExample() {
  // Create connection to devnet (use mainnet for production)
  const connection = new Connection(clusterApiUrl('devnet'));

  // Create SDK instance
  const sdk = createTrustFunSDK(connection);

  // For this example, we'll use a generated keypair
  // In production, use your actual keypair
  const userKeypair = Keypair.generate();

  console.log('User PublicKey:', userKeypair.publicKey.toString());

  // Airdrop some SOL for testing (devnet only)
  try {
    const airdropSignature = await connection.requestAirdrop(
      userKeypair.publicKey,
      2 * 10**9 // 2 SOL in lamports
    );
    await connection.confirmTransaction(airdropSignature);
    console.log('Airdrop successful');
  } catch (error) {
    console.log('Airdrop failed (might already have SOL):', error.message);
  }

  try {
    // Create a new token
    console.log('\n🚀 Creating token...');
    const { mint, transactionResult } = await sdk.createToken(
      userKeypair,
      'My Test Token',
      'MTT',
      'https://example.com/metadata.json',
      userKeypair.publicKey
    );

    console.log('✅ Token created!');
    console.log('Mint:', mint.toString());
    console.log('Transaction:', transactionResult.signature);

    // Wait a bit for confirmation
    await new Promise(resolve => setTimeout(resolve, 2000));

    // Get current price
    console.log('\n📊 Getting current price...');
    const currentPrice = await sdk.getCurrentPrice(mint);
    console.log('Current price:', currentPrice, 'SOL per token');

    // Get buy quote for 0.01 SOL
    console.log('\n💰 Getting buy quote for 0.01 SOL...');
    const solAmount = new BN(10**7); // 0.01 SOL in lamports
    const buyQuote = await sdk.getBuyQuote(mint, solAmount);

    console.log('Buy Quote:');
    console.log('- Tokens received:', buyQuote.tokensReceived?.toString());
    console.log('- Total cost:', buyQuote.totalCost.toString(), 'lamports');
    console.log('- Fee:', buyQuote.fee.toString(), 'lamports');
    console.log('- Price impact:', (buyQuote.priceImpact * 100).toFixed(2) + '%');

    // Buy tokens
    console.log('\n🛒 Buying tokens...');
    const buyResult = await sdk.buyTokens(
      userKeypair,
      mint,
      buyQuote.tokensReceived!, // min tokens out
      buyQuote.totalCost,        // max SOL cost
      {
        createAtaIfNeeded: true
      }
    );

    if (buyResult.success) {
      console.log('✅ Buy successful!');
      console.log('Transaction:', buyResult.signature);
    } else {
      console.log('❌ Buy failed:', buyResult.error);
      return;
    }

    // Wait for confirmation
    await new Promise(resolve => setTimeout(resolve, 2000));

    // Get updated price
    const newPrice = await sdk.getCurrentPrice(mint);
    console.log('New price after buy:', newPrice, 'SOL per token');

    // Get sell quote for some tokens
    const tokenAmount = new BN(1000000); // 1 token (6 decimals)
    console.log('\n💸 Getting sell quote for', tokenAmount.toString(), 'tokens...');

    const sellQuote = await sdk.getSellQuote(mint, tokenAmount);

    console.log('Sell Quote:');
    console.log('- SOL received:', sellQuote.solReceived?.toString(), 'lamports');
    console.log('- Fee:', sellQuote.fee.toString(), 'lamports');
    console.log('- Price impact:', (sellQuote.priceImpact * 100).toFixed(2) + '%');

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
      console.log('\n🛒 Selling tokens...');
      const sellResult = await sdk.sellTokens(
        userKeypair,
        mint,
        tokenAmount,
        sellQuote.solReceived!, // min SOL received
        { trustxAccounts }
      );

      if (sellResult.success) {
        console.log('✅ Sell successful!');
        console.log('Transaction:', sellResult.signature);
      } else {
        console.log('❌ Sell failed:', sellResult.error);
      }
    } else {
      console.log('\n⚠️ Skipping sellTokens call - set TRUSTX_* environment variables to provide pool accounts once migration occurs.');
    }

    // Get final metrics
    console.log('\n📈 Final token metrics:');
    const metrics = await sdk.getTokenMetrics(mint);
    console.log('- Price:', metrics.price, 'SOL per token');
    console.log('- Market Cap:', metrics.marketCap, 'SOL');
    console.log('- Liquidity:', metrics.liquidity, 'SOL');
    console.log('- Progress:', metrics.progress.toFixed(2) + '%');

  } catch (error) {
    console.error('❌ Error:', error.message);

    // Check if it's a program-specific error
    if (error.message.includes('custom program error:')) {
      console.log('This appears to be a program error. Make sure:');
      console.log('1. You have enough SOL for fees');
      console.log('2. The program is deployed on the network you\'re using');
      console.log('3. You\'re using the correct program ID');
    }
  }
}

// Run the example
if (require.main === module) {
  basicUsageExample()
    .then(() => console.log('\n✨ Example completed'))
    .catch(console.error);
}

export { basicUsageExample };
