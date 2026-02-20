import { createTrustfunSDK } from '../src/index';
import { Connection, Keypair, PublicKey } from '@solana/web3.js';

/**
 * Example: Create token and buy in single transaction with fun-ending address
 */
async function createAndBuyExample() {
  // Create connection
  const connection = new Connection('https://api.mainnet-beta.solana.com');

  // Create SDK instance
  const sdk = createTrustfunSDK(connection);

  // Generate a user keypair (in real app, this would be the user's wallet)
  const userKeypair = Keypair.generate();
  console.log('User public key:', userKeypair.publicKey.toBase58());

  try {
    console.log('🚀 Starting create and buy transaction...');

    // Create token and buy in single transaction
    const result = await sdk.createAndBuy({
      name: 'My Fun Token',
      symbol: 'FUN',
      uri: 'https://example.com/metadata.json',
      creator: userKeypair.publicKey,
      buyAmountSol: 0.1, // Buy with 0.1 SOL
      signer: userKeypair
    });

    if (result.success) {
      console.log('✅ Success!');
      console.log('Transaction signature:', result.signature);
      console.log('Mint address:', result.address);
      console.log('Address suffix:', result.suffix);
      console.log('Generation attempts:', result.attempts);
    } else {
      console.log('❌ Failed:', result.error);
    }

  } catch (error) {
    console.error('❌ Error:', error);
  }
}

/**
 * Example: Generate fun-ending mint address only
 */
async function generateFunMintExample() {
  const { TrustfunUtils } = await import('../src/utils');

  try {
    console.log('🎯 Generating fun-ending mint address...');

    const result = await TrustfunUtils.generateFunMintKeypair(5000); // 5 second timeout

    console.log('✅ Generated address:', result.address);
    console.log('Suffix:', result.suffix);
    console.log('Attempts:', result.attempts);

  } catch (error) {
    console.error('❌ Error:', error);
  }
}

// Run examples
async function main() {
  console.log('=== Trustfun Create & Buy Examples ===\n');

  // Example 1: Generate fun-ending address
  console.log('1. Generating fun-ending mint address:');
  await generateFunMintExample();

  console.log('\n2. Create & Buy transaction (would require real SOL):');
  console.log('   - Skipped in example (requires funded wallet)');
  console.log('   - In real usage: await createAndBuyExample();');
}

main().catch(console.error);
