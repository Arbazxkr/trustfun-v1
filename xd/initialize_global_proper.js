const { Connection, PublicKey, Keypair, Transaction, SystemProgram, TransactionInstruction } = require('@solana/web3.js');
const { TOKEN_PROGRAM_ID, ASSOCIATED_TOKEN_PROGRAM_ID } = require('@solana/spl-token');
const fs = require('fs');
const path = require('path');

async function initializeGlobalState() {
  console.log('🚀 Initializing Trustfun Global State...');

  // Configuration
  const CLUSTER_URL = 'https://api.devnet.solana.com';
  const PROGRAM_ID = new PublicKey('2vxgwXFWX623e4TimDmpiNm87BYZs5deQEhRzoZPHVrc');

  // Load upgrade authority wallet
  const walletPath = path.join(__dirname, 'upgrade-authority-keypair.json');
  const walletKeypair = Keypair.fromSecretKey(
    Buffer.from(JSON.parse(fs.readFileSync(walletPath, 'utf-8')))
  );

  console.log('👤 Using wallet:', walletKeypair.publicKey.toString());

  // Setup connection
  const connection = new Connection(CLUSTER_URL, 'confirmed');

  // Platform configuration
  const platformTreasury = new PublicKey('CdosFyxXhmYFKuDWMARf7teSXvAUa7PtcEvQCbBw4Gri');
  const platformWallet = walletKeypair.publicKey; // Use the upgrade authority as platform wallet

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

    // Create the initialize instruction data
    // Discriminator for initialize_global_state (first 8 bytes of sha256 hash)
    const discriminator = Buffer.from([95, 225, 117, 5, 194, 217, 237, 47]); // initialize_global_state

    // Serialize the instruction data
    const platformTreasuryBytes = platformTreasury.toBytes();
    const platformWalletBytes = platformWallet.toBytes();

    const instructionData = Buffer.concat([
      discriminator,
      platformTreasuryBytes,
      platformWalletBytes
    ]);

    // Create the instruction
    const instruction = new TransactionInstruction({
      programId: PROGRAM_ID,
      keys: [
        {
          pubkey: globalPda,
          isSigner: false,
          isWritable: true,
        },
        {
          pubkey: walletKeypair.publicKey,
          isSigner: true,
          isWritable: true,
        },
        {
          pubkey: SystemProgram.programId,
          isSigner: false,
          isWritable: false,
        },
      ],
      data: instructionData,
    });

    // Create and sign transaction
    const transaction = new Transaction().add(instruction);
    transaction.recentBlockhash = (await connection.getLatestBlockhash()).blockhash;
    transaction.feePayer = walletKeypair.publicKey;

    transaction.sign(walletKeypair);

    // Send transaction
    console.log('📤 Sending transaction...');
    const signature = await connection.sendRawTransaction(transaction.serialize());
    console.log('🔗 Transaction signature:', signature);

    // Confirm transaction
    console.log('⏳ Confirming transaction...');
    await connection.confirmTransaction(signature, 'confirmed');

    console.log('✅ Global state initialized successfully!');
    console.log('🎯 Program is now ready for token creation!');

  } catch (error) {
    console.error('❌ Error initializing global state:', error);
    throw error;
  }
}

// Run the initialization
initializeGlobalState().catch(console.error);
