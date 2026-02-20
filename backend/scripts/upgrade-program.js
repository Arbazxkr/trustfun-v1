import { getConnection, TRUSTFUN_PROGRAM_ID } from '../config/blockchain.js';
import { Keypair, PublicKey, Transaction, SystemProgram } from '@solana/web3.js';
import { readFileSync } from 'fs';
import { join } from 'path';

async function upgradeProgram() {
  
  try {
    const connection = getConnection();
    
    // Program details
    const programId = new PublicKey(TRUSTFUN_PROGRAM_ID);
    const programKeypairPath = join(process.cwd(), '..', 'target', 'deploy', 'trustfun-keypair.json');
    const programBinaryPath = join(process.cwd(), '..', 'target', 'deploy', 'trustfun.so');
    
    
    // Read the program keypair
    const programKeypairData = JSON.parse(readFileSync(programKeypairPath, 'utf8'));
    const programKeypair = Keypair.fromSecretKey(new Uint8Array(programKeypairData));
    
    
    // Check if program exists on devnet
    const programInfo = await connection.getAccountInfo(programId);
    
    if (!programInfo) {
      return;
    }
    
    
    // Check if we have the upgrade authority
    
    // For now, we'll assume the program can be upgraded
    // In a real scenario, you'd need the upgrade authority keypair
    
    // Calculate upgrade cost
    const programSize = 371640; // 363KB in bytes
    const rentExemption = await connection.getMinimumBalanceForRentExemption(programSize);
    
    
    
    
  } catch (error) {
    console.error('❌ Failed to prepare upgrade:', error.message);
  }
}

upgradeProgram().catch(console.error); 