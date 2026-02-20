import { PublicKey, Transaction } from '@solana/web3.js';
import BN from 'bn.js';

// ============================================================================
// CONSTANTS
// ============================================================================

export const Trustfun_PROGRAM_ID = new PublicKey('2vxgwXFWX623e4TimDmpiNm87BYZs5deQEhRzoZPHVrc');
export const TRUSTX_PROGRAM_ID = new PublicKey('5ZnDV2JbNNDNdAcaD3FQid4gADBgZ2GyE3TqwU78aXdv');
export const MPL_TOKEN_METADATA_ID = new PublicKey('metaqbxxUerdq28cj1RbAWkYQm3ybzjb6a8bt518x1s');

// Bonding curve parameters (matching program defaults)
export const INITIAL_VIRTUAL_TOKEN_RESERVES = new BN('1073000000000000'); // 1,073,000,000,000,000
export const INITIAL_VIRTUAL_SOL_RESERVES = new BN('30000000000'); // 30 SOL in lamports
export const INITIAL_REAL_TOKEN_RESERVES = new BN('800000000000000'); // 800M tokens
export const TOKEN_TOTAL_SUPPLY = new BN('1000000000000000'); // 1B tokens with 6 decimals

// Fee constants (0.5% each = 50 basis points)
export const DEFAULT_CREATOR_FEE_BPS = new BN('50');
export const DEFAULT_PLATFORM_FEE_BPS = new BN('50');

// TrustX migration constants
export const TRUSTX_SOL_AMOUNT = new BN('0'); // Calculated dynamically as 93% of collected SOL
export const TRUSTX_TOKEN_AMOUNT = new BN('200000000000000'); // 200M tokens

// Account sizes for rent management
export const GLOBAL_ACCOUNT_SIZE = 8 + 1 + 32 + 32 + 8 + 8 + 8 + 8 + 8 + 8 + 8 + 8 + 32 + 32 + 56;
export const BONDING_CURVE_ACCOUNT_SIZE = 8 + 8 + 8 + 8 + 1 + 1 + 6 + 32;

// ============================================================================
// ACCOUNT TYPES
// ============================================================================

export interface Global {
  initialized: boolean;
  authority: PublicKey;
  feeRecipient: PublicKey;
  initialVirtualTokenReserves: BN;
  initialVirtualSolReserves: BN;
  initialRealTokenReserves: BN;
  tokenTotalSupply: BN;
  creatorFeeBps: BN;
  platformFeeBps: BN;
  trustxSolAmount: BN;
  trustxTokenAmount: BN;
  platformTreasury: PublicKey;
  platformWallet: PublicKey;
  _padding: BN[]; // [u64; 7]
}

export interface BondingCurve {
  realTokenReserves: BN;
  realSolReserves: BN;
  currentSolInvested: BN;
  complete: boolean;
  bump: number;
  _padding: number[]; // [u8; 6]
  creator: PublicKey;
}

// ============================================================================
// INSTRUCTION PARAMETERS
// ============================================================================

export interface InitializeGlobalStateParams {
  platformTreasury: PublicKey;
  platformWallet: PublicKey;
}

export interface CreateTokenParams {
  name: string;
  symbol: string;
  uri: string;
  tokenCreator: PublicKey;
}

export interface BuyTokensParams {
  minTokensOut: BN;
  maxSolCost: BN;
}

export interface SellTokensParams {
  amount: BN;
  minSolReceived: BN;
}

export interface SetParamsParams {
  creatorFeeBps: BN;
  platformFeeBps: BN;
  trustxSolAmount: BN;
  trustxTokenAmount: BN;
}

export interface UpdateAddressesParams {
  newFeeRecipient: PublicKey;
  newPlatformTreasury: PublicKey;
  newPlatformWallet: PublicKey;
}

// ============================================================================
// EVENT TYPES
// ============================================================================

export interface CreateEvent {
  name: string;
  symbol: string;
  uri: string;
  mint: PublicKey;
  bondingCurve: PublicKey;
  user: PublicKey;
  creator: PublicKey;
  timestamp: BN;
  virtualTokenReserves: BN;
  virtualSolReserves: BN;
  realTokenReserves: BN;
  tokenTotalSupply: BN;
}

export interface TradeEvent {
  mint: PublicKey;
  solAmount: BN;
  tokenAmount: BN;
  isBuy: boolean;
  user: PublicKey;
  timestamp: BN;
  virtualSolReserves: BN;
  virtualTokenReserves: BN;
  realSolReserves: BN;
  realTokenReserves: BN;
  bondingCurve: PublicKey;
}

export interface SetCreatorEvent {
  timestamp: BN;
  mint: PublicKey;
  bondingCurve: PublicKey;
  creator: PublicKey;
}

export interface SetMetaplexCreatorEvent {
  timestamp: BN;
  mint: PublicKey;
  bondingCurve: PublicKey;
  metadata: PublicKey;
  creator: PublicKey;
}

export interface CompleteEvent {
  mint: PublicKey;
  bondingCurve: PublicKey;
  timestamp: BN;
}

export interface MigrateToTrustXEvent {
  mint: PublicKey;
  bondingCurve: PublicKey;
  trustxPool: PublicKey;
  dexSolAmount: BN;
  dexTokenAmount: BN;
  timestamp: BN;
}

// ============================================================================
// PDA TYPES AND FUNCTIONS
// ============================================================================

export interface PDAs {
  global: PublicKey;
  bondingCurve: (mint: PublicKey) => PublicKey;
  metadata: (mint: PublicKey) => PublicKey;
}

// ============================================================================
// PDA CACHE SYSTEM (EXACTLY LIKE RAYDIUM)
// ============================================================================

/**
 * PDA Cache Map - exactly like Raydium's cacheId: Map<string, string>
 * Stores base58 strings for memory efficiency
 */
export const pdaCache: Map<string, string> = new Map()

/**
 * Get PDA ID from cache - EXACTLY like Raydium's getPdaIdCache
 */
export const getPdaIdCache = ({
  program,
  mint,
  identifier = '',
  pdaFunc
}: {
  program: string | PublicKey
  mint: string | PublicKey
  identifier?: string
  pdaFunc: (
    program: PublicKey,
    mint: PublicKey
  ) => {
    publicKey: PublicKey
    nonce: number
  }
}): string => {
  const key = `${program.toString()}-${mint.toString()}${identifier}`
  if (!pdaCache.get(key)) {
    pdaCache.set(key, pdaFunc(new PublicKey(program), new PublicKey(mint)).publicKey.toBase58())
  }
  return pdaCache.get(key)!
}

/**
 * Get PDA from cache or compute using findProgramAddressSync (our extension)
 */
export function getPdaCache(
  program: PublicKey,
  seeds: (Uint8Array | Buffer)[],
  identifier = ''
): PublicKey {
  const seedStrings = seeds.map(seed => Buffer.from(seed).toString('hex'))
  const key = `${program.toString()}-${seedStrings.join('-')}${identifier ? `-${identifier}` : ''}`

  if (!pdaCache.has(key)) {
    const [pda] = PublicKey.findProgramAddressSync(seeds, program)
    pdaCache.set(key, pda.toBase58())
  }

  return new PublicKey(pdaCache.get(key)!)
}

/**
 * Clear PDA cache (useful for testing or memory management)
 */
export function clearPdaCache(): void {
  pdaCache.clear()
}

/**
 * Get PDA cache statistics
 */
export function getPdaCacheStats(): { size: number; keys: string[] } {
  return {
    size: pdaCache.size,
    keys: Array.from(pdaCache.keys())
  }
}

/**
 * Dynamic PDA derivation for complex DeFi operations
 */
export function getDynamicPda(
  program: PublicKey,
  mint: PublicKey,
  pdaType: string,
  additionalSeeds: Uint8Array[] = [],
  identifier = ''
): PublicKey {
  const seeds = [Buffer.from(pdaType), mint.toBuffer(), ...additionalSeeds]
  return getPdaCache(program, seeds, identifier)
}

/**
 * Get PDA for TrustX DEX operations (future CLMM support)
 */
export function getTrustxPda(
  program: PublicKey,
  poolId: PublicKey,
  pdaType: string,
  identifier = ''
): PublicKey {
  const seeds = [Buffer.from(pdaType), poolId.toBuffer()]
  return getPdaCache(program, seeds, identifier)
}

// Pre-compute PDAs for better performance (they don't change)
const [globalPda] = PublicKey.findProgramAddressSync([Buffer.from('global')], Trustfun_PROGRAM_ID);

export const pda: PDAs = {
  global: globalPda,

  bondingCurve: (mint: PublicKey) => {
    const [pda] = PublicKey.findProgramAddressSync([Buffer.from('bonding_curve'), mint.toBuffer()], Trustfun_PROGRAM_ID);
    return pda;
  },

  metadata: (mint: PublicKey) => {
    const [pda] = PublicKey.findProgramAddressSync([Buffer.from('metadata'), MPL_TOKEN_METADATA_ID.toBuffer(), mint.toBuffer()], MPL_TOKEN_METADATA_ID);
    return pda;
  },
};

// ============================================================================
// CALCULATION TYPES
// ============================================================================

export interface BondingCurveState {
  virtualTokenReserves: BN;
  virtualSolReserves: BN;
  realTokenReserves: BN;
  realSolReserves: BN;
  currentSolInvested: BN;
}

export interface TradeQuote {
  tokensReceived?: BN;
  solReceived?: BN;
  fee: BN;
  totalCost: BN;
  priceImpact: number;
  slippage: number;
}

export interface TokenMetrics {
  price: number; // SOL per token
  marketCap: number; // SOL
  liquidity: number; // SOL
  progress: number; // 0-100% completion
}

// ============================================================================
// ERROR TYPES
// ============================================================================

export enum TrustfunError {
  NotAuthorized = 6000,
  AlreadyInitialized = 6001,
  TooMuchSolRequired = 6002,
  TooLittleSolReceived = 6003,
  MintDoesNotMatchBondingCurve = 6004,
  BondingCurveComplete = 6005,
  BondingCurveNotComplete = 6006,
  NotInitialized = 6007,
  WithdrawTooFrequent = 6008,
  NewSizeShouldBeGreaterThanCurrentSize = 6009,
  AccountTypeNotSupported = 6010,
  InitialRealTokenReservesShouldBeLessThanTokenTotalSupply = 6011,
  InitialVirtualTokenReservesShouldBeGreaterThanInitialRealTokenReserves = 6012,
  FeeBasisPointsGreaterThanMaximum = 6013,
  AllZerosWithdrawAuthority = 6014,
  PoolMigrationFeeShouldBeLessThanFinalRealSolReserves = 6015,
  PoolMigrationFeeShouldBeGreaterThanCreatorFeePlusMaxMigrateFees = 6016,
  DisabledMigrate = 6017,
  InvalidCreator = 6018,
  BuyZeroAmount = 6019,
  NotEnoughTokensToBuy = 6020,
  SellZeroAmount = 6021,
  NotEnoughTokensToSell = 6022,
  Overflow = 6023,
  Truncation = 6024,
  DivisionByZero = 6025,
  NotEnoughRemainingAccounts = 6026,
  AllFeeRecipientsShouldBeNonZero = 6027,
  UnsortedNotUniqueFeeRecipients = 6028,
  CreatorShouldNotBeZero = 6029,
  StartTimeInThePast = 6030,
  EndTimeInThePast = 6031,
  EndTimeBeforeStartTime = 6032,
  TimeRangeTooLarge = 6033,
  EndTimeBeforeCurrentDay = 6034,
  SupplyUpdateForFinishedRange = 6035,
  DayIndexAfterEndIndex = 6036,
  DayInActiveRange = 6037,
  InvalidIncentiveMint = 6038,
  InsufficientFunds = 6039,
  FeeCalculationError = 6040,
  SlippageExceeded = 6041,
  InvalidTrustXProgram = 6042,
  InvalidTrustXPool = 6043,
  InvalidTrustXLpMint = 6044,
  InvalidTrustXTokenVault = 6045,
  InvalidTrustXWsolVault = 6046,
  InvalidTrustXObservationState = 6047,
  InvalidMetadataAccount = 6048,
  MigrationNotReady = 6049,
  CurveNotDrained = 6050,
  NoReservesToMigrate = 6051,
}

// ============================================================================
// UTILITY TYPES
// ============================================================================

export interface TokenInfo {
  mint: PublicKey;
  bondingCurve: PublicKey;
  creator: PublicKey;
  name: string;
  symbol: string;
  uri: string;
  createdAt: Date;
}

export interface TransactionResult {
  signature: string;
  success: boolean;
  error?: string;
  events?: any[];
  signedTransaction?: Transaction; // For retryTx (like Raydium)
  // Additional properties for createAndBuy
  mint?: PublicKey;
  address?: string;
  suffix?: string;
  attempts?: number;
  buyInstruction?: any; // For separate buy execution
  buyAmountLamports?: string | number;
}

export interface AccountUpdate {
  account: PublicKey;
  data: Buffer;
  slot: number;
}

export interface TrustxPoolAccounts {
  poolWsol: PublicKey;
  poolToken: PublicKey;
  lpTokenAccount: PublicKey;
  lpTokenMint: PublicKey;
}
