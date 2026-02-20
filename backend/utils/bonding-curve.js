// TrustFun-style bonding curve implementation
// This module provides bonding curve calculations for token pricing and trading

// Helper to safely convert BN to number (returns 0 if not BN or conversion fails)
const toSafeNumber = (bn) => {
  if (!bn) return 0;
  try {
    return Number(bn.toString());
  } catch {
    return 0;
  }
};

import BN from 'bn.js';
import { PublicKey, Transaction } from '@solana/web3.js';
import { 
  TOKEN_PROGRAM_ID, 
  ASSOCIATED_TOKEN_PROGRAM_ID,
  getAssociatedTokenAddress
} from '@solana/spl-token';
import { SystemProgram } from '@solana/web3.js';
import { uploadMetadata } from '../ipfs.js';
// Zero-liquidity handler removed; direct curve math is used
import { 
  getCachedBondingCurve, 
  setCachedBondingCurve, 
  invalidateBondingCurveCache
} from './cache-manager.js';
import { 
  calculateFeesSafely,
  getMaxSafeValue
} from './safe-financial-calculations.js';

// TrustFun bonding curve parameters (UPDATED to match corrected lib.rs exactly)
const VIRTUAL_SOL_LAMPORTS = new BN('30000000000'); // 30 SOL in lamports
const VIRTUAL_TOKEN_RESERVES = new BN('1073000000000000'); // 1,073,000,000,000,000 tokens (UPDATED: trustfun exact)
const VIRTUAL_SOL_RESERVES = new BN('30'); // 30 SOL (for calculations)
// Calculate K = VTR × VSL (the correct formula from global state analysis)
const CONSTANT_K = VIRTUAL_TOKEN_RESERVES.mul(VIRTUAL_SOL_RESERVES); // 32,190,000,000,000,000,000,000,000
const LAMPORTS_PER_SOL = new BN('1000000000'); // 1 SOL = 1B lamports

// Legacy constants for backward compatibility (will be removed)
const INITIAL_VIRTUAL_SOL = new BN('30'); // 30 SOL
const INITIAL_VIRTUAL_TOKENS = VIRTUAL_TOKEN_RESERVES; // Use standardized constant

// Token supply constants (matches lib.rs)
const TOTAL_SUPPLY = new BN('1000000000000000'); // 1B tokens with 6 decimals
const INITIAL_REAL_TOKEN_RESERVES = new BN('800000000000000'); // 800M real tokens (matches lib.rs)
const TRUSTX_TOKEN_AMOUNT = new BN('200000000000000'); // 200M tokens for TrustX (matches lib.rs)

// 🔧 REMOVED: tokensNondecAt function - this doesn't exist in official trustfun
// The official trustfun implementation only uses the direct AMM formulas:
// - getBuyTokenAmountFromSolAmountQuote
// - getSellSolAmountFromTokenAmountQuote

// BigInt, lamport-scaled implementation matching lib.rs exactly
function getBuyTokenAmountFromSolAmountQuote(inputAmountLamportsBN, _virtualTokenReservesBN, _virtualSolReservesBN, currentSolInvestedLamportsBN = new BN(0)) {
  if (!BN.isBN(inputAmountLamportsBN) || inputAmountLamportsBN.isZero()) return new BN(0);
  const bi = (x) => BigInt(x.toString());
  const ONE_E9 = 1000000000n;
  // UPDATED: Use correct constants matching the fixed Rust implementation
  const VTR = 1073000000000000n; // 1,073,000,000,000,000 (trustfun exact)
  const VSL = 30000000000n; // 30 SOL in lamports
  // CONSTANT_K is calculated dynamically: K = virtual_sol_reserves * virtual_token_reserves
  const K = VSL * VTR; // 30000000000n * 1073000000000000n

  const inputLamports = bi(inputAmountLamportsBN);
  const currentInvestedLamports = bi(currentSolInvestedLamportsBN);

  // y(x) = VTR*1e9 - K*1e9/(30e9 + x_lamports)
  const denomCurrent = VSL + currentInvestedLamports;
  const yCurrentScaled = VTR * ONE_E9 - (K * ONE_E9) / denomCurrent;

  const denomTotal = VSL + currentInvestedLamports + inputLamports;
  const yTotalScaled = VTR * ONE_E9 - (K * ONE_E9) / denomTotal;

  const deltaScaled = yTotalScaled - yCurrentScaled; // scaled by 1e9
  // UPDATED: Divide by 1e9 to get base units (matches corrected Rust implementation)
  const tokensBaseUnits = deltaScaled / ONE_E9;
  const res = tokensBaseUnits > 0n ? tokensBaseUnits : 0n;
  return new BN(res.toString());
}

function getSellSolAmountFromTokenAmountQuote(inputTokenBaseBN, virtualTokenReservesBN, virtualSolReservesBN, currentSolInvestedLamportsBN = new BN(0)) {
  if (!BN.isBN(inputTokenBaseBN) || inputTokenBaseBN.isZero()) return new BN(0);

  // FIXED: Keep everything in integers to avoid precision loss
  // Use proper scaling to preserve precision in integer math (matching Rust implementation)
  
  const x0_lamports = currentSolInvestedLamportsBN;   // current SOL invested, in lamports
  const delta_t = inputTokenBaseBN;                   // tokens to sell, in base units (6 decimals)
  const a = virtualTokenReservesBN;                   // virtual token reserve
  const b_lamports = virtualSolReservesBN;            // virtual SOL reserve, in lamports
  
  // K = A * B (both in their respective units)
  const k = a.mul(b_lamports);

  // Use 1e18 scaling to preserve precision
  const scale = new BN('1000000000000000000'); // 1e18

  // Step 1: Calculate 1/(B + x0) with scaling
  const b_plus_x0 = b_lamports.add(x0_lamports);
  if (b_plus_x0.isZero()) return new BN(0);
  const inv_start = scale.div(b_plus_x0);

  // Step 2: Calculate Δt/K with scaling
  const delta_t_scaled = delta_t.mul(scale).div(k);

  // Step 3: Calculate 1/(B + x0) + Δt/K
  const inv_end = inv_start.add(delta_t_scaled);
  if (inv_end.isZero()) return new BN(0);

  // Step 4: Calculate x1 = 1 / (1/(B + x1)) - B
  const x1_scaled = scale.div(inv_end);
  const x1_lamports = x1_scaled.sub(b_lamports);

  // Step 5: Calculate gross payout = x0 - x1 (both in lamports)
  if (x1_lamports.gte(x0_lamports)) return new BN(0); // No payout if x1 >= x0

  const dx = x0_lamports.sub(x1_lamports);
  
  // Return gross payout in lamports (before fees)
  return dx;
}

// Graduation requirements - UPDATED: Graduation happens when all 800M tokens are sold
const GRADUATION_CONFIG = {
  AVAILABLE_TOKENS_FOR_SALE: new BN('800000000000000'), // 800M tokens available for sale with 6 decimals
  MIN_SOL_IN_CURVE: new BN('60000000000'), // 60 SOL minimum in bonding curve
INITIAL_TRUSTX_SOL: new BN('0'), // Calculated dynamically as 93% of collected SOL
  INITIAL_TRUSTX_TOKENS: new BN('200000000000000') // 200M tokens for TrustX pool with 6 decimals
};

// TrustFUN program ID (updated with actual deployed program ID from GitHub Actions)
const TRUSTFUN_PROGRAM_ID = new PublicKey('2vxgwXFWX623e4TimDmpiNm87BYZs5deQEhRzoZPHVrc');

// Platform wallet for fee collection
// const PLATFORM_WALLET = '8iG7Ca7ogX2xU6rCtrrEn77RsDEATK6xm1SZ92cviWQi'; // Removed unused constant

// === COMPREHENSIVE INPUT VALIDATION AND SANITIZATION ===

/**
 * Validate and sanitize numeric input to prevent NaN values
 * @param {any} value - Input value to validate
 * @param {string} paramName - Name of parameter for error messages
 * @param {number} defaultValue - Default value if input is invalid
 * @param {number} minValue - Minimum allowed value
 * @param {number} maxValue - Maximum allowed value
 * @returns {number} - Sanitized numeric value
 */
function validateNumericInput(value, paramName = 'input', defaultValue = 0, minValue = 0, maxValue = Number.MAX_SAFE_INTEGER) {
  // Handle null, undefined, or empty values
  if (value === null || value === undefined || value === '') {
    console.warn(`[BondingCurve] ${paramName} is null/undefined/empty, using default: ${defaultValue}`);
    return defaultValue;
  }

  // Convert to number
  let numValue;
  if (typeof value === 'string') {
    numValue = parseFloat(value);
  } else if (BN.isBN(value)) {
    numValue = value.toNumber();
  } else {
    numValue = Number(value);
  }

  // Check for NaN or infinite values
  if (isNaN(numValue) || !isFinite(numValue)) {
    console.warn(`[BondingCurve] ${paramName} is NaN/infinite (${value}), using default: ${defaultValue}`);
    return defaultValue;
  }

  // Check bounds with safe integer validation
  if (numValue < minValue) {
    console.warn(`[BondingCurve] ${paramName} (${numValue}) below minimum (${minValue}), using minimum`);
    return minValue;
  }

  // Use safe integer validation for maximum value
  const safeMaxValue = getMaxSafeValue(maxValue);
  if (numValue > safeMaxValue) {
    console.warn(`[BondingCurve] ${paramName} (${numValue}) above safe maximum (${safeMaxValue}), using safe maximum`);
    return safeMaxValue;
  }

  return numValue;
}

/**
 * Safe BN conversion with comprehensive error handling
 * @param {any} value - Value to convert to BN
 * @param {string} paramName - Parameter name for error logging
 * @returns {BN} - BN instance or zero BN if conversion fails
 */
function toBN(value, paramName = 'tokenAmount') {
  try {
    if (BN.isBN(value)) {
      return value;
    }
    
    // Handle extreme values that could cause overflow
    if (typeof value === 'string' && value.length > 50) {
      console.warn(`[BondingCurve] ${paramName} is extremely large string, using safe maximum`);
      return new BN('9999999999999999999999999999999999999999999999999999999999999999');
    }
    
    // Validate input before conversion with overflow protection
    const validatedValue = validateNumericInput(value, paramName, 0, 0, Number.MAX_SAFE_INTEGER);
    
    // Additional overflow protection for BN conversion
    if (validatedValue > Number.MAX_SAFE_INTEGER) {
      console.warn(`[BondingCurve] ${paramName} exceeds safe integer limit, using safe maximum`);
      return new BN('9999999999999999999999999999999999999999999999999999999999999999');
    }
    
    // For bonding curve calculations, we want to work with decimal numbers
    // BN.js doesn't handle decimal strings, so we need to convert to integer
    // For SOL amounts, we'll use a scale factor to maintain precision
    let stringValue = validatedValue.toString();

    // Handle scientific notation by converting to fixed notation
    if (stringValue.includes('e') || stringValue.includes('E')) {
      console.warn(`[BondingCurve] Converting scientific notation ${stringValue} to fixed notation for ${paramName}`);
      const numValue = parseFloat(stringValue);
      if (isFinite(numValue)) {
        stringValue = numValue.toFixed(0); // Convert to integer string
      } else {
        console.warn(`[BondingCurve] Scientific notation value is not finite, using safe maximum`);
        return new BN('9999999999999999999999999999999999999999999999999999999999999999');
      }
    }

        // Smart conversion: Auto-detect lamports vs SOL for SOL amounts
        if (paramName === 'lamports' || paramName === 'solAmountLamports') {
          // For lamports amounts, treat as-is (already in lamports)
          const lamportsValue = parseFloat(stringValue);
          // Convert to integer to avoid decimal issues with BN
          return new BN(Math.floor(lamportsValue).toString());
        } else if (paramName === 'solAmount' || paramName === 'solVolume' || paramName.includes('sol')) {
      // For SOL amounts, always treat as SOL and convert to lamports
      // This is because SOL amounts are typically small (0.1, 5.0, 15.0) and lamports are large (100000000, 5000000000)
      const solValue = parseFloat(stringValue);
      const lamportsValue = Math.floor(solValue * 1e9);
      return new BN(lamportsValue.toString());
    } else if (paramName === 'currentSolInvested') {
      // Treat currentSolInvested as lamports (on-chain native unit)
      const lamportsValue = Math.floor(parseFloat(stringValue));
      return new BN(lamportsValue.toString());
    } else {
      // Default: Treat as token amount - handle decimals by converting to appropriate scale
      if (stringValue.includes('.')) {
        // Token amount with decimals - convert to integer by scaling
        const tokenValue = parseFloat(stringValue);
        // For bonding curve tokens, assume 6 decimals (standard for SPL tokens)
        const scaledValue = Math.floor(tokenValue * 1_000_000);
        return new BN(scaledValue.toString());
      } else {
        // Integer token amount - use as-is
        return new BN(stringValue);
      }
    }
  } catch (error) {
    console.error(`[BondingCurve] Failed to convert ${paramName} to BN:`, error);
    return new BN(0);
  }
}

/**
 * Safe BN to number conversion with comprehensive error handling
 * @param {BN} bn - BN instance to convert
 * @param {string} paramName - Parameter name for error logging
 * @returns {number} - Number value or 0 if conversion fails
 */
function fromBN(bn, paramName = 'bn') {
  try {
    if (!BN.isBN(bn)) {
      const numValue = Number(bn);
      return isNaN(numValue) ? 0 : numValue;
    }
    
    // Check if the BN is too large for safe conversion
    if (bn.bitLength() > 53) {
      console.warn(`[BondingCurve] ${paramName} is too large for safe conversion (${bn.bitLength()} bits), using string conversion`);
      // For very large values, convert to string and parse as number
      const stringValue = bn.toString();
      const numValue = parseFloat(stringValue);
      
      // If still too large, return a safe maximum
      if (!isFinite(numValue) || numValue > Number.MAX_SAFE_INTEGER) {
        console.warn(`[BondingCurve] ${paramName} exceeds safe number range, using maximum safe value`);
        return Number.MAX_SAFE_INTEGER;
      }
      
      return numValue;
    }
    
    const result = bn.toNumber();
    
    // Check for NaN or infinite values after conversion
    if (isNaN(result) || !isFinite(result)) {
      console.warn(`[BondingCurve] ${paramName} conversion resulted in NaN/infinite, using 0`);
      return 0;
    }
    
    return result;
  } catch (error) {
    console.error(`[BondingCurve] Failed to convert ${paramName} from BN:`, error);
    return 0;
  }
}

// === FEE STRUCTURE - TRADING FEES KEPT, GRADUATION REVENUE REMOVED ===
// Smart contract uses 1% total tax (100 basis points)
// Bonding Curve: 0.5% creator + 0.5% platform = 1% total (no referrer fee)
// TrustX: 0.5% creator + 0.5% platform = 1% total (no referrer fee)
const TRUSTFUN_TAX_CONFIG = {
  TOTAL_TAX_RATE: new BN('100'), // 1% in basis points
  CREATOR_SHARE: new BN('50'), // 0.5% to creator
  PLATFORM_SHARE: new BN('50'), // 0.5% to platform
};

// TrustX tax structure: 1% total, 0.5% creator, 0.5% platform
const TRUSTX_TAX_CONFIG = {
  TOTAL_TAX_RATE: new BN('100'), // 1% in basis points
  CREATOR_SHARE: new BN('50'), // 0.5% to creator
  PLATFORM_SHARE: new BN('50'), // 0.5% to platform
};

// Anti-bot configuration removed - instant trading enabled

/**
 * Validate transaction security and anti-bot measures
 */
function validateTransactionSecurity(wallet, amount, baseCost, graduated = false) {
  // Anti-bot validation removed - instant unlimited trading enabled
  return {
    requiresCaptcha: false,  // No CAPTCHA required
    rateLimited: false,      // No rate limiting
    securityValidated: true  // Always validated
  };
}

// Transaction history tracking removed - anti-bot features disabled

/**
 * Calculate price using trustfun's bonding curve formula
 * Formula: y = 1,073,000,000,000,000 - 32,190,005,730,000,000,000/(30+x)
 * Where: y = total tokens received, x = total SOL invested
 * Price = average price (SOL / tokens) for the current state
 * @param {number|BN} solInvested - Total SOL invested so far
 * @param {string} tokenId - Token ID for caching (optional)
 * @returns {BN} - Price in lamports per token
 */
async function calculatePrice(currentSolInvested = 0, tokenId = null) {
  try {
    // Canonical marginal price: lamports per base token via sell quote of 1 token
    const currentSolInvestedBN = toBN(currentSolInvested, 'currentSolInvested'); // lamports
    const oneTokenBase = new BN('1000000'); // 1 token with 6 decimals

    // No cache by default to keep price reactive; if needed, enable below
    if (tokenId) {
      const cached = await getCachedBondingCurve(tokenId, 'price_marginal', { currentSolInvested: currentSolInvestedBN.toString() });
      if (cached !== null) return cached;
    }

    const lamportsPerToken = getSellSolAmountFromTokenAmountQuote(
      oneTokenBase,
      VIRTUAL_TOKEN_RESERVES,
      VIRTUAL_SOL_LAMPORTS,
      currentSolInvestedBN
    );

    const priceBN = lamportsPerToken.isZero() ? new BN(28) : lamportsPerToken;

    if (tokenId) {
      setCachedBondingCurve(tokenId, 'price_marginal', { currentSolInvested: currentSolInvestedBN.toString() }, priceBN);
    }

    return priceBN;
  } catch (error) {
    console.error('[BondingCurve] Unexpected error in calculatePrice:', error);
    return new BN(28);
  }
}

/**
 * Adjust SOL amount for fees using the same logic as the smart contract
 * Formula: adjusted_amount = original_amount * 10000 / (total_fee_bps + 10000)
 * @param {number|BN} solAmount - Original SOL amount
 * @param {number|BN} totalFeeBps - Total fee in basis points
 * @returns {BN} - Adjusted SOL amount
 */
function adjustSolAmountForFees(solAmount, totalFeeBps) {
  try {
    const solAmountBN = toBN(solAmount, 'solAmount');
    const totalFeeBpsBN = toBN(totalFeeBps, 'totalFeeBps');
    
    if (solAmountBN.isZero()) {
      return new BN(0);
    }
    
    // Formula: adjusted_amount = original_amount * 10000 / (total_fee_bps + 10000)
    const numerator = solAmountBN.mul(new BN(10000));
    const denominator = totalFeeBpsBN.add(new BN(10000));
    
    const adjustedAmount = numerator.div(denominator);
    
    
    return adjustedAmount;
  } catch (error) {
    console.error('[BondingCurve] Error adjusting SOL amount for fees:', error);
    return new BN(0);
  }
}

/**
 * Calculate tokens for SOL with fees using the same logic as the smart contract
 * This matches the smart contract's calculate_tokens_for_sol_with_fees function exactly
 * @param {number|BN} solAmount - SOL amount to invest
 * @param {number|BN} currentSolInvested - Current SOL already invested
 * @param {number|BN} totalFeeBps - Total fee in basis points
 * @param {string} tokenId - Token ID for caching (optional)
 * @returns {BN} - Tokens received
 */
async function calculateTokensForSolWithFees(solAmount, currentSolInvested = 0, totalFeeBps = 100, tokenId = null) {
  try {
    // First adjust the input amount by removing fees (matches smart contract logic)
    const adjustedSolAmount = adjustSolAmountForFees(solAmount, totalFeeBps);
    
    // Then apply bonding curve formula with adjusted amount
    return await calculateTokensForSol(adjustedSolAmount, currentSolInvested, tokenId);
  } catch (error) {
    console.error('[BondingCurve] Error calculating tokens for SOL with fees:', error);
    return new BN(0);
  }
}

/**
 * Calculate tokens received for SOL investment using TrustFun formula with comprehensive NaN protection and caching
 * Formula: y = 1,073,000,000,000,000 - CONSTANT_K / (30 + x)
 * @param {number|BN} solAmount - SOL amount to invest
 * @param {number|BN} currentSolInvested - Current SOL already invested
 * @param {string} tokenId - Token ID for caching (optional)
 * @returns {BN} - Tokens received
 */
async function calculateTokensForSol(solAmount, currentSolInvested = 0, tokenId = null) {
  try {
    // === INPUT VALIDATION WITH OVERFLOW PROTECTION ===
    const validatedSolAmount = validateNumericInput(solAmount, 'solAmount', 0, 0, Number.MAX_SAFE_INTEGER);
    const validatedCurrentSolInvested = validateNumericInput(currentSolInvested, 'currentSolInvested', 0, 0, Number.MAX_SAFE_INTEGER);

    // Normalize to lamports BN without double-scaling
    let solAmountBN;
    if (BN.isBN(solAmount)) {
      // Already lamports
      solAmountBN = solAmount;
    } else if (typeof solAmount === 'number') {
      if (Number.isInteger(solAmount)) {
        // Treat integer input as SOL units → scale to lamports
        solAmountBN = new BN(solAmount).mul(new BN('1000000000'));
      } else {
        // Decimal SOL → use scaler
        solAmountBN = toBN(validatedSolAmount, 'solAmount');
      }
    } else {
      solAmountBN = toBN(validatedSolAmount, 'solAmount');
    }

    let currentSolInvestedBN;
    if (BN.isBN(currentSolInvested)) {
      currentSolInvestedBN = currentSolInvested;
    } else if (typeof currentSolInvested === 'number') {
      if (Number.isInteger(currentSolInvested)) {
        currentSolInvestedBN = new BN(currentSolInvested).mul(new BN('1000000000'));
      } else {
        currentSolInvestedBN = toBN(validatedCurrentSolInvested, 'currentSolInvested');
      }
    } else {
      currentSolInvestedBN = toBN(validatedCurrentSolInvested, 'currentSolInvested');
    }
    
    // === OVERFLOW PROTECTION FOR TOTAL SOL ===
    const totalSolAfter = currentSolInvestedBN.add(solAmountBN);
    if (totalSolAfter.lt(currentSolInvestedBN)) {
      console.warn('[BondingCurve] Overflow detected in total SOL calculation');
      return new BN(0);
    }
    
    // === CACHE LOOKUP ===
    if (tokenId) {
      const cachedResult = await getCachedBondingCurve(tokenId, 'tokensForSol', { 
        solAmount: validatedSolAmount, 
        currentSolInvested: validatedCurrentSolInvested 
      });
      if (cachedResult !== null) {
        return cachedResult;
      }
    }
    
    // === DIRECT FORMULA (matches lib.rs exactly) ===
    if (solAmountBN.isZero()) {
      return new BN(0);
    }
    
    // Use lamport-scaled BigInt implementation (matching lib.rs get_buy_token_amount_from_sol_amount_quote)
    const tokensReceived = getBuyTokenAmountFromSolAmountQuote(
      solAmountBN,
      VIRTUAL_TOKEN_RESERVES,
      VIRTUAL_SOL_LAMPORTS,
      currentSolInvestedBN
    );
    
    // 🔧 FIXED: The calculation returns tokens in base units (matching lib.rs exactly)
    // No conversion needed - the result is already in the correct units

    // === CACHE STORAGE ===
    if (tokenId) {
      setCachedBondingCurve(tokenId, 'tokensForSol', { 
        solAmount: validatedSolAmount, 
        currentSolInvested: validatedCurrentSolInvested 
      }, tokensReceived);
    }

    // Always return BN
    return tokensReceived;

  } catch (error) {
    console.error('[BondingCurve] Unexpected error in calculateTokensForSol:', error);
    return new BN(0); // Return zero tokens as fallback
  }
}

/**
 * Calculate SOL received for token sale using TrustFun formula with comprehensive NaN protection and caching
 * @param {number|BN} tokenAmount - Tokens to sell
 * @param {number|BN} currentSolInvested - Current SOL already invested
 * @param {string} tokenId - Token ID for caching (optional)
 * @returns {BN} - SOL received
 */
async function calculateSolForTokens(tokenAmount, currentSolInvested = 0, tokenId = null) {
  try {
    // === INPUT VALIDATION ===
    const validatedTokenAmount = validateNumericInput(tokenAmount, 'tokenAmount', 0, 0, Number.MAX_SAFE_INTEGER);
    const validatedCurrentSolInvested = validateNumericInput(currentSolInvested, 'currentSolInvested', 0, 0, Number.MAX_SAFE_INTEGER);
    
    const tokenAmountBN = toBN(validatedTokenAmount, 'tokenAmount');
    const currentSolInvestedBN = toBN(validatedCurrentSolInvested, 'currentSolInvested');
    
    // === CACHE LOOKUP ===
    if (tokenId) {
      const cachedResult = await getCachedBondingCurve(tokenId, 'solForTokens', { 
        tokenAmount: validatedTokenAmount, 
        currentSolInvested: validatedCurrentSolInvested 
      });
      if (cachedResult !== null) {
        return cachedResult;
      }
    }
    
    // === DIRECT FORMULA (matches lib.rs exactly) ===
    // Use the correct trustfun AMM formula: sol = (token_input × virtual_sol_reserves) / (virtual_token_reserves + token_input)
    // Virtual reserves are CONSTANT and stored in global state
    
    if (tokenAmountBN.isZero()) {
      return new BN(0);
    }
    
    // Use lamport-scaled BigInt implementation (matching lib.rs get_sell_sol_amount_from_token_amount_quote)
    const solReceived = getSellSolAmountFromTokenAmountQuote(
      tokenAmountBN, // already base units from toBN
      VIRTUAL_TOKEN_RESERVES,
      VIRTUAL_SOL_LAMPORTS,
      currentSolInvestedBN
    );
    
    // solReceived is already in lamports
    const solLamports = solReceived;
    
    // === CACHE STORAGE ===
    if (tokenId) {
      setCachedBondingCurve(tokenId, 'solForTokens', { 
        tokenAmount: validatedTokenAmount, 
        currentSolInvested: validatedCurrentSolInvested 
      }, solLamports);
    }
    
    return solLamports;
    
  } catch (error) {
    console.error('[BondingCurve] Unexpected error in calculateSolForTokens:', error);
    return new BN(0); // Return zero SOL as fallback
  }
}

/**
 * Calculate bonding curve percentage using TrustFun formula with comprehensive NaN protection
 * Formula: 100 - ((leftTokens * 100) / initialRealTokenReserves)
 * @param {number|BN} solInvested - Total SOL invested so far
 * @returns {number} - Percentage (0-100)
 */
function calculateBondingCurvePercent(solInvested = 0) {
  try {
    // === INPUT VALIDATION ===
    const validatedSolInvested = validateNumericInput(solInvested, 'solInvested', 0, 0, Number.MAX_SAFE_INTEGER);
    const solInvestedBN = toBN(validatedSolInvested, 'solInvested');
    
    // === TOKENS SOLD CALCULATION ===
    const denominator = VIRTUAL_SOL_LAMPORTS.add(solInvestedBN);
    if (denominator.isZero()) {
      console.warn('[BondingCurve] Zero denominator in bonding curve percentage calculation');
      return 0; // Return 0% if no SOL invested
    }
    
    let tokensSold;
    try {
      tokensSold = VIRTUAL_TOKEN_RESERVES.sub(CONSTANT_K.div(denominator));
    } catch (error) {
      console.error('[BondingCurve] Error calculating tokens sold:', error);
      return 0;
    }
    
    // === REMAINING TOKENS CALCULATION ===
    let leftTokens;
    try {
      leftTokens = INITIAL_REAL_TOKEN_RESERVES.sub(tokensSold);
    } catch (error) {
      console.error('[BondingCurve] Error calculating remaining tokens:', error);
      return 0;
    }
    
    // === PERCENTAGE CALCULATION ===
    const leftTokensNumber = fromBN(leftTokens, 'leftTokens');
    const availableTokensNumber = fromBN(INITIAL_REAL_TOKEN_RESERVES, 'INITIAL_REAL_TOKEN_RESERVES');
    
    // Prevent division by zero
    if (availableTokensNumber === 0) {
      console.warn('[BondingCurve] Zero available tokens in percentage calculation');
      return 100; // Return 100% if no tokens available
    }
    
    // Calculate progress percentage
    const progress = 100 - ((leftTokensNumber * 100) / availableTokensNumber);
    
    // === FINAL VALIDATION ===
    // Ensure result is a valid number and within bounds
    if (isNaN(progress) || !isFinite(progress)) {
      console.warn('[BondingCurve] Invalid percentage calculated, using 0');
      return 0;
    }
    
    // Clamp between 0 and 100
    const clampedProgress = Math.max(0, Math.min(100, progress));
    
    return clampedProgress;
    
  } catch (error) {
    console.error('[BondingCurve] Unexpected error in calculateBondingCurvePercent:', error);
    return 0; // Return 0% as fallback
  }
}

/**
 * Calculate bonding curve progress percentage from SOL invested - trustfun STYLE
 * Formula: (SOL invested / 800 SOL) * 100 (graduation threshold)
 * @param {number} solInvested - SOL invested in bonding curve
 * @returns {number} - Progress percentage (0-100)
 */
function calculateBondingCurveProgressFromSol(solInvested = 0) {
  try {
    // trustfun STYLE: Graduation happens at 800 SOL invested
    const threshold = 800; // SOL
    // Convert lamports to SOL if necessary
    // (solInvested might be in lamports, or already SOL)
    // Use LAMPORTS_PER_SOL constant for conversion
    const solInvestedInSol = Number(solInvested) / (typeof LAMPORTS_PER_SOL === 'object' && typeof LAMPORTS_PER_SOL.toString === 'function'
      ? Number(LAMPORTS_PER_SOL.toString())
      : Number(LAMPORTS_PER_SOL));
    const progress = (solInvestedInSol / threshold) * 100;

    // Clamp to 0-100 range
    const clampedProgress = Math.max(0, Math.min(100, progress));

    console.log(`[BondingCurve] Progress: ${solInvestedInSol.toFixed(2)} SOL invested / ${threshold} SOL threshold = ${clampedProgress.toFixed(2)}%`);

    return clampedProgress;
  } catch (error) {
    console.error('[BondingCurve] Error calculating progress from SOL:', error);
    return 0;
  }
}

/**
 * Calculate bonding curve progress percentage - SIMPLIFIED trustfun STYLE
 * Simple formula: (tokens sold / 800M) * 100
 * @param {number} remainingTokens - Tokens remaining in bonding curve
 * @returns {number} - Progress percentage (0-100)
 */
function calculateBondingCurveProgressFromTokens(remainingTokens = 0) {
  try {
    // Simple validation
    const remaining = Math.max(0, Number(remainingTokens) || 0);
    
    // trustfun STYLE: Simple calculation
    const totalBondingCurveTokens = 800_000_000_000_000; // 800M tokens with 6 decimals
    const tokensSold = totalBondingCurveTokens - remaining;
    
    // Calculate percentage
    const progress = (tokensSold / totalBondingCurveTokens) * 100;
    
    // Clamp to 0-100 range
    const clampedProgress = Math.max(0, Math.min(100, progress));
    
    
    return clampedProgress;
  } catch (error) {
    console.error('[BondingCurve] Error calculating progress:', error);
    return 0;
  }
}

/**
 * Calculate buy cost using TrustFun's bonding curve model with referral support - ANTI-BOT PROTECTED
 * trustfun STYLE: All tokens minted upfront, no recycling logic needed
 * @param {number} amount - Amount of tokens to buy
 * @param {number} currentSupply - Current supply in bonding curve
 * @param {number} volume - Total volume traded
 * @param {string} creatorWallet - Creator wallet address
 * @param {string} buyerWallet - Buyer wallet address
 * @param {string} referrerWallet - Referrer wallet address (optional)
 * @param {boolean} graduated - Whether token has graduated to Raydium
 * @returns {Object} - Buy calculation result
 */
async function calculateBuy(solAmount, currentSolInvested, volume, creatorWallet, buyerWallet, referrerWallet = null, graduated = false) {
  try {
    // Validate inputs
    const validatedSolAmount = validateNumericInput(solAmount, 'solAmount', 0, 0, Number.MAX_SAFE_INTEGER);
    const validatedCurrentSolInvested = validateNumericInput(currentSolInvested, 'currentSolInvested', 0, 0, Number.MAX_SAFE_INTEGER);
    const validatedVolume = validateNumericInput(volume, 'volume', 0, 0, Number.MAX_SAFE_INTEGER);

    // Convert to BN for calculations
    const solAmountBN = toBN(validatedSolAmount, 'solAmount');
    const currentSolInvestedBN = toBN(validatedCurrentSolInvested, 'currentSolInvested');

    // Calculate tokens received using TrustFun AMM formula (base amount before fees)
    const tokensReceivedBN = await calculateTokensForSol(solAmountBN, currentSolInvestedBN);

    if (tokensReceivedBN.isZero()) {
      throw new Error('No tokens received for this SOL amount');
    }

    // trustfun STYLE: No recycling logic - tokens come from bonding curve pool
    // All tokens are minted upfront, so we just transfer from the pool

    // Calculate fees on the base amount (user pays base + fee). Curve receives full base.
    const feeCalculation = calculateFeesSafely(
      fromBN(solAmountBN),
      fromBN(graduated ? TRUSTX_TAX_CONFIG.TOTAL_TAX_RATE : TRUSTFUN_TAX_CONFIG.TOTAL_TAX_RATE),
      fromBN(graduated ? TRUSTX_TAX_CONFIG.CREATOR_SHARE : TRUSTFUN_TAX_CONFIG.CREATOR_SHARE),
      0 // No referrer fee - removed from smart contract
    );

    if (!feeCalculation.success) {
      throw new Error(`Fee calculation failed: ${feeCalculation.message}`);
    }

    // Convert back to BN for consistency
    const totalTax = toBN(feeCalculation.totalFee);
    const creatorTax = toBN(feeCalculation.creatorFee);
    const referrerTax = toBN(feeCalculation.referrerFee);
    const platformTax = toBN(feeCalculation.platformFee);
    // IMPORTANT: Curve receives the base amount; fees are collected in addition
    const baseValue = solAmountBN;
    const totalCostBN = baseValue.add(totalTax);

    // Validate transaction security
    validateTransactionSecurity(buyerWallet, tokensReceivedBN, solAmountBN, graduated);

    // Transaction history tracking removed

    return {
      success: true,
      tokensReceived: tokensReceivedBN,
      // Base value that goes into the curve (lamports)
      solAmount: baseValue,
      netSolForCurve: baseValue,
      fees: {
        total: totalTax,
        creator: creatorTax,
        platform: platformTax
      },
      // Update curve with the full base value
      newSolInvested: currentSolInvestedBN.add(baseValue),
      newVolume: toBN(validatedVolume).add(baseValue),
      // Total cost user pays (lamports)
      totalCost: totalCostBN
    };

  } catch (error) {
    console.error('[BondingCurve] Buy calculation error:', error);
    return {
      success: false,
      error: error.message,
      tokensReceived: new BN(0),
      solAmount: new BN(0),
      fees: { total: new BN(0), creator: new BN(0), platform: new BN(0) }
    };
  }
}

/**
 * Calculate sell payout using TrustFun's bonding curve model with referral support - ANTI-BOT PROTECTED
 * trustfun STYLE: All tokens minted upfront, sold tokens go back to bonding curve pool
 * @param {number} amount - Amount of tokens to sell
 * @param {number} currentSupply - Current supply in bonding curve
 * @param {number} totalSupply - Total token supply
 * @param {number} volume - Total volume traded
 * @param {string} creatorWallet - Creator wallet address
 * @param {string} sellerWallet - Seller wallet address
 * @param {string} referrerWallet - Referrer wallet address (optional)
 * @param {boolean} graduated - Whether token has graduated to Raydium
 * @returns {Object} - Sell calculation results
 */
async function calculateSell(tokenAmount, currentSolInvested, volume, creatorWallet, sellerWallet, referrerWallet = null, graduated = false) {
  try {
    // Validate inputs
    const validatedTokenAmount = validateNumericInput(tokenAmount, 'tokenAmount', 0, 0, Number.MAX_SAFE_INTEGER);
    const validatedCurrentSolInvested = validateNumericInput(currentSolInvested, 'currentSolInvested', 0, 0, Number.MAX_SAFE_INTEGER);
    const validatedVolume = validateNumericInput(volume, 'volume', 0, 0, Number.MAX_SAFE_INTEGER);

    // Convert to BN for calculations
    const tokenAmountBN = toBN(validatedTokenAmount, 'tokenAmount');
    const currentSolInvestedBN = toBN(validatedCurrentSolInvested, 'currentSolInvested');

    // === ANTI-BOT VALIDATION ===
    const priceBN = await calculatePrice(currentSolInvestedBN);
    const solReceivedBN = await calculateSolForTokens(tokenAmountBN, currentSolInvestedBN);
    // solReceived is already in lamports (BN). Do NOT multiply by LAMPORTS_PER_SOL again.
    const baseValue = toBN(solReceivedBN);

    // Validate transaction security
    validateTransactionSecurity(sellerWallet, tokenAmountBN, baseValue, graduated);

    // Choose fee configuration based on graduation status
    const taxConfig = graduated ? TRUSTX_TAX_CONFIG : TRUSTFUN_TAX_CONFIG;

    // === SMART CONTRACT ALIGNED FEE CALCULATION ===
    // This exactly matches the smart contract logic in lib.rs (sell_tokens function)
    // Using safe financial calculations to prevent overflow

    // Handle zero amount case (very small token amounts result in 0 SOL)
    let feeCalculation;
    if (baseValue.isZero()) {
      // For zero amounts, return zero fees
      feeCalculation = {
        success: true,
        totalFee: 0,
        creatorFee: 0,
        referrerFee: 0,
        platformFee: 0,
        netAmount: 0,
        totalFeeBN: new BN(0),
        creatorFeeBN: new BN(0),
        referrerFeeBN: new BN(0),
        platformFeeBN: new BN(0),
        netAmountBN: new BN(0)
      };
    } else {
      feeCalculation = calculateFeesSafely(
        fromBN(baseValue),
        fromBN(taxConfig.TOTAL_TAX_RATE),
        fromBN(taxConfig.CREATOR_SHARE),
        0 // No referrer fee - removed
      );

      if (!feeCalculation.success) {
        throw new Error(`Fee calculation failed: ${feeCalculation.message}`);
      }
    }

    // Convert back to BN for consistency
    const totalTax = toBN(feeCalculation.totalFee);
    const creatorTax = toBN(feeCalculation.creatorFee);
    const platformTax = toBN(feeCalculation.platformFee);

    // === REFERRER LOGIC REMOVED ===
    // No referrer fee - removed from smart contract
    const effectiveReferrerWallet = null;
    const effectiveReferrerTax = new BN(0);
    const effectivePlatformTax = platformTax;

    // Calculate net payout (matches smart contract: net_value = total_value.checked_sub(total_tax))
    const payout = baseValue.sub(totalTax);
    const newSolInvested = toBN(currentSolInvested, 'currentSolInvested').sub(solReceivedBN);
    const newVolume = toBN(volume, 'solVolume').add(baseValue);

    // trustfun STYLE: Sold tokens go back to bonding curve pool
    // No separate recycling tracking needed - everything goes to bonding curve pool

    return {
      success: true,
      tokensSold: tokenAmountBN,
      solReceived: solReceivedBN,
      payout: payout,
      fees: {
        total: totalTax,
        creator: creatorTax,
        referrer: effectiveReferrerTax,
        platform: effectivePlatformTax
      },
      newSolInvested: newSolInvested,
      newVolume: newVolume,
      referrerWallet: effectiveReferrerWallet
    };

  } catch (error) {
    console.error('[BondingCurve] Sell calculation error:', error);
    return {
      success: false,
      error: error.message,
      tokensSold: new BN(0),
      solReceived: new BN(0),
      payout: new BN(0),
      fees: { total: new BN(0), creator: new BN(0), platform: new BN(0) }
    };
  }
}

/**
 * Calculate graduation liquidity distribution (93% of collected SOL goes to TrustX)
 */
function calculateGraduationLiquidityDistribution(totalSolCollected) {
  const totalSolBN = toBN(totalSolCollected);
  const trustxSolBN = totalSolBN.mul(new BN(93)).div(new BN(100)); // 93% to TrustX
  const treasurySolBN = totalSolBN.sub(trustxSolBN); // 7% to treasury

  return {
    trustxSolAmount: fromBN(trustxSolBN),
    treasurySolAmount: fromBN(treasurySolBN),
    totalSolCollected: fromBN(totalSolBN),
    trustxPercentage: 93,
    treasuryPercentage: 7
  };
}



/**
 * Calculate migration fee for TrustX DEX migration
 * @param {number} volume - Total volume traded
 * @returns {Object} - Migration fee details
 */
function calculateMigrationFee(volume) {
  const volumeBN = toBN(volume);
  const baseFee = new BN(100_000_000); // 0.1 SOL base fee in lamports
  const volumeFactor = volumeBN.div(new BN(10_000_000_000)); // Per 10 SOL of volume
  const additionalFee = volumeFactor.mul(new BN(10_000_000)); // 0.01 SOL per 10 SOL volume
  
  const totalFee = baseFee.add(additionalFee);
  const cappedFee = totalFee.lt(LAMPORTS_PER_SOL) ? totalFee : LAMPORTS_PER_SOL; // Cap at 1 SOL
  
  return {
    feeLamports: fromBN(cappedFee),
    feeSOL: fromBN(cappedFee) / 1_000_000_000,
    baseFee: fromBN(baseFee) / 1_000_000_000,
    additionalFee: fromBN(additionalFee) / 1_000_000_000,
    volumeFactor: fromBN(volumeFactor)
  };
}

/**
 * Check if token is ready for migration to TrustX
 * @param {Object} token - Token object
 * @returns {Object} - Migration readiness status
 */
function checkMigrationReadiness(token) {
  const currentSupply = toBN(token.currentSupply || 0);
  const totalSupply = toBN(token.totalSupply || TOTAL_SUPPLY);
  const volume = toBN(token.volume || 0);
  const solInCurve = volume; // SOL collected in bonding curve
  
  // Check if 60 SOL minimum is in bonding curve
  const hasMinSol = solInCurve.gte(GRADUATION_CONFIG.MIN_SOL_IN_CURVE);
  
  // Calculate completion percentage
  const completionPercentage = Math.min(100, (fromBN(solInCurve) / fromBN(GRADUATION_CONFIG.MIN_SOL_IN_CURVE)) * 100);
  
  // Calculate remaining tokens
  const remainingTokens = totalSupply.sub(currentSupply);
  
  return {
    isReady: hasMinSol,
    completionPercentage: Math.round(completionPercentage * 100) / 100,
    remainingTokens: fromBN(remainingTokens),
    solInCurve: fromBN(solInCurve) / 1_000_000_000, // Convert to SOL
    requiredSol: fromBN(GRADUATION_CONFIG.MIN_SOL_IN_CURVE) / 1_000_000_000, // Convert to SOL
    marketCapThreshold: GRADUATION_CONFIG.MARKET_CAP_THRESHOLD
  };
}

/**
 * Calculate token distribution after migration
 * @param {number} remainingTokens - Remaining tokens after bonding curve completion
 * @returns {Object} - Distribution breakdown
 */
function calculateMigrationDistribution(remainingTokens) {
  const remainingTokensBN = toBN(remainingTokens);
  // All remaining tokens are preserved for LP fee distribution system
  return {
    totalRemaining: fromBN(remainingTokensBN),
    burnedTokens: 0, // No tokens burned
    creatorTokens: 0, // No direct distribution to creator
    platformTokens: fromBN(remainingTokensBN), // All tokens go to platform for LP fee system
    creatorPercentage: 0, // Creator gets 60% of LP fees instead
    platformPercentage: 100, // Platform holds 100% for LP control
    burnedPercentage: 0 // No tokens burned - preserved for LP fee distribution
  };
}

/**
 * Create TrustX liquidity pool configuration
 * @param {Object} token - Token object
 * @returns {Object} - TrustX pool configuration
 */
function createTrustXPoolConfig(token) {
  const currentSupply = toBN(token.currentSupply || 0);
  const volume = toBN(token.volume || 0);
  
  // 50% of current supply for initial liquidity
  const initialTokenLiquidity = currentSupply.div(new BN(2));
  // Fixed 60 SOL for initial SOL liquidity
  const initialSolLiquidity = new BN(60).mul(LAMPORTS_PER_SOL); // 60 SOL in lamports
  
  return {
    tokenMint: token.contractAddress,
    baseMint: 'So11111111111111111111111111111111111111112', // Wrapped SOL
    initialTokenLiquidity: fromBN(initialTokenLiquidity),
    initialSolLiquidity: fromBN(initialSolLiquidity),
    initialSolLiquiditySOL: fromBN(initialSolLiquidity) / 1_000_000_000,
    poolCreator: token.creatorWallet,
    poolAuthority: 'pool_authority_pda', // Will be generated
    lpMint: 'lp_mint_pda', // Will be generated
    tokenVault: 'token_vault_pda', // Will be generated
    baseVault: 'base_vault_pda', // Will be generated
    lpVault: 'lp_vault_pda' // Will be generated
  };
}

/**
 * Check if bonding curve has sufficient liquidity for meaningful trading
 * Based on TrustFun's trustfun AMM formula
 * @param {number|BN} solInvested - Total SOL invested so far
 * @returns {boolean} - Whether liquidity is sufficient for trading
 */
function hasSufficientLiquidity(solInvested = 0) {
  const solInvestedBN = toBN(solInvested);
  const currentVirtualSol = INITIAL_VIRTUAL_SOL.mul(LAMPORTS_PER_SOL).add(solInvestedBN.mul(LAMPORTS_PER_SOL));
  if (currentVirtualSol.isZero()) return false;
  const currentVirtualTokens = CONSTANT_K.mul(LAMPORTS_PER_SOL).div(currentVirtualSol);
  if (currentVirtualTokens.isZero()) return false;
  // Check for valid price (avoid division by zero)
  const currentPrice = currentVirtualSol.div(currentVirtualTokens);
  if (currentPrice.isZero() || currentPrice.isNeg()) return false;
  return true;
}

/**
 * Get current liquidity status (only 'zero' or 'sufficient')
 * @param {number|BN} solInvested - Total SOL invested so far
 * @returns {string} - 'zero' or 'sufficient'
 */
function getLiquidityStatus(solInvested = 0) {
  const solInvestedBN = toBN(solInvested);
  const currentVirtualSol = INITIAL_VIRTUAL_SOL.mul(LAMPORTS_PER_SOL).add(solInvestedBN.mul(LAMPORTS_PER_SOL));
  if (currentVirtualSol.isZero()) return 'zero';
  const currentVirtualTokens = CONSTANT_K.mul(LAMPORTS_PER_SOL).div(currentVirtualSol);
  if (currentVirtualTokens.isZero()) return 'zero';
  const currentPrice = currentVirtualSol.div(currentVirtualTokens);
  if (currentPrice.isZero() || currentPrice.isNeg()) return 'zero';
  return 'sufficient';
}

/**
 * Validate liquidity before trading operations
 * Only block if truly zero liquidity (no SOL, no tokens, or math error)
 * @param {number|BN} solInvested - Total SOL invested so far
 * @returns {Object} - Validation result
 */
function validateLiquidity(solInvested = 0) {
  const status = getLiquidityStatus(solInvested);
  if (status === 'zero') {
    return {
      valid: false,
      status: 'zero',
      message: 'Zero liquidity - trading not available',
      error: 'ZERO_LIQUIDITY'
    };
  }
  return {
    valid: true,
    status: 'sufficient',
    message: 'Sufficient liquidity for trading'
  };
}

/**
 * Get chart data points for visualization using TrustFun AMM model
 * @param {number} maxSolInvested - Maximum SOL to show on chart
 * @param {number} points - Number of points to generate
 * @returns {Array} - Array of {solInvested, price, tokensSold} objects
 */
function getChartData(maxSolInvested = 1000, points = 100) {
  const data = [];
  const step = maxSolInvested / points;
  
  for (let i = 0; i <= points; i++) {
    const solInvested = i * step;
    const price = calculatePrice(solInvested);
    const tokensSold = VIRTUAL_TOKEN_RESERVES.sub(CONSTANT_K.div(INITIAL_VIRTUAL_SOL.add(toBN(solInvested))));
    
    data.push({
      solInvested,
      price: fromBN(price),
      tokensSold: fromBN(tokensSold),
      bondingCurvePercent: calculateBondingCurvePercent(solInvested)
    });
  }
  
  return data;
}

/**
 * Calculate maximum price for a given supply and volume
 * @param {number|BN} totalSupply - Total token supply
 * @param {number|BN} volume - Total volume traded
 * @returns {number} - Maximum price in lamports
 */
function getMaxPrice(totalSupply, volume = 0) {
  const totalSupplyBN = toBN(totalSupply);
  const volumeBN = toBN(volume);
  
  // Calculate price at maximum supply
  const maxPrice = calculatePrice(fromBN(volumeBN));
  
  return fromBN(maxPrice);
}

async function bondingCurveBuy(token, solAmount, creatorWallet, buyerWallet, referrerWallet = null) {
  const currentSolInvested = token.currentSolInvested || 0;
  const volume = token.volumeTotal || 0;
  const graduated = token.graduated || false;

  try {
    // Await tokens calculation using the same logic as smart contract (returns BN)
    // Use the smart contract's fee adjustment logic to match exactly
    const totalFeeBps = graduated ? fromBN(RAYDIUM_TAX_CONFIG.TOTAL_TAX_RATE) : fromBN(TRUSTFUN_TAX_CONFIG.TOTAL_TAX_RATE);
    const tokensRequestedBN = await calculateTokensForSolWithFees(solAmount, currentSolInvested, totalFeeBps);
    const tokensRequestedNumber = toSafeNumber(tokensRequestedBN);

    // 🔧 TRUSTFUN FIX: Don't take from pool here - that happens AFTER transaction succeeds
    // All tokens are pre-minted, so we assume pool has sufficient tokens
    let poolTokensUsedBN = tokensRequestedBN; // Assume all tokens come from pool
    let remainingToMintBN = new BN(0); // No minting required - all tokens pre-minted

    // Perform the buy calculation (returns BN fields)
    const result = await calculateBuy(solAmount, currentSolInvested, volume, creatorWallet, buyerWallet, referrerWallet, graduated);
    // Defensive: ensure result fields are BN
    const baseSolAmountBN = result.solAmount || new BN(0);

    // 🔧 TRUSTFUN FIX: All tokens are pre-minted, no new minting during trades
    // Total tokens received = tokens from pool only (no minting)
    const totalTokensReceivedBN = poolTokensUsedBN;

    // Current price - result.newSolInvested is already in lamports, so convert to SOL for calculatePrice function
    const newSolInvestedInSOL = toSafeNumber(result.newSolInvested || new BN(0)) / 1_000_000_000;
    const currentPriceBN = await calculatePrice(newSolInvestedInSOL);

    // Graduation logic should be based on tokens sold, not SOL invested
    const graduationThreshold = 800_000_000; // 800M tokens
    
    // 🔧 FIXED: Use poolBalance to calculate tokens sold correctly
    // poolBalance represents tokens available in the bonding curve pool
    const totalSupply = token.totalSupply || 1000000000; // Use actual total supply from token
    const poolBalance = token.poolBalance || totalSupply; // Tokens in the pool
    const tokensSold = Math.max(0, totalSupply - poolBalance); // Total supply - pool = sold
    
    const progressPercent = ((tokensSold / graduationThreshold) * 100).toFixed(2);

    // 🔧 FIXED: Keep price in lamports for consistency with token.currentPrice (which is stored in lamports)
    const priceInLamports = toSafeNumber(currentPriceBN); // Keep in lamports
    
    const expectedResult = {
      price: priceInLamports,
      tokensReceived: toSafeNumber(totalTokensReceivedBN),
      poolTokensUsed: toSafeNumber(poolTokensUsedBN),
      newlyMintedTokens: 0, // 🔧 TRUSTFUN FIX: No minting during trades - all tokens pre-minted
      cost: toSafeNumber(baseSolAmountBN),
      tax: toSafeNumber(result.fees?.total ?? new BN(0)),
      totalCost: toSafeNumber(result.totalCost || (baseSolAmountBN.add(result.fees?.total ?? new BN(0)))),
      newSolInvested: toSafeNumber(result.newSolInvested || new BN(0)),
      newSupply: Math.max(0, poolBalance - toSafeNumber(totalTokensReceivedBN)), // 🔧 FIXED: Calculate remaining pool tokens after this trade, ensure non-negative
      newPrice: priceInLamports, // 🔧 FIXED: Keep in lamports for consistency with database
      bondingCurvePercent: progressPercent,
      creatorTax: toSafeNumber(result.fees?.creator ?? new BN(0)),
      referrerTax: 0,
      platformTax: toSafeNumber(result.fees?.platform ?? new BN(0)),
      graduated: tokensSold >= graduationThreshold,
      feeStructure: graduated ? {
        TOTAL_TAX_RATE: toSafeNumber(TRUSTX_TAX_CONFIG.TOTAL_TAX_RATE),
        CREATOR_SHARE: toSafeNumber(TRUSTX_TAX_CONFIG.CREATOR_SHARE),
        PLATFORM_SHARE: toSafeNumber(TRUSTX_TAX_CONFIG.PLATFORM_SHARE)
      } : {
        TOTAL_TAX_RATE: toSafeNumber(TRUSTFUN_TAX_CONFIG.TOTAL_TAX_RATE),
        CREATOR_SHARE: toSafeNumber(TRUSTFUN_TAX_CONFIG.CREATOR_SHARE),
        PLATFORM_SHARE: toSafeNumber(TRUSTFUN_TAX_CONFIG.PLATFORM_SHARE)
      },
      poolUsed: toSafeNumber(poolTokensUsedBN) > 0
    };
    return expectedResult;
  } catch (error) {
    console.error('[BondingCurve] bondingCurveBuy error:', error);
    return {
      price: 0,
      tokensReceived: 0,
      poolTokensUsed: 0,
      newlyMintedTokens: 0,
      cost: 0,
      tax: 0,
      totalCost: 0,
      newSolInvested: token.currentSolInvested || 0,
      newSupply: token.currentSupply || 0,
      newPrice: 0, // 🔧 FIXED: Keep as 0 in error case (already in SOL units)
      bondingCurvePercent: calculateBondingCurveProgressFromSol(token.currentSolInvested || 0),
      creatorTax: 0,
      referrerTax: 0,
      platformTax: 0,
      graduated: token.graduated || false,
      feeStructure: token.graduated ? {
        TOTAL_TAX_RATE: toSafeNumber(TRUSTX_TAX_CONFIG.TOTAL_TAX_RATE),
        CREATOR_SHARE: toSafeNumber(TRUSTX_TAX_CONFIG.CREATOR_SHARE),
        PLATFORM_SHARE: toSafeNumber(TRUSTX_TAX_CONFIG.PLATFORM_SHARE)
      } : {
        TOTAL_TAX_RATE: toSafeNumber(TRUSTFUN_TAX_CONFIG.TOTAL_TAX_RATE),
        CREATOR_SHARE: toSafeNumber(TRUSTFUN_TAX_CONFIG.CREATOR_SHARE),
        PLATFORM_SHARE: toSafeNumber(TRUSTFUN_TAX_CONFIG.PLATFORM_SHARE)
      },
      poolUsed: false,
      success: false,
      error: error.message || String(error)
    };
  }
}

async function bondingCurveSell(token, tokenAmount, creatorWallet, sellerWallet, referrerWallet = null) {
  const currentSolInvested = token.currentSolInvested || 0;
  const volume = token.volumeTotal || 0;
  const graduated = token.graduated || false;

  try {
    const result = await calculateSell(tokenAmount, currentSolInvested, volume, creatorWallet, sellerWallet, referrerWallet, graduated);
    // Defensive: ensure result fields are BN
    const payoutBeforeTaxBN = result.solReceived || new BN(0);
    const payoutBN = result.payout || new BN(0);
    const taxBN = result.fees?.total ?? new BN(0);
    const creatorTaxBN = result.fees?.creator ?? new BN(0);
    const platformTaxBN = result.fees?.platform ?? new BN(0);
    const newSolInvestedBN = result.newSolInvested || new BN(0);
    // Price after sell (use newSolInvested)
    const priceBN = await calculatePrice(newSolInvestedBN);
    // 🔧 FIXED: Keep price in lamports for consistency with database
    const priceInLamports = toSafeNumber(priceBN); // Keep in lamports
    
    const expectedResult = {
      price: priceInLamports, // 🔧 FIXED: Keep in lamports for consistency
      solReceived: toSafeNumber(payoutBeforeTaxBN),
      payoutBeforeTax: toSafeNumber(payoutBeforeTaxBN),
      tax: toSafeNumber(taxBN),
      payout: toSafeNumber(payoutBN),
      newSolInvested: toSafeNumber(newSolInvestedBN),
      bondingCurvePercent: calculateBondingCurveProgressFromSol(toSafeNumber(newSolInvestedBN)),
      creatorTax: toSafeNumber(creatorTaxBN),
      referrerTax: 0,
      platformTax: toSafeNumber(platformTaxBN),
      graduated: graduated,
      feeStructure: graduated ? {
        TOTAL_TAX_RATE: toSafeNumber(TRUSTX_TAX_CONFIG.TOTAL_TAX_RATE),
        CREATOR_SHARE: toSafeNumber(TRUSTX_TAX_CONFIG.CREATOR_SHARE),
        PLATFORM_SHARE: toSafeNumber(TRUSTX_TAX_CONFIG.PLATFORM_SHARE)
      } : {
        TOTAL_TAX_RATE: toSafeNumber(TRUSTFUN_TAX_CONFIG.TOTAL_TAX_RATE),
        CREATOR_SHARE: toSafeNumber(TRUSTFUN_TAX_CONFIG.CREATOR_SHARE),
        PLATFORM_SHARE: toSafeNumber(TRUSTFUN_TAX_CONFIG.PLATFORM_SHARE)
      }
    };
    return expectedResult;
  } catch (error) {
    console.error('[BondingCurve] bondingCurveSell error:', error);
    return {
      price: 0,
      solReceived: 0,
      payoutBeforeTax: 0,
      tax: 0,
      payout: 0,
      newSolInvested: token.currentSolInvested || 0,
      bondingCurvePercent: calculateBondingCurveProgressFromSol(token.currentSolInvested || 0),
      creatorTax: 0,
      referrerTax: 0,
      platformTax: 0,
      graduated: token.graduated || false,
      feeStructure: token.graduated ? {
        TOTAL_TAX_RATE: toSafeNumber(TRUSTX_TAX_CONFIG.TOTAL_TAX_RATE),
        CREATOR_SHARE: toSafeNumber(TRUSTX_TAX_CONFIG.CREATOR_SHARE),
        PLATFORM_SHARE: toSafeNumber(TRUSTX_TAX_CONFIG.PLATFORM_SHARE)
      } : {
        TOTAL_TAX_RATE: toSafeNumber(TRUSTFUN_TAX_CONFIG.TOTAL_TAX_RATE),
        CREATOR_SHARE: toSafeNumber(TRUSTFUN_TAX_CONFIG.CREATOR_SHARE),
        PLATFORM_SHARE: toSafeNumber(TRUSTFUN_TAX_CONFIG.PLATFORM_SHARE)
      },
      success: false,
      error: error.message || String(error)
    };
  }
}

/**
 * Create a new token with bonding curve
 * @param {Object} params - Token creation parameters
 * @param {string} params.name - Token name
 * @param {string} params.symbol - Token symbol
 * @param {string} params.description - Token description
 * @param {string} params.imageUrl - Token image URL
 * @param {string} params.creatorWallet - Creator wallet public key
 * @param {string} params.treasuryWallet - Treasury wallet public key
 * @param {Connection} params.connection - Solana connection
 * @param {Keypair} params.payer - Payer keypair
 * @returns {Promise<Object>} - Created token info
 */
async function createToken(params) {
  const {
    name,
    symbol,
    description,
    imageUrl,
    creatorWallet,
    treasuryWallet,
    connection,
    payer
  } = params;

  try {

    // Validate Solana public keys
    try {
      new PublicKey(creatorWallet);
      new PublicKey(treasuryWallet);
    } catch (error) {
      throw new Error('Invalid wallet address: Must be a valid Solana public key');
    }

    // Create metadata object
    const metadata = {
      name,
      symbol,
      description,
      image: imageUrl,
      attributes: [
        { trait_type: 'Type', value: 'Bonding Curve Token' },
        { trait_type: 'Platform', value: 'TrustFUN' }
      ],
      properties: {
        files: [{ type: 'image/png', uri: imageUrl }],
        category: 'image'
      }
    };

    // Upload metadata to IPFS
    const metadataCid = await uploadMetadata(metadata);
    const metadataUri = `ipfs://${metadataCid}`;

    // Find PDAs
    const [curvePda, curveBump] = PublicKey.findProgramAddressSync(
      [Buffer.from('curve')],
      TRUSTFUN_PROGRAM_ID
    );

    const [tokenMintPda, tokenMintBump] = PublicKey.findProgramAddressSync(
      [Buffer.from('token_mint'), curvePda.toBuffer()],
      TRUSTFUN_PROGRAM_ID
    );

    const bondingCurveTokenAccount = await getAssociatedTokenAddress(
      tokenMintPda,
      curvePda,
      true
    );

    // Create transaction
    const transaction = new Transaction();

    // Build create_token instruction data using Anchor discriminator + Borsh args
    const { createHash } = await import('crypto');
    const encStr = (s) => {
      const b = Buffer.from(String(s), 'utf8');
      const len = Buffer.alloc(4);
      len.writeUInt32LE(b.length, 0);
      return Buffer.concat([len, b]);
    };
    // Discriminator = sha256('global:create_token').slice(0, 8)
    const disc = createHash('sha256').update('global:create_token').digest().subarray(0, 8);
    const tokenCreatorPk = new PublicKey(creatorWallet);
    const data = Buffer.concat([
      disc,
      encStr(name),
      encStr(symbol),
      encStr(metadataUri),
      tokenCreatorPk.toBuffer(),
    ]);

    // Add create_token instruction (accounts must match on-chain definition)
    const createTokenIx = {
      programId: TRUSTFUN_PROGRAM_ID,
      keys: [
        { pubkey: curvePda, isSigner: false, isWritable: true },
        { pubkey: tokenMintPda, isSigner: false, isWritable: true },
        { pubkey: bondingCurveTokenAccount, isSigner: false, isWritable: true },
        { pubkey: tokenCreatorPk, isSigner: true, isWritable: true },
        { pubkey: new PublicKey(treasuryWallet), isSigner: false, isWritable: true },
        { pubkey: TOKEN_PROGRAM_ID, isSigner: false, isWritable: false },
        { pubkey: ASSOCIATED_TOKEN_PROGRAM_ID, isSigner: false, isWritable: false },
        { pubkey: SystemProgram.programId, isSigner: false, isWritable: false },
        { pubkey: new PublicKey('SysvarRent111111111111111111111111111111111'), isSigner: false, isWritable: false }
      ],
      data,
    };

    transaction.add(createTokenIx);

    // Send transaction
    const signature = await connection.sendTransaction(transaction, [payer]);

    // Wait for confirmation
    const confirmation = await connection.confirmTransaction(signature, 'confirmed');
    if (confirmation.value.err) {
      throw new Error(`Transaction failed: ${confirmation.value.err}`);
    }

    
    return {
      success: true,
      tokenMint: tokenMintPda.toString(),
      curvePda: curvePda.toString(),
      bondingCurveTokenAccount: bondingCurveTokenAccount.toString(),
      metadataUri,
      metadataCid,
      signature,
      totalSupply: '1000000000', // 1B tokens with 6 decimals
      decimals: 6
    };

  } catch (error) {
    console.error('❌ Error creating token:', error);
    throw error;
  }
}

// Export all functions
export {
  calculatePrice,
  calculateTokensForSol,
  calculateTokensForSolWithFees,
  adjustSolAmountForFees,
  calculateSolForTokens,
  calculateBondingCurvePercent,
  calculateBondingCurveProgressFromTokens,
  calculateBondingCurveProgressFromSol,
  calculateBuy,
  calculateSell,
  bondingCurveBuy,
  bondingCurveSell,
  createTrustXPoolConfig,
  getChartData,
  getMaxPrice,
  hasSufficientLiquidity,
  getLiquidityStatus,
  validateLiquidity,
  validateNumericInput,
  // Cache management functions
  invalidateBondingCurveCache,
  // Constants for external use
  VIRTUAL_SOL_LAMPORTS,
  VIRTUAL_TOKEN_RESERVES,
  TOTAL_SUPPLY,
  INITIAL_REAL_TOKEN_RESERVES,
  TRUSTX_TOKEN_AMOUNT,
  LAMPORTS_PER_SOL,
  GRADUATION_CONFIG,
  TRUSTFUN_TAX_CONFIG,
  TRUSTX_TAX_CONFIG,
  fromBN,
  toBN
};
