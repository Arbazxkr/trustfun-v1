import { getConnection, TRUSTFUN_PROGRAM_ID } from '../config/blockchain.js';
import { 
  Keypair, 
  PublicKey, 
  LAMPORTS_PER_SOL
} from '@solana/web3.js';

async function airdropToProgramDirect() {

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
    

    // Try direct airdrop to program
    
    try {
      const airdropSignature = await connection.requestAirdrop(
        programId,
        airdropAmount * LAMPORTS_PER_SOL
      );

      
      // Wait for confirmation
      await connection.confirmTransaction(airdropSignature, 'confirmed');

      // Verify final balance
      const finalProgramInfo = await connection.getAccountInfo(programId);
      const finalBalance = finalProgramInfo.lamports / LAMPORTS_PER_SOL;
      
      
      if (finalBalance >= targetBalance) {
      } else {
      }

    } catch (directError) {
      
      // Alternative: Use a funded keypair
      
      // Create a new keypair and airdrop to it
      const fundedKeypair = Keypair.generate();
      
      // Airdrop to the funded keypair
      const fundedAirdropSignature = await connection.requestAirdrop(
        fundedKeypair.publicKey,
        (airdropAmount + 0.01) * LAMPORTS_PER_SOL // Add extra for transaction fees
      );
      
      await connection.confirmTransaction(fundedAirdropSignature, 'confirmed');
      
      // Check funded balance
      const fundedBalance = await connection.getBalance(fundedKeypair.publicKey);
      
      // Transfer to program using the funded keypair
      
      const { Transaction, SystemProgram } = await import('@solana/web3.js');
      
      const transferTransaction = new Transaction().add(
        SystemProgram.transfer({
          fromPubkey: fundedKeypair.publicKey,
          toPubkey: programId,
          lamports: airdropAmount * LAMPORTS_PER_SOL
        })
      );

      const transferSignature = await connection.sendTransaction(
        transferTransaction,
        [fundedKeypair]
      );

      await connection.confirmTransaction(transferSignature, 'confirmed');

      // Verify final balance
      const finalProgramInfo = await connection.getAccountInfo(programId);
      const finalBalance = finalProgramInfo.lamports / LAMPORTS_PER_SOL;
      
      
      if (finalBalance >= targetBalance) {
      } else {
      }
    }



  } catch (error) {
    console.error('❌ Airdrop failed:', error.message);
  }
}

// Run the direct airdrop
airdropToProgramDirect().catch(console.error); 