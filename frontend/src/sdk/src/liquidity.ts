import {
  Connection,
  PublicKey,
  Keypair,
  Transaction,
  TransactionInstruction,
  sendAndConfirmTransaction,
  Signer,
  Commitment,
  SystemProgram,
  SYSVAR_RENT_PUBKEY,
  LAMPORTS_PER_SOL
} from '@solana/web3.js';
import {
  TOKEN_PROGRAM_ID,
  ASSOCIATED_TOKEN_PROGRAM_ID,
  getAssociatedTokenAddress,
  getAccount,
  NATIVE_MINT
} from '@solana/spl-token';
import BN from 'bn.js';

import { ApiService } from './api-client';
import { TrustXDexService, PoolInfo as TrustXPoolInfo } from './trustx-dex';

// ============================================================================
// TYPES & INTERFACES
// ============================================================================

export interface LiquidityPoolKeys {
  id: PublicKey;
  baseMint: PublicKey;
  quoteMint: PublicKey;
  lpMint: PublicKey;
  baseDecimals: number;
  quoteDecimals: number;
  lpDecimals: number;
  version: number;
  programId: PublicKey;
  authority: PublicKey;
  openOrders: PublicKey;
  targetOrders: PublicKey;
  baseVault: PublicKey;
  quoteVault: PublicKey;
  marketVersion: number;
  marketProgramId: PublicKey;
  marketId: PublicKey;
  marketAuthority: PublicKey;
  marketBaseVault: PublicKey;
  marketQuoteVault: PublicKey;
  marketBids: PublicKey;
  marketAsks: PublicKey;
  marketEventQueue: PublicKey;
  withdrawQueue?: PublicKey;
  lpVault?: PublicKey;
  lookupTableAccount?: PublicKey;
}

export interface PoolRpcInfo {
  status: BN;
  baseDecimals: number;
  quoteDecimals: number;
  lpDecimals: number;
  baseReserve: BN;
  quoteReserve: BN;
  lpSupply: BN;
  startTime: BN;
}

export interface LiquidityParams {
  poolKeys: LiquidityPoolKeys;
  poolRpcInfo: PoolRpcInfo;
  userKeys: {
    baseTokenAccount: PublicKey;
    quoteTokenAccount: PublicKey;
    lpTokenAccount: PublicKey;
    owner: PublicKey;
  };
}

export interface AddLiquidityParams {
  poolId: PublicKey;
  baseAmount: BN;
  quoteAmount: BN;
  fixedSide: 'base' | 'quote';
  slippage?: number;
}

export interface RemoveLiquidityParams {
  poolId: PublicKey;
  lpAmount: BN;
  slippage?: number;
}

export interface LiquidityQuote {
  baseAmount: BN;
  quoteAmount: BN;
  lpAmount: BN;
  fee: BN;
  priceImpact: number;
  slippage: number;
}

export interface PoolInfo {
  id: PublicKey;
  baseMint: PublicKey;
  quoteMint: PublicKey;
  lpMint: PublicKey;
  baseReserve: BN;
  quoteReserve: BN;
  lpSupply: BN;
  status: number;
  feeRate: number;
  protocolFeeRate: number;
  fundFeeRate: number;
  baseDecimals?: number;
  quoteDecimals?: number;
  lpDecimals?: number;
}

export interface LiquidityOperationResult {
  transaction: Transaction;
  execute: () => Promise<{ signature: string; success: boolean; error?: string }>;
}

// ============================================================================
// LIQUIDITY SERVICE
// ============================================================================

export class LiquidityService {
  private connection: Connection;
  private commitment: Commitment;
  private api: ApiService;
  private trustx: TrustXDexService;

  constructor(
    connection: Connection,
    api: ApiService,
    options: {
      commitment?: Commitment;
    } = {}
  ) {
    this.connection = connection;
    this.commitment = options.commitment || 'confirmed';
    this.api = api;
    this.trustx = new TrustXDexService(connection, options);
  }

  // ============================================================================
  // POOL INFORMATION & DISCOVERY
  // ============================================================================

  /**
   * Get AMM pool keys from API
   */
  /**
   * Get TrustX pool information (delegates to TrustXDexService)
   */
  async getTrustXPoolInfo(poolId: PublicKey): Promise<TrustXPoolInfo> {
    return await this.trustx.getRpcPoolInfo(poolId);
  }

  /**
   * Get AMM pool keys from API (legacy - use getTrustXPoolInfo instead)
   */
  async getAmmPoolKeys(poolId: PublicKey): Promise<LiquidityPoolKeys> {
    // For Trustfun, delegate to TrustX pool info
    const poolInfo = await this.getTrustXPoolInfo(poolId);

    // Convert TrustX pool info to legacy LiquidityPoolKeys format
    return {
      id: poolInfo.id,
      baseMint: poolInfo.token0Mint,
      quoteMint: poolInfo.token1Mint,
      lpMint: poolInfo.lpMint,
      baseDecimals: poolInfo.mint0Decimals || 9,
      quoteDecimals: poolInfo.mint1Decimals || 9,
      lpDecimals: poolInfo.lpDecimals || 9,
      version: 4,
      programId: new PublicKey('5ZnDV2JbNNDNdAcaD3FQid4gADBgZ2GyE3TqwU78aXdv'), // TrustX program
      authority: PublicKey.default, // Would need to derive from TrustX
      openOrders: PublicKey.default, // Not used in TrustX
      targetOrders: PublicKey.default, // Not used in TrustX
      baseVault: poolInfo.token0Vault,
      quoteVault: poolInfo.token1Vault,
      marketVersion: 3,
      marketProgramId: PublicKey.default, // Not applicable for TrustX
      marketId: PublicKey.default, // Not applicable for TrustX
      marketAuthority: PublicKey.default, // Not applicable for TrustX
      marketBaseVault: PublicKey.default, // Not applicable for TrustX
      marketQuoteVault: PublicKey.default, // Not applicable for TrustX
      marketBids: PublicKey.default, // Not applicable for TrustX
      marketAsks: PublicKey.default, // Not applicable for TrustX
      marketEventQueue: PublicKey.default, // Not applicable for TrustX
      withdrawQueue: PublicKey.default, // Not applicable for TrustX
      lpVault: PublicKey.default, // Would need to derive from TrustX
      lookupTableAccount: PublicKey.default // Not used
    };
  }

  /**
   * Get pool information from RPC
   */
  async getRpcPoolInfo(poolId: PublicKey): Promise<PoolRpcInfo> {
    const account = await this.connection.getAccountInfo(poolId);
    if (!account) {
      throw new Error('Pool not found');
    }

    // Parse pool state (simplified - would need proper deserialization)
    const data = account.data;
    let offset = 8; // Skip discriminator

    // This is a simplified parsing - in reality would need proper borsh deserialization
    const status = new BN(data.subarray(offset, offset + 8), 'le');
    offset += 8;

    const baseDecimals = data[offset];
    offset += 1;

    const quoteDecimals = data[offset];
    offset += 1;

    const lpDecimals = data[offset];
    offset += 1;

    const baseReserve = new BN(data.subarray(offset, offset + 16), 'le');
    offset += 16;

    const quoteReserve = new BN(data.subarray(offset, offset + 16), 'le');
    offset += 16;

    const lpSupply = new BN(data.subarray(offset, offset + 16), 'le');
    offset += 16;

    const startTime = new BN(data.subarray(offset, offset + 8), 'le');

    return {
      status,
      baseDecimals,
      quoteDecimals,
      lpDecimals,
      baseReserve,
      quoteReserve,
      lpSupply,
      startTime
    };
  }

  /**
   * Get pool information from RPC with keys
   */
  async getPoolInfoFromRpc(poolId: PublicKey): Promise<{
    poolInfo: PoolInfo;
    poolKeys: LiquidityPoolKeys;
    rpcData: PoolRpcInfo;
  }> {
    const [poolKeys, rpcData] = await Promise.all([
      this.getAmmPoolKeys(poolId),
      this.getRpcPoolInfo(poolId)
    ]);

    const poolInfo: PoolInfo = {
      id: poolId,
      baseMint: poolKeys.baseMint,
      quoteMint: poolKeys.quoteMint,
      lpMint: poolKeys.lpMint,
      baseReserve: rpcData.baseReserve,
      quoteReserve: rpcData.quoteReserve,
      lpSupply: rpcData.lpSupply,
      status: rpcData.status.toNumber(),
      feeRate: 0.003, // 0.3%
      protocolFeeRate: 0.0004, // 0.04%
      fundFeeRate: 0 // No fund fee
    };

    return { poolInfo, poolKeys, rpcData };
  }

  // ============================================================================
  // LIQUIDITY CALCULATIONS
  // ============================================================================


  /**
   * Calculate optimal liquidity amounts
   */
  calculateOptimalLiquidity(
    baseReserve: BN,
    quoteReserve: BN,
    baseAmount: BN,
    quoteAmount: BN,
    fixedSide: 'base' | 'quote'
  ): { baseAmount: BN; quoteAmount: BN; lpAmount: BN } {
    if (fixedSide === 'base') {
      // Calculate required quote amount for base amount
      const requiredQuote = quoteReserve.mul(baseAmount).div(baseReserve);
      const actualQuote = BN.min(requiredQuote, quoteAmount);

      return {
        baseAmount: baseReserve.mul(actualQuote).div(quoteReserve),
        quoteAmount: actualQuote,
        lpAmount: new BN(0) // Would need total supply calculation
      };
    } else {
      // Calculate required base amount for quote amount
      const requiredBase = baseReserve.mul(quoteAmount).div(quoteReserve);
      const actualBase = BN.min(requiredBase, baseAmount);

      return {
        baseAmount: actualBase,
        quoteAmount: quoteReserve.mul(actualBase).div(baseReserve),
        lpAmount: new BN(0) // Would need total supply calculation
      };
    }
  }

  /**
   * Calculate liquidity quote
   */
  async getLiquidityQuote(
    poolInfo: PoolInfo,
    baseAmount: BN,
    quoteAmount: BN,
    fixedSide: 'base' | 'quote',
    slippage: number = 0.01
  ): Promise<LiquidityQuote> {
    const optimal = this.calculateOptimalLiquidity(
      poolInfo.baseReserve,
      poolInfo.quoteReserve,
      baseAmount,
      quoteAmount,
      fixedSide
    );

    // Calculate LP tokens to mint (simplified)
    const totalValue = optimal.baseAmount.add(optimal.quoteAmount);
    const lpAmount = poolInfo.lpSupply.isZero()
      ? totalValue // First liquidity provision
      : poolInfo.lpSupply.mul(totalValue).div(poolInfo.baseReserve.add(poolInfo.quoteReserve));

    // Calculate fees (protocol fee on liquidity provision)
    const fee = totalValue.mul(new BN(Math.floor(poolInfo.protocolFeeRate * 10000))).div(new BN(10000));

    // Price impact (simplified)
    const priceImpact = totalValue.mul(new BN(100)).div(poolInfo.baseReserve.add(poolInfo.quoteReserve)).toNumber() / 100;

    return {
      baseAmount: optimal.baseAmount,
      quoteAmount: optimal.quoteAmount,
      lpAmount,
      fee,
      priceImpact,
      slippage
    };
  }

  // ============================================================================
  // LIQUIDITY OPERATIONS
  // ============================================================================

  /**
   * Add liquidity to a TrustX pool (delegates to TrustXDexService)
   */
  async addLiquidity(
    user: Keypair,
    params: AddLiquidityParams,
    options: {
      sendOptions?: any;
    } = {}
  ): Promise<LiquidityOperationResult> {
    const { poolId, baseAmount, quoteAmount, fixedSide, slippage = 0.01 } = params;

    // Get pool information
    const poolInfo = await this.getTrustXPoolInfo(poolId);

    // Calculate optimal amounts
    const optimal = this.calculateOptimalLiquidity(
      poolInfo.token0Amount,
      poolInfo.token1Amount,
      baseAmount,
      quoteAmount,
      fixedSide
    );

    // Calculate maximum amounts with slippage for TrustX deposit
    const slippageBN = new BN(Math.floor(slippage * 10000));
    const maxToken0Amount = optimal.baseAmount.mul(new BN(10000).add(slippageBN)).div(new BN(10000));
    const maxToken1Amount = optimal.quoteAmount.mul(new BN(10000).add(slippageBN)).div(new BN(10000));

    // Calculate LP tokens to mint (simplified)
    const totalValue = optimal.baseAmount.add(optimal.quoteAmount);
    const lpTokenAmount = poolInfo.lpSupply.isZero()
      ? totalValue // First liquidity provision
      : poolInfo.lpSupply.mul(totalValue).div(poolInfo.token0Amount.add(poolInfo.token1Amount));

    // Delegate to TrustX DEX service
    const result = await this.trustx.deposit(user, {
      poolId,
      lpTokenAmount,
      maximumToken0Amount: maxToken0Amount,
      maximumToken1Amount: maxToken1Amount
    }, options);

    return {
      transaction: result.transaction,
      execute: result.execute
    };
  }

  /**
   * Remove liquidity from a TrustX pool (delegates to TrustXDexService)
   */
  async removeLiquidity(
    user: Keypair,
    params: RemoveLiquidityParams,
    options: {
      sendOptions?: any;
    } = {}
  ): Promise<LiquidityOperationResult> {
    const { poolId, lpAmount, slippage = 0.01 } = params;

    // Get pool information
    const poolInfo = await this.getTrustXPoolInfo(poolId);

    // Calculate minimum amounts to receive (with slippage protection)
    const totalLpSupply = poolInfo.lpSupply;
    const token0Amount = poolInfo.token0Amount.mul(lpAmount).div(totalLpSupply);
    const token1Amount = poolInfo.token1Amount.mul(lpAmount).div(totalLpSupply);

    // Apply slippage
    const slippageBN = new BN(Math.floor(slippage * 10000));
    const minimumToken0Amount = token0Amount.mul(new BN(10000).sub(slippageBN)).div(new BN(10000));
    const minimumToken1Amount = token1Amount.mul(new BN(10000).sub(slippageBN)).div(new BN(10000));

    // Delegate to TrustX DEX service
    const result = await this.trustx.withdraw(user, {
      poolId,
      lpTokenAmount: lpAmount,
      minimumToken0Amount,
      minimumToken1Amount
    }, options);

    return {
      transaction: result.transaction,
      execute: result.execute
    };
  }

  // ============================================================================
  // UTILITY METHODS
  // ============================================================================

  /**
   * Create associated token account if needed
   */
  private async createAssociatedTokenAccountIfNeeded(
    payer: PublicKey,
    mint: PublicKey,
    owner: PublicKey
  ): Promise<TransactionInstruction | null> {
    const associatedToken = await getAssociatedTokenAddress(mint, owner);

    try {
      await getAccount(this.connection, associatedToken);
      return null; // Account exists
    } catch {
      // Account doesn't exist, create instruction
      const keys = [
        { pubkey: payer, isSigner: true, isWritable: true },
        { pubkey: associatedToken, isSigner: false, isWritable: true },
        { pubkey: owner, isSigner: false, isWritable: false },
        { pubkey: mint, isSigner: false, isWritable: false },
        { pubkey: SystemProgram.programId, isSigner: false, isWritable: false },
        { pubkey: TOKEN_PROGRAM_ID, isSigner: false, isWritable: false },
        { pubkey: SYSVAR_RENT_PUBKEY, isSigner: false, isWritable: false },
        { pubkey: ASSOCIATED_TOKEN_PROGRAM_ID, isSigner: false, isWritable: false },
      ];

      return new TransactionInstruction({
        keys,
        programId: ASSOCIATED_TOKEN_PROGRAM_ID,
        data: Buffer.alloc(0),
      });
    }
  }

  // ============================================================================
  // LEGACY METHODS (DEPRECATED - Use TrustX operations directly)
  // ============================================================================

  /**
   * @deprecated Use TrustXDexService.swap() directly for better performance
   * Legacy swap calculation method for backward compatibility
   */
  async computeAmountOut(params: {
    poolInfo: PoolInfo;
    amountIn: BN;
    mintIn: PublicKey;
    mintOut: PublicKey;
    slippage?: number;
  }): Promise<{ amountOut: BN; minAmountOut: BN; priceImpact: number; fee: BN }> {
    // Delegate to TrustX DEX service for accurate calculations
    const poolId = params.poolInfo.id;
    const trustxPoolInfo = await this.getTrustXPoolInfo(poolId);

    // Calculate using TrustX fee structure (1% total fee)
    const baseIn = params.mintIn.equals(trustxPoolInfo.token0Mint);
    const [reserveIn, reserveOut] = baseIn
      ? [trustxPoolInfo.token0Amount, trustxPoolInfo.token1Amount]
      : [trustxPoolInfo.token1Amount, trustxPoolInfo.token0Amount];

    // TrustX fee calculation: fees are calculated on INPUT amount (matches program)
    const totalFee = reserveIn.mul(new BN(10000)).div(new BN(1000000)); // 1% of input
    const inputAfterFee = params.amountIn.sub(totalFee);

    // Constant product formula with fee-adjusted input
    const amountOut = reserveOut.mul(inputAfterFee).div(reserveIn.add(inputAfterFee));

    // Calculate minimum amount out with slippage
    const slippageBN = new BN(Math.floor((params.slippage || 0.01) * 10000));
    const minAmountOut = amountOut.mul(new BN(10000).sub(slippageBN)).div(new BN(10000));

    // Price impact calculation
    const priceImpact = inputAfterFee.mul(new BN(100)).div(reserveIn).toNumber() / 100;

    return {
      amountOut,
      minAmountOut,
      priceImpact,
      fee: totalFee
    };
  }
}
