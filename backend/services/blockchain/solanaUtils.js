import { Keypair, PublicKey, Connection, sendAndConfirmTransaction, SystemProgram } from '@solana/web3.js';
// import { TOKEN_PROGRAM_ID } from '@solana/spl-token'; // Removed unused import
import { createMint, getOrCreateAssociatedTokenAccount, mintTo } from '@solana/spl-token';
import metaplexPkg from '@metaplex-foundation/mpl-token-metadata';
const { createCreateMetadataAccountV3Instruction } = metaplexPkg;
import crypto from 'crypto';

// Helper: check if a base58 address ends with 'TRUST'
// function endsWithTrust(address) {
//   return address.endsWith('TRUST');
// } // Removed unused function

/**
 * Generate a vanity Solana keypair whose public key contains the user-specified vanity string
 * @param {string} vanity - The desired vanity string (max 4 chars)
 * @param {string} position - 'start' or 'end'
 * @param {number} timeoutMs - Timeout in milliseconds (default 60000)
 * @returns {Promise<{keypair: Keypair, exact: boolean, attempts: number, closest: string}>}
 */


async function generateVanityMint(vanity = '', position = 'end', timeoutMs = 20000) {
  if (!vanity || vanity.length === 0) {
    vanity = 'FUN';
    position = 'end';
  }
  
  // Support both lowercase and uppercase patterns for the specified vanity
  const patterns = [vanity.toLowerCase(), vanity.toUpperCase()];
  
  // Also search for both FUN and fun patterns regardless of input
  const allPatterns = [...patterns];
  if (!patterns.includes('fun') && !patterns.includes('FUN')) {
    allPatterns.push('fun', 'FUN');
  }
  
  // Ensure a default bestPattern is always defined for logging/returns
  let bestPattern = allPatterns[0];
  
  let attempts = 0;
  let closest = '';
  let closestScore = 0;
  let closestMintKeypair = null;
  let closestBondingCurveAddress = '';
  const start = Date.now();
  
  // Search for exact match for 90 seconds
  const searchTimeout = Math.min(20000, timeoutMs);
  
  while (Date.now() - start < searchTimeout) {
    attempts++;
    
    // Generate a random mint keypair
    const mintKeypair = Keypair.generate();
    const mintAddress = mintKeypair.publicKey;
    
    // Calculate the bonding curve PDA using the same derivation as the smart contract
    // From lib.rs: seeds = [b"bonding_curve", mint.key().as_ref()]
    const [bondingCurvePda] = await PublicKey.findProgramAddress(
      [
        Buffer.from('bonding_curve'),
        mintAddress.toBuffer()
      ],
      new PublicKey('2vxgwXFWX623e4TimDmpiNm87BYZs5deQEhRzoZPHVrc') // TrustFUN program ID
    );
    
    const mintAddressStr = mintAddress.toBase58();
    let match = false;
    let matchedPattern = '';
    
    // Check against all patterns (including FUN and fun)
    for (const pattern of allPatterns) {
      if (position === 'start' && mintAddressStr.startsWith(pattern)) {
        match = true;
        matchedPattern = pattern;
        break;
      }
      if (position === 'end' && mintAddressStr.endsWith(pattern)) {
        match = true;
        matchedPattern = pattern;
        break;
      }
    }
    
    if (match) {
      return {
        mintKeypair,
        bondingCurveAddress: bondingCurvePda.toString(),
        tokenMintAddress: mintAddress.toString(),
        exact: true,
        attempts,
        closest: mintAddressStr,
        usedVanity: matchedPattern
      };
    }
    
    // No closest match tracking needed - we'll use random mint after timeout
    
    if (attempts % 10000 === 0) {
    }
  }
  
  // After 20 seconds timeout, use any random mint
  
  // Generate a random mint keypair
  const randomMintKeypair = Keypair.generate();
  const [randomBondingCurvePda] = await PublicKey.findProgramAddress(
    [
      Buffer.from('bonding_curve'),
      randomMintKeypair.publicKey.toBuffer()
    ],
    new PublicKey('2vxgwXFWX623e4TimDmpiNm87BYZs5deQEhRzoZPHVrc') // TrustFUN program ID
  );
  
  return {
    mintKeypair: randomMintKeypair,
    bondingCurveAddress: randomBondingCurvePda.toString(),
    tokenMintAddress: randomMintKeypair.publicKey.toString(),
    exact: false,
    attempts,
    closest: randomMintKeypair.publicKey.toString(),
    usedVanity: 'random'
  };
}

/**
 * Deploy an SPL token mint on Solana devnet using the provided Keypair.
 * Mints initialSupply tokens to the recipientAddress.
 * @param {Keypair} mintKeypair - The Keypair for the mint (vanity address)
 * @param {string} recipientAddress - The wallet address to receive the initial supply
 * @param {number} initialSupply - The amount to mint (in base units, e.g. 1_000_000_000 for 1 token with 9 decimals)
 * @returns {Promise<{mint: string, tx: string}>}
 */
async function deploySPLTokenOnDevnet(mintKeypair, recipientAddress, initialSupply = 1_000_000_000_000) {
  const connection = new Connection('https://api.devnet.solana.com', 'confirmed');
  // For devnet, airdrop some SOL to the mintKeypair to pay fees
  const airdropSig = await connection.requestAirdrop(mintKeypair.publicKey, 2e9); // 2 SOL
  await connection.confirmTransaction(airdropSig, 'confirmed');

  // Create the mint (9 decimals, mint authority is mintKeypair)
  const mint = await createMint(
    connection,
    mintKeypair, // payer
    mintKeypair.publicKey, // mint authority
    null, // freeze authority
    9, // decimals
    mintKeypair // mintKeypair is the signer
  );

  // Get or create the recipient's associated token account
  const recipient = new PublicKey(recipientAddress);
  const tokenAccount = await getOrCreateAssociatedTokenAccount(
    connection,
    mintKeypair, // payer
    mint,
    recipient
  );

  // Mint initial supply to the recipient
  const mintTx = await mintTo(
    connection,
    mintKeypair, // payer
    mint,
    tokenAccount.address,
    mintKeypair, // authority
    initialSupply
  );

  return { mint: mint.toBase58(), tx: mintTx };
}

const METAPLEX_PROGRAM_ID = new PublicKey('metaqbxxUerdq28cj1RbAWkYQm3ybzjb6a8bt518x1s');

/**
 * Create Metaplex token metadata for a mint.
 * @param {Connection} connection
 * @param {Keypair} payer - payer and update authority
 * @param {string} mint - mint address (string or PublicKey)
 * @param {string} name
 * @param {string} symbol
 * @param {string} image - URI to icon (IPFS, Arweave, or CDN)
 */
async function createTokenMetadata(connection, payer, mint, name, symbol, image) {
  const mintPubkey = typeof mint === 'string' ? new PublicKey(mint) : mint;
  const [metadataPDA] = await PublicKey.findProgramAddress(
    [Buffer.from('metadata'), METAPLEX_PROGRAM_ID.toBuffer(), mintPubkey.toBuffer()],
    METAPLEX_PROGRAM_ID
  );
  const accounts = {
    metadata: metadataPDA,
    mint: mintPubkey,
    mintAuthority: payer.publicKey,
    payer: payer.publicKey,
    updateAuthority: payer.publicKey,
  };
  const data = {
    name: name.slice(0, 32),
    symbol: symbol.slice(0, 10),
    uri: image.slice(0, 200), // Should point to a JSON file with full metadata, but can be direct image for devnet
    sellerFeeBasisPoints: 0,
    creators: null,
    collection: null,
    uses: null,
  };
  const args = {
    data,
    isMutable: true,
    collectionDetails: null,
  };
  const ix = createCreateMetadataAccountV3Instruction(accounts, {
    createMetadataAccountArgsV3: args,
  });
  const tx = await sendAndConfirmTransaction(
    connection,
    {
      feePayer: payer.publicKey,
      recentBlockhash: (await connection.getLatestBlockhash()).blockhash,
      instructions: [ix],
      signatures: [payer],
    },
    [payer]
  );
  return tx;
}

// REMOVED: Custodial Wallet Utilities - no longer needed for direct payments
// export function generateCustodialWallet() { ... }
// export function encryptPrivateKey() { ... }

/**
 * Decrypt a private key using AES-256-GCM
 * @param {string} encrypted - Encrypted data (base64)
 * @param {string} password - Encryption password
 * @returns {string} - Decrypted private key (base64)
 */
export function decryptPrivateKey(encrypted, password) {
  const data = Buffer.from(encrypted, 'base64');
  const iv = data.slice(0, 12);
  const tag = data.slice(12, 28);
  const encryptedText = data.slice(28);
  const key = crypto.scryptSync(password, 'salt', 32);
  const decipher = crypto.createDecipheriv('aes-256-gcm', key, iv);
  decipher.setAuthTag(tag);
  let decrypted = decipher.update(encryptedText, undefined, 'utf8');
  decrypted += decipher.final('utf8');
  return decrypted;
}

/**
 * Send SOL from a sender (treasury) to a recipient address
 * @param {string} senderPrivKeyBase64 - Sender's private key (base64)
 * @param {string} recipientAddress - Recipient's public address (base58)
 * @param {number} amountSol - Amount in SOL
 * @param {string} rpcUrl - Solana RPC URL (optional)
 * @returns {Promise<string>} - Transaction signature
 */
export async function sendSol(senderPrivKeyBase64, recipientAddress, amountSol, rpcUrl) {
  const secretKey = Buffer.from(senderPrivKeyBase64, 'base64');
  const sender = Keypair.fromSecretKey(secretKey);
  const recipient = new PublicKey(recipientAddress);
  const connection = new Connection(rpcUrl || process.env.SOLANA_RPC_URL || 'https://api.devnet.solana.com', 'confirmed');
  const tx = SystemProgram.transfer({
    fromPubkey: sender.publicKey,
    toPubkey: recipient,
    lamports: Math.floor(amountSol * 1e9)
  });
  const { blockhash } = await connection.getLatestBlockhash();
  const transaction = {
    feePayer: sender.publicKey,
    recentBlockhash: blockhash,
    instructions: [tx],
    signatures: []
  };
  const signed = await connection.sendTransaction({ ...transaction }, [sender]);
  await connection.confirmTransaction(signed, 'confirmed');
  return signed;
}

export {
  generateVanityMint,
  deploySPLTokenOnDevnet,
  createTokenMetadata,
};
