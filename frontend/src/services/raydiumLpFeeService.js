/**
 * Raydium LP Fee Service
 * 
 * Handles fetching and claiming LP fees from locked CPMM positions (post-graduation)
 * 
 * Flow:
 * 1. Token graduates → Liquidity migrates to CPMM pool
 * 2. Creator receives locked LP NFT position
 * 3. Trading fees accumulate in the LP position
 * 4. Creator claims fees using harvestLockLp()
 */

import { PublicKey, Connection } from '@solana/web3.js';
import { Raydium, TxVersion, getCpLockPda } from '@raydium-io/raydium-sdk-v2';
import BN from 'bn.js';
import Decimal from 'decimal.js';

// Use Raydium's Helius proxy for mainnet
const HELIUS_RPC_URL = 'https://mainnet.helius-rpc.com/?api-key=27c7be83-a1d6-4853-aea0-84780643f593';
const RAYDIUM_CLUSTER = 'mainnet'; // Mainnet

// Constants
const LOCK_CPMM_PROGRAM = new PublicKey('CPMDWBwJDtYax9qW7AyRuVC19Cc4L4Vcy3n2n7HHBPz');
const RAYDIUM_CPMM_LOCK_API = 'https://api-v3.raydium.io/cpmm/lock';

/**
 * Initialize Raydium SDK
 */
async function initializeRaydium(walletAddress) {
  try {
    const owner = new PublicKey(walletAddress);

    const raydium = await Raydium.load({
      owner,
      connection: new Connection(HELIUS_RPC_URL, 'confirmed'),
      cluster: RAYDIUM_CLUSTER, // devnet
      disableFeatureCheck: true,
      disableLoadToken: false,
    });

    return raydium;
  } catch (error) {
    console.error('Error initializing Raydium SDK:', error);
    throw error;
  }
}

/**
 * Fetch all locked LP NFTs for a wallet
 * 
 * @param {string} walletAddress - User's wallet address
 * @returns {Array} List of NFT mints that are locked LP positions
 */
async function fetchLockedLpNfts(walletAddress) {
  try {
    const raydium = await initializeRaydium(walletAddress);
    const ownerPubKey = new PublicKey(walletAddress);

    // Fetch all token accounts
    const { tokenAccounts } = await raydium.account.fetchWalletTokenAccounts();

    // Filter for NFTs (balance = 1) that aren't regular tokens
    const nftAccounts = tokenAccounts.filter(
      (acc) => acc.amount.eq(new BN(1))
    );



    // For each NFT, check if it's a locked LP position
    const lockedLpNfts = [];
    for (const nftAccount of nftAccounts) {
      try {
        // Derive the lock PDA for this NFT
        const lockPda = getCpLockPda(LOCK_CPMM_PROGRAM, nftAccount.mint).publicKey;

        // Check if this lock account exists
        const lockAccountInfo = await raydium.connection.getAccountInfo(lockPda);

        if (lockAccountInfo) {
          lockedLpNfts.push({
            nftMint: nftAccount.mint.toBase58(),
            lockPda: lockPda.toBase58(),
          });
        }
      } catch (error) {
        // Not a locked LP NFT, skip
        console.debug(`NFT ${nftAccount.mint.toBase58()} is not a locked LP position`);
      }
    }


    return lockedLpNfts;
  } catch (error) {
    console.error('Error fetching locked LP NFTs:', error);
    throw error;
  }
}

/**
 * Fetch pending LP fees for all locked positions
 * 
 * @param {string} walletAddress - User's wallet address
 * @param {Array} launchedTokens - List of tokens launched by the creator
 * @returns {Object} { totalPendingFees, positions: [...] }
 */
async function fetchPendingLpFees(walletAddress, launchedTokens = []) {
  try {


    // Step 1: Find all locked LP NFTs
    const lockedNfts = await fetchLockedLpNfts(walletAddress);

    if (lockedNfts.length === 0) {

      return {
        totalPendingFees: 0,
        totalPendingUsd: 0,
        positions: [],
      };
    }

    // Step 2: Fetch position data from Raydium API for each NFT
    const positions = [];
    let totalPendingFees = 0;
    let totalPendingUsd = 0;

    for (const nft of lockedNfts) {
      try {
        // Call Raydium API to get position details with unclaimed fees
        const response = await fetch(`${RAYDIUM_CPMM_LOCK_API}?id=${nft.lockPda}`);

        if (!response.ok) {
          console.warn(`Failed to fetch position data for ${nft.lockPda}`);
          continue;
        }

        const positionData = await response.json();

        // Extract unclaimed fees
        const unclaimedFee = positionData.positionInfo?.unclaimedFee;

        if (unclaimedFee && unclaimedFee.usdValue > 0) {
          positions.push({
            nftMint: nft.nftMint,
            lockPda: nft.lockPda,
            poolInfo: positionData.poolInfo,
            unclaimedFee: {
              lp: unclaimedFee.lp || 0,
              amountA: unclaimedFee.amountA || 0,
              amountB: unclaimedFee.amountB || 0,
              usdValue: unclaimedFee.usdValue || 0,
            },
            positionValue: positionData.positionInfo?.usdValue || 0,
            tvlPercentage: positionData.positionInfo?.tvlPercentage || 0,
          });

          totalPendingFees += unclaimedFee.lp || 0;
          totalPendingUsd += unclaimedFee.usdValue || 0;
        }
      } catch (error) {
        console.warn(`Error fetching position data for NFT ${nft.nftMint}:`, error);
      }
    }

    console.log(`✅ Found ${positions.length} positions with pending fees`);


    return {
      totalPendingFees,
      totalPendingUsd,
      positions,
    };
  } catch (error) {
    console.error('Error fetching pending LP fees:', error);
    throw error;
  }
}

/**
 * Claim LP fees from a single locked position
 * 
 * @param {string} walletAddress - User's wallet address
 * @param {Object} walletAdapter - Solana wallet adapter
 * @param {Object} position - Position data with poolInfo, nftMint, unclaimedFee
 * @returns {Object} { success, txId, error }
 */
async function claimLpFees(walletAddress, walletAdapter, position) {
  try {
    console.log('🔄 Claiming LP fees for position:', position.nftMint);

    const raydium = await initializeRaydium(walletAddress);

    // Calculate LP fee amount in lamports
    const lpFeeAmount = new BN(
      new Decimal(position.unclaimedFee.lp)
        .mul(10 ** position.poolInfo.lpMint.decimals)
        .toFixed(0)
    );

    console.log(`Claiming ${position.unclaimedFee.lp} LP tokens (${lpFeeAmount.toString()} lamports)`);

    // Call Raydium SDK to harvest locked LP fees
    const { execute } = await raydium.cpmm.harvestLockLp({
      poolInfo: position.poolInfo,
      nftMint: new PublicKey(position.nftMint),
      lpFeeAmount,
      txVersion: TxVersion.V0,
    });

    // Execute transaction
    const { txId } = await execute({ sendAndConfirm: true });

    console.log('✅ LP fees claimed successfully! TxID:', txId);

    return {
      success: true,
      txId,
      position: position.nftMint,
    };
  } catch (error) {
    console.error('Error claiming LP fees:', error);
    return {
      success: false,
      error: error.message,
      position: position.nftMint,
    };
  }
}

/**
 * Claim all LP fees from all locked positions
 * 
 * @param {string} walletAddress - User's wallet address
 * @param {Object} walletAdapter - Solana wallet adapter
 * @param {Array} positions - List of positions with pending fees
 * @returns {Object} { success, claimedCount, failedCount, results }
 */
async function claimAllLpFees(walletAddress, walletAdapter, positions) {
  try {
    console.log(`🔄 Claiming LP fees from ${positions.length} positions`);

    const results = [];
    let claimedCount = 0;
    let failedCount = 0;

    for (const position of positions) {
      const result = await claimLpFees(walletAddress, walletAdapter, position);
      results.push(result);

      if (result.success) {
        claimedCount++;
      } else {
        failedCount++;
      }
    }

    console.log(`✅ Claimed fees from ${claimedCount} positions`);
    if (failedCount > 0) {
      console.warn(`⚠️ Failed to claim fees from ${failedCount} positions`);
    }

    return {
      success: claimedCount > 0,
      claimedCount,
      failedCount,
      results,
    };
  } catch (error) {
    console.error('Error claiming all LP fees:', error);
    return {
      success: false,
      claimedCount: 0,
      failedCount: positions.length,
      error: error.message,
    };
  }
}

/**
 * Get total pending LP fees (convenience function)
 * 
 * @param {string} walletAddress - User's wallet address
 * @param {Array} launchedTokens - List of tokens launched by the creator
 * @returns {number} Total pending LP fees in USD
 */
async function getTotalPendingLpFees(walletAddress, launchedTokens = []) {
  try {
    const { totalPendingUsd } = await fetchPendingLpFees(walletAddress, launchedTokens);
    return totalPendingUsd;
  } catch (error) {
    console.error('Error getting total pending LP fees:', error);
    return 0;
  }
}

export default {
  fetchLockedLpNfts,
  fetchPendingLpFees,
  claimLpFees,
  claimAllLpFees,
  getTotalPendingLpFees,
};

