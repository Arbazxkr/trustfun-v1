import { Connection, PublicKey } from '@solana/web3.js';
import { Raydium, TxVersion, DEVNET_PROGRAM_ID, LAUNCHPAD_PROGRAM, getPdaCreatorVault, splAccountLayout } from '@raydium-io/raydium-sdk-v2';
import { NATIVE_MINT } from '@solana/spl-token';
import Decimal from 'decimal.js';

/**
 * Raydium-based Creator Fee Service
 * Handles fetching pending creator fees and claiming them using Raydium SDK
 * Based on Raydium's collectAllCreatorFees implementation
 */

// Use the same Helius devnet RPC as holders section for consistency
const HELIUS_RPC_URL = 'https://mainnet.helius-rpc.com/?api-key=27c7be83-a1d6-4853-aea0-84780643f593';
const RAYDIUM_CLUSTER = 'mainnet'; // Using mainnet

/**
 * Initialize Raydium SDK instance
 * @param {string} walletAddress - The wallet public key as string
 * @param {Object} wallet - Wallet adapter instance with signTransaction/signAllTransactions
 * @returns {Promise<Raydium>} Raydium SDK instance
 */
export const initializeRaydium = async (walletAddress, wallet) => {
  try {
    const connection = new Connection(HELIUS_RPC_URL, 'confirmed');
    const owner = new PublicKey(walletAddress);

    const raydium = await Raydium.load({
      owner,
      connection,
      cluster: RAYDIUM_CLUSTER, // mainnet
      disableFeatureCheck: true,
      disableLoadToken: false,
      signAllTransactions: wallet.signAllTransactions?.bind(wallet),
    });

    return raydium;
  } catch (error) {
    console.error('Error initializing Raydium:', error);
    throw error;
  }
};

/**
 * Fetch pending creator fees for all tokens created by the wallet
 * @param {string} walletAddress - The wallet public key as string
 * @param {Array} launchedTokens - Array of launched token objects with mintB info
 * @param {Connection} connection - Optional Solana connection instance
 * @returns {Promise<Object>} Map of token addresses to pending fee amounts
 */
export const fetchPendingCreatorFees = async (walletAddress, launchedTokens, connection = null) => {
  try {
    if (!walletAddress || !launchedTokens || launchedTokens.length === 0) {
      return {};
    }



    const conn = connection || new Connection(HELIUS_RPC_URL, 'confirmed');
    const owner = new PublicKey(walletAddress);
    const programId = LAUNCHPAD_PROGRAM; // Use mainnet launchpad program ID

    // Get unique mintB addresses (quote tokens - SOL and USD1)
    const allMintB = {};

    // Add SOL (WSOL)
    const solMintAddress = NATIVE_MINT.toString();
    allMintB[solMintAddress] = {
      address: solMintAddress,
      decimals: 9,
      symbol: 'SOL',
      programId: 'TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA'
    };

    // Add USD1
    const usd1MintAddress = 'USD1ttGY1N17NEEHLmELoaybftRBUSErhqYiQzvEmuB';
    allMintB[usd1MintAddress] = {
      address: usd1MintAddress,
      decimals: 6, // USD1 has 6 decimals
      symbol: 'USD1',
      programId: 'TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA'
    };

    const allMintBArray = Object.values(allMintB);

    // Get creator vault addresses for each mintB
    const allMintBVault = allMintBArray.map(
      (mint) => getPdaCreatorVault(programId, owner, new PublicKey(mint.address)).publicKey
    );



    // Fetch vault account info
    const vaultRes = await conn.getMultipleAccountsInfo(allMintBVault);


    // Calculate pending fees
    const allPendingFees = new Map();

    vaultRes.forEach((data, idx) => {
      if (!data) {
        return;
      }

      const mint = allMintBArray[idx];


      try {
        const decoded = splAccountLayout.decode(data.data);


        const feeAmount = new Decimal(decoded.amount.toString()).div(10 ** mint.decimals);


        if (allPendingFees.has(mint.address)) {
          allPendingFees.set(mint.address, allPendingFees.get(mint.address).add(feeAmount));
        } else {
          allPendingFees.set(mint.address, feeAmount);
        }
      } catch (error) {
        console.error(`❌ Failed to decode vault data for ${mint.address}:`, error);
        console.error(`Raw data length: ${data.data.length}, expected: ${splAccountLayout.span}`);
      }
    });

    // Convert to plain object
    const pendingFeesObject = {};
    allPendingFees.forEach((amount, mintAddress) => {
      pendingFeesObject[mintAddress] = {
        amount: amount.toNumber(),
        symbol: allMintB[mintAddress]?.symbol || 'Unknown',
        decimals: allMintB[mintAddress]?.decimals || 9
      };
    });



    return pendingFeesObject;
  } catch (error) {
    console.error('Error fetching pending creator fees:', error);
    throw error;
  }
};

/**
 * Claim all creator fees for tokens created by the wallet
 * @param {string} walletAddress - The wallet public key as string
 * @param {Object} wallet - Wallet adapter instance
 * @param {Array} launchedTokens - Array of launched token objects
 * @returns {Promise<Object>} Transaction result
 */
export const claimAllCreatorFees = async (walletAddress, wallet, launchedTokens, currencyType = null) => {
  try {
    if (!walletAddress || !wallet || !launchedTokens || launchedTokens.length === 0) {
      throw new Error('Missing required parameters for claiming creator fees');
    }

    // Initialize Raydium SDK
    const raydium = await initializeRaydium(walletAddress, wallet);

    // Get unique mintB addresses (quote tokens - SOL and USD1)
    const allMintB = {};

    // Add SOL (WSOL) if requested (or if no type specified)
    if (!currencyType || currencyType === 'SOL') {
      const solMintAddress = NATIVE_MINT.toString();
      allMintB[solMintAddress] = {
        address: solMintAddress,
        decimals: 9,
        symbol: 'SOL',
        programId: 'TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA'
      };
    }

    // Add USD1 if requested (or if no type specified)
    if (!currencyType || currencyType === 'USD1') {
      const usd1MintAddress = 'USD1ttGY1N17NEEHLmELoaybftRBUSErhqYiQzvEmuB';
      allMintB[usd1MintAddress] = {
        address: usd1MintAddress,
        decimals: 6, // USD1 has 6 decimals
        symbol: 'USD1',
        programId: 'TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA'
      };
    }

    const allMintBArray = Object.values(allMintB);

    // Claim multiple creator fees using Raydium SDK
    const { transactions, execute } = await raydium.launchpad.claimMultipleCreatorFee({
      programId: LAUNCHPAD_PROGRAM, // Use mainnet launchpad program ID
      mintBList: allMintBArray.map((mint) => ({
        pubKey: new PublicKey(mint.address),
        programId: new PublicKey(mint.programId),
      })),
      txVersion: TxVersion.V0,
      computeBudgetConfig: {
        units: 600000,
        microLamports: 100000,
      },
    });



    // Execute transactions sequentially
    const sentInfo = await execute({ sequentially: true, sendAndConfirm: true });



    return {
      success: true,
      transactions: sentInfo,
      message: 'Creator fees claimed successfully'
    };
  } catch (error) {
    console.error('Error claiming creator fees:', error);
    throw error;
  }
};

/**
 * Claim creator fee for a specific token
 * @param {string} walletAddress - The wallet public key as string
 * @param {Object} wallet - Wallet adapter instance
 * @param {string} mintBAddress - The quote token mint address (usually SOL)
 * @param {string} mintBProgramId - The token program ID
 * @returns {Promise<Object>} Transaction result
 */
export const claimCreatorFee = async (walletAddress, wallet, mintBAddress = NATIVE_MINT.toString(), mintBProgramId = 'TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA') => {
  try {
    if (!walletAddress || !wallet) {
      throw new Error('Missing required parameters for claiming creator fee');
    }

    // Initialize Raydium SDK
    const raydium = await initializeRaydium(walletAddress, wallet);

    // Claim single creator fee
    const { execute, transaction } = await raydium.launchpad.claimCreatorFee({
      programId: LAUNCHPAD_PROGRAM, // Use mainnet launchpad program ID
      mintB: new PublicKey(mintBAddress),
      mintBProgram: new PublicKey(mintBProgramId),
      txVersion: TxVersion.V0,
      computeBudgetConfig: {
        units: 400000,
        microLamports: 100000,
      },
    });



    // Execute transaction
    const sentInfo = await execute({ sendAndConfirm: true });



    return {
      success: true,
      transaction: sentInfo,
      message: 'Creator fee claimed successfully'
    };
  } catch (error) {
    console.error('Error claiming creator fee:', error);
    throw error;
  }
};

/**
 * Get total pending creator fees with proper SOL and USD separation
 * @param {string} walletAddress - The wallet public key as string
 * @param {Array} launchedTokens - Array of launched token objects
 * @param {number} solUsdPrice - Current SOL price in USD (optional)
 * @returns {Promise<Object>} { totalSol, totalUsd, totalUsdValue }
 */
export const getTotalPendingFees = async (walletAddress, launchedTokens, solUsdPrice = 0) => {
  try {
    const pendingFees = await fetchPendingCreatorFees(walletAddress, launchedTokens);

    let totalSol = 0;
    let totalUsd1 = 0;

    Object.entries(pendingFees).forEach(([mintAddress, fee]) => {
      if (fee.symbol === 'SOL') {
        totalSol += fee.amount;
      } else if (fee.symbol === 'USD1') {
        totalUsd1 += fee.amount; // USD1 is already in USD
      }
    });

    // Calculate total USD value: (SOL * price) + USD1
    const totalUsdValue = (totalSol * solUsdPrice) + totalUsd1;

    return {
      totalSol,
      totalUsd1,
      totalUsdValue,
      // Legacy support: return totalSol for backward compatibility
      total: totalSol
    };
  } catch (error) {
    console.error('Error getting total pending fees:', error);
    return {
      totalSol: 0,
      totalUsd1: 0,
      totalUsdValue: 0,
      total: 0
    };
  }
};

export default {
  initializeRaydium,
  fetchPendingCreatorFees,
  claimAllCreatorFees,
  claimCreatorFee,
  getTotalPendingFees
};

