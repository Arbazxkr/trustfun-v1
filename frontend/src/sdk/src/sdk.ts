import {
  Connection,
  PublicKey,
  Keypair,
  Transaction,
  TransactionInstruction,
  sendAndConfirmTransaction,
  Signer,
  Commitment,
  GetProgramAccountsFilter,
  SystemProgram,
  SYSVAR_RENT_PUBKEY
} from '@solana/web3.js';
import {
  TOKEN_PROGRAM_ID,
  ASSOCIATED_TOKEN_PROGRAM_ID,
  MintLayout,
  createAssociatedTokenAccountInstruction as createAssociatedTokenAccountInstructionOfficial
} from '@solana/spl-token';
import BN from 'bn.js';
import { TrustfunUtils } from './utils';

// ============================================================================
// CURVE MATH (Raydium-style)
// ============================================================================

/**
 * Curve math implementation matching OUR lib.rs approach
 * Complex bonding curve calculations that track state changes (NOT simple AMM)
 */
export class Curve {
  /**
   * Calculate tokens received for exact SOL input
   * EXACTLY matches lib.rs get_buy_token_amount_from_sol_amount_quote
   */
  static buyExactIn({
    amountIn, // SOL amount in lamports
    virtualTokenReserves,
    virtualSolReserves,
    realTokenReserves,
    realSolReserves
  }: {
    amountIn: BN;
    virtualTokenReserves: BN;
    virtualSolReserves: BN;
    realTokenReserves: BN;
    realSolReserves: BN;
  }): BN {
    // EXACT lib.rs implementation: get_buy_token_amount_from_sol_amount_quote
    if (amountIn.isZero()) {
      return new BN(0);
    }

    const inputAmount = amountIn.toNumber();
    const currentSolInvested = realSolReserves.toNumber();
    const virtualTokenReservesNum = Number(virtualTokenReserves.toString());
    const virtualSolReservesNum = Number(virtualSolReserves.toString());

    // Calculate K = virtual_sol_reserves * virtual_token_reserves
    const constantK = virtualSolReservesNum * virtualTokenReservesNum;

    // Calculate tokens for current SOL invested
    const xCurrent = currentSolInvested;
    const denominatorCurrent = virtualSolReservesNum + xCurrent;
    if (denominatorCurrent === 0) return new BN(0);
    const kTermCurrent = (constantK * 1_000_000_000) / denominatorCurrent;
    const currentTokens = (virtualTokenReservesNum * 1_000_000_000) - kTermCurrent;

    // Calculate tokens for current SOL + new SOL
    const totalSolInvested = currentSolInvested + inputAmount;
    const xTotal = totalSolInvested;
    const denominatorTotal = virtualSolReservesNum + xTotal;
    if (denominatorTotal === 0) return new BN(0);
    const kTermTotal = (constantK * 1_000_000_000) / denominatorTotal;
    const totalTokens = (virtualTokenReservesNum * 1_000_000_000) - kTermTotal;

    // Return incremental tokens (total_tokens - current_tokens)
    const incrementalTokens = Math.max(0, totalTokens - currentTokens);
    const result = Math.floor(incrementalTokens / 1_000_000_000);

    return new BN(result);
  }

  /**
   * Calculate SOL received for exact token input
   * Matches lib.rs approach: state difference calculation with high precision
   */
  static sellExactIn({
    amountIn, // Token amount
    virtualTokenReserves,
    virtualSolReserves,
    realTokenReserves,
    realSolReserves
  }: {
    amountIn: BN;
    virtualTokenReserves: BN;
    virtualSolReserves: BN;
    realTokenReserves: BN;
    realSolReserves: BN;
  }): BN {
    // State difference approach (like buyExactIn) but for selling
    if (amountIn.isZero()) {
      return new BN(0);
    }

    const inputAmount = amountIn.toNumber();
    const currentTokensSold = realTokenReserves.toNumber();
    const virtualTokenReservesNum = Number(virtualTokenReserves.toString());
    const virtualSolReservesNum = Number(virtualSolReserves.toString());

    // Calculate K = virtual_sol_reserves * virtual_token_reserves
    const constantK = virtualSolReservesNum * virtualTokenReservesNum;

    // Use higher precision scaling (1e18 like updated lib.rs)
    const SCALE = 1_000_000_000_000_000_000; // 1e18

    // Calculate SOL for current token supply (before sell)
    const xCurrent = currentTokensSold;
    const denominatorCurrent = virtualTokenReservesNum + xCurrent;
    if (denominatorCurrent === 0) return new BN(0);
    const kTermCurrent = (constantK * SCALE) / denominatorCurrent;
    const currentSol = (virtualSolReservesNum * SCALE) - kTermCurrent;

    // Calculate SOL for current tokens + tokens being sold (after sell)
    const totalTokensSold = currentTokensSold + inputAmount;
    const xTotal = totalTokensSold;
    const denominatorTotal = virtualTokenReservesNum + xTotal;
    if (denominatorTotal === 0) return new BN(0);
    const kTermTotal = (constantK * SCALE) / denominatorTotal;
    const totalSol = (virtualSolReservesNum * SCALE) - kTermTotal;

    // Return incremental SOL (current_sol - total_sol) - sell reduces SOL in pool
    const incrementalSol = Math.max(0, currentSol - totalSol);
    const result = Math.floor(incrementalSol / SCALE);

    return new BN(result);
  }

  /**
   * Get current price from reserves (SOL per token)
   */
  static getPrice({
    virtualTokenReserves,
    virtualSolReserves,
    realTokenReserves,
    realSolReserves,
    tokenDecimals = 6,
    solDecimals = 9
  }: {
    virtualTokenReserves: BN;
    virtualSolReserves: BN;
    realTokenReserves: BN;
    realSolReserves: BN;
    tokenDecimals?: number;
    solDecimals?: number;
  }): number {
    // Use the same logic as buyExactIn with a tiny amount to get price
    const tinyAmount = new BN(1000); // 1000 lamports = 0.000001 SOL
    const tinyTokens = this.buyExactIn({
      amountIn: tinyAmount,
      virtualTokenReserves,
      virtualSolReserves,
      realTokenReserves,
      realSolReserves
    });

    if (tinyTokens.isZero()) return 0;

    // Price = SOL amount / token amount, adjusted for decimals
    const price = tinyAmount.toNumber() / tinyTokens.toNumber();
    return price * Math.pow(10, tokenDecimals - solDecimals);
  }
}

// ============================================================================
// RETRY UTILITIES (Raydium-style)
// ============================================================================

// Simplified SDK - Raydium relies on SDK v2's built-in reliability, no custom retry logic needed

// Helper functions for older @solana/spl-token versions
function getAssociatedTokenAddress(mint: PublicKey, owner: PublicKey): PublicKey {
  return PublicKey.findProgramAddressSync(
    [
      owner.toBuffer(),
      TOKEN_PROGRAM_ID.toBuffer(),
      mint.toBuffer(),
    ],
    ASSOCIATED_TOKEN_PROGRAM_ID
  )[0];
}

function createAssociatedTokenAccountInstructionCustom(
  payer: PublicKey,
  associatedToken: PublicKey,
  owner: PublicKey,
  mint: PublicKey
): TransactionInstruction {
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

async function getAccount(connection: Connection, tokenAccount: PublicKey) {
  const account = await connection.getAccountInfo(tokenAccount);
  if (!account) {
    throw new Error('Token account not found');
  }

  // Simple parsing for amount (this is simplified)
  const amount = new BN(account.data.subarray(64, 72), 'le');

  return {
    amount,
    owner: new PublicKey(account.data.subarray(32, 64)),
    mint: new PublicKey(account.data.subarray(0, 32))
  };
}

import {
  Trustfun_PROGRAM_ID,
  pda,
  Global,
  BondingCurve,
  TokenInfo,
  TransactionResult,
  TradeQuote,
  TokenMetrics,
  CreateTokenParams,
  BuyTokensParams,
  SellTokensParams,
  TrustxPoolAccounts
} from './types';

import {
  getBuyQuote,
  getSellQuote,
  getCurrentPrice,
  getTokenMetrics,
  isBondingCurveComplete,
  getProgressPercentage
} from './calculations';

import { TrustfunInstructions, TrustfunHelpers } from './instructions';
import { TrustfunEvents, TrustfunEventListener } from './events';
import { TrustXDexService } from './trustx-dex';
import { LiquidityService } from './liquidity';
import { TokenDiscoveryService } from './token-discovery';
import { ApiService } from './api-client';

// ============================================================================
// INTERFACES
// ============================================================================

/**
 * Required TrustX accounts for migration operations
 */
export interface MigrationTrustXAccounts {
  /** TrustX program ID */
  trustxProgram: PublicKey;
  /** TrustX AMM config account */
  trustxAmmConfig: PublicKey;
  /** TrustX pool account */
  trustxPool: PublicKey;
  /** TrustX LP token mint */
  trustxLpMint: PublicKey;
  /** TrustX token vault */
  trustxTokenVault: PublicKey;
  /** TrustX WSOL vault */
  trustxWsolVault: PublicKey;
  /** TrustX observation state */
  trustxObservationState: PublicKey;
  /** WSOL mint address */
  wsolMint: PublicKey;
}

// ============================================================================
// MAIN Trustfun SDK CLASS
// ============================================================================

export class TrustfunSDK {

  private connection: Connection;
  private eventListener: TrustfunEventListener;
  private options: {
    commitment?: Commitment;
    apiBaseURL?: string;
    apiTimeout?: number;
    logApiRequests?: boolean;
    signTransaction?: (tx: Transaction) => Promise<Transaction>;
    signAllTransactions?: (txs: Transaction[]) => Promise<Transaction[]>;
    walletSigner?: (tx: Transaction) => Promise<Transaction>;
  };
  public trustx: TrustXDexService;
  public liquidity: LiquidityService;
  public token: TokenDiscoveryService;
  public api: ApiService;

  constructor(
    connection: Connection,
    options: {
      commitment?: Commitment;
      apiBaseURL?: string;
      apiTimeout?: number;
      logApiRequests?: boolean;
      // Wallet adapter support (new)
      signTransaction?: (tx: Transaction) => Promise<Transaction>;
      signAllTransactions?: (txs: Transaction[]) => Promise<Transaction[]>;
      walletSigner?: (tx: Transaction) => Promise<Transaction>; // For backward compatibility
    } = {}
  ) {
    this.connection = connection;
    this.options = options;
    this.eventListener = new TrustfunEventListener();
    this.api = new ApiService({
      baseURL: options.apiBaseURL,
      timeout: options.apiTimeout,
      logRequests: options.logApiRequests
    });
    this.token = new TokenDiscoveryService(connection, this.api);
    this.trustx = new TrustXDexService(connection, options);
    this.liquidity = new LiquidityService(connection, this.api, options);
  }

  // ============================================================================
  // CONNECTION & BASIC UTILITIES
  // ============================================================================

  /**
   * Get the connection instance
   */
  getConnection(): Connection {
    return this.connection;
  }

  /**
   * Add event listener
   */
  addEventListener(listener: any): void {
    this.eventListener.addListener(listener);
  }

  /**
   * Remove event listener
   */
  removeEventListener(listener: any): void {
    this.eventListener.removeListener(listener);
  }

  // ============================================================================
  // GLOBAL STATE MANAGEMENT
  // ============================================================================

  /**
   * Get global state
   */
  async getGlobalState(): Promise<Global> {
    const account = await this.connection.getAccountInfo(pda.global);

    if (!account) {
      throw new Error('Global state not found');
    }

    return this.deserializeGlobal(account.data);
  }

  /**
   * Initialize global state (admin function)
   */
  async initializeGlobalState(
    authority: Keypair,
    platformTreasury: PublicKey,
    platformWallet: PublicKey,
    options: {
      sendOptions?: any;
    } = {}
  ): Promise<TransactionResult> {
    const instruction = TrustfunInstructions.initializeGlobalState(
      {
        global: pda.global,
        authority: authority.publicKey
      },
      {
        platformTreasury,
        platformWallet
      }
    );

    return this.sendTransaction([instruction], [authority], options.sendOptions);
  }

  /**
   * Update global parameters (admin function)
   */
  async setParams(
    authority: Keypair,
    creatorFeeBps: BN,
    platformFeeBps: BN,
    trustxSolAmount: BN,
    trustxTokenAmount: BN,
    options: {
      sendOptions?: any;
    } = {}
  ): Promise<TransactionResult> {
    const instruction = TrustfunInstructions.setParams(
      {
        global: pda.global,
        authority: authority.publicKey
      },
      {
        creatorFeeBps,
        platformFeeBps,
        trustxSolAmount,
        trustxTokenAmount
      }
    );

    return this.sendTransaction([instruction], [authority], options.sendOptions);
  }

  /**
   * Update addresses (admin function)
   */
  async updateAddresses(
    authority: Keypair,
    newFeeRecipient: PublicKey,
    newPlatformTreasury: PublicKey,
    newPlatformWallet: PublicKey,
    options: {
      sendOptions?: any;
    } = {}
  ): Promise<TransactionResult> {
    const instruction = TrustfunInstructions.updateAddresses(
      {
        global: pda.global,
        authority: authority.publicKey
      },
      {
        newFeeRecipient,
        newPlatformTreasury,
        newPlatformWallet
      }
    );

    return this.sendTransaction([instruction], [authority], options.sendOptions);
  }

  // ============================================================================
  // TOKEN MANAGEMENT
  // ============================================================================

  /**
   * Create a new token with bonding curve
   */
  async createToken(
    user: Keypair,
    name: string,
    symbol: string,
    uri: string,
    tokenCreator: PublicKey,
    options: {
      sendOptions?: any;
      mintKeypair?: Keypair; // Optional pre-generated mint keypair (for vanity addresses)
    } = {}
  ): Promise<{ mint: PublicKey; transactionResult: TransactionResult }> {
    const mint = options.mintKeypair || Keypair.generate();
    const accounts = TrustfunHelpers.getCreateTokenAccounts(
      mint.publicKey,
      user.publicKey,
      tokenCreator
    );

    const instruction = TrustfunInstructions.createToken(accounts, {
      name,
      symbol,
      uri,
      tokenCreator
    });

    // Create associated token account for user if it doesn't exist
    const userTokenAccount = await getAssociatedTokenAddress(
      mint.publicKey,
      user.publicKey
    );

    const createUserAtaIx = createAssociatedTokenAccountInstructionOfficial(
      user.publicKey,
      userTokenAccount,
      user.publicKey,
      mint.publicKey,
      TOKEN_PROGRAM_ID
    );

    const transactionResult = await this.sendTransaction(
      [createUserAtaIx, instruction],
      [user, mint],
      options.sendOptions
    );

    return {
      mint: mint.publicKey,
      transactionResult
    };
  }

  /**
   * Get bonding curve state
   */
  async getBondingCurve(mint: PublicKey): Promise<BondingCurve> {
    const bondingCurveAddress = pda.bondingCurve(mint);
    const account = await this.connection.getAccountInfo(bondingCurveAddress);

    if (!account) {
      throw new Error('Bonding curve not found');
    }

    return this.deserializeBondingCurve(account.data);
  }


  // ============================================================================
  // TRADING FUNCTIONS
  // ============================================================================

  /**
   * Get buy quote
   */
  async getBuyQuote(
    mint: PublicKey,
    solAmount: BN,
    slippageTolerance: number = 0.01
  ): Promise<TradeQuote> {
    const [global, bondingCurve] = await Promise.all([
      this.getGlobalState(),
      this.getBondingCurve(mint)
    ]);

    return getBuyQuote(
      {
        creatorFeeBps: global.creatorFeeBps,
        platformFeeBps: global.platformFeeBps
      },
      {
        virtualTokenReserves: global.initialVirtualTokenReserves,
        virtualSolReserves: global.initialVirtualSolReserves,
        realTokenReserves: bondingCurve.realTokenReserves,
        realSolReserves: bondingCurve.realSolReserves,
        currentSolInvested: bondingCurve.currentSolInvested
      },
      solAmount,
      slippageTolerance
    );
  }

  /**
   * Get sell quote
   */
  async getSellQuote(
    mint: PublicKey,
    tokenAmount: BN,
    slippageTolerance: number = 0.01
  ): Promise<TradeQuote> {
    const [global, bondingCurve] = await Promise.all([
      this.getGlobalState(),
      this.getBondingCurve(mint)
    ]);

    return getSellQuote(
      {
        creatorFeeBps: global.creatorFeeBps,
        platformFeeBps: global.platformFeeBps
      },
      {
        virtualTokenReserves: global.initialVirtualTokenReserves,
        virtualSolReserves: global.initialVirtualSolReserves,
        realTokenReserves: bondingCurve.realTokenReserves,
        realSolReserves: bondingCurve.realSolReserves,
        currentSolInvested: bondingCurve.currentSolInvested
      },
      tokenAmount,
      slippageTolerance
    );
  }

  /**
   * Buy tokens
   */
  async buyTokens(
    user: PublicKey, // Wallet adapter only - no programmatic keypairs for trading
    mint: PublicKey,
    maxSolCost: BN,
    slippage: BN, // Slippage in basis points (like Raydium)
    options: {
      sendOptions?: any;
      createAtaIfNeeded?: boolean;
    } = {}
  ): Promise<TransactionResult> {
    // Fetch real-time token info from RPC (like Raydium)
    const mintInfo = await this.getTokenInfo(mint);

    const [global, bondingCurve] = await Promise.all([
      this.getGlobalState(),
      this.getBondingCurve(mint)
    ]);

    // Check if bonding curve is complete
    if (bondingCurve.complete) {
      throw new Error('Bonding curve is complete - token has migrated to DEX');
    }

    // Use Raydium-style curve math
    const expectedTokens = Curve.buyExactIn({
      amountIn: maxSolCost,
      virtualTokenReserves: global.initialVirtualTokenReserves,
      virtualSolReserves: global.initialVirtualSolReserves,
      realTokenReserves: bondingCurve.realTokenReserves,
      realSolReserves: bondingCurve.currentSolInvested
    });

    // Apply slippage (like Raydium)
    const slippagePercent = slippage.toNumber() / 10000; // Convert basis points to percentage
    const minTokensOut = new BN(Math.floor(expectedTokens.toNumber() * (1 - slippagePercent)));

    const userTokenAccount = await getAssociatedTokenAddress(
      mint,
      user
    );

    // Create ATA if needed
    let preInstructions: TransactionInstruction[] = [];
    if (options.createAtaIfNeeded) {
      try {
        await getAccount(this.connection, userTokenAccount);
      } catch {
        preInstructions.push(
          createAssociatedTokenAccountInstructionOfficial(
            user,
            userTokenAccount,
            user,
            mint,
            TOKEN_PROGRAM_ID
          )
        );
      }
    }

    const accounts = TrustfunHelpers.getBuyTokensAccounts(
      mint,
      user,
      global,
      bondingCurve
    );

    const instruction = TrustfunInstructions.buyTokens(accounts, {
      minTokensOut,
      maxSolCost
    });

    return this.sendWalletTransaction(
      [...preInstructions, instruction],
      user,
      options.sendOptions
    );
  }

  /**
   * Get real-time token info from RPC (like Raydium's token.getTokenInfo)
   */
  async getTokenInfo(mint: PublicKey): Promise<any> {
    // Get account info from RPC (SDK v2 handles reliability)
    const accountInfo = await this.connection.getAccountInfo(mint);

    if (!accountInfo) {
      throw new Error('Token mint not found');
    }

    // Decode mint data
    const mintData = MintLayout.decode(accountInfo.data);

    // Check for token extensions (like Raydium)
    const extensions = this.parseTokenExtensions(accountInfo.data, mintData);

    return {
      address: mint.toString(),
      mint,
      decimals: mintData.decimals,
      extensions
    };
  }

  /**
   * Parse token extensions from account data (like Raydium)
   */
  private parseTokenExtensions(accountData: Buffer, mintData: any): any {
    // Basic implementation - can be extended for full token extensions support
    return {
      feeConfig: null, // Placeholder for transfer fee config
      // Add more extensions as needed
    };
  }

  /**
   * Calculate expected tokens received for buying with SOL
   * EXACTLY matches the program's get_buy_token_amount_from_sol_amount_quote logic
   */
  async getBuyAmount(mint: PublicKey, solAmountLamports: BN): Promise<BN> {
    const bondingCurve = await this.getBondingCurve(mint);
    const global = await this.getGlobalState();

    if (solAmountLamports.isZero()) {
      return new BN(0);
    }

    // EXACT replica of program's get_buy_token_amount_from_sol_amount_quote
    const inputAmount = solAmountLamports.toNumber();
    const currentSolInvested = bondingCurve.currentSolInvested.toNumber();
    const virtualTokenReserves = Number(global.initialVirtualTokenReserves.toString());
    const virtualSolReserves = Number(global.initialVirtualSolReserves.toString());

    // Calculate K = virtual_sol_reserves * virtual_token_reserves
    const constantK = virtualSolReserves * virtualTokenReserves;

    // Calculate tokens for current SOL invested
    const xCurrent = currentSolInvested;
    const denominatorCurrent = virtualSolReserves + xCurrent;
    if (denominatorCurrent === 0) throw new Error('Division by zero');
    const kTermCurrent = (constantK * 1_000_000_000) / denominatorCurrent;
    const currentTokens = (virtualTokenReserves * 1_000_000_000) - kTermCurrent;

    // Calculate tokens for current SOL + new SOL
    const totalSolInvested = currentSolInvested + inputAmount;
    const xTotal = totalSolInvested;
    const denominatorTotal = virtualSolReserves + xTotal;
    if (denominatorTotal === 0) throw new Error('Division by zero');
    const kTermTotal = (constantK * 1_000_000_000) / denominatorTotal;
    const totalTokens = (virtualTokenReserves * 1_000_000_000) - kTermTotal;

    // Return incremental tokens (total_tokens - current_tokens)
    const incrementalTokens = Math.max(0, totalTokens - currentTokens);
    const result = Math.floor(incrementalTokens / 1_000_000_000);

    // Cap at available real tokens
    const maxTokens = bondingCurve.realTokenReserves.toNumber();
    return new BN(Math.min(result, maxTokens));
  }

  /**
   * Calculate expected SOL received for selling tokens
   * EXACTLY matches the program's get_sell_sol_amount_from_token_amount_quote logic
   */
  async getSellAmount(mint: PublicKey, tokenAmount: BN): Promise<BN> {
    if (tokenAmount.isZero()) {
      return new BN(0);
    }

    const bondingCurve = await this.getBondingCurve(mint);
    const global = await this.getGlobalState();

    // EXACT replica of program's get_sell_sol_amount_from_token_amount_quote
    const inputAmount = tokenAmount.toNumber();
    const currentSolInvested = bondingCurve.currentSolInvested.toNumber(); // in lamports
    const virtualTokenReserves = Number(global.initialVirtualTokenReserves.toString());
    const virtualSolReserves = Number(global.initialVirtualSolReserves.toString()); // in lamports

    // Ensure we have enough tokens to sell
    if (inputAmount > bondingCurve.realTokenReserves.toNumber()) {
      throw new Error('Insufficient tokens to sell');
    }

    // Variables (matching program naming)
    const x0Lamports = currentSolInvested;  // current SOL invested, in lamports
    const deltaT = inputAmount;             // tokens to sell, in base units (6 decimals)
    const a = virtualTokenReserves;         // virtual token reserve
    const bLamports = virtualSolReserves;   // virtual SOL reserve, in lamports

    // K = A * B (both in their respective units)
    const k = a * bLamports;

    // Use 1e18 scaling to preserve precision (exactly like program)
    const scale = 1_000_000_000_000_000_000;

    // Step 1: Calculate 1/(B + x0) with scaling
    const bPlusX0 = bLamports + x0Lamports;
    if (bPlusX0 === 0) throw new Error('Division by zero');
    const invStart = scale / bPlusX0;

    // Step 2: Calculate Δt/K with scaling
    const deltaTScaled = (deltaT * scale) / k;

    // Step 3: Calculate 1/(B + x0) + Δt/K
    const invEnd = invStart + deltaTScaled;
    if (invEnd === 0) throw new Error('Division by zero');

    // Step 4: Calculate x1 = 1 / (1/(B + x1)) - B
    const x1Scaled = scale / invEnd;
    const x1Lamports = Math.max(0, x1Scaled - bLamports);

    // Step 5: Calculate gross payout = x0 - x1 (both in lamports)
    if (x1Lamports >= x0Lamports) {
      return new BN(0); // No payout if x1 >= x0
    }

    const dx = x0Lamports - x1Lamports;

    // Return gross payout in lamports (before fees)
    const payoutGross = Math.max(0, dx);

    // Safety check: minimum 1 lamport
    return new BN(Math.max(1, payoutGross));
  }

  /**
   * Sell tokens
   */
  async sellTokens(
    user: PublicKey, // Wallet adapter only - no programmatic keypairs for trading
    mint: PublicKey,
    amount: BN,
    slippage: BN, // Slippage in basis points (like Raydium)
    options: {
      sendOptions?: any;
      trustxAccounts?: TrustxPoolAccounts;
    } = {}
  ): Promise<TransactionResult> {
    // Fetch real-time token info from RPC (like Raydium)
    const mintInfo = await this.getTokenInfo(mint);

    const [global, bondingCurve] = await Promise.all([
      this.getGlobalState(),
      this.getBondingCurve(mint)
    ]);

    // Check if bonding curve is complete
    if (bondingCurve.complete) {
      throw new Error('Bonding curve is complete - token has migrated to DEX');
    }

    // Check if token has migrated to TrustX or is still on bonding curve
    let minSolReceived: BN;

    if (options?.trustxAccounts) {
      // Token has migrated - use TrustX DEX sell logic
      throw new Error('TrustX DEX selling not implemented yet');
    } else {
      // Token is still on bonding curve - use curve math
      const expectedSol = Curve.sellExactIn({
        amountIn: amount,
        virtualTokenReserves: global.initialVirtualTokenReserves,
        virtualSolReserves: global.initialVirtualSolReserves,
        realTokenReserves: bondingCurve.realTokenReserves,
        realSolReserves: bondingCurve.currentSolInvested
      });

      // Apply slippage (like Raydium)
      const slippagePercent = slippage.toNumber() / 10000; // Convert basis points to percentage
      minSolReceived = new BN(Math.floor(expectedSol.toNumber() * (1 - slippagePercent)));
    }

    const accounts = TrustfunHelpers.getSellTokensAccounts(
      mint,
      user,
      global,
      bondingCurve,
      options?.trustxAccounts
    );

    const instruction = TrustfunInstructions.sellTokens(accounts, {
      amount,
      minSolReceived
    });

    return this.sendWalletTransaction([instruction], user, options.sendOptions);
  }

  // ============================================================================
  // MIGRATION FUNCTIONS
  // ============================================================================

  /**
   * Trigger migration to TrustX DEX
   *
   * @param user - The user keypair that will sign the transaction
   * @param mint - The token mint address to migrate
   * @param trustxAccounts - Complete set of TrustX accounts required for migration
   * @param options - Additional options including platform custody accounts and send options
   * @param options.platformTokenCustody - Platform's token custody account with real balances
   * @param options.platformWsolAccount - Platform's WSOL account with real balances
   * @param options.platformLpCustody - Platform's LP token custody account with real balances
   * @param options.sendOptions - Transaction send options
   * @returns Promise resolving to transaction result
   */
  async triggerMigration(
    user: Keypair,
    mint: PublicKey,
    trustxAccounts: MigrationTrustXAccounts,
    options: {
      sendOptions?: any;
      platformTokenCustody: PublicKey;
      platformWsolAccount: PublicKey;
      platformLpCustody: PublicKey;
    }
  ): Promise<TransactionResult> {
    const [global, bondingCurve] = await Promise.all([
      this.getGlobalState(),
      this.getBondingCurve(mint)
    ]);

    // Verify migration conditions
    if (!bondingCurve.complete) {
      throw new Error('Bonding curve is not complete');
    }

    if (!bondingCurve.realTokenReserves.isZero()) {
      throw new Error('Bonding curve still has tokens');
    }

    if (bondingCurve.realSolReserves.isZero()) {
      throw new Error('No reserves to migrate');
    }

    // Build accounts for migration
    const accounts = {
      global: pda.global,
      bondingCurve: pda.bondingCurve(mint),
      mint,
      associatedBondingCurve: TrustfunHelpers.getAssociatedTokenAddress(
        mint,
        pda.bondingCurve(mint)
      ),
      platformTreasury: global.platformTreasury,
      platformWallet: global.platformWallet,
      platformTokenCustody: options.platformTokenCustody,
      platformWsolAccount: options.platformWsolAccount,
      platformLpCustody: options.platformLpCustody,
      trustxProgram: trustxAccounts.trustxProgram,
      trustxAmmConfig: trustxAccounts.trustxAmmConfig,
      trustxPool: trustxAccounts.trustxPool,
      trustxLpMint: trustxAccounts.trustxLpMint,
      trustxTokenVault: trustxAccounts.trustxTokenVault,
      trustxWsolVault: trustxAccounts.trustxWsolVault,
      trustxObservationState: trustxAccounts.trustxObservationState,
      wsolMint: trustxAccounts.wsolMint,
      systemProgram: SystemProgram.programId,
      tokenProgram: TOKEN_PROGRAM_ID
    };

    const instruction = TrustfunInstructions.triggerMigration(accounts);

    return this.sendTransaction([instruction], [user], options.sendOptions);
  }

  // ============================================================================
  // UTILITY FUNCTIONS
  // ============================================================================

  /**
   * Get current price for a token
   */
  async getCurrentPrice(mint: PublicKey): Promise<number> {
    const [global, bondingCurve] = await Promise.all([
      this.getGlobalState(),
      this.getBondingCurve(mint)
    ]);

    return getCurrentPrice({
      virtualTokenReserves: global.initialVirtualTokenReserves,
      virtualSolReserves: global.initialVirtualSolReserves,
      realTokenReserves: bondingCurve.realTokenReserves,
      realSolReserves: bondingCurve.realSolReserves,
      currentSolInvested: bondingCurve.currentSolInvested
    });
  }

  /**
   * Get token metrics
   */
  async getTokenMetrics(mint: PublicKey): Promise<TokenMetrics> {
    const [global, bondingCurve] = await Promise.all([
      this.getGlobalState(),
      this.getBondingCurve(mint)
    ]);

    return getTokenMetrics({
      virtualTokenReserves: global.initialVirtualTokenReserves,
      virtualSolReserves: global.initialVirtualSolReserves,
      realTokenReserves: bondingCurve.realTokenReserves,
      realSolReserves: bondingCurve.realSolReserves,
      currentSolInvested: bondingCurve.currentSolInvested
    });
  }

  /**
   * Check if bonding curve is complete
   */
  async isBondingCurveComplete(mint: PublicKey): Promise<boolean> {
    const bondingCurve = await this.getBondingCurve(mint);
    return isBondingCurveComplete({
      virtualTokenReserves: new BN(0), // Not needed for completion check
      virtualSolReserves: new BN(0),
      realTokenReserves: bondingCurve.realTokenReserves,
      realSolReserves: bondingCurve.realSolReserves,
      currentSolInvested: bondingCurve.currentSolInvested
    });
  }

  /**
   * Get bonding curve progress percentage
   */
  async getProgressPercentage(mint: PublicKey): Promise<number> {
    const [global, bondingCurve] = await Promise.all([
      this.getGlobalState(),
      this.getBondingCurve(mint)
    ]);

    return getProgressPercentage({
      virtualTokenReserves: global.initialVirtualTokenReserves,
      virtualSolReserves: global.initialVirtualSolReserves,
      realTokenReserves: bondingCurve.realTokenReserves,
      realSolReserves: bondingCurve.realSolReserves,
      currentSolInvested: bondingCurve.currentSolInvested
    });
  }

  /**
   * Get all tokens created on the platform
   */
  async getAllTokens(): Promise<TokenInfo[]> {
    const accounts = await this.connection.getProgramAccounts(Trustfun_PROGRAM_ID, {
      filters: [
        {
          dataSize: 72 // BondingCurve account size
        }
      ]
    });

    const tokens: TokenInfo[] = [];
    for (const account of accounts) {
      try {
        const bondingCurve = this.deserializeBondingCurve(account.account.data);
        const mint = this.bondingCurveToMint(account.pubkey);

        const tokenInfo = await this.getTokenInfo(mint);
        if (tokenInfo) {
          tokens.push(tokenInfo);
        }
      } catch (error) {
        // Skip invalid accounts
        continue;
      }
    }

    return tokens;
  }

  // ============================================================================
  // PRIVATE HELPER METHODS
  // ============================================================================

  private async sendTransaction(
    instructions: TransactionInstruction[],
    signers: Signer[],
    sendOptions?: any
  ): Promise<TransactionResult> {
    const transaction = new Transaction().add(...instructions);

    try {
      const signature = await sendAndConfirmTransaction(
        this.connection,
        transaction,
        signers,
        sendOptions || {
          commitment: 'confirmed',
          skipPreflight: false
        }
      );

      // Get transaction response for event processing
      const transactionResponse = await this.connection.getTransaction(signature, {
        commitment: 'confirmed'
      });

      if (transactionResponse) {
        this.eventListener.processTransaction(transactionResponse);
      }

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
  }

  /**
   * Send transaction with wallet adapter support (PublicKey only for trading)
   */
  private async sendWalletTransaction(
    instructions: TransactionInstruction[],
    signer: PublicKey,
    sendOptions?: any
  ): Promise<TransactionResult> {
    let signedTransaction: Transaction | undefined;

    try {
      // Get latest blockhash (SDK v2 handles reliability)
      const { blockhash } = await this.connection.getLatestBlockhash();

      const transaction = new Transaction().add(...instructions);
      transaction.recentBlockhash = blockhash;
      transaction.feePayer = signer;

      // Wallet adapter signing
      const signerFn = this.options.signTransaction || this.options.walletSigner;
      if (!signerFn) {
        throw new Error('Wallet signer not configured. Initialize SDK with signTransaction or walletSigner option.');
      }

      // Sign transaction (wallet handles its own reliability)
      signedTransaction = await signerFn(transaction);

      // Return signed transaction for external submission (like Raydium)
      // Let the frontend retry logic handle submission and confirmation
      return {
        signature: '', // Will be set by retry logic
        success: true,
        signedTransaction: signedTransaction
      };
    } catch (error: any) {
      console.error('Transaction failed after retries:', error);
      return {
        signature: '',
        success: false,
        error: error.message,
        signedTransaction: undefined
      };
    }
  }

  private deserializeGlobal(data: Buffer): Global {
    // Simplified deserialization - would need proper borsh deserialization
    let offset = 8; // Skip discriminator

    const initialized = data[offset] !== 0;
    offset += 1;

    const authority = new PublicKey(data.subarray(offset, offset + 32));
    offset += 32;

    const feeRecipient = new PublicKey(data.subarray(offset, offset + 32));
    offset += 32;

    const initialVirtualTokenReserves = new BN(data.subarray(offset, offset + 8), 'le');
    offset += 8;

    const initialVirtualSolReserves = new BN(data.subarray(offset, offset + 8), 'le');
    offset += 8;

    const initialRealTokenReserves = new BN(data.subarray(offset, offset + 8), 'le');
    offset += 8;

    const tokenTotalSupply = new BN(data.subarray(offset, offset + 8), 'le');
    offset += 8;

    const creatorFeeBps = new BN(data.subarray(offset, offset + 8), 'le');
    offset += 8;

    const platformFeeBps = new BN(data.subarray(offset, offset + 8), 'le');
    offset += 8;

    const trustxSolAmount = new BN(data.subarray(offset, offset + 8), 'le');
    offset += 8;

    const trustxTokenAmount = new BN(data.subarray(offset, offset + 8), 'le');
    offset += 8;

    const platformTreasury = new PublicKey(data.subarray(offset, offset + 32));
    offset += 32;

    const platformWallet = new PublicKey(data.subarray(offset, offset + 32));
    offset += 32;

    return {
      initialized,
      authority,
      feeRecipient,
      initialVirtualTokenReserves,
      initialVirtualSolReserves,
      initialRealTokenReserves,
      tokenTotalSupply,
      creatorFeeBps,
      platformFeeBps,
      trustxSolAmount,
      trustxTokenAmount,
      platformTreasury,
      platformWallet,
      _padding: [] // Skip padding
    };
  }

  private deserializeBondingCurve(data: Buffer): BondingCurve {
    // Simplified deserialization - would need proper borsh deserialization
    let offset = 8; // Skip discriminator

    const realTokenReserves = new BN(data.subarray(offset, offset + 8), 'le');
    offset += 8;

    const realSolReserves = new BN(data.subarray(offset, offset + 8), 'le');
    offset += 8;

    const currentSolInvested = new BN(data.subarray(offset, offset + 8), 'le');
    offset += 8;

    const complete = data[offset] !== 0;
    offset += 1;

    const bump = data[offset];
    offset += 1;

    const _padding = [data[offset], data[offset + 1], data[offset + 2], data[offset + 3], data[offset + 4], data[offset + 5]];
    offset += 6;

    const creator = new PublicKey(data.subarray(offset, offset + 32));

    return {
      realTokenReserves,
      realSolReserves,
      currentSolInvested,
      complete,
      bump,
      _padding,
      creator
    };
  }

  private bondingCurveToMint(bondingCurveAddress: PublicKey): PublicKey {
    // Derive mint from bonding curve PDA
    // This is a simplified version - would need proper PDA derivation
    const [mint] = PublicKey.findProgramAddressSync(
      [Buffer.from('bonding_curve'), bondingCurveAddress.toBuffer()],
      Trustfun_PROGRAM_ID
    );
    return mint;
  }

  /**
   * Create token and buy in single transaction (like Raydium)
   */
  async createAndBuy(params: {
    name: string;
    symbol: string;
    uri: string;
    creator: PublicKey;
    buyAmountSol: number; // SOL amount to spend on initial buy
    mintKeypair: Keypair; // Pre-existing mint keypair (for draft tokens)
  }): Promise<TransactionResult> {
    try {
      // Use the provided mint keypair instead of generating a new one
      console.log(`🔑 Using provided mint keypair: ${params.mintKeypair.publicKey.toString()}`);

      // Build create token transaction directly (wallet adapter approach)
      const mint = params.mintKeypair;
      const accounts = TrustfunHelpers.getCreateTokenAccounts(
        mint.publicKey,
        params.creator,
        params.creator
      );

      const instruction = TrustfunInstructions.createToken(accounts, {
        name: params.name,
        symbol: params.symbol,
        uri: params.uri,
        tokenCreator: params.creator
      });

      // Create associated token account for user if it doesn't exist
      const userTokenAccount = await getAssociatedTokenAddress(
        mint.publicKey,
        params.creator
      );

      // Create ATA instruction - must be created after mint exists
      const createUserAtaIx = createAssociatedTokenAccountInstructionCustom(
        params.creator,
        userTokenAccount,
        params.creator,
        mint.publicKey
      );

      // Get latest blockhash
      const { blockhash } = await this.connection.getLatestBlockhash();

      // Get global state for buy calculation (can't read bonding curve as it doesn't exist yet)
      const global = await this.getGlobalState();

      // For createAndBuy, we need to properly derive the bonding curve PDA
      // The bonding curve will be created by the create instruction, so we can derive its address
      const bondingCurvePda = pda.bondingCurve(mint.publicKey);

      // Create a proper bonding curve object for getBuyTokensAccounts
      const bondingCurveForBuy = {
        creator: params.creator,
        key: () => bondingCurvePda, // Mock key method for compatibility
        // Other fields will be set by the program during creation
      };

      // Calculate buy amount using default bonding curve values
      const buyAmountLamports = TrustfunUtils.solToLamports(params.buyAmountSol);

      // For initial buy after creation, use default bonding curve values
      // The program will initialize with: realTokenReserves = 0, realSolReserves = 0
      const expectedTokens = Curve.buyExactIn({
        amountIn: buyAmountLamports,
        virtualTokenReserves: global.initialVirtualTokenReserves,
        virtualSolReserves: global.initialVirtualSolReserves,
        realTokenReserves: new BN(0), // New curve starts with 0 tokens
        realSolReserves: new BN(0)    // New curve starts with 0 SOL
      });

      // Apply slippage protection (set min to 0 for initial buy to avoid issues)
      const minTokensOut = new BN(0);

      // Build buy tokens instruction
      const buyAccounts = TrustfunHelpers.getBuyTokensAccounts(
        mint.publicKey,
        params.creator,
        global,
        bondingCurveForBuy
      );

      const buyInstruction = TrustfunInstructions.buyTokens(buyAccounts, {
        minTokensOut,
        maxSolCost: buyAmountLamports
      });

      // Build complete transaction with create + buy (like Raydium createOnly: false)
      // IMPORTANT: Create token FIRST, then ATA, then buy (ATA needs mint to exist)
      console.log('🔨 Building complete create + buy transaction...');
      const transaction = new Transaction()
        .add(instruction)        // Create token FIRST
        .add(createUserAtaIx)    // Create ATA SECOND (needs mint)
        .add(buyInstruction);    // Buy tokens THIRD (needs ATA)

      transaction.recentBlockhash = blockhash;
      transaction.feePayer = params.creator;

      // Sign the complete transaction (like Raydium execute)
      // First sign with mint keypair, then wallet adapter
      console.log('🔐 Signing with mint keypair first...');
      transaction.sign(mint);

      let signedTransaction: Transaction;

      if (this.options.signAllTransactions) {
        // Wallet adapter path (like Raydium)
        console.log('🔐 Using wallet adapter signAllTransactions...');
        const signedTxs = await this.options.signAllTransactions([transaction]);
        signedTransaction = signedTxs[0];
      } else if (this.options.signTransaction) {
        // Single transaction signing
        console.log('🔐 Using single transaction signing...');
        signedTransaction = await this.options.signTransaction(transaction);
      } else if (this.options.walletSigner) {
        // Backward compatibility for walletSigner option
        console.log('🔐 Using wallet signer (backward compatibility)...');
        signedTransaction = await this.options.walletSigner(transaction);
      } else {
        throw new Error('No signer configured. Need signTransaction, signAllTransactions, or walletSigner');
      }

      console.log('✅ Create + buy transaction signed successfully!');

      // Submit transaction directly (like Raydium execute)
      try {
        const signature = await this.connection.sendRawTransaction(
          signedTransaction.serialize(),
          { skipPreflight: true }
        );

        console.log('🎉 Create + buy transaction submitted successfully!');

        return {
          signature,
          success: true,
          mint: mint.publicKey,
          address: mint.publicKey.toString(),
          suffix: 'pre-existing',
          attempts: 0,
          signedTransaction: signedTransaction
        };
      } catch (submitError: any) {
        console.error('❌ Transaction submission failed:', submitError);
        return {
          signature: '',
          success: false,
          error: `Transaction submission failed: ${submitError.message}`,
          signedTransaction: signedTransaction
        };
      }

    } catch (error: any) {
      console.error('❌ Create and buy failed:', error);
      return {
        signature: '',
        success: false,
        error: error.message,
        signedTransaction: undefined
      };
    }
  }
}

// ============================================================================
// FACTORY FUNCTIONS
// ============================================================================

export function createTrustfunSDK(
  connection: Connection,
  options: {
    commitment?: Commitment;
    apiBaseURL?: string;
    apiTimeout?: number;
    logApiRequests?: boolean;
  } = {}
): TrustfunSDK {
  return new TrustfunSDK(connection, options);
}
