/**
 * Raydium Trading Service
 * Handles buy/sell transactions using Raydium SDK
 * Supports both launchpad trading (pre-graduation) and AMM swap (post-graduation)
 */

import { Raydium, Curve, LaunchpadPool, TxVersion, PlatformConfig, CurveCalculator, FeeOn } from '@raydium-io/raydium-sdk-v2';
import { Connection, PublicKey } from '@solana/web3.js';
import { NATIVE_MINT } from '@solana/spl-token';
import BN from 'bn.js';
import Decimal from 'decimal.js';
import axios from 'axios';

// Raydium program ID for launchpad
const MAINNET_PROGRAM_ID = {
  LAUNCHPAD_PROGRAM: new PublicKey('LanMV9sAd7wArD4vJFi2qDdfnVhFxYSUg6eADduJ3uj') // Official Raydium mainnet launchpad program
};

// Raydium Swap API
const RAYDIUM_SWAP_API = 'https://transaction-v1.raydium.io/compute/swap-base-in';

// Trustfun Platform ID (from create-Trustfun-platform-devnet-final.ts)
const Trustfun_PLATFORM_ID = new PublicKey('B9xPLpz61u7dX4q2ELuZWMb6bkodgv37aHcsfRGoLgo');

// Global cache for poolKeys (used by holder detection)
const poolKeysCache = new Map();

/**
 * Initialize Raydium SDK instance
 * @param {Object} wallet - Wallet adapter with publicKey and signAllTransactions
 * @param {Connection} connection - Solana connection
 * @returns {Promise<Raydium>} Raydium SDK instance
 */
async function initRaydium(wallet, connection) {
  if (!wallet?.publicKey || !wallet?.signAllTransactions) {
    throw new Error('Wallet not connected');
  }

  const raydium = await Raydium.load({
    connection,
    owner: wallet.publicKey,
    signAllTransactions: wallet.signAllTransactions.bind(wallet),
    cluster: 'mainnet' // Using mainnet for production
  });

  return raydium;
}

/**
 * Get token balance for a wallet
 * @param {Connection} connection - Solana connection
 * @param {PublicKey} wallet - Wallet public key
 * @param {PublicKey} mint - Token mint address (use NATIVE_MINT for SOL)
 * @param {number} decimals - Token decimals
 * @returns {Promise<number>} Token balance
 */
async function getTokenBalance(connection, wallet, mint, decimals) {
  try {
    if (mint.equals(NATIVE_MINT)) {
      // Get SOL balance
      const balance = await connection.getBalance(wallet);
      return balance / (10 ** 9);
    } else {
      // Get SPL token balance
      const { getAssociatedTokenAddress, getAccount } = await import('@solana/spl-token');
      const ata = await getAssociatedTokenAddress(mint, wallet);

      try {
        const account = await getAccount(connection, ata);
        return Number(account.amount) / (10 ** decimals);
      } catch (error) {
        // ATA doesn't exist, balance is 0
        return 0;
      }
    }
  } catch (error) {
    console.error('Error getting token balance:', error);
    return 0;
  }
}



/**
 * Buy tokens on Raydium launchpad
 * @param {Object} params
 * @param {Object} params.wallet - Wallet adapter
 * @param {Connection} params.connection - Solana connection
 * @param {Object} params.tokenInfo - Token information from Raydium
 * @param {number} params.solAmount - Amount of quote token to spend (SOL or USD1)
 * @param {number} params.slippage - Slippage tolerance (0-1, e.g., 0.01 = 1%)
 * @param {Object} params.callbacks - Transaction callbacks
 * @returns {Promise<string>} Transaction signature
 */
export async function buyRaydiumToken({
  wallet,
  connection,
  tokenInfo,
  solAmount,
  slippage = 0.01,
  callbacks = {}
}) {
  const { onSent, onConfirmed, onError, onFinally } = callbacks;

  try {
    // Initialize Raydium SDK
    const raydium = await initRaydium(wallet, connection);

    // Get pool info
    const poolInfo = tokenInfo.poolInfo;
    if (!poolInfo) {
      throw new Error('Pool information not available');
    }

    // Determine quote token (mintB) - supports both SOL and USD1
    const mintB = tokenInfo.mintB?.address
      ? new PublicKey(tokenInfo.mintB.address)
      : NATIVE_MINT; // Default to SOL if not specified

    // Get quote token decimals (SOL = 9, USD1 = 6)
    const mintBDecimals = tokenInfo.mintB?.decimals || 9;




    // Calculate amounts in base units (respects quote token decimals)
    const buyAmount = new BN(new Decimal(solAmount).mul(10 ** mintBDecimals).toFixed(0));

    // Get curve type from token info
    const curveType = tokenInfo.configInfo?.curveType || 0;

    // Share fee rate (set to 0 for now, can be adjusted)
    const shareFeeRate = new BN(0);

    // Follow Raydium demo pattern: get pool info, platform info, and mint info


    const poolId = new PublicKey(tokenInfo.poolId);
    const rpcPoolInfo = await raydium.launchpad.getRpcPoolInfo({ poolId });

    // Use Trustfun's platform instead of the pool's platform


    // Get Trustfun platform info
    const platformData = await raydium.connection.getAccountInfo(Trustfun_PLATFORM_ID);
    if (!platformData) {
      throw new Error(`Trustfun platform account not found: ${Trustfun_PLATFORM_ID.toBase58()}`);
    }
    const platformInfo = PlatformConfig.decode(platformData.data);

    // Get mintB from pool config (this is the source of truth)
    const configMintB = rpcPoolInfo.configInfo.mintB;
    const isUSD1Pair = configMintB.toBase58() === 'USD1ttGY1N17NEEHLmELoaybftRBUSErhqYiQzvEmuB';



    // Get mint info for the token
    const mintInfo = await raydium.token.getTokenInfo(new PublicKey(tokenInfo.mint));

    // Build buy transaction (Post-Swap State)
    // We defer building until AFTER any potential swap to ensure ATAs are created and state is fresh

    // Check if we need to combine swap + buy for USD1 pairs
    if (isUSD1Pair) {
      const usd1Balance = await getTokenBalance(connection, wallet.publicKey, mintB, mintBDecimals);
      const requiredUSD1 = solAmount * 1.01; // Add 1% buffer for fees



      if (usd1Balance < requiredUSD1) {
        // User doesn't have enough USD1 - combine swap + buy in ONE transaction
        const usd1Deficit = requiredUSD1 - usd1Balance;

        const { getSwapBuilder, getSolNeededForUsd1 } = await import('./raydiumSwapBuilder.js');
        const solToSwap = await getSolNeededForUsd1({ raydium, usd1Amount: usd1Deficit });

        const swapAmountBN = new BN(new Decimal(solToSwap).mul(10 ** 9).toFixed(0));



        try {
          // Build the swap transaction (SOL → USD1)
          const swapBuilder = await getSwapBuilder({
            raydium,
            inputMint: NATIVE_MINT,
            outputMint: mintB,
            amount: swapAmountBN,
            slippage: 0.01
          });


          const { txId: swapTxId } = await swapBuilder.execute({ sendAndConfirm: true });
          console.log('✅ Swap transaction confirmed:', swapTxId);

          // Wait heavily for RPC to update state before building Buy Tx
          // This prevents "AccountNotInitialized" or "Duplicate Account" errors if Buy builder checks stale state

          await new Promise(resolve => setTimeout(resolve, 3000));
        } catch (swapError) {
          console.error('Failed to execute swap transaction:', swapError);
          throw new Error(`Failed to swap SOL to USD1: ${swapError.message}. Please try again.`);
        }
      } else {
        console.log('✅ User has sufficient USD1, proceeding to buy');
      }
    }



    // Build buy transaction with CORRECT mintB and Fresh State
    const buyResult = await raydium.launchpad.buyToken({
      programId: MAINNET_PROGRAM_ID.LAUNCHPAD_PROGRAM,
      mintA: new PublicKey(tokenInfo.mint),
      mintAProgram: new PublicKey(mintInfo.programId),
      mintB: configMintB, // CRITICAL FIX: Ensure correct quote token is used for PDA derivation
      poolInfo: rpcPoolInfo,
      configInfo: rpcPoolInfo.configInfo,
      platformFeeRate: platformInfo.feeRate,
      txVersion: TxVersion.V0,
      buyAmount,
      slippage: new BN(Math.floor(slippage * 100)), // Convert to basis points (1% * 100 = 100 bps)

      // CRITICAL: Add compute budget to prevent Phantom warnings
      computeBudgetConfig: {
        units: 150000,        // BonkFun uses 150,000
        microLamports: 666666, // BonkFun uses 666,666 (~0.000667 SOL)
      },
    });





    // Send transaction
    const txId = await buyResult.execute({ sendAndConfirm: true });

    if (onSent) onSent(txId);



    if (onConfirmed) onConfirmed(txId);

    return txId;
  } catch (error) {
    console.error('❌ Buy transaction failed:', error);
    if (onError) onError(error);
    throw error;
  } finally {
    if (onFinally) onFinally();
  }
}

/**
 * Sell tokens on Raydium launchpad (returns quote token: SOL or USD1)
 * @param {Object} params
 * @param {Object} params.wallet - Wallet adapter
 * @param {Connection} params.connection - Solana connection
 * @param {Object} params.tokenInfo - Token information from Raydium
 * @param {number} params.tokenAmount - Amount of tokens to sell
 * @param {number} params.slippage - Slippage tolerance (0-1, e.g., 0.01 = 1%)
 * @param {Object} params.callbacks - Transaction callbacks
 * @returns {Promise<string>} Transaction signature
 */
export async function sellRaydiumToken({
  wallet,
  connection,
  tokenInfo,
  tokenAmount,
  slippage = 0.01,
  callbacks = {}
}) {
  const { onSent, onConfirmed, onError, onFinally } = callbacks;

  try {
    // Initialize Raydium SDK
    const raydium = await initRaydium(wallet, connection);

    // Get pool info
    const poolInfo = tokenInfo.poolInfo;
    if (!poolInfo) {
      throw new Error('Pool information not available');
    }

    // Determine quote token (mintB) - supports both SOL and USD1
    const mintB = tokenInfo.mintB?.address
      ? new PublicKey(tokenInfo.mintB.address)
      : NATIVE_MINT; // Default to SOL if not specified

    // Get quote token decimals for display purposes
    const mintBDecimals = tokenInfo.mintB?.decimals || 9;

    console.log('💰 Sell for quote token:', {
      mintB: mintB.toBase58(),
      decimals: mintBDecimals,
      isUSD1: mintB.toBase58() === 'USD1ttGY1N17NEEHLmELoaybftRBUSErhqYiQzvEmuB'
    });

    // Calculate amounts with strict fallback for decimals
    const decimals = tokenInfo.decimals !== undefined ? Number(tokenInfo.decimals) : 6;
    const sellAmount = new BN(
      new Decimal(tokenAmount)
        .mul(10 ** decimals)
        .toFixed(0)
    );

    // Get curve type from token info
    const curveType = tokenInfo.configInfo?.curveType || 0;

    // Share fee rate (set to 0 for now, can be adjusted)
    const shareFeeRate = new BN(0);

    // Follow Raydium demo pattern: get pool info, platform info, and mint info


    const poolId = new PublicKey(tokenInfo.poolId);
    const rpcPoolInfo = await raydium.launchpad.getRpcPoolInfo({ poolId });

    // Use Trustfun's platform instead of the pool's platform
    console.log('🔄 Using Trustfun platform ID:', Trustfun_PLATFORM_ID.toBase58());

    // Get Trustfun platform info
    const platformData = await raydium.connection.getAccountInfo(Trustfun_PLATFORM_ID);
    if (!platformData) {
      throw new Error(`Trustfun platform account not found: ${Trustfun_PLATFORM_ID.toBase58()}`);
    }
    const platformInfo = PlatformConfig.decode(platformData.data);

    // Get mint info for the token
    const mintInfo = await raydium.token.getTokenInfo(new PublicKey(tokenInfo.mint));

    // Execute sell transaction using Raydium SDK's sellToken method like in the demo
    const { execute } = await raydium.launchpad.sellToken({
      programId: MAINNET_PROGRAM_ID.LAUNCHPAD_PROGRAM,
      mintA: new PublicKey(tokenInfo.mint),
      mintAProgram: new PublicKey(mintInfo.programId),
      mintB, // CRITICAL: Pass custom quote token (USD1 or SOL) - user receives this token
      poolInfo: rpcPoolInfo,
      configInfo: rpcPoolInfo.configInfo,
      platformFeeRate: platformInfo.feeRate,
      txVersion: TxVersion.V0,
      sellAmount,
      slippage: new BN(Math.floor(slippage * 100)), // Correct conversion: 1% * 100 = 100 bps

      // CRITICAL: Add compute budget to prevent Phantom warnings
      // This matches BonkFun's exact production values
      computeBudgetConfig: {
        units: 150000,        // BonkFun uses 150,000
        microLamports: 666666, // BonkFun uses 666,666 (~0.000667 SOL)
      },
    });

    // Send transaction
    const txId = await execute({ sendAndConfirm: true });

    if (onSent) onSent(txId);

    console.log('✅ Sell transaction successful:', txId);



    if (onConfirmed) onConfirmed(txId);

    return txId;
  } catch (error) {
    console.error('❌ Sell transaction failed:', error);
    if (onError) onError(error);
    throw error;
  } finally {
    if (onFinally) onFinally();
  }
}

/**
 * Calculate tokens received for a given SOL amount
 * @param {Object} tokenInfo - Token information (must include poolInfo.rpcData from fetchPoolInfo)
 * @param {number} solAmount - SOL amount
 * @returns {string} Token amount
 */
export function calculateTokensForSol(tokenInfo, solAmount) {
  if (!solAmount || !tokenInfo) return '0';

  try {
    // CRITICAL FIX: Use rpcData if available (contains real on-chain reserves)
    let poolInfo;

    if (tokenInfo.poolInfo?.rpcData) {
      // Use actual RPC data from the blockchain
      poolInfo = tokenInfo.poolInfo.rpcData;
      console.log('📊 Using RPC data for calculation:', {
        virtualA: poolInfo.virtualA?.toString(),
        virtualB: poolInfo.virtualB?.toString()
      });
    } else {
      // Fallback: Create synthetic poolInfo from token metadata
      console.warn('⚠️ No RPC data available, creating synthetic pool info');
      const supply = new BN(tokenInfo.supply || '0');
      const totalSellA = new BN(tokenInfo.totalSellA || '0');
      const totalFundRaisingB = new BN(tokenInfo.totalFundRaisingB || '0');
      const curveType = tokenInfo.configInfo?.curveType || 0;

      const curve = Curve.getCurve(curveType);
      const initParam = curve.getInitParam({
        supply,
        totalFundRaising: totalFundRaisingB,
        totalSell: totalSellA,
        totalLockedAmount: new BN(0),
        migrateFee: new BN(0)
      });

      poolInfo = {
        bump: 255,
        status: 0,
        epoch: new BN(859),
        decimals: Number(tokenInfo.decimals || 6),
        supply,
        totalSellA,
        virtualA: initParam.a,
        virtualB: initParam.b,
        realA: new BN(0),
        realB: new BN(0),
        tradeFee: new BN(0),
        migrateFee: new BN(0),
        platformFee: new BN(tokenInfo.platformInfo?.feeRate || 0),
        platformId: new PublicKey(tokenInfo.platformInfo?.pubKey || '11111111111111111111111111111112'),
        mintA: new PublicKey(tokenInfo.mint),
        mintB: new PublicKey(tokenInfo.mintB?.address || 'So11111111111111111111111111111111111111112'),
        mintDecimalsA: Number(tokenInfo.decimals || 6),
        mintDecimalsB: tokenInfo.mintB?.decimals || 9,
        migrateType: 1,
        configId: new PublicKey(tokenInfo.configId || '11111111111111111111111111111112'),
        vaultA: new PublicKey('11111111111111111111111111111112'),
        vaultB: new PublicKey('11111111111111111111111111111112'),
        creator: new PublicKey(tokenInfo.creator || '11111111111111111111111111111112'),
        totalFundRaisingB,
        protocolFee: new BN(tokenInfo.configInfo?.tradeFeeRate || 0),
        vestingSchedule: {
          totalLockedAmount: new BN(0),
          cliffPeriod: new BN(0),
          unlockPeriod: new BN(0),
          startTime: new BN(0)
        }
      };
    }

    // Calculate using proper Curve math
    const buyAmount = new BN(new Decimal(solAmount).mul(10 ** 9).toString());

    // CRITICAL FIX: Ensure fee rates are BN type, not strings
    const protocolFeeRate = tokenInfo.configInfo?.tradeFeeRate instanceof BN
      ? tokenInfo.configInfo.tradeFeeRate
      : new BN(tokenInfo.configInfo?.tradeFeeRate || 0);

    const platformFeeRate = tokenInfo.platformInfo?.feeRate instanceof BN
      ? tokenInfo.platformInfo.feeRate
      : new BN(tokenInfo.platformInfo?.feeRate || 0);

    const curveType = tokenInfo.configInfo?.curveType || 0;

    const result = Curve.buyExactIn({
      poolInfo,
      amountB: buyAmount,
      protocolFeeRate,
      platformFeeRate,
      curveType,
      shareFeeRate: new BN(0)
    });

    return new Decimal(result.amountA.toString())
      .div(10 ** Number(tokenInfo.decimals || 6))
      .toString();
  } catch (error) {
    console.error('Error calculating tokens:', error);
    console.error('Error details:', {
      tokenInfo,
      solAmount,
      error: error.message,
      stack: error.stack
    });
    return '0';
  }
}

/**
 * Calculate SOL received for selling tokens
 * @param {Object} tokenInfo - Token information (must include poolInfo.rpcData from fetchPoolInfo)
 * @param {number} tokenAmount - Token amount
 * @returns {string} SOL amount
 */
export function calculateSolForTokens(tokenInfo, tokenAmount) {
  if (!tokenAmount || !tokenInfo) return '0';

  try {
    // CRITICAL FIX: Use rpcData if available (contains real on-chain reserves)
    let poolInfo;

    if (tokenInfo.poolInfo?.rpcData) {
      // Use actual RPC data from the blockchain
      poolInfo = tokenInfo.poolInfo.rpcData;
      console.log('📊 Using RPC data for sell calculation:', {
        virtualA: poolInfo.virtualA?.toString(),
        virtualB: poolInfo.virtualB?.toString()
      });
    } else {
      // Fallback: Create synthetic poolInfo from token metadata
      console.warn('⚠️ No RPC data available for sell, creating synthetic pool info');
      const supply = new BN(tokenInfo.supply || '0');
      const totalSellA = new BN(tokenInfo.totalSellA || '0');
      const totalFundRaisingB = new BN(tokenInfo.totalFundRaisingB || '0');
      const curveType = tokenInfo.configInfo?.curveType || 0;

      const curve = Curve.getCurve(curveType);
      const initParam = curve.getInitParam({
        supply,
        totalFundRaising: totalFundRaisingB,
        totalSell: totalSellA,
        totalLockedAmount: new BN(0),
        migrateFee: new BN(0)
      });

      poolInfo = {
        bump: 255,
        status: 0,
        epoch: new BN(859),
        decimals: Number(tokenInfo.decimals || 6),
        supply,
        totalSellA,
        virtualA: initParam.a,
        virtualB: initParam.b,
        realA: new BN(0),
        realB: new BN(0),
        tradeFee: new BN(0),
        migrateFee: new BN(0),
        platformFee: new BN(tokenInfo.platformInfo?.feeRate || 0),
        platformId: new PublicKey(tokenInfo.platformInfo?.pubKey || '11111111111111111111111111111112'),
        mintA: new PublicKey(tokenInfo.mint),
        mintB: new PublicKey(tokenInfo.mintB?.address || 'So11111111111111111111111111111111111111112'),
        mintDecimalsA: Number(tokenInfo.decimals || 6),
        mintDecimalsB: tokenInfo.mintB?.decimals || 9,
        migrateType: 1,
        configId: new PublicKey(tokenInfo.configId || '11111111111111111111111111111112'),
        vaultA: new PublicKey('11111111111111111111111111111112'),
        vaultB: new PublicKey('11111111111111111111111111111112'),
        creator: new PublicKey(tokenInfo.creator || '11111111111111111111111111111112'),
        totalFundRaisingB,
        protocolFee: new BN(tokenInfo.configInfo?.tradeFeeRate || 0),
        vestingSchedule: {
          totalLockedAmount: new BN(0),
          cliffPeriod: new BN(0),
          unlockPeriod: new BN(0),
          startTime: new BN(0)
        }
      };
    }

    // Calculate using proper Curve math
    const sellAmount = new BN(
      new Decimal(tokenAmount)
        .mul(10 ** Number(tokenInfo.decimals || 6))
        .toFixed(0)
    );

    // CRITICAL FIX: Ensure fee rates are BN type, not strings
    const protocolFeeRate = tokenInfo.configInfo?.tradeFeeRate instanceof BN
      ? tokenInfo.configInfo.tradeFeeRate
      : new BN(tokenInfo.configInfo?.tradeFeeRate || 0);

    const platformFeeRate = tokenInfo.platformInfo?.feeRate instanceof BN
      ? tokenInfo.platformInfo.feeRate
      : new BN(tokenInfo.platformInfo?.feeRate || 0);

    const curveType = tokenInfo.configInfo?.curveType || 0;

    const result = Curve.sellExactIn({
      poolInfo,
      amountA: sellAmount,
      protocolFeeRate,
      platformFeeRate,
      curveType,
      shareFeeRate: new BN(0)
    });

    return new Decimal(result.amountB.toString())
      .div(10 ** 9)
      .toString();
  } catch (error) {
    console.error('Error calculating SOL:', error);
    console.error('Error details:', {
      tokenInfo,
      tokenAmount,
      error: error.message,
      stack: error.stack
    });
    return '0';
  }
}

/**
 * Swap graduated tokens using Raydium AMM
 * @param {Object} params
 * @param {Object} params.wallet - Wallet adapter
 * @param {Connection} params.connection - Solana connection
 * @param {Object} params.tokenInfo - Token information with poolId
 * @param {string} params.inputMint - Input token mint address
 * @param {string} params.outputMint - Output token mint address
 * @param {number} params.amount - Amount to swap
 * @param {number} params.slippage - Slippage tolerance (0-1, e.g., 0.01 = 1%)
 * @param {Object} params.callbacks - Transaction callbacks
 * @returns {Promise<string>} Transaction signature
 */
export async function swapRaydiumToken({
  wallet,
  connection,
  tokenInfo,
  inputMint,
  outputMint,
  amount,
  slippage = 0.01,
  callbacks = {}
}) {
  const { onSent, onConfirmed, onError, onFinally } = callbacks;

  try {
    // Initialize Raydium SDK
    const raydium = await initRaydium(wallet, connection);

    // Get pool ID from tokenInfo (migrateAmmId is the Raydium AMM pool ID)
    const poolId = tokenInfo?.migrateAmmId || tokenInfo?.poolId || tokenInfo?.dexPool;
    if (!poolId) {
      throw new Error('Pool ID not found. Token may not be properly graduated to Raydium.');
    }



    // Follow Raydium SDK demo pattern exactly (amm/swap.ts lines 20-33)
    let poolInfo, poolKeys, rpcData;

    if (raydium.cluster === 'mainnet') {
      // if you wish to get pool info from rpc, also can modify logic to go rpc method directly
      const data = await raydium.api.fetchPoolById({ ids: poolId });
      poolInfo = data[0];
      if (!poolInfo) throw new Error('target pool not found');

      // Detect pool type and call appropriate method
      const poolProgramId = poolInfo.programId;
      const isCpmm = poolProgramId === 'CPMMoo8L3F4NbTegBCKVNunggL7H1ZpdTHKxQB5qKP1C'; // CPMM program ID

      // Call the correct getRpcPoolInfo based on pool type
      if (isCpmm && raydium.cpmm && typeof raydium.cpmm.getRpcPoolInfo === 'function') {

        // CPMM pools don't need poolKeys from getAmmPoolKeys on mainnet
        poolKeys = undefined;
        rpcData = await raydium.cpmm.getRpcPoolInfo(poolId, true);
      } else {

        poolKeys = await raydium.liquidity.getAmmPoolKeys(poolId);
        rpcData = await raydium.liquidity.getRpcPoolInfo(poolId);
      }
    } else {
      // note: getPoolInfoFromRpc method only return required pool data for computing not all detail pool info
      const data = await raydium.liquidity.getPoolInfoFromRpc({ poolId });
      poolInfo = data.poolInfo;
      poolKeys = data.poolKeys;
      rpcData = data.poolRpcData;
    }
    // Handle status field - CPMM returns number, AMM returns BN
    const status = typeof rpcData.status === 'number' ? rpcData.status : rpcData.status?.toNumber?.() || 1;
    const [baseReserve, quoteReserve] = [rpcData.baseReserve, rpcData.quoteReserve];



    // Store poolKeys in global cache for holder detection
    if (poolKeys && poolId) {
      poolKeysCache.set(poolId, poolKeys);
    }

    // Validate input mint matches pool
    if (poolInfo.mintA.address !== inputMint && poolInfo.mintB.address !== inputMint) {
      throw new Error('Input mint does not match pool');
    }

    // Determine swap direction
    const baseIn = inputMint === poolInfo.mintA.address;
    const [mintIn, mintOut] = baseIn ? [poolInfo.mintA, poolInfo.mintB] : [poolInfo.mintB, poolInfo.mintA];

    // Calculate amount in base units
    const amountInBN = new BN(new Decimal(amount).mul(10 ** mintIn.decimals).toFixed(0));

    // Detect if this is a CPMM pool
    const poolProgramId = poolInfo.programId;
    const isCpmm = poolProgramId === 'CPMMoo8L3F4NbTegBCKVNunggL7H1ZpdTHKxQB5qKP1C';

    let execute;

    if (isCpmm) {
      // CPMM swap flow (following raydium-sdk-V2-demo/src/cpmm/swap.ts)


      // Calculate swap using CurveCalculator
      const swapResult = CurveCalculator.swapBaseInput(
        amountInBN,
        baseIn ? rpcData.baseReserve : rpcData.quoteReserve,
        baseIn ? rpcData.quoteReserve : rpcData.baseReserve,
        rpcData.configInfo.tradeFeeRate,
        rpcData.configInfo.creatorFeeRate,
        rpcData.configInfo.protocolFeeRate,
        rpcData.configInfo.fundFeeRate,
        rpcData.feeOn === FeeOn.BothToken || rpcData.feeOn === FeeOn.OnlyTokenB
      );



      // Execute CPMM swap
      const swapTx = await raydium.cpmm.swap({
        poolInfo,
        poolKeys,
        inputAmount: amountInBN,
        swapResult,
        slippage,
        baseIn,
        txVersion: TxVersion.V0,
        computeBudgetConfig: {
          units: 600000,
          microLamports: 100000
        }
      });
      execute = swapTx.execute;
    } else {
      // AMM swap flow (original logic)


      const { amountOut, minAmountOut } = raydium.liquidity.computeAmountOut({
        poolInfo: {
          ...poolInfo,
          baseReserve,
          quoteReserve,
          status,
          version: 4,
        },
        amountIn: amountInBN,
        mintIn: mintIn.address,
        mintOut: mintOut.address,
        slippage
      });



      // Execute AMM swap
      const swapTx = await raydium.liquidity.swap({
        poolInfo,
        poolKeys,
        amountIn: amountInBN,
        amountOut: minAmountOut,
        fixedSide: 'in',
        inputMint: mintIn.address,
        txVersion: TxVersion.V0,
        computeBudgetConfig: {
          units: 600000,
          microLamports: 100000
        }
      });
      execute = swapTx.execute;
    }

    // Send transaction
    const { txId } = await execute({ sendAndConfirm: true });

    if (onSent) onSent(txId);



    if (onConfirmed) onConfirmed(txId);

    return txId;
  } catch (error) {
    console.error('❌ Swap transaction failed:', error);
    if (onError) onError(error);
    throw error;
  } finally {
    if (onFinally) onFinally();
  }
}

/**
 * Smart buy function - automatically chooses launchpad or swap based on graduation status
 * @param {Object} params
 * @returns {Promise<string>} Transaction signature
 */
export async function smartBuyRaydiumToken(params) {
  const { tokenInfo } = params;

  // Check if token is graduated
  const isGraduated = tokenInfo?.migrateAmmId || tokenInfo?.graduated || tokenInfo?.complete;

  if (isGraduated) {

    return await swapRaydiumToken({
      ...params,
      inputMint: tokenInfo.mintB?.address || NATIVE_MINT.toBase58(),
      outputMint: tokenInfo.mint || tokenInfo.address,
      amount: params.solAmount
    });
  } else {

    return await buyRaydiumToken(params);
  }
}

/**
 * Smart sell function - automatically chooses launchpad or swap based on graduation status
 * @param {Object} params
 * @returns {Promise<string>} Transaction signature
 */
export async function smartSellRaydiumToken(params) {
  const { tokenInfo } = params;

  // Check if token is graduated
  const isGraduated = tokenInfo?.migrateAmmId || tokenInfo?.graduated || tokenInfo?.complete;

  if (isGraduated) {

    return await swapRaydiumToken({
      ...params,
      inputMint: tokenInfo.mint || tokenInfo.address,
      outputMint: tokenInfo.mintB?.address || NATIVE_MINT.toBase58(),
      amount: params.tokenAmount
    });
  } else {

    return await sellRaydiumToken(params);
  }
}

/**
 * Get poolKeys from cache for holder detection
 * @param {string} poolId - Pool ID
 * @returns {Object|null} Pool keys or null if not cached
 */
export function getPoolKeys(poolId) {
  return poolKeysCache.get(poolId) || null;
}

export default {
  buyRaydiumToken,
  sellRaydiumToken,
  swapRaydiumToken,
  smartBuyRaydiumToken,
  smartSellRaydiumToken,
  calculateTokensForSol,
  calculateSolForTokens,
  getPoolKeys
};

