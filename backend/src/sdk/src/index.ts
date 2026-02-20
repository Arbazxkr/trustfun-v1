// ============================================================================
// TRUSTFUN SDK - Main Entry Point
// ============================================================================

// Main SDK class
export { TrustFunSDK, createTrustFunSDK, Curve } from './sdk';

// DEX Services
export { TrustXDexService } from './trustx-dex';

// Liquidity Services
export { LiquidityService } from './liquidity';

// Token Services
export { TokenDiscoveryService } from './token-discovery';

// API Services
export { ApiService } from './api-client';

// Types
export * from './types';
export type { MigrationTrustXAccounts } from './sdk';

// Calculations
export * from './calculations';

// Instructions
export { TrustFunInstructions, TrustFunHelpers } from './instructions';

// Events
export { TrustFunEvents, TrustFunEventListener } from './events';

// Utilities
export { TrustFunUtils, TrustFunValidators, TrustFunQueries } from './utils';

// Additional exports for advanced usage
export { TrustFunUtils as Utils } from './utils';

// Re-export commonly used items
export {
  TRUSTFUN_PROGRAM_ID,
  TRUSTX_PROGRAM_ID,
  pda,
  pdaCache,
  getPdaIdCache,
  clearPdaCache,
  getPdaCacheStats,
  getDynamicPda,
  getTrustxPda,
  INITIAL_VIRTUAL_TOKEN_RESERVES,
  INITIAL_VIRTUAL_SOL_RESERVES,
  INITIAL_REAL_TOKEN_RESERVES,
  TOKEN_TOTAL_SUPPLY,
  DEFAULT_CREATOR_FEE_BPS,
  DEFAULT_PLATFORM_FEE_BPS
} from './types';

// ============================================================================
// VERSION INFO
// ============================================================================

export const VERSION = '1.0.0';
export const PROGRAM_VERSION = '1.0.0';

// ============================================================================
// QUICK START EXAMPLES
// ============================================================================

/**
 * Quick start example:
 *
 * ```typescript
 * import { createTrustFunSDK, TrustFunSDK } from '@trustfun/sdk';
 * import { Connection, Keypair } from '@solana/web3.js';
 *
 * // Create connection
 * const connection = new Connection('https://api.mainnet-beta.solana.com');
 *
 * // Create SDK instance
 * const sdk = createTrustFunSDK(connection);
 *
 * // Create a token (Bonding Curve)
 * const { mint, transactionResult } = await sdk.createToken(
 *   userKeypair,
 *   'My Token',
 *   'MTK',
 *   'https://example.com/metadata.json',
 *   userKeypair.publicKey
 * );
 *
 * // Buy tokens (Bonding Curve)
 * const quote = await sdk.getBuyQuote(mint, new BN(1000000)); // 0.001 SOL
 * await sdk.buyTokens(userKeypair, mint, quote.tokensReceived!, quote.totalCost);
 *
 * // Sell tokens (after graduation to TrustX DEX)
 * const sellQuote = await sdk.getSellQuote(mint, new BN(1000000)); // 1M tokens
 * const trustxAccounts = {
 *   poolWsol: trustxPoolWsolAccount,
 *   poolToken: trustxPoolTokenAccount,
 *   lpTokenAccount: trustxLpTokenAccount,
 *   lpTokenMint: trustxLpTokenMint,
 * };
 * await sdk.sellTokens(
 *   userKeypair,
 *   mint,
 *   sellQuote.solReceived!,
 *   sellQuote.fee,
 *   { trustxAccounts }
 * );
 *
 * // TrustX DEX Operations
 * const poolId = new PublicKey('...'); // Pool address
 *
 * // Get pool info
 * const poolInfo = await sdk.trustx.getRpcPoolInfo(poolId);
 *
 * // Swap tokens on TrustX (fixed input amount)
 * const swapResult = await sdk.trustx.swap(userKeypair, {
 *   poolId,
 *   inputMint: new PublicKey('So11111111111111111111111111111111111111112'), // SOL
 *   outputMint: mint,
 *   amountIn: new BN(1000000), // 0.001 SOL
 *   minimumAmountOut: new BN(1000) // Minimum tokens out
 * });
 * const txResult = await swapResult.execute();
 *
 * // Swap tokens on TrustX (fixed output amount)
 * const swapBaseOutResult = await sdk.trustx.swapBaseOutput(userKeypair, {
 *   poolId,
 *   inputMint: new PublicKey('So11111111111111111111111111111111111111112'), // SOL
 *   outputMint: mint,
 *   maximumAmountIn: new BN(2000000), // Max 0.002 SOL to spend
 *   amountOut: new BN(2000) // Exact tokens to receive
 * });
 * await swapBaseOutResult.execute();
 *
 * // Add liquidity to TrustX pool
 * const depositResult = await sdk.trustx.deposit(userKeypair, {
 *   poolId,
 *   lpAmount: new BN(1000000),
 *   maximumToken0Amount: new BN(1000000),
 *   maximumToken1Amount: new BN(1000000)
 * });
 * await depositResult.execute();
 *
 * // Enhanced Liquidity Operations (AMM pools)
 * // Get pool information
 * const poolInfo = await sdk.liquidity.getPoolInfoFromRpc(poolId);
 *
 * // Compute swap amount out
 * const amountOut = await sdk.liquidity.computeAmountOut({
 *   poolInfo: poolInfo.poolInfo,
 *   amountIn: new BN(1000000),
 *   mintIn: new PublicKey('So11111111111111111111111111111111111111112'),
 *   mintOut: tokenMint,
 *   slippage: 0.01
 * });
 *
 * // Add liquidity to AMM pool
 * const addLiquidityResult = await sdk.liquidity.addLiquidity(userKeypair, {
 *   poolId,
 *   baseAmount: new BN(1000000000), // 1 SOL
 *   quoteAmount: new BN(1000000000000), // 1M tokens
 *   fixedSide: 'base'
 * });
 * await addLiquidityResult.execute();
 *
 * // Remove liquidity from AMM pool
 * const removeLiquidityResult = await sdk.liquidity.removeLiquidity(userKeypair, {
 *   poolId,
 *   lpAmount: new BN(1000000),
 *   slippage: 0.01
 * });
 * await removeLiquidityResult.execute();
 *
 * // Token Discovery Operations (like Raydium's token service)
 * // Load token list
 * await sdk.token.loadTokenList();
 *
 * // Access cached data (like Raydium's tokenList/tokenMap)
 * const allTokens = sdk.token.tokenList;      // Array of all tokens
 * const tokenMap = sdk.token.tokenMap;        // Map by mint address
 * const mintGroups = sdk.token.mintGroup;     // Grouped by categories
 *
 * // Get individual token info
 * const tokenInfo = await sdk.token.getTokenInfo(tokenMint);
 *
 * // Search tokens with advanced filtering
 * const searchResults = await sdk.token.searchTokens({
 *   query: 'trust',
 *   tags: ['defi'],
 *   status: 'graduated',
 *   sortBy: 'volume',
 *   sortOrder: 'desc',
 *   limit: 20
 * });
 *
 * // Get trending tokens
 * const trending = await sdk.token.getTrendingTokens(50);
 *
 * // Get tokens by creator
 * const creatorTokens = await sdk.token.getTokensByCreator('creatorAddress');
 *
 * // Get graduated vs active tokens
 * const graduatedTokens = await sdk.token.getGraduatedTokens();
 * const activeTokens = await sdk.token.getActiveTokens();
 *
 * // API Operations
 * // Get token list
 * const tokenList = await sdk.api.getTokenList({ limit: 50, sort: 'volume' });
 *
 * // Get pool information
 * const pools = await sdk.api.getPoolList({ sort: 'liquidity', limit: 20 });
 *
 * // Get pulse metrics
 * const pulseMetrics = await sdk.api.getPulseMetrics({ limit: 100 });
 *
 * // Search tokens
 * const searchResults = await sdk.api.searchTokens('trust', 10);
 *
 * // Get trending tokens
 * const trending = await sdk.api.getTrendingTokens(50);
 * ```
 */

import { TrustFunSDK } from './sdk';
export { TrustFunSDK as default };
