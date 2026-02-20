import { getConnection, TRUSTFUN_PROGRAM_ID } from '../config/blockchain.js';
import { 
  Keypair, 
  PublicKey, 
  Transaction,
  SystemProgram,
  LAMPORTS_PER_SOL
} from '@solana/web3.js';

async function airdrop5Sol() {

  try {
    const connection = getConnection();
    const programId = new PublicKey(TRUSTFUN_PROGRAM_ID);


    // Check current program balance
    const programInfo = await connection.getAccountInfo(programId);
    
    if (!programInfo) {
      return;
    }

    const currentBalance = programInfo.lamports / LAMPORTS_PER_SOL;

    // Check if we need to airdrop
    if (currentBalance >= 5) {
      return;
    }

    const targetBalance = 5; // 5 SOL
    const currentBalanceSol = currentBalance;
    const airdropAmount = targetBalance - currentBalanceSol;
    

    // Create a temporary keypair for the airdrop
    const tempKeypair = Keypair.generate();

    // Airdrop to temporary address first
    const airdropSignature = await connection.requestAirdrop(
      tempKeypair.publicKey,
      (airdropAmount + 0.01) * LAMPORTS_PER_SOL // Add extra for transaction fees
    );

    
    // Wait for confirmation
    await connection.confirmTransaction(airdropSignature, 'confirmed');

    // Check temporary balance
    const tempBalance = await connection.getBalance(tempKeypair.publicKey);

    // Transfer to program
    const transferTransaction = new Transaction().add(
      SystemProgram.transfer({
        fromPubkey: tempKeypair.publicKey,
        toPubkey: programId,
        lamports: airdropAmount * LAMPORTS_PER_SOL
      })
    );

    const transferSignature = await connection.sendTransaction(
      transferTransaction,
      [tempKeypair]
    );

    
    // Wait for confirmation
    await connection.confirmTransaction(transferSignature, 'confirmed');

    // Verify final balance
    const finalProgramInfo = await connection.getAccountInfo(programId);
    const finalBalance = finalProgramInfo.lamports / LAMPORTS_PER_SOL;
    
    
    if (finalBalance >= targetBalance) {
    } else {
    }



  } catch (error) {
    console.error('❌ Airdrop failed:', error.message);
  }
}

// Run the 5 SOL airdrop
airdrop5Sol().catch(console.error); 