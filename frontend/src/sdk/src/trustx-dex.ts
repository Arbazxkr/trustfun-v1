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
  SYSVAR_CLOCK_PUBKEY
} from '@solana/web3.js';
import {
  TOKEN_PROGRAM_ID,
  ASSOCIATED_TOKEN_PROGRAM_ID,
  getAssociatedTokenAddress,
  getAccount,
  createAssociatedTokenAccountInstruction,
  createMintToInstruction,
  createTransferInstruction
} from '@solana/spl-token';
import { createHash } from 'crypto';
import BN from 'bn.js';

// TrustX Program Constants
export const TRUSTX_PROGRAM_ID = new PublicKey('5ZnDV2JbNNDNdAcaD3FQid4gADBgZ2GyE3TqwU78aXdv');
export const WSOL_MINT = new PublicKey('So11111111111111111111111111111111111111112');

// PDA Seeds (from TrustX program)
export const POOL_SEED = 'pool';
export const POOL_LP_MINT_SEED = 'pool_lp_mint';
export const POOL_VAULT_SEED = 'pool_vault';
export const AMM_CONFIG_SEED = 'amm_config';
export const AUTH_SEED = 'vault_and_lp_mint_auth_seed';

// Fee Rates (basis points) - TrustX uses 1% total (0.4% platform, 0.6% creator)
export const DEFAULT_TRADE_FEE_RATE = 10000; // 1%
export const DEFAULT_PLATFORM_FEE_RATE = 4000; // 0.4%
export const DEFAULT_CREATOR_FEE_RATE = 6000; // 0.6%

// ============================================================================
// UTILITY FUNCTIONS
// ============================================================================

/**
 * Get Anchor instruction discriminator (pre-computed for TrustX program)
 * These are the correct discriminators for the deployed TrustX program
 * @param instructionName The instruction name
 * @returns 8-byte discriminator buffer
 */
function getDiscriminator(instructionName: string): Buffer {
  const discriminators: { [key: string]: Buffer } = {
    'swap_base_input': Buffer.from([99, 118, 174, 95, 237, 76, 245, 74]),
    'swap_base_output': Buffer.from([76, 139, 166, 239, 167, 211, 74, 181]),
    'deposit': Buffer.from([242, 35, 198, 137, 82, 225, 242, 182]),
    'withdraw': Buffer.from([183, 18, 70, 156, 148, 109, 161, 34]),
    'initialize': Buffer.from([175, 175, 109, 31, 56, 222, 53, 138]),
    'create_amm_config': Buffer.from([0, 0, 0, 0, 0, 0, 0, 0]), // Placeholder
    'update_amm_config': Buffer.from([0, 0, 0, 0, 0, 0, 0, 0]), // Placeholder
    'update_pool_status': Buffer.from([0, 0, 0, 0, 0, 0, 0, 0]), // Placeholder
  };

  const discriminator = discriminators[instructionName];
  if (!discriminator) {
    throw new Error(`Unknown instruction: ${instructionName}`);
  }
  return discriminator;
}

/**
 * Calculate total trading fee (1% of amount) using ceiling division
 * @param amount The input amount
 * @returns Total fee amount
 */
function calculateTotalFee(amount: BN): BN {
  // Fee rate: 10,000 (1%) out of 1,000,000 (100%)
  const feeNumerator = new BN(10000);
  const feeDenominator = new BN(1000000);

  // Ceiling division: (amount * feeNumerator + feeDenominator - 1) / feeDenominator
  const numerator = amount.mul(feeNumerator).add(feeDenominator).sub(new BN(1));
  return numerator.div(feeDenominator);
}

/**
 * Split total fee between creator (60%) and platform (40%)
 * @param totalFee The total fee amount
 * @returns Object with creatorFee and platformFee
 */
function splitFees(totalFee: BN): { creatorFee: BN; platformFee: BN } {
  // Creator gets 60% of total fee, platform gets 40%
  const creatorNumerator = new BN(60000); // 60% of 100,000
  const platformNumerator = new BN(40000); // 40% of 100,000
  const feeDenominator = new BN(100000);

  const creatorFee = totalFee.mul(creatorNumerator).div(feeDenominator);
  const platformFee = totalFee.sub(creatorFee); // Remainder goes to platform

  return { creatorFee, platformFee };
}

/**
 * Determine if creator fees are collected on input based on pool settings and trade direction
 * @param poolInfo Pool information including creator fee settings
 * @param tradeDirection The direction of the trade
 * @returns True if creator fees are collected on input, false otherwise
 */
function isCreatorFeeOnInput(poolInfo: PoolInfo, tradeDirection: TradeDirection): boolean {
  // If creator fees are disabled, return false
  if (!poolInfo.enableCreatorFee) {
    return false;
  }

  const creatorFeeOn = poolInfo.creatorFeeOn ?? CreatorFeeOn.BothToken;

  switch (creatorFeeOn) {
    case CreatorFeeOn.BothToken:
      return true;
    case CreatorFeeOn.OnlyToken0:
      return tradeDirection === TradeDirection.ZeroForOne;
    case CreatorFeeOn.OnlyToken1:
      return tradeDirection === TradeDirection.OneForZero;
    default:
      return false;
  }
}

// Pool Status Bits
export enum PoolStatusBitIndex {
  Deposit = 0,
  Withdraw = 1,
  Swap = 2,
}

export enum PoolStatusBitFlag {
  Enable = 0,
  Disable = 1,
}

// Creator Fee Configuration (matches program)
export enum CreatorFeeOn {
  BothToken = 0,    // Creator fees collected on both input tokens
  OnlyToken0 = 1,   // Creator fees only collected on token0 as input
  OnlyToken1 = 2,   // Creator fees only collected on token1 as input
}

// Trade Direction (matches program)
export enum TradeDirection {
  ZeroForOne = 0,  // token0 -> token1
  OneForZero = 1,  // token1 -> token0
}

// ============================================================================
// TYPES & INTERFACES
// ============================================================================

export interface PoolInfo {
  id: PublicKey;
  ammConfig: PublicKey;
  poolCreator: PublicKey;
  token0Vault: PublicKey;
  token1Vault: PublicKey;
  lpMint: PublicKey;
  token0Mint: PublicKey;
  token1Mint: PublicKey;
  token0Program: PublicKey;  // Token program for token0 (Token vs Token2022)
  token1Program: PublicKey;  // Token program for token1 (Token vs Token2022)
  observationKey: PublicKey;
  status: number;
  lpSupply: BN;
  openTime: BN;
  token0Amount: BN;
  token1Amount: BN;
  mint0Decimals?: number;    // Decimals for token0
  mint1Decimals?: number;    // Decimals for token1
  lpDecimals?: number;       // Decimals for LP token
  creatorFeeOn?: CreatorFeeOn;      // Creator fee configuration
  enableCreatorFee?: boolean;       // Whether creator fees are enabled
}

export interface SwapParams {
  poolId: PublicKey;
  inputMint: PublicKey;
  outputMint: PublicKey;
  amountIn: BN;
  minimumAmountOut: BN;
  slippage?: number;
}

export interface SwapBaseOutputParams {
  poolId: PublicKey;
  inputMint: PublicKey;
  outputMint: PublicKey;
  maximumAmountIn: BN;
  amountOut: BN;
  slippage?: number;
}

// TrustX uses different deposit/withdraw interface
export interface DepositParams {
  poolId: PublicKey;
  lpTokenAmount: BN;        // Amount of LP tokens to mint
  maximumToken0Amount: BN;  // Max token0 to deposit
  maximumToken1Amount: BN;  // Max token1 to deposit
}

export interface WithdrawParams {
  poolId: PublicKey;
  lpTokenAmount: BN;        // Amount of LP tokens to burn
  minimumToken0Amount: BN;  // Min token0 to receive
  minimumToken1Amount: BN;  // Min token1 to receive
}

export interface CreatePoolParams {
  token0Mint: PublicKey;
  token1Mint: PublicKey;
  initAmount0: BN;
  initAmount1: BN;
  openTime?: BN;
  configIndex?: number;
}

export interface SwapResult {
  amountIn: BN;
  amountOut: BN;
  fee: BN;
  priceImpact: number;
}

export interface TransactionResult {
  signature: string;
  success: boolean;
  error?: string;
  poolId?: PublicKey;
  amountIn?: BN;
  amountOut?: BN;
  fee?: BN;
}

// ============================================================================
// TRUSTX DEX SERVICE
// ============================================================================

export class TrustXDexService {
  private connection: Connection;
  private commitment: Commitment;

  constructor(
    connection: Connection,
    options: {
      commitment?: Commitment;
    } = {}
  ) {
    this.connection = connection;
    this.commitment = options.commitment || 'confirmed';
  }

  // ============================================================================
  // POOL MANAGEMENT
  // ============================================================================

  /**
   * Get pool information from RPC
   */
  async getRpcPoolInfo(poolId: PublicKey): Promise<PoolInfo> {
    const account = await this.connection.getAccountInfo(poolId);
    if (!account) {
      throw new Error('Pool not found');
    }

    // Parse pool state according to TrustX PoolState struct layout
    const data = account.data;
    let offset = 8; // Skip Anchor account discriminator

    // Parse all Pubkey fields (10 * 32 bytes = 320 bytes)
    const ammConfig = new PublicKey(data.subarray(offset, offset + 32));
    offset += 32;

    const poolCreator = new PublicKey(data.subarray(offset, offset + 32));
    offset += 32;

    const token0Vault = new PublicKey(data.subarray(offset, offset + 32));
    offset += 32;

    const token1Vault = new PublicKey(data.subarray(offset, offset + 32));
    offset += 32;

    const lpMint = new PublicKey(data.subarray(offset, offset + 32));
    offset += 32;

    const token0Mint = new PublicKey(data.subarray(offset, offset + 32));
    offset += 32;

    const token1Mint = new PublicKey(data.subarray(offset, offset + 32));
    offset += 32;

    const token0Program = new PublicKey(data.subarray(offset, offset + 32));
    offset += 32;

    const token1Program = new PublicKey(data.subarray(offset, offset + 32));
    offset += 32;

    const observationKey = new PublicKey(data.subarray(offset, offset + 32));
    offset += 32;

    // Parse single byte fields
    const authBump = data[offset];
    offset += 1;

    const status = data[offset];
    offset += 1;

    const lpMintDecimals = data[offset];
    offset += 1;

    const mint0Decimals = data[offset];
    offset += 1;

    const mint1Decimals = data[offset];
    offset += 1;

    // Parse u64 fields
    const lpSupply = new BN(data.subarray(offset, offset + 8), 'le');
    offset += 8;

    const openTime = new BN(data.subarray(offset, offset + 8), 'le');
    offset += 8;

    const recentEpoch = new BN(data.subarray(offset, offset + 8), 'le');
    offset += 8;

    // Parse creator fee settings
    const creatorFeeOn = data[offset];
    offset += 1;

    const enableCreatorFee = data[offset] !== 0;
    offset += 1;

    // Skip padding1 (6 bytes) and padding (224 bytes)
    offset += 6 + 224;

    // Get vault balances
    const [token0Amount, token1Amount] = await Promise.all([
      this.getTokenAccountBalance(token0Vault),
      this.getTokenAccountBalance(token1Vault)
    ]);

    return {
      id: poolId,
      ammConfig,
      poolCreator,
      token0Vault,
      token1Vault,
      lpMint,
      token0Mint,
      token1Mint,
      token0Program,
      token1Program,
      observationKey,
      status,
      lpSupply,
      openTime,
      token0Amount,
      token1Amount,
      mint0Decimals,
      mint1Decimals,
      lpDecimals: lpMintDecimals,
      creatorFeeOn: creatorFeeOn as CreatorFeeOn,
      enableCreatorFee
    };
  }

  /**
   * Get pool information by token pair
   */
  async getPoolInfoFromRpc(poolId: PublicKey): Promise<{ poolInfo: PoolInfo; poolKeys: any; rpcData: any }> {
    const poolInfo = await this.getRpcPoolInfo(poolId);

    // Generate pool keys (simplified)
    const poolKeys = {
      id: poolInfo.id,
      ammConfig: poolInfo.ammConfig,
      token0Vault: poolInfo.token0Vault,
      token1Vault: poolInfo.token1Vault,
      lpMint: poolInfo.lpMint,
      token0Mint: poolInfo.token0Mint,
      token1Mint: poolInfo.token1Mint,
    };

    const rpcData = {
      baseReserve: poolInfo.token0Amount,
      quoteReserve: poolInfo.token1Amount,
      status: poolInfo.status,
      lpSupply: poolInfo.lpSupply,
    };

    return { poolInfo, poolKeys, rpcData };
  }

  // ============================================================================
  // SWAPPING
  // ============================================================================

  /**
   * Compute swap amount out (matches TrustX program logic)
   */
  async computeAmountOut(params: {
    poolInfo: PoolInfo;
    amountIn: BN;
    mintIn: PublicKey;
    mintOut: PublicKey;
    slippage?: number;
  }): Promise<{ amountOut: BN; minAmountOut: BN; priceImpact: number }> {
    const { poolInfo, amountIn, mintIn, mintOut, slippage = 0.01 } = params;

    // Determine if baseIn (token0 -> token1) or quoteIn (token1 -> token0)
    const baseIn = mintIn.equals(poolInfo.token0Mint);

    if (!baseIn && !mintIn.equals(poolInfo.token1Mint)) {
      throw new Error('Input mint does not match pool');
    }
    if (!baseIn && !mintOut.equals(poolInfo.token0Mint)) {
      throw new Error('Output mint does not match pool');
    }

    const [reserveIn, reserveOut] = baseIn
      ? [poolInfo.token0Amount, poolInfo.token1Amount]
      : [poolInfo.token1Amount, poolInfo.token0Amount];

    // TrustX fee calculation: fees are calculated on INPUT amount (matches program)
    // Calculate total fee (1% of input amount)
    const totalFee = calculateTotalFee(amountIn);

    // Split fees (0.6% creator, 0.4% platform)
    const { creatorFee, platformFee } = splitFees(totalFee);

    // Subtract total fee from input amount (this matches program logic)
    const inputAfterFee = amountIn.sub(totalFee);

    // Constant product formula with fee-adjusted input: (x + dx) * (y - dy) = x * y
    // dy = (y * dx) / (x + dx)
    const amountOut = reserveOut.mul(inputAfterFee).div(reserveIn.add(inputAfterFee));

    // Calculate minimum amount out with slippage
    const slippageBN = new BN(Math.floor(slippage * 10000));
    const minAmountOut = amountOut.mul(new BN(10000).sub(slippageBN)).div(new BN(10000));

    // Price impact calculation (based on fee-adjusted input)
    const priceImpact = inputAfterFee.mul(new BN(100)).div(reserveIn).toNumber() / 100;

    return {
      amountOut,
      minAmountOut,
      priceImpact
    };
  }

  /**
   * Swap tokens in a pool
   */
  /**
   * Swap tokens using base input amount (TrustX swap_base_input)
   */
  async swap(
    user: Keypair,
    params: SwapParams,
    options: {
      sendOptions?: any;
    } = {}
  ): Promise<{ execute: () => Promise<TransactionResult>; transaction: Transaction }> {
    const { poolId, inputMint, outputMint, amountIn, minimumAmountOut } = params;

    const poolInfo = await this.getRpcPoolInfo(poolId);
    const baseIn = inputMint.equals(poolInfo.token0Mint);

    if (!baseIn && !inputMint.equals(poolInfo.token1Mint)) {
      throw new Error('Input mint does not match pool');
    }
    if (!baseIn && !outputMint.equals(poolInfo.token0Mint)) {
      throw new Error('Output mint does not match pool');
    }

    // Get user's token accounts
    const userTokenIn = await getAssociatedTokenAddress(inputMint, user.publicKey);
    const userTokenOut = await getAssociatedTokenAddress(outputMint, user.publicKey);

    // Derive authority PDA (used for vault and LP mint authority)
    const [authority] = PublicKey.findProgramAddressSync(
      [Buffer.from(AUTH_SEED)],
      TRUSTX_PROGRAM_ID
    );

    // Get fee recipient accounts (from amm config)
    const ammConfig = await this.getAmmConfig(poolInfo.ammConfig);
    const platformFeeAccount = await getAssociatedTokenAddress(inputMint, ammConfig.platform_owner);
    const creatorFeeAccount = await getAssociatedTokenAddress(inputMint, ammConfig.creator_owner);

    // Determine token programs (Token vs Token2022)
    const inputTokenProgram = inputMint.equals(poolInfo.token0Mint) ? poolInfo.token0Program : poolInfo.token1Program;
    const outputTokenProgram = outputMint.equals(poolInfo.token0Mint) ? poolInfo.token0Program : poolInfo.token1Program;

    // Build instruction accounts (matching TrustX swap_base_input accounts EXACTLY)
    const accounts = [
      { pubkey: user.publicKey, isSigner: true, isWritable: false },           // payer (user)
      { pubkey: authority, isSigner: false, isWritable: false },                // authority
      { pubkey: poolInfo.ammConfig, isSigner: false, isWritable: false },       // amm_config
      { pubkey: poolId, isSigner: false, isWritable: true },                    // pool_state
      { pubkey: userTokenIn, isSigner: false, isWritable: true },               // input_token_account
      { pubkey: userTokenOut, isSigner: false, isWritable: true },              // output_token_account
      { pubkey: baseIn ? poolInfo.token0Vault : poolInfo.token1Vault, isSigner: false, isWritable: true }, // input_vault
      { pubkey: baseIn ? poolInfo.token1Vault : poolInfo.token0Vault, isSigner: false, isWritable: true }, // output_vault
      { pubkey: inputTokenProgram, isSigner: false, isWritable: false },        // input_token_program
      { pubkey: outputTokenProgram, isSigner: false, isWritable: false },       // output_token_program
      { pubkey: inputMint, isSigner: false, isWritable: false },                // input_token_mint
      { pubkey: outputMint, isSigner: false, isWritable: false },               // output_token_mint
      { pubkey: poolInfo.observationKey, isSigner: false, isWritable: true },   // observation_state
      { pubkey: platformFeeAccount, isSigner: false, isWritable: true },        // platform_fee_account
      { pubkey: creatorFeeAccount, isSigner: false, isWritable: true },         // creator_fee_account
    ];

    // Create swap instruction with proper discriminator and data
    const instruction = new TransactionInstruction({
      programId: TRUSTX_PROGRAM_ID,
      keys: accounts,
      data: this.buildSwapBaseInputData(amountIn, minimumAmountOut)
    });

    // Pre-instructions for ATA creation if needed
    const preInstructions: TransactionInstruction[] = [];

    // Create output token ATA if needed
    try {
      await getAccount(this.connection, userTokenOut);
    } catch {
      preInstructions.push(
        createAssociatedTokenAccountInstruction(
          user.publicKey,
          userTokenOut,
          user.publicKey,
          outputMint,
          outputTokenProgram
        )
      );
    }

    // Create platform fee ATA if needed
    try {
      await getAccount(this.connection, platformFeeAccount);
    } catch {
      preInstructions.push(
        createAssociatedTokenAccountInstruction(
          user.publicKey,
          platformFeeAccount,
          ammConfig.platform_owner,
          inputMint,
          inputTokenProgram
        )
      );
    }

    // Create creator fee ATA if needed
    try {
      await getAccount(this.connection, creatorFeeAccount);
    } catch {
      preInstructions.push(
        createAssociatedTokenAccountInstruction(
          user.publicKey,
          creatorFeeAccount,
          ammConfig.creator_owner,
          inputMint,
          inputTokenProgram
        )
      );
    }

    const transaction = new Transaction().add(...preInstructions, instruction);

    const execute = async (executeOptions?: any): Promise<TransactionResult> => {
      try {
        const signature = await sendAndConfirmTransaction(
          this.connection,
          transaction,
          [user],
          {
            commitment: this.commitment,
            skipPreflight: false,
            ...executeOptions
          }
        );

        return {
          signature,
          success: true
        };
      } catch (error: any) {
        return {
          signature: '',
          success: false,
          error: error.message
        };
      }
    };

    return { execute, transaction };
  }

  /**
   * Swap tokens using base output amount (TrustX swap_base_output)
   */
  async swapBaseOutput(
    user: Keypair,
    params: SwapBaseOutputParams,
    options: {
      sendOptions?: any;
    } = {}
  ): Promise<{ execute: () => Promise<TransactionResult>; transaction: Transaction }> {
    const { poolId, inputMint, outputMint, maximumAmountIn, amountOut } = params;

    const poolInfo = await this.getRpcPoolInfo(poolId);
    const baseIn = inputMint.equals(poolInfo.token0Mint);

    if (!baseIn && !inputMint.equals(poolInfo.token1Mint)) {
      throw new Error('Input mint does not match pool');
    }
    if (!baseIn && !outputMint.equals(poolInfo.token0Mint)) {
      throw new Error('Output mint does not match pool');
    }

    // Get user's token accounts
    const userTokenIn = await getAssociatedTokenAddress(inputMint, user.publicKey);
    const userTokenOut = await getAssociatedTokenAddress(outputMint, user.publicKey);

    // Derive authority PDA (used for vault and LP mint authority)
    const [authority] = PublicKey.findProgramAddressSync(
      [Buffer.from(AUTH_SEED)],
      TRUSTX_PROGRAM_ID
    );

    // Get fee recipient accounts (from amm config)
    const ammConfig = await this.getAmmConfig(poolInfo.ammConfig);
    const platformFeeAccount = await getAssociatedTokenAddress(inputMint, ammConfig.platform_owner);
    const creatorFeeAccount = await getAssociatedTokenAddress(inputMint, ammConfig.creator_owner);

    // Determine token programs (Token vs Token2022)
    const inputTokenProgram = inputMint.equals(poolInfo.token0Mint) ? poolInfo.token0Program : poolInfo.token1Program;
    const outputTokenProgram = outputMint.equals(poolInfo.token0Mint) ? poolInfo.token0Program : poolInfo.token1Program;

    // Build instruction accounts (matching TrustX swap_base_output accounts EXACTLY - same as swap_base_input)
    const accounts = [
      { pubkey: user.publicKey, isSigner: true, isWritable: false },           // payer (user)
      { pubkey: authority, isSigner: false, isWritable: false },                // authority
      { pubkey: poolInfo.ammConfig, isSigner: false, isWritable: false },       // amm_config
      { pubkey: poolId, isSigner: false, isWritable: true },                    // pool_state
      { pubkey: userTokenIn, isSigner: false, isWritable: true },               // input_token_account
      { pubkey: userTokenOut, isSigner: false, isWritable: true },              // output_token_account
      { pubkey: baseIn ? poolInfo.token0Vault : poolInfo.token1Vault, isSigner: false, isWritable: true }, // input_vault
      { pubkey: baseIn ? poolInfo.token1Vault : poolInfo.token0Vault, isSigner: false, isWritable: true }, // output_vault
      { pubkey: inputTokenProgram, isSigner: false, isWritable: false },        // input_token_program
      { pubkey: outputTokenProgram, isSigner: false, isWritable: false },       // output_token_program
      { pubkey: inputMint, isSigner: false, isWritable: false },                // input_token_mint
      { pubkey: outputMint, isSigner: false, isWritable: false },               // output_token_mint
      { pubkey: poolInfo.observationKey, isSigner: false, isWritable: true },   // observation_state
      { pubkey: platformFeeAccount, isSigner: false, isWritable: true },        // platform_fee_account
      { pubkey: creatorFeeAccount, isSigner: false, isWritable: true },         // creator_fee_account
    ];

    // Create swap instruction with proper discriminator and data
    const instruction = new TransactionInstruction({
      programId: TRUSTX_PROGRAM_ID,
      keys: accounts,
      data: this.buildSwapBaseOutputData(maximumAmountIn, amountOut)
    });

    // Pre-instructions for ATA creation if needed
    const preInstructions: TransactionInstruction[] = [];

    // Create output token ATA if needed
    try {
      await getAccount(this.connection, userTokenOut);
    } catch {
      preInstructions.push(
        createAssociatedTokenAccountInstruction(
          user.publicKey,
          userTokenOut,
          user.publicKey,
          outputMint,
          outputTokenProgram
        )
      );
    }

    // Create platform fee ATA if needed
    try {
      await getAccount(this.connection, platformFeeAccount);
    } catch {
      preInstructions.push(
        createAssociatedTokenAccountInstruction(
          user.publicKey,
          platformFeeAccount,
          ammConfig.platform_owner,
          inputMint,
          inputTokenProgram
        )
      );
    }

    // Create creator fee ATA if needed
    try {
      await getAccount(this.connection, creatorFeeAccount);
    } catch {
      preInstructions.push(
        createAssociatedTokenAccountInstruction(
          user.publicKey,
          creatorFeeAccount,
          ammConfig.creator_owner,
          inputMint,
          inputTokenProgram
        )
      );
    }

    const transaction = new Transaction().add(...preInstructions, instruction);

    const execute = async (executeOptions?: any): Promise<TransactionResult> => {
      try {
        const signature = await sendAndConfirmTransaction(
          this.connection,
          transaction,
          [user],
          {
            commitment: this.commitment,
            skipPreflight: false,
            ...executeOptions
          }
        );

        return {
          signature,
          success: true
        };
      } catch (error: any) {
        return {
          signature: '',
          success: false,
          error: error.message
        };
      }
    };

    return { execute, transaction };
  }

  // ============================================================================
  // LIQUIDITY MANAGEMENT
  // ============================================================================

  /**
   * Deposit liquidity into a pool (TrustX deposit - mints LP tokens)
   */
  async deposit(
    user: Keypair,
    params: DepositParams,
    options: {
      sendOptions?: any;
    } = {}
  ): Promise<{ execute: () => Promise<TransactionResult>; transaction: Transaction }> {
    const { poolId, lpTokenAmount, maximumToken0Amount, maximumToken1Amount } = params;

    const poolInfo = await this.getRpcPoolInfo(poolId);

    // Derive authority PDA
    const [authority] = PublicKey.findProgramAddressSync(
      [Buffer.from(AUTH_SEED)],
      TRUSTX_PROGRAM_ID
    );

    // Get user's token accounts
    const userToken0 = await getAssociatedTokenAddress(poolInfo.token0Mint, user.publicKey);
    const userToken1 = await getAssociatedTokenAddress(poolInfo.token1Mint, user.publicKey);
    const userLp = await getAssociatedTokenAddress(poolInfo.lpMint, user.publicKey);

    // Build instruction accounts (matching TrustX deposit accounts EXACTLY)
    const accounts = [
      { pubkey: user.publicKey, isSigner: true, isWritable: false },           // owner
      { pubkey: authority, isSigner: false, isWritable: false },                // authority
      { pubkey: poolId, isSigner: false, isWritable: true },                    // pool_state
      { pubkey: userLp, isSigner: false, isWritable: true },                    // owner_lp_token
      { pubkey: userToken0, isSigner: false, isWritable: true },                // token_0_account
      { pubkey: userToken1, isSigner: false, isWritable: true },                // token_1_account
      { pubkey: poolInfo.token0Vault, isSigner: false, isWritable: true },      // token_0_vault
      { pubkey: poolInfo.token1Vault, isSigner: false, isWritable: true },      // token_1_vault
      { pubkey: TOKEN_PROGRAM_ID, isSigner: false, isWritable: false },         // token_program
      { pubkey: poolInfo.token0Mint, isSigner: false, isWritable: false },      // vault_0_mint
      { pubkey: poolInfo.token1Mint, isSigner: false, isWritable: false },      // vault_1_mint
      { pubkey: poolInfo.lpMint, isSigner: false, isWritable: true },           // lp_mint
    ];

    // Create deposit instruction
    const instruction = new TransactionInstruction({
      programId: TRUSTX_PROGRAM_ID,
      keys: accounts,
      data: this.buildDepositData(lpTokenAmount, maximumToken0Amount, maximumToken1Amount)
    });

    // Pre-instructions for ATA creation
    const preInstructions: TransactionInstruction[] = [];
    try {
      await getAccount(this.connection, userLp);
    } catch {
      preInstructions.push(
        createAssociatedTokenAccountInstruction(
          user.publicKey,
          userLp,
          user.publicKey,
          poolInfo.lpMint
        )
      );
    }

    const transaction = new Transaction().add(...preInstructions, instruction);

    const execute = async (executeOptions?: any): Promise<TransactionResult> => {
      try {
        const signature = await sendAndConfirmTransaction(
          this.connection,
          transaction,
          [user],
          {
            commitment: this.commitment,
            skipPreflight: false,
            ...executeOptions
          }
        );

        return {
          signature,
          success: true
        };
      } catch (error: any) {
        return {
          signature: '',
          success: false,
          error: error.message
        };
      }
    };

    return { execute, transaction };
  }

  /**
   * Withdraw liquidity from a pool
   */
  /**
   * Withdraw liquidity from a pool (TrustX withdraw - burns LP tokens)
   */
  async withdraw(
    user: Keypair,
    params: WithdrawParams,
    options: {
      sendOptions?: any;
    } = {}
  ): Promise<{ execute: () => Promise<TransactionResult>; transaction: Transaction }> {
    const { poolId, lpTokenAmount, minimumToken0Amount, minimumToken1Amount } = params;

    const poolInfo = await this.getRpcPoolInfo(poolId);

    // Derive authority PDA
    const [authority] = PublicKey.findProgramAddressSync(
      [Buffer.from(AUTH_SEED)],
      TRUSTX_PROGRAM_ID
    );

    // Get user's token accounts
    const userToken0 = await getAssociatedTokenAddress(poolInfo.token0Mint, user.publicKey);
    const userToken1 = await getAssociatedTokenAddress(poolInfo.token1Mint, user.publicKey);
    const userLp = await getAssociatedTokenAddress(poolInfo.lpMint, user.publicKey);

    // Build instruction accounts (matching TrustX withdraw accounts EXACTLY)
    const accounts = [
      { pubkey: user.publicKey, isSigner: true, isWritable: false },           // owner
      { pubkey: authority, isSigner: false, isWritable: false },                // authority
      { pubkey: poolId, isSigner: false, isWritable: true },                    // pool_state
      { pubkey: userLp, isSigner: false, isWritable: true },                    // owner_lp_token
      { pubkey: userToken0, isSigner: false, isWritable: true },                // token_0_account
      { pubkey: userToken1, isSigner: false, isWritable: true },                // token_1_account
      { pubkey: poolInfo.token0Vault, isSigner: false, isWritable: true },      // token_0_vault
      { pubkey: poolInfo.token1Vault, isSigner: false, isWritable: true },      // token_1_vault
      { pubkey: TOKEN_PROGRAM_ID, isSigner: false, isWritable: false },         // token_program
      { pubkey: poolInfo.token0Mint, isSigner: false, isWritable: false },      // vault_0_mint
      { pubkey: poolInfo.token1Mint, isSigner: false, isWritable: false },      // vault_1_mint
      { pubkey: poolInfo.lpMint, isSigner: false, isWritable: true },           // lp_mint
    ];

    // Create withdraw instruction
    const instruction = new TransactionInstruction({
      programId: TRUSTX_PROGRAM_ID,
      keys: accounts,
      data: this.buildWithdrawData(lpTokenAmount, minimumToken0Amount, minimumToken1Amount)
    });

    const transaction = new Transaction().add(instruction);

    const execute = async (executeOptions?: any): Promise<TransactionResult> => {
      try {
        const signature = await sendAndConfirmTransaction(
          this.connection,
          transaction,
          [user],
          {
            commitment: this.commitment,
            skipPreflight: false,
            ...executeOptions
          }
        );

        return {
          signature,
          success: true
        };
      } catch (error: any) {
        return {
          signature: '',
          success: false,
          error: error.message
        };
      }
    };

    return { execute, transaction };
  }

  // ============================================================================
  // POOL CREATION
  // ============================================================================

  /**
   * Create a new TrustX pool (TrustX initialize)
   */
  async createPool(
    user: Keypair,
    params: CreatePoolParams,
    options: {
      sendOptions?: any;
    } = {}
  ): Promise<{ execute: () => Promise<TransactionResult>; transaction: Transaction }> {
    const { token0Mint, token1Mint, initAmount0, initAmount1, openTime, configIndex = 0 } = params;

    // Get AMM config
    const ammConfig = await this.ensureAmmConfig(configIndex);

    // Generate PDAs for pool creation
    const [poolId] = PublicKey.findProgramAddressSync(
      [Buffer.from(POOL_SEED), ammConfig.toBuffer(), token0Mint.toBuffer(), token1Mint.toBuffer()],
      TRUSTX_PROGRAM_ID
    );

    const [token0Vault] = PublicKey.findProgramAddressSync(
      [Buffer.from(POOL_VAULT_SEED), poolId.toBuffer(), token0Mint.toBuffer()],
      TRUSTX_PROGRAM_ID
    );

    const [token1Vault] = PublicKey.findProgramAddressSync(
      [Buffer.from(POOL_VAULT_SEED), poolId.toBuffer(), token1Mint.toBuffer()],
      TRUSTX_PROGRAM_ID
    );

    const [lpMint] = PublicKey.findProgramAddressSync(
      [Buffer.from(POOL_LP_MINT_SEED), poolId.toBuffer()],
      TRUSTX_PROGRAM_ID
    );

    const [observationKey] = PublicKey.findProgramAddressSync(
      [Buffer.from('observation'), poolId.toBuffer()],
      TRUSTX_PROGRAM_ID
    );

    // Get user's token accounts
    const userToken0 = await getAssociatedTokenAddress(token0Mint, user.publicKey);
    const userToken1 = await getAssociatedTokenAddress(token1Mint, user.publicKey);

    // Build instruction accounts (matching TrustX initialize accounts)
    // This would need to be implemented based on the actual TrustX initialize instruction
    // For now, return a placeholder since pool creation is complex and usually done by admin
    throw new Error('Pool creation not implemented - pools are typically created by platform admin');

    // Create initialize instruction
    const instruction = new TransactionInstruction({
      programId: TRUSTX_PROGRAM_ID,
      keys: [], // Would need proper accounts
      data: this.buildInitializeData(initAmount0, initAmount1, openTime || new BN(Math.floor(Date.now() / 1000)))
    });

    const transaction = new Transaction().add(instruction);

    const execute = async (executeOptions?: any): Promise<TransactionResult> => {
      try {
        const signature = await sendAndConfirmTransaction(
          this.connection,
          transaction,
          [user],
          {
            commitment: this.commitment,
            skipPreflight: false,
            ...executeOptions
          }
        );

        return {
          signature,
          success: true,
          poolId
        };
      } catch (error: any) {
        return {
          signature: '',
          success: false,
          error: error.message
        };
      }
    };

    return { execute, transaction };
  }

  // ============================================================================
  // UTILITY METHODS
  // ============================================================================

  /**
   * Get AMM config data
   */
  async getAmmConfig(configAddress: PublicKey): Promise<{
    bump: number;
    index: number;
    platform_owner: PublicKey;
    creator_owner: PublicKey;
  }> {
    const accountInfo = await this.connection.getAccountInfo(configAddress);
    if (!accountInfo) {
      throw new Error('AMM config not found');
    }

    // Parse AmmConfig account data (Anchor account layout)
    // Skip 8 bytes for account discriminator
    const data = accountInfo.data.slice(8);
    const bump = data[0];
    const index = data.readUInt16LE(1);
    const platform_owner = new PublicKey(data.slice(3, 35));
    const creator_owner = new PublicKey(data.slice(35, 67));

    return {
      bump,
      index,
      platform_owner,
      creator_owner
    };
  }

  /**
   * Ensure AMM config exists
   */
  private async ensureAmmConfig(configIndex: number = 0): Promise<PublicKey> {
    const [ammConfig] = PublicKey.findProgramAddressSync(
      [Buffer.from(AMM_CONFIG_SEED), new Uint8Array([configIndex])],
      TRUSTX_PROGRAM_ID
    );

    // Check if config exists, create if not
    const account = await this.connection.getAccountInfo(ammConfig);
    if (!account) {
      throw new Error('AMM config creation not implemented - must be created by admin');
    }

    return ammConfig;
  }

  /**
   * Get token account balance
   */
  private async getTokenAccountBalance(tokenAccount: PublicKey): Promise<BN> {
    try {
      const account = await getAccount(this.connection, tokenAccount);
      return new BN(account.amount.toString());
    } catch {
      return new BN(0);
    }
  }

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
  // INSTRUCTION DATA BUILDERS
  // ============================================================================

  /**
   * Build swap_base_input instruction data
   * Based on Anchor instruction discriminator and data layout
   */
  private buildSwapBaseInputData(amountIn: BN, minimumAmountOut: BN): Buffer {
    // Use correct TrustX instruction discriminator
    const discriminator = getDiscriminator('swap_base_input');

    // Instruction data: discriminator (8) + amount_in (8) + minimum_amount_out (8)
    const buffer = Buffer.alloc(8 + 8 + 8);
    discriminator.copy(buffer, 0);
    buffer.writeBigUInt64LE(BigInt(amountIn.toString()), 8);
    buffer.writeBigUInt64LE(BigInt(minimumAmountOut.toString()), 16);

    return buffer;
  }

  /**
   * Build swap_base_output instruction data
   */
  private buildSwapBaseOutputData(maximumAmountIn: BN, amountOut: BN): Buffer {
    // Use correct TrustX instruction discriminator
    const discriminator = getDiscriminator('swap_base_output');

    // Instruction data: discriminator (8) + max_amount_in (8) + amount_out (8)
    const buffer = Buffer.alloc(8 + 8 + 8);
    discriminator.copy(buffer, 0);
    buffer.writeBigUInt64LE(BigInt(maximumAmountIn.toString()), 8);
    buffer.writeBigUInt64LE(BigInt(amountOut.toString()), 16);

    return buffer;
  }

  /**
   * Build deposit instruction data
   */
  private buildDepositData(lpTokenAmount: BN, maximumToken0Amount: BN, maximumToken1Amount: BN): Buffer {
    // Use correct TrustX instruction discriminator
    const discriminator = getDiscriminator('deposit');

    // Instruction data: discriminator (8) + lp_token_amount (8) + max_token_0 (8) + max_token_1 (8)
    const buffer = Buffer.alloc(8 + 8 + 8 + 8);
    discriminator.copy(buffer, 0);
    buffer.writeBigUInt64LE(BigInt(lpTokenAmount.toString()), 8);
    buffer.writeBigUInt64LE(BigInt(maximumToken0Amount.toString()), 16);
    buffer.writeBigUInt64LE(BigInt(maximumToken1Amount.toString()), 24);

    return buffer;
  }

  /**
   * Build withdraw instruction data
   */
  private buildWithdrawData(lpTokenAmount: BN, minimumToken0Amount: BN, minimumToken1Amount: BN): Buffer {
    // Use correct TrustX instruction discriminator
    const discriminator = getDiscriminator('withdraw');

    // Instruction data: discriminator (8) + lp_token_amount (8) + min_token_0 (8) + min_token_1 (8)
    const buffer = Buffer.alloc(8 + 8 + 8 + 8);
    discriminator.copy(buffer, 0);
    buffer.writeBigUInt64LE(BigInt(lpTokenAmount.toString()), 8);
    buffer.writeBigUInt64LE(BigInt(minimumToken0Amount.toString()), 16);
    buffer.writeBigUInt64LE(BigInt(minimumToken1Amount.toString()), 24);

    return buffer;
  }

  /**
   * Build initialize (create pool) instruction data
   */
  private buildInitializeData(initAmount0: BN, initAmount1: BN, openTime: BN): Buffer {
    // Use correct TrustX instruction discriminator
    const discriminator = getDiscriminator('initialize');

    // Instruction data: discriminator (8) + init_amount_0 (8) + init_amount_1 (8) + open_time (8)
    const buffer = Buffer.alloc(8 + 8 + 8 + 8);
    discriminator.copy(buffer, 0);
    buffer.writeBigUInt64LE(BigInt(initAmount0.toString()), 8);
    buffer.writeBigUInt64LE(BigInt(initAmount1.toString()), 16);
    buffer.writeBigUInt64LE(BigInt(openTime.toString()), 24);

    return buffer;
  }
}
