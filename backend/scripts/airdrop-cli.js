import { getConnection, TRUSTFUN_PROGRAM_ID } from '../config/blockchain.js';
import { 
  PublicKey, 
  LAMPORTS_PER_SOL
} from '@solana/web3.js';
import { exec } from 'child_process';
import { promisify } from 'util';

const execAsync = promisify(exec);

async function airdropUsingCLI() {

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
    

    // Use Solana CLI to airdrop
    
    try {
      // First, try to airdrop to the program directly
      const directAirdropCommand = `solana airdrop ${airdropAmount} ${programId.toString()} --url devnet`;
      
      const { stdout: directOutput, stderr: directError } = await execAsync(directAirdropCommand);
      
      if (directError) {
        throw new Error('Direct airdrop failed');
      }
      

    } catch (directError) {
      
      // Alternative: Create a temporary wallet and transfer
      
      try {
        // Generate a new keypair file
        const tempKeypairPath = '/tmp/temp_airdrop_keypair.json';
        const generateCommand = `solana-keygen new --no-bip39-passphrase --outfile ${tempKeypairPath}`;
        
        await execAsync(generateCommand);
        
        // Get the public key
        const pubkeyCommand = `solana-keygen pubkey ${tempKeypairPath}`;
        const { stdout: pubkeyOutput } = await execAsync(pubkeyCommand);
        const tempPubkey = pubkeyOutput.trim();
        
        
        // Airdrop to temporary wallet
        const tempAirdropCommand = `solana airdrop ${airdropAmount + 0.01} ${tempPubkey} --url devnet`;
        
        const { stdout: tempAirdropOutput } = await execAsync(tempAirdropCommand);
        
        // Transfer to program
        const transferCommand = `solana transfer ${programId.toString()} ${airdropAmount} --from ${tempKeypairPath} --url devnet --allow-unfunded-recipient`;
        
        const { stdout: transferOutput } = await execAsync(transferCommand);
        
        // Clean up temporary keypair
        await execAsync(`rm ${tempKeypairPath}`);
        
      } catch (tempError) {
        throw tempError;
      }
    }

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

// Run the CLI airdrop
airdropUsingCLI().catch(console.error); 