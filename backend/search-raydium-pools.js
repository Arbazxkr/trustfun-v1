import { Connection, PublicKey } from '@solana/web3.js';
import { getAccount, getMint, TOKEN_PROGRAM_ID } from '@solana/spl-token';
import BN from 'bn.js';

const TOKEN_MINT = '7hZmPPkBDYbFpvzQW54sX3DQHQjEVsVcCFRWsvCdbonk';
const RAYDIUM_CPMM_PROGRAM_ID = 'DRaycpLY18LhpbydsBWbVJtxpNv9oXPgjRSfpF2bWpYb';
const RAYDIUM_AMMV4_PROGRAM_ID = '9WzDXwBbmkg8ZTbNMqUxvQRAyrZzDsGYdLVL9zYtAWWM';

async function searchRaydiumPools() {

  try {
    const connection = new Connection(
      process.env.SOLANA_RPC_URL || 'https://api.mainnet-beta.solana.com',
      'confirmed'
    );

    const tokenMint = new PublicKey(TOKEN_MINT);

    // 1. Check if token mint exists
    
    const mintInfo = await getMint(connection, tokenMint);

    // 2. Search for token accounts (vaults) that might be part of pools
    
    const tokenAccounts = await connection.getTokenAccountsByMint(tokenMint);

    // 3. Search for Raydium pools by checking program accounts
    
    await searchCPMMPools(connection, tokenMint);
    await searchAMMV4Pools(connection, tokenMint);

    // 4. Check for liquidity locks by analyzing LP token distribution
    await analyzeLiquidityLocks(connection, tokenMint);

  } catch (error) {
    console.error('❌ Error:', error);
  }
}

async function searchCPMMPools(connection, tokenMint) {
  try {
    
    // Get all program accounts for Raydium CPMM
    const programId = new PublicKey(RAYDIUM_CPMM_PROGRAM_ID);
    const accounts = await connection.getProgramAccounts(programId, {
      filters: [
        {
          dataSize: 2000, // CPMM pools are typically around 2000 bytes
        }
      ]
    });


    let poolsFound = 0;
    for (const account of accounts) {
      try {
        const accountInfo = account.account;
        const data = accountInfo.data;
        
        if (data.length < 200) continue; // Skip small accounts
        
        // Check if this pool contains our token mint
        const baseMint = new PublicKey(data.slice(8, 40)).toBase58();
        const quoteMint = new PublicKey(data.slice(40, 72)).toBase58();
        
        if (baseMint === TOKEN_MINT || quoteMint === TOKEN_MINT) {
          poolsFound++;
          await analyzeCPMMPool(connection, account.pubkey, data, baseMint === TOKEN_MINT);
        }
      } catch (error) {
        // Skip accounts that can't be parsed
        continue;
      }
    }

    if (poolsFound === 0) {
    }

  } catch (error) {
    console.error('❌ Error searching CPMM pools:', error);
  }
}

async function searchAMMV4Pools(connection, tokenMint) {
  try {
    
    // Get all program accounts for Raydium AMM V4
    const programId = new PublicKey(RAYDIUM_AMMV4_PROGRAM_ID);
    const accounts = await connection.getProgramAccounts(programId, {
      filters: [
        {
          dataSize: 752, // AMM V4 pools are typically 752 bytes
        }
      ]
    });


    let poolsFound = 0;
    for (const account of accounts) {
      try {
        const accountInfo = account.account;
        const data = accountInfo.data;
        
        if (data.length < 200) continue; // Skip small accounts
        
        // Check if this pool contains our token mint
        const baseMint = new PublicKey(data.slice(8, 40)).toBase58();
        const quoteMint = new PublicKey(data.slice(40, 72)).toBase58();
        
        if (baseMint === TOKEN_MINT || quoteMint === TOKEN_MINT) {
          poolsFound++;
          await analyzeAMMV4Pool(connection, account.pubkey, data, baseMint === TOKEN_MINT);
        }
      } catch (error) {
        // Skip accounts that can't be parsed
        continue;
      }
    }

    if (poolsFound === 0) {
    }

  } catch (error) {
    console.error('❌ Error searching AMM V4 pools:', error);
  }
}

async function analyzeCPMMPool(connection, poolAddress, data, isBaseToken) {
  try {
    
    // Parse pool data
    const baseMint = new PublicKey(data.slice(8, 40)).toBase58();
    const quoteMint = new PublicKey(data.slice(40, 72)).toBase58();
    const baseVault = new PublicKey(data.slice(72, 104)).toBase58();
    const quoteVault = new PublicKey(data.slice(104, 136)).toBase58();
    
    const baseReserve = new BN(data.slice(136, 152), 'le');
    const quoteReserve = new BN(data.slice(152, 168), 'le');
    
    const lpMint = new PublicKey(data.slice(168, 200)).toBase58();
    const owner = new PublicKey(data.slice(392, 424)).toBase58();
    
    const feeRate = data.readUInt16LE(424);
    const protocolFeeRate = data.readUInt16LE(426);
    
    const feeKeyBytes = data.slice(428, 460);
    const isFeeKeySet = !feeKeyBytes.every(byte => byte === 0);
    const feeKey = isFeeKeySet ? new PublicKey(feeKeyBytes).toBase58() : 'NOT SET';
    
    const baseDecimals = data[460];
    const quoteDecimals = data[461];
    const lpDecimals = data[462];


    // Check vault balances
    try {
      const baseVaultAccount = await getAccount(connection, new PublicKey(baseVault));
      const quoteVaultAccount = await getAccount(connection, new PublicKey(quoteVault));
      
    } catch (error) {
    }

    // Analyze liquidity locks
    await analyzePoolLiquidityLocks(connection, lpMint);

  } catch (error) {
    console.error('❌ Error analyzing CPMM pool:', error);
  }
}

async function analyzeAMMV4Pool(connection, poolAddress, data, isBaseToken) {
}

async function analyzePoolLiquidityLocks(connection, lpMint) {
  try {
    
    const mintInfo = await getMint(connection, lpMint);
    const tokenAccounts = await connection.getTokenAccountsByMint(lpMint);
    
    
    if (tokenAccounts.value.length > 0) {
      const accounts = tokenAccounts.value.map(account => ({
        address: account.pubkey.toBase58(),
        amount: account.account.data.parsed.info.tokenAmount.amount
      }));
      
      accounts.sort((a, b) => parseInt(b.amount) - parseInt(a.amount));
      
      accounts.slice(0, 5).forEach((account, index) => {
        const percentage = (parseInt(account.amount) / parseInt(mintInfo.supply.toString())) * 100;
      });
      
      const topHolderPercentage = (parseInt(accounts[0].amount) / parseInt(mintInfo.supply.toString())) * 100;
      
      if (topHolderPercentage > 50) {
      } else if (topHolderPercentage > 25) {
      } else {
      }
    }

  } catch (error) {
    console.error('❌ Error analyzing LP locks:', error);
  }
}

async function analyzeLiquidityLocks(connection, tokenMint) {
  // This function would analyze overall liquidity distribution
  // For now, we'll focus on pool-specific analysis
}

function formatTokenAmount(amount, decimals) {
  const divisor = new BN(10).pow(new BN(decimals));
  const quotient = amount.div(divisor);
  const remainder = amount.mod(divisor);
  
  if (remainder.isZero()) {
    return quotient.toString();
  } else {
    const remainderStr = remainder.toString().padStart(decimals, '0');
    return `${quotient.toString()}.${remainderStr}`;
  }
}

// Run the search
searchRaydiumPools().catch(console.error);
