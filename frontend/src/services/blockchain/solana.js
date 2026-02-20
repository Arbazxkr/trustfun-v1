import { Connection, PublicKey, LAMPORTS_PER_SOL } from '@solana/web3.js';
import { getAssociatedTokenAddress, getAccount, getMint } from '@solana/spl-token';

const HELIUS_RPC = process.env.NEXT_PUBLIC_SOLANA_RPC_URL || 'https://api.devnet.solana.com';
const TRITON_RPC = 'https://rpc.triton.one/solana';
const SOLANA_RPC = HELIUS_RPC; // Use Helius as default

// Trustfun Program ID
export const Trustfun_PROGRAM_ID = "3vT5aNbEiHHdV31hFFxfSmeAAzUtrWkiiFw3r5rQf9RH";

// Wallet detection and debugging
export function detectWallets() {
  const wallets = {
    phantom: {
      available: !!(window.phantom && window.phantom.solana),
      legacy: !!(window.solana && window.solana.isPhantom),
      generic: !!window.solana
    },
    userAgent: navigator.userAgent,
    timestamp: new Date().toISOString()
  };

  // Wallet detection debug info
  return wallets;
}

function getSolanaConnection() {
  let triedFallback = false;
  let conn = new Connection(HELIUS_RPC);
  conn._fallback = async function () {
    if (!triedFallback) {
      triedFallback = true;
      return new Connection(TRITON_RPC);
    }
    throw new Error('Both Helius and Triton RPCs failed');
  };
  return conn;
}

export async function connectSolanaWallet() {
  try {
    // Check for Phantom wallet
    if (window.phantom && window.phantom.solana) {
      console.log('✅ Phantom wallet detected');
      await window.phantom.solana.connect();
      return window.phantom.solana;
    }

    // Check for legacy window.solana
    if (window.solana && window.solana.isPhantom) {
      console.log('✅ Legacy Phantom wallet detected');
      await window.solana.connect();
      return window.solana;
    }

    // Check for other Solana wallets
    if (window.solana) {
      console.log('✅ Generic Solana wallet detected');
      await window.solana.connect();
      return window.solana;
    }

    throw new Error('No Solana wallet found. Please install Phantom or another Solana wallet.');
  } catch (error) {
    console.warn('Wallet connection failed:', error.message);
    throw error;
  }
}

export async function getSolBalance(address) {
  try {
    let conn = getSolanaConnection();
    const pubkey = new PublicKey(address);

    let balLamports;
    try {
      balLamports = await conn.getBalance(pubkey);
    } catch (e) {
      console.error('❌ [FRONTEND] Helius RPC failed, trying Triton...', e);
      conn = new Connection(TRITON_RPC);
      balLamports = await conn.getBalance(pubkey);
    }
    const balSol = balLamports / LAMPORTS_PER_SOL;

    // Check for potential decimal issues
    if (balLamports > 0 && balSol === 0) {
      console.error(`⚠️ [FRONTEND] WARNING: Raw balance > 0 but converted SOL = 0! Raw: ${balLamports}, Converted: ${balSol}`);
    }

    return balSol;
  } catch (e) {
    console.error('❌ [FRONTEND] Error fetching SOL balance for', address, e);
    return 0;
  }
}

export async function getTokenSupply(mintAddress) {
  try {
    if (!mintAddress) {
      console.warn('⚠️ getTokenSupply: Missing mint address');
      return 0;
    }

    const conn = new Connection(SOLANA_RPC);
    const mintPubkey = new PublicKey(mintAddress);
    const mintInfo = await getMint(conn, mintPubkey);
    return Number(mintInfo.supply) / Math.pow(10, mintInfo.decimals);
  } catch (error) {
    console.error('❌ Error in getTokenSupply:', error);
    return 0;
  }
}

export async function getTokenBalance(walletAddress, mintAddress) {
  try {
    if (!walletAddress || !mintAddress) {
      console.warn('⚠️ getTokenBalance: Missing wallet or mint address');
      return 0;
    }

    const conn = new Connection(SOLANA_RPC);
    const walletPubkey = new PublicKey(walletAddress);
    const mintPubkey = new PublicKey(mintAddress);
    const ata = await getAssociatedTokenAddress(mintPubkey, walletPubkey);

    try {
      const account = await getAccount(conn, ata);
      const mint = await getMint(conn, mintPubkey);
      return Number(account.amount) / Math.pow(10, mint.decimals);
    } catch (e) {
      return 0; // No account means zero balance
    }
  } catch (error) {
    console.error('❌ Error in getTokenBalance:', error);
    return 0;
  }
}

export async function getTokenMetadata(mintAddress) {
  try {
    if (!mintAddress) {
      console.warn('⚠️ getTokenMetadata: Missing mint address');
      return null;
    }

    // For now, fetch on-chain decimals, supply, and return mint address as symbol. For full metadata, Metaplex fetch is needed.
    const conn = new Connection(SOLANA_RPC);
    const mintPubkey = new PublicKey(mintAddress);
    const mintInfo = await getMint(conn, mintPubkey);
    return {
      name: mintAddress,
      symbol: mintAddress.slice(0, 4) + '...',
      decimals: mintInfo.decimals,
      supply: Number(mintInfo.supply) / Math.pow(10, mintInfo.decimals),
      icon: null, // Placeholder, Metaplex fetch needed for real icon
    };
  } catch (error) {
    console.error('❌ Error in getTokenMetadata:', error);
    return null;
  }
}

export async function sendSolTx(to, value) {
  // Mocked: real implementation would use @solana/web3.js
  return { to, value };
}
