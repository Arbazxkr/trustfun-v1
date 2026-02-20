import { Connection, PublicKey } from '@solana/web3.js';
import { getMetadataAuthorityPublicKey } from '../services/metadata-authority.js';

async function requestAirdrop() {
  
  try {
    // Connect to devnet
    const connection = new Connection('https://api.devnet.solana.com', 'confirmed');
    
    const walletAddress = getMetadataAuthorityPublicKey();
    
    // Check current balance
    const currentBalance = await connection.getBalance(new PublicKey(walletAddress));
    const currentBalanceInSOL = currentBalance / 1000000000;
    
    // Request 5 SOL airdrop
    const airdropSignature = await connection.requestAirdrop(
      new PublicKey(walletAddress),
      5 * 1000000000 // 5 SOL in lamports
    );
    
    
    // Wait for confirmation
    await connection.confirmTransaction(airdropSignature, 'confirmed');
    
    // Check new balance
    const newBalance = await connection.getBalance(new PublicKey(walletAddress));
    const newBalanceInSOL = newBalance / 1000000000;
    
    
  } catch (error) {
    console.error('❌ Failed to request airdrop:', error.message);
  }
}

requestAirdrop().catch(console.error); 