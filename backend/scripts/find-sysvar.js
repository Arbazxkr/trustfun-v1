import { PublicKey } from '@solana/web3.js';

function findSysvarAddresses() {
  
  try {
    // System Program
    const systemProgram = new PublicKey('11111111111111111111111111111111');
    
    // Try different Sysvar Instructions addresses
    const sysvarAddresses = [
      'SysvarInstructions1111111111111111111111111',
      'SysvarInstructions111111111111111111111111',
      'SysvarInstructions11111111111111111111111',
      'SysvarInstructions1111111111111111111111',
      'SysvarInstructions111111111111111111111',
      'SysvarInstructions11111111111111111111',
      'SysvarInstructions1111111111111111111',
      'SysvarInstructions111111111111111111',
      'SysvarInstructions11111111111111111',
      'SysvarInstructions1111111111111111',
      'SysvarInstructions111111111111111',
      'SysvarInstructions11111111111111',
      'SysvarInstructions1111111111111',
      'SysvarInstructions111111111111',
      'SysvarInstructions11111111111',
      'SysvarInstructions1111111111',
      'SysvarInstructions111111111',
      'SysvarInstructions11111111',
      'SysvarInstructions1111111',
      'SysvarInstructions111111',
      'SysvarInstructions11111',
      'SysvarInstructions1111',
      'SysvarInstructions111',
      'SysvarInstructions11',
      'SysvarInstructions1',
      'SysvarInstructions'
    ];
    
    
    for (const address of sysvarAddresses) {
      try {
        const pubkey = new PublicKey(address);
      } catch (error) {
      }
    }
    
  } catch (error) {
    console.error('❌ Failed to find sysvar addresses:', error.message);
  }
}

findSysvarAddresses(); 