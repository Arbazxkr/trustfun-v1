import { Connection, PublicKey, Keypair, SystemProgram, Transaction, TransactionInstruction } from '@solana/web3.js';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function initializeGlobalState() {

  // Configuration
  const CLUSTER_URL = 'https://api.devnet.solana.com';
  const PROGRAM_ID = new PublicKey('2vxgwXFWX623e4TimDmpiNm87BYZs5deQEhRzoZPHVrc');

  // Load wallet from authority keypair
  const walletPath = path.join(__dirname, '../../authority-keypair.json');
  const walletKeypair = Keypair.fromSecretKey(
    Buffer.from(JSON.parse(fs.readFileSync(walletPath, 'utf-8')))
  );


  // Setup connection
  const connection = new Connection(CLUSTER_URL, 'confirmed');
  
  // Platform configuration - use proper addresses from config
  const platformTreasury = new PublicKey('CdosFyxXhmYFKuDWMARf7teSXvAUa7PtcEvQCbBw4Gri'); // Platform treasury for fees
  const platformWallet = new PublicKey('8iG7Ca7ogX2xU6rCtrrEn77RsDEATK6xm1SZ92cviWQi'); // Platform wallet for operations
  
  
  try {
    // Derive global PDA
    const [globalPda] = PublicKey.findProgramAddressSync(
      [Buffer.from('global')],
      PROGRAM_ID
    );
    
    
    // Check if global state account exists
    const accountInfo = await connection.getAccountInfo(globalPda);
    if (accountInfo) {
      return;
    }


    // For now, just ensure the global PDA account exists
    // The program will initialize it when the first token is created

    const verifiedAccount = await connection.getAccountInfo(globalPda);
    if (verifiedAccount) {
    }

    
  } catch (error) {
    console.error('❌ Initialization failed:', error);
    throw error;
  }
}

// Mock Wallet class
class Wallet {
  constructor(keypair) {
    this.keypair = keypair;
  }
  
  get publicKey() {
    return this.keypair.publicKey;
  }
  
  async signTransaction(tx) {
    tx.sign(this.keypair);
    return tx;
  }
  
  async signAllTransactions(txs) {
    txs.forEach(tx => tx.sign(this.keypair));
    return txs;
  }
}

// Run initialization if called directly
if (import.meta.url === `file://${process.argv[1]}`) {
  initializeGlobalState()
    .then(() => {
      process.exit(0);
    })
    .catch((error) => {
      console.error('Initialization failed:', error);
      process.exit(1);
    });
}

export { initializeGlobalState };
