import { getConnection, TRUSTFUN_PROGRAM_ID } from '../config/blockchain.js';
import { 
  Keypair, 
  PublicKey, 
  Transaction,
  SystemProgram,
  LAMPORTS_PER_SOL
} from '@solana/web3.js';

async function airdropToProgram() {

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
    if (currentBalance >= 20) {
      return;
    }

    const targetBalance = 20; // 20 SOL
    const currentBalanceSol = currentBalance;
    const airdropAmount = targetBalance - currentBalanceSol;
    

    // Create a temporary keypair for the airdrop
    const tempKeypair = Keypair.generate();

    // Airdrop to temporary address first
    const airdropSignature = await connection.requestAirdrop(
      tempKeypair.publicKey,
      airdropAmount * LAMPORTS_PER_SOL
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

// Run the airdrop
airdropToProgram().catch(console.error); 