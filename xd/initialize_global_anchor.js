const anchor = require('@project-serum/anchor');
const { Connection, PublicKey, Keypair } = require('@solana/web3.js');
const fs = require('fs');
const path = require('path');

async function initializeGlobalState() {
  console.log('🚀 Initializing Trustfun Global State using Anchor...');

  // Configuration
  const CLUSTER_URL = 'https://api.devnet.solana.com';
  const PROGRAM_ID = new PublicKey('2vxgwXFWX623e4TimDmpiNm87BYZs5deQEhRzoZPHVrc');

  // Load upgrade authority wallet
  const walletPath = path.join(__dirname, 'upgrade-authority-keypair.json');
  const walletKeypair = Keypair.fromSecretKey(
    Buffer.from(JSON.parse(fs.readFileSync(walletPath, 'utf-8')))
  );

  console.log('👤 Using wallet:', walletKeypair.publicKey.toString());

  // Setup connection and provider
  const connection = new Connection(CLUSTER_URL, 'confirmed');
  const provider = new anchor.AnchorProvider(connection, new anchor.Wallet(walletKeypair), {
    commitment: 'confirmed',
  });
  anchor.setProvider(provider);

  // Load IDL
  const idlPath = path.join(__dirname, 'frontend/src/idl/Trustfun.json');
  const idl = JSON.parse(fs.readFileSync(idlPath, 'utf-8'));

  // Create program instance
  const program = new anchor.Program(idl, PROGRAM_ID, provider);

  // Platform configuration
  const platformTreasury = new PublicKey('CdosFyxXhmYFKuDWMARf7teSXvAUa7PtcEvQCbBw4Gri');
  const platformWallet = walletKeypair.publicKey;

  console.log('🏦 Platform Treasury:', platformTreasury.toString());
  console.log('💰 Platform Wallet:', platformWallet.toString());

  try {
    // Derive global PDA
    const [globalPda] = PublicKey.findProgramAddressSync(
      [Buffer.from('global')],
      PROGRAM_ID
    );

    console.log('📍 Global PDA:', globalPda.toString());

    // Check if global state account already exists
    const accountInfo = await connection.getAccountInfo(globalPda);
    if (accountInfo) {
      console.log('✅ Global state already initialized!');
      return;
    }

    console.log('🔧 Initializing global state...');

    // Call the initialize_global_state instruction
    const tx = await program.methods
      .initializeGlobalState(platformTreasury, platformWallet)
      .accounts({
        global: globalPda,
        authority: walletKeypair.publicKey,
        systemProgram: anchor.web3.SystemProgram.programId,
      })
      .rpc();

    console.log('✅ Transaction successful!');
    console.log('�� Transaction signature:', tx);

    // Wait for confirmation
    await connection.confirmTransaction(tx, 'confirmed');

    console.log('🎯 Global state initialized successfully!');
    console.log('🚀 Program is now ready for token creation!');

  } catch (error) {
    console.error('❌ Error initializing global state:', error);
    throw error;
  }
}

// Run the initialization
initializeGlobalState().catch(console.error);
