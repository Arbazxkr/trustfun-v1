import {
  Connection,
  PublicKey,
  LAMPORTS_PER_SOL,
  GetProgramAccountsFilter
} from '@solana/web3.js';
import {
  TOKEN_PROGRAM_ID,
  ASSOCIATED_TOKEN_PROGRAM_ID
} from '@solana/spl-token';
import BN from 'bn.js';

// Helper function for getting account info (for older @solana/spl-token versions)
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
  TRUSTFUN_PROGRAM_ID,
  pda,
  BondingCurve,
  Global,
  TokenInfo
} from './types';

// ============================================================================
// UTILITY FUNCTIONS
// ============================================================================

export class TrustFunUtils {

  /**
   * Convert lamports to SOL
   */
  static lamportsToSol(lamports: BN | number): number {
    const lamportsBN = new BN(lamports);
    return lamportsBN.toNumber() / LAMPORTS_PER_SOL;
  }

  /**
   * Convert SOL to lamports
   */
  static solToLamports(sol: number): BN {
    return new BN(Math.floor(sol * LAMPORTS_PER_SOL));
  }

  /**
   * Format number with appropriate decimals
   */
  static formatNumber(num: number, decimals: number = 2): string {
    if (num >= 1e9) {
      return (num / 1e9).toFixed(decimals) + 'B';
    } else if (num >= 1e6) {
      return (num / 1e6).toFixed(decimals) + 'M';
    } else if (num >= 1e3) {
      return (num / 1e3).toFixed(decimals) + 'K';
    } else {
      return num.toFixed(decimals);
    }
  }

  /**
   * Calculate percentage
   */
  static calculatePercentage(current: BN, total: BN): number {
    if (total.isZero()) return 0;
    return current.mul(new BN(100)).div(total).toNumber();
  }

  /**
   * Validate public key string
   */
  static isValidPublicKey(publicKey: string): boolean {
    try {
      new PublicKey(publicKey);
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Sleep for specified milliseconds
   */
  static sleep(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  /**
   * Retry a function with exponential backoff
   */
  static async retry<T>(
    fn: () => Promise<T>,
    maxAttempts: number = 3,
    baseDelay: number = 1000
  ): Promise<T> {
    let lastError: Error;

    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      try {
        return await fn();
      } catch (error: any) {
        lastError = error;

        if (attempt === maxAttempts) {
          break;
        }

        const delay = baseDelay * Math.pow(2, attempt - 1);
        await this.sleep(delay);
      }
    }

    throw lastError!;
  }

  /**
   * Validate token amount for 6 decimals
   */
  static validateTokenAmount(amount: BN | number): BN {
    const amountBN = new BN(amount);
    if (amountBN.isNeg()) {
      throw new Error('Token amount cannot be negative');
    }
    return amountBN;
  }

  /**
   * Validate SOL amount
   */
  static validateSolAmount(amount: BN | number): BN {
    const amountBN = new BN(amount);
    if (amountBN.isNeg()) {
      throw new Error('SOL amount cannot be negative');
    }
    if (amountBN.isZero()) {
      throw new Error('SOL amount cannot be zero');
    }
    return amountBN;
  }

  /**
   * Check if account exists
   */
  static async accountExists(connection: Connection, publicKey: PublicKey): Promise<boolean> {
    try {
      const account = await connection.getAccountInfo(publicKey);
      return account !== null;
    } catch {
      return false;
    }
  }

  /**
   * Get token balance
   */
  static async getTokenBalance(
    connection: Connection,
    tokenAccount: PublicKey
  ): Promise<BN> {
    try {
      const account = await getAccount(connection, tokenAccount);
      return new BN(account.amount.toString());
    } catch {
      return new BN(0);
    }
  }

  /**
   * Get SOL balance
   */
  static async getSolBalance(connection: Connection, publicKey: PublicKey): Promise<BN> {
    try {
      const balance = await connection.getBalance(publicKey);
      return new BN(balance);
    } catch {
      return new BN(0);
    }
  }

  /**
   * Format address for display
   */
  static formatAddress(address: PublicKey, length: number = 8): string {
    const addressStr = address.toString();
    return `${addressStr.slice(0, length)}...${addressStr.slice(-length)}`;
  }

  /**
   * Validate slippage tolerance
   */
  static validateSlippageTolerance(tolerance: number): number {
    if (tolerance < 0 || tolerance > 1) {
      throw new Error('Slippage tolerance must be between 0 and 1');
    }
    return tolerance;
  }

  /**
   * Calculate minimum received amount with slippage
   */
  static calculateMinReceived(amount: BN, slippageTolerance: number): BN {
    const tolerance = TrustFunUtils.validateSlippageTolerance(slippageTolerance);
    const slippageAmount = amount.mul(new BN(Math.floor(tolerance * 10000))).div(new BN(10000));
    return amount.sub(slippageAmount);
  }

  /**
   * Calculate maximum cost amount with slippage
   */
  static calculateMaxCost(amount: BN, slippageTolerance: number): BN {
    const tolerance = TrustFunUtils.validateSlippageTolerance(slippageTolerance);
    const slippageAmount = amount.mul(new BN(Math.floor(tolerance * 10000))).div(new BN(10000));
    return amount.add(slippageAmount);
  }

  /**
   * Generate mint keypair that ends with "fun" or "FUN" with timeout fallback
   */
  static async generateFunMintKeypair(timeoutMs: number = 20000): Promise<{
    keypair: import('@solana/web3.js').Keypair;
    address: string;
    suffix: string;
    attempts: number;
  }> {
    const { Keypair } = await import('@solana/web3.js');
    const startTime = Date.now();
    let attempts = 0;
    let bestMatch: { keypair: any; address: string; suffix: string; score: number } | null = null;

    // Target suffixes
    const targetSuffixes = ['fun', 'FUN'];

    while (Date.now() - startTime < timeoutMs) {
      attempts++;
      const keypair = Keypair.generate();
      const address = keypair.publicKey.toBase58();
      const addressLower = address.toLowerCase();

      // Check for exact match
      for (const suffix of targetSuffixes) {
        if (addressLower.endsWith(suffix.toLowerCase())) {
          return {
            keypair,
            address,
            suffix: address.slice(-suffix.length),
            attempts
          };
        }
      }

      // Track best partial matches for fallback
      const last3 = addressLower.slice(-3);
      if (last3.includes('f') || last3.includes('u') || last3.includes('n')) {
        const score = this.calculateSuffixScore(last3, targetSuffixes);
        if (!bestMatch || score > bestMatch.score) {
          bestMatch = { keypair, address, suffix: address.slice(-3), score };
        }
      }

      // Small delay to prevent overwhelming CPU
      if (attempts % 1000 === 0) {
        await this.sleep(1);
      }
    }

    // Timeout reached - return best match or random
    if (bestMatch) {
      console.log(`⏰ Timeout reached after ${attempts} attempts. Using best match ending with "${bestMatch.suffix}"`);
      return {
        keypair: bestMatch.keypair,
        address: bestMatch.address,
        suffix: bestMatch.suffix,
        attempts
      };
    } else {
      console.log(`⏰ Timeout reached after ${attempts} attempts. Using random mint address.`);
      const randomKeypair = Keypair.generate();
      const randomAddress = randomKeypair.publicKey.toBase58();
      return {
        keypair: randomKeypair,
        address: randomAddress,
        suffix: randomAddress.slice(-3),
        attempts
      };
    }
  }

  /**
   * Calculate score for suffix similarity (higher = better match)
   */
  private static calculateSuffixScore(suffix: string, targets: string[]): number {
    let maxScore = 0;

    for (const target of targets) {
      let score = 0;
      const targetLower = target.toLowerCase();
      const suffixLower = suffix.toLowerCase();

      // Character matches (position matters)
      for (let i = 0; i < Math.min(targetLower.length, suffixLower.length); i++) {
        if (targetLower[i] === suffixLower[i]) {
          score += (targetLower.length - i); // Higher weight for earlier matches
        }
      }

      // Bonus for complete suffix matches
      if (suffixLower === targetLower) {
        score += 100;
      }

      maxScore = Math.max(maxScore, score);
    }

    return maxScore;
  }
}

// ============================================================================
// ACCOUNT VALIDATION UTILITIES
// ============================================================================

export class TrustFunValidators {

  /**
   * Validate global state initialization
   */
  static async validateGlobalState(connection: Connection): Promise<void> {
    const globalAccount = await connection.getAccountInfo(pda.global);
    if (!globalAccount) {
      throw new Error('Global state not initialized');
    }

    // Check account size
    if (globalAccount.data.length !== 257) { // GLOBAL_ACCOUNT_SIZE
      throw new Error('Invalid global account size');
    }

    // Check ownership
    if (!globalAccount.owner.equals(TRUSTFUN_PROGRAM_ID)) {
      throw new Error('Invalid global account owner');
    }
  }

  /**
   * Validate bonding curve account
   */
  static async validateBondingCurve(
    connection: Connection,
    mint: PublicKey,
    bondingCurve: BondingCurve
  ): Promise<void> {
    const bondingCurveAddress = pda.bondingCurve(mint);
    const account = await connection.getAccountInfo(bondingCurveAddress);

    if (!account) {
      throw new Error('Bonding curve account not found');
    }

    // Check account size
    if (account.data.length !== 72) { // BONDING_CURVE_ACCOUNT_SIZE
      throw new Error('Invalid bonding curve account size');
    }

    // Check ownership
    if (!account.owner.equals(TRUSTFUN_PROGRAM_ID)) {
      throw new Error('Invalid bonding curve account owner');
    }

    // Validate bonding curve data
    if (bondingCurve.realTokenReserves.isNeg()) {
      throw new Error('Invalid real token reserves');
    }

    if (bondingCurve.realSolReserves.isNeg()) {
      throw new Error('Invalid real SOL reserves');
    }

    if (bondingCurve.currentSolInvested.isNeg()) {
      throw new Error('Invalid current SOL invested');
    }
  }

  /**
   * Get associated token address
   */
  static getAssociatedTokenAddress(mint: PublicKey, owner: PublicKey): PublicKey {
    return getAssociatedTokenAddress(mint, owner);
  }

  /**
   * Validate token accounts
   */
  static async validateTokenAccounts(
    connection: Connection,
    mint: PublicKey,
    user: PublicKey
  ): Promise<{
    userTokenAccount: PublicKey;
    bondingCurveTokenAccount: PublicKey;
  }> {
    const userTokenAccount = getAssociatedTokenAddress(mint, user);
    const bondingCurveAddress = pda.bondingCurve(mint);
    const bondingCurveTokenAccount = getAssociatedTokenAddress(mint, bondingCurveAddress);

    // Check if accounts exist
    const [userAccountExists, bondingCurveAccountExists] = await Promise.all([
      TrustFunUtils.accountExists(connection, userTokenAccount),
      TrustFunUtils.accountExists(connection, bondingCurveTokenAccount)
    ]);

    if (!userAccountExists) {
      throw new Error('User token account does not exist');
    }

    if (!bondingCurveAccountExists) {
      throw new Error('Bonding curve token account does not exist');
    }

    return {
      userTokenAccount,
      bondingCurveTokenAccount
    };
  }
}

// ============================================================================
// PROGRAM ACCOUNT QUERIES
// ============================================================================

export class TrustFunQueries {

  /**
   * Get all bonding curve accounts
   */
  static async getAllBondingCurves(
    connection: Connection
  ): Promise<{ address: PublicKey; account: BondingCurve }[]> {
    const accounts = await connection.getProgramAccounts(TRUSTFUN_PROGRAM_ID, {
      filters: [
        {
          dataSize: 72 // BondingCurve account size
        }
      ]
    });

    const bondingCurves: { address: PublicKey; account: BondingCurve }[] = [];

    for (const account of accounts) {
      try {
        // Simple deserialization - in real implementation would use borsh
        const data = account.account.data;
        if (data.length !== 72) continue;

        let offset = 8; // Skip discriminator

        const bondingCurve: BondingCurve = {
          realTokenReserves: new BN(data.subarray(offset, offset + 8), 'le'),
          realSolReserves: new BN(data.subarray(offset + 8, offset + 16), 'le'),
          currentSolInvested: new BN(data.subarray(offset + 16, offset + 24), 'le'),
          complete: data[offset + 24] !== 0,
          bump: data[offset + 25],
          _padding: Array.from(data.subarray(offset + 26, offset + 32)),
          creator: new PublicKey(data.subarray(offset + 32, offset + 64))
        };

        bondingCurves.push({
          address: account.pubkey,
          account: bondingCurve
        });
      } catch (error) {
        // Skip invalid accounts
        continue;
      }
    }

    return bondingCurves;
  }

  /**
   * Get trending tokens by activity
   */
  static async getTrendingTokens(
    connection: Connection,
    limit: number = 10
  ): Promise<TokenInfo[]> {
    const bondingCurves = await TrustFunQueries.getAllBondingCurves(connection);

    // Sort by SOL invested (descending)
    bondingCurves.sort((a, b) =>
      b.account.currentSolInvested.cmp(a.account.currentSolInvested)
    );

    const trendingTokens: TokenInfo[] = [];
    for (const bc of bondingCurves.slice(0, limit)) {
      try {
        // Derive mint from bonding curve address
        const [mint] = PublicKey.findProgramAddressSync(
          [Buffer.from('bonding_curve'), bc.address.toBuffer()],
          TRUSTFUN_PROGRAM_ID
        );

        trendingTokens.push({
          mint,
          bondingCurve: bc.address,
          creator: bc.account.creator,
          name: '', // Would need metadata fetch
          symbol: '', // Would need metadata fetch
          uri: '', // Would need metadata fetch
          createdAt: new Date() // Would need event parsing
        });
      } catch (error) {
        continue;
      }
    }

    return trendingTokens;
  }


  /**
   * Get token statistics
   */
  static async getTokenStats(connection: Connection): Promise<{
    totalTokens: number;
    totalSolInvested: BN;
    activeBondingCurves: number;
    completedBondingCurves: number;
  }> {
    const bondingCurves = await TrustFunQueries.getAllBondingCurves(connection);

    let totalSolInvested = new BN(0);
    let activeBondingCurves = 0;
    let completedBondingCurves = 0;

    for (const bc of bondingCurves) {
      totalSolInvested = totalSolInvested.add(bc.account.currentSolInvested);

      if (bc.account.complete) {
        completedBondingCurves++;
      } else {
        activeBondingCurves++;
      }
    }

    return {
      totalTokens: bondingCurves.length,
      totalSolInvested,
      activeBondingCurves,
      completedBondingCurves
    };
  }
}

// Helper function for associated token address
export function getAssociatedTokenAddress(
  mint: PublicKey,
  owner: PublicKey
): PublicKey {
  return PublicKey.findProgramAddressSync(
    [
      owner.toBuffer(),
      TOKEN_PROGRAM_ID.toBuffer(),
      mint.toBuffer(),
    ],
    ASSOCIATED_TOKEN_PROGRAM_ID
  )[0];
}
