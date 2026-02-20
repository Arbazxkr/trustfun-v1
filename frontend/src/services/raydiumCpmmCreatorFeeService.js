/**
 * Raydium CPMM Creator Fee Service
 * 
 * Handles fetching and claiming creator fees from CPMM pools (post-graduation)
 * This is the 0.25% creator fee from pool trading (separate from LP fees)
 * 
 * Flow:
 * 1. Token graduates → Liquidity migrates to CPMM pool
 * 2. Users trade in the CPMM pool
 * 3. 0.25% creator fee accumulates in creator vault
 * 4. Creator claims fees using collectMultiCreatorFees()
 */

import { PublicKey, Connection } from '@solana/web3.js';
import { Raydium, TxVersion, DEVNET_PROGRAM_ID, CREATE_CPMM_POOL_PROGRAM } from '@raydium-io/raydium-sdk-v2';
import { AccountLayout } from '@solana/spl-token';
import BN from 'bn.js';

// Use the same Helius devnet RPC as other services
const HELIUS_RPC_URL = 'https://mainnet.helius-rpc.com/?api-key=27c7be83-a1d6-4853-aea0-84780643f593';
const RAYDIUM_CLUSTER = 'mainnet'; // Using mainnet

// CPMM Program ID
// Use mainnet CPMM pool program (imported directly from SDK)

/**
 * Initialize Raydium SDK
 */
async function initializeRaydium(walletAddress, wallet = null) {
  try {
    const owner = new PublicKey(walletAddress);

    const raydium = await Raydium.load({
      owner,
      connection: new Connection(HELIUS_RPC_URL, 'confirmed'),
      cluster: RAYDIUM_CLUSTER, // devnet
      disableFeatureCheck: true,
      disableLoadToken: false,
      ...(wallet && { signAllTransactions: wallet.signAllTransactions }),
    });

    return raydium;
  } catch (error) {
    console.error('Error initializing Raydium SDK:', error);
    throw error;
  }
}

/**
 * Fetch pending CPMM creator fees for graduated tokens
 * @param {string} walletAddress - The wallet public key as string
 * @param {Array} launchedTokens - Array of launched token objects
 * @returns {Promise<Object>} Pending fees data
 */
export const fetchPendingCpmmCreatorFees = async (walletAddress, launchedTokens) => {
  try {
    if (!walletAddress || !launchedTokens || launchedTokens.length === 0) {
      return {
        totalPendingSol: 0,
        totalPendingUsd: 0,
        pools: []
      };
    }

    // Filter for graduated tokens only
    const graduatedTokens = launchedTokens.filter(token => token.graduated === true);

    if (graduatedTokens.length === 0) {

      return {
        totalPendingSol: 0,
        totalPendingUsd: 0,
        pools: []
      };
    }



    // Initialize Raydium SDK
    const raydium = await initializeRaydium(walletAddress);
    const connection = new Connection(HELIUS_RPC_URL, 'confirmed');

    let totalPendingSol = 0;
    let totalPendingUsd1 = 0;
    const poolsWithFees = [];

    // Check each graduated token's CPMM pool (both SOL and USD1)
    for (const token of graduatedTokens) {
      try {
        const tokenMint = new PublicKey(token.tokenAddress);

        // Check both SOL and USD1 pools
        const quoteMints = [
          { address: 'So11111111111111111111111111111111111111112', symbol: 'SOL' }, // SOL
          { address: 'USD1ttGY1N17NEEHLmELoaybftRBUSErhqYiQzvEmuB', symbol: 'USD1' } // USD1
        ];

        for (const quoteMint of quoteMints) {
          try {
            // Get pool info from Raydium API
            const poolsData = await raydium.api.fetchPoolByMints({
              mint1: tokenMint,
              mint2: new PublicKey(quoteMint.address),
            });

            if (!poolsData || !poolsData.data || poolsData.data.length === 0) {
              console.log(`No CPMM pool found for ${token.symbol}/${quoteMint.symbol}`);
              continue;
            }

            // Find CPMM pool (type: 'CPMM')
            const cpmmPool = poolsData.data.find(pool => pool.type === 'CPMM');

            if (!cpmmPool) {
              console.log(`No CPMM pool found for ${token.symbol}/${quoteMint.symbol}`);
              continue;
            }

            // Get creator fee vault PDA
            const [creatorFeeVault] = PublicKey.findProgramAddressSync(
              [
                Buffer.from('creator_fee'),
                new PublicKey(cpmmPool.id).toBuffer(),
              ],
              CREATE_CPMM_POOL_PROGRAM
            );

            // Check vault balance
            const vaultInfo = await connection.getAccountInfo(creatorFeeVault);

            if (vaultInfo) {
              let pendingAmount = 0;
              let isUsd1 = false;

              if (quoteMint.symbol === 'USD1') {
                // USD1: Decode Token Account Data
                try {
                  const data = AccountLayout.decode(vaultInfo.data);
                  pendingAmount = Number(data.amount) / 1e6; // USD1 has 6 decimals
                  totalPendingUsd1 += pendingAmount;
                  isUsd1 = true;
                } catch (e) {
                  // Not a valid token account or other error
                  console.log(`Failed to decode USD1 vault for ${token.symbol}:`, e);
                }
              } else {
                // SOL: Use lamports (approximate for WSOL vaults)
                pendingAmount = vaultInfo.lamports / 1e9;
                totalPendingSol += pendingAmount;
              }

              if (pendingAmount > 0) {
                poolsWithFees.push({
                  poolId: cpmmPool.id,
                  tokenAddress: token.tokenAddress,
                  tokenSymbol: token.symbol,
                  tokenName: token.name,
                  quoteMint: quoteMint.symbol,
                  pendingAmount: pendingAmount,
                  // Legacy field for backward compatibility
                  pendingSol: isUsd1 ? 0 : pendingAmount,
                  creatorFeeVault: creatorFeeVault.toString(),
                });

                console.log(`💰 ${token.symbol}/${quoteMint.symbol}: ${pendingAmount.toFixed(4)} ${quoteMint.symbol} pending`);
              }
            }
          } catch (quoteError) {
            console.error(`Error checking ${token.symbol}/${quoteMint.symbol} pool:`, quoteError);
            // Continue with next quote mint
          }
        }
      } catch (error) {
        console.error(`Error checking CPMM fees for ${token.symbol}:`, error);
        // Continue with next token
      }
    }

    // Get SOL price for USD conversion
    let solUsdPrice = 0;
    try {
      const priceResponse = await fetch('/api/sol-price');
      if (priceResponse.ok) {
        const priceData = await priceResponse.json();
        solUsdPrice = priceData.price || 0;
      }
    } catch (error) {
      console.error('Error fetching SOL price:', error);
    }

    const totalPendingUsd = (totalPendingSol * solUsdPrice) + totalPendingUsd1;

    console.log(`✅ Total CPMM creator fees: ${totalPendingSol.toFixed(4)} SOL + ${totalPendingUsd1.toFixed(2)} USD1 = $${totalPendingUsd.toFixed(2)}`);

    return {
      totalPendingSol,
      totalPendingUsd1,
      totalPendingUsd,
      pools: poolsWithFees
    };
  } catch (error) {
    console.error('Error fetching CPMM creator fees:', error);
    return {
      totalPendingSol: 0,
      totalPendingUsd1: 0,
      totalPendingUsd: 0,
      pools: []
    };
  }
};

/**
 * Claim all CPMM creator fees
 * @param {string} walletAddress - The wallet public key as string
 * @param {Object} wallet - Wallet adapter instance
 * @param {Array} pools - Array of pool objects with pending fees
 * @returns {Promise<Object>} Transaction result
 */
export const claimAllCpmmCreatorFees = async (walletAddress, wallet, pools) => {
  try {
    if (!walletAddress || !wallet || !pools || pools.length === 0) {
      throw new Error('Missing required parameters for claiming CPMM creator fees');
    }

    console.log(`🔄 Claiming CPMM creator fees from ${pools.length} pools`);

    // Initialize Raydium SDK
    const raydium = await initializeRaydium(walletAddress, wallet);

    // Prepare pool info list
    const poolInfoList = pools.map(pool => ({
      poolId: new PublicKey(pool.poolId),
    }));

    // Claim multiple creator fees using Raydium SDK
    const { transactions, execute } = await raydium.cpmm.collectMultiCreatorFees({
      poolInfoList,
      programId: CREATE_CPMM_POOL_PROGRAM,
      txVersion: TxVersion.V0,
      computeBudgetConfig: {
        units: 600000,
        microLamports: 100000,
      },
    });

    console.log('📝 CPMM creator fee claim transactions prepared:', transactions.length);

    // Execute transactions sequentially
    const sentInfo = await execute({ sequentially: true, sendAndConfirm: true });

    console.log('✅ CPMM creator fees claimed successfully:', sentInfo);

    return {
      success: true,
      transactions: sentInfo,
      message: 'CPMM creator fees claimed successfully'
    };
  } catch (error) {
    console.error('Error claiming CPMM creator fees:', error);
    throw error;
  }
};

/**
 * Get total pending CPMM creator fees in SOL
 * @param {string} walletAddress - The wallet public key as string
 * @param {Array} launchedTokens - Array of launched token objects
 * @returns {Promise<number>} Total pending fees in SOL
 */
export const getTotalPendingCpmmFees = async (walletAddress, launchedTokens) => {
  try {
    const feesData = await fetchPendingCpmmCreatorFees(walletAddress, launchedTokens);
    return feesData.totalPendingSol;
  } catch (error) {
    console.error('Error getting total CPMM creator fees:', error);
    return 0;
  }
};

export default {
  fetchPendingCpmmCreatorFees,
  claimAllCpmmCreatorFees,
  getTotalPendingCpmmFees,
};

