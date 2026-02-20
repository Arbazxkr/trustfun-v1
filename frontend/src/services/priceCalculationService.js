import BN from 'bn.js';
import apiClient from './apiClient.js';

/**
 * Unified Price Calculation Service
 * Ensures frontend and backend price calculations are synchronized
 */

// Trustfun bonding curve parameters (exact replica from backend)
const INITIAL_VIRTUAL_SOL = new BN('30'); // 30 SOL in virtual pool
const INITIAL_VIRTUAL_TOKENS = new BN('1073000191000000'); // 1,073,000,191 tokens with 6 decimals
const CONSTANT_K = new BN('32190005730000000000'); // Constant product (K = 30 * 1,073,000,191)
const TOTAL_SUPPLY = new BN('1000000000000000'); // 1B tokens with 6 decimals
const RESERVED_TOKENS = new BN('206900000000000'); // Reserved tokens (not for sale) with 6 decimals
const AVAILABLE_TOKENS = TOTAL_SUPPLY.sub(RESERVED_TOKENS); // 793,100,000 tokens for sale with 6 decimals
const LAMPORTS_PER_SOL = new BN('1000000000'); // 1 SOL = 1B lamports

// Graduation requirements
const GRADUATION_CONFIG = {
  AVAILABLE_TOKENS_FOR_SALE: new BN('800000000000000'), // 800M tokens available for sale with 6 decimals
  MIN_SOL_IN_CURVE: new BN('60000000000'), // 60 SOL minimum in bonding curve
  INITIAL_RAYDIUM_SOL: new BN('0'), // Calculated dynamically as 93% of collected SOL
  INITIAL_RAYDIUM_TOKENS: new BN('200000000000000') // 200M tokens for Raydium pool with 6 decimals
};

// Trustfun tax structure (matching backend exactly)
const Trustfun_TAX_CONFIG = {
  TOTAL_TAX_RATE: new BN('100'), // 1% in basis points
  CREATOR_SHARE: new BN('50'), // 0.5% to creator (KEPT for trading fees)
  REFERRER_SHARE: new BN('0'), // 0.0% to referrer (moved to platform)
  PLATFORM_SHARE: new BN('50'), // 0.5% to platform (includes former referrer fee)
  PLATFORM_SHARE_NO_REFERRER: new BN('50'), // 0.5% to platform if no referrer
};

// Raydium tax structure (matching backend exactly)
const RAYDIUM_TAX_CONFIG = {
  TOTAL_TAX_RATE: new BN('100'), // 1% in basis points
  CREATOR_SHARE: new BN('50'), // 0.5% to creator (KEPT for trading fees)
  REFERRER_SHARE: new BN('0'), // 0.0% to referrer (moved to platform)
  PLATFORM_SHARE: new BN('50'), // 0.5% to platform (includes former referrer fee)
  PLATFORM_SHARE_NO_REFERRER: new BN('50'), // 0.5% to platform if no referrer
};

// Cache for backend calculations to reduce API calls
const calculationCache = new Map();
const CACHE_DURATION = 30000; // 30 seconds

/**
 * Validate and sanitize numeric input
 */
function validateNumericInput(value, paramName = 'input', defaultValue = 0, minValue = 0, maxValue = Number.MAX_SAFE_INTEGER) {
  if (value === null || value === undefined || value === '') {
    console.warn(`[PriceCalculation] ${paramName} is null/undefined/empty, using default: ${defaultValue}`);
    return defaultValue;
  }

  let numValue;
  if (typeof value === 'string') {
    numValue = parseFloat(value);
  } else if (BN.isBN(value)) {
    numValue = value.toNumber();
  } else {
    numValue = Number(value);
  }

  if (isNaN(numValue) || !isFinite(numValue)) {
    console.warn(`[PriceCalculation] ${paramName} is NaN/infinite (${value}), using default: ${defaultValue}`);
    return defaultValue;
  }

  if (numValue < minValue) {
    console.warn(`[PriceCalculation] ${paramName} (${numValue}) below minimum (${minValue}), using minimum`);
    return minValue;
  }

  if (numValue > maxValue) {
    console.warn(`[PriceCalculation] ${paramName} (${numValue}) above maximum (${maxValue}), using maximum`);
    return maxValue;
  }

  return numValue;
}

/**
 * Safe BN conversion
 */
function toBN(value, paramName = 'value') {
  try {
    if (BN.isBN(value)) {
      return value;
    }

    const validatedValue = validateNumericInput(value, paramName, 0, 0, Number.MAX_SAFE_INTEGER);
    return new BN(validatedValue.toString());
  } catch (error) {
    console.error(`[PriceCalculation] Failed to convert ${paramName} to BN:`, error);
    return new BN(0);
  }
}

/**
 * Safe BN to number conversion
 */
function fromBN(bn, paramName = 'bn') {
  try {
    if (!BN.isBN(bn)) {
      const numValue = Number(bn);
      return isNaN(numValue) ? 0 : numValue;
    }

    const result = bn.toNumber();

    if (isNaN(result) || !isFinite(result)) {
      console.warn(`[PriceCalculation] ${paramName} conversion resulted in NaN/infinite, using 0`);
      return 0;
    }

    return result;
  } catch (error) {
    console.error(`[PriceCalculation] Failed to convert ${paramName} from BN:`, error);
    return 0;
  }
}

/**
 * Calculate price using Trustfun's AMM bonding curve formula (frontend implementation)
 * Formula: y = 1073000191 - 32190005730 / (30 + x)
 * Where: y = tokens received, x = SOL invested
 */
function calculatePriceFrontend(solInvested = 0) {
  try {
    const validatedSolInvested = validateNumericInput(solInvested, 'solInvested', 0, 0, Number.MAX_SAFE_INTEGER);
    const solInLamports = toBN(validatedSolInvested, 'solInvested').mul(LAMPORTS_PER_SOL);

    const currentVirtualSol = INITIAL_VIRTUAL_SOL.mul(LAMPORTS_PER_SOL).add(solInLamports);

    if (currentVirtualSol.isZero()) {
      console.warn('[PriceCalculation] Zero virtual SOL detected, returning minimum price');
      return new BN(28);
    }

    let currentVirtualTokens;
    try {
      currentVirtualTokens = CONSTANT_K.mul(LAMPORTS_PER_SOL).div(currentVirtualSol);
    } catch (error) {
      console.error('[PriceCalculation] Division overflow in virtual tokens calculation:', error);
      return new BN(28);
    }

    if (currentVirtualTokens.isZero()) {
      console.warn('[PriceCalculation] Zero virtual tokens detected, returning minimum price');
      return new BN(28);
    }

    let priceInLamports;
    try {
      priceInLamports = currentVirtualSol.div(currentVirtualTokens);
    } catch (error) {
      console.error('[PriceCalculation] Division error in price calculation:', error);
      return new BN(28);
    }

    if (priceInLamports.isZero() || priceInLamports.isNeg()) {
      console.warn('[PriceCalculation] Invalid price (zero/negative) detected, returning minimum price');
      return new BN(28);
    }

    const maxReasonablePrice = new BN('1000000000000'); // 1000 SOL per token
    if (priceInLamports.gt(maxReasonablePrice)) {
      console.warn('[PriceCalculation] Unreasonably high price detected, capping at maximum');
      return maxReasonablePrice;
    }

    return priceInLamports;

  } catch (error) {
    console.error('[PriceCalculation] Unexpected error in calculatePriceFrontend:', error);
    return new BN(28);
  }
}

/**
 * Get price calculation from backend API
 */
async function getBackendPriceCalculation(solInvested, calculationType = 'price') {
  try {
    const cacheKey = `${calculationType}_${solInvested}`;
    const cached = calculationCache.get(cacheKey);

    if (cached && Date.now() - cached.timestamp < CACHE_DURATION) {
      return cached.result;
    }

    const response = await apiClient.get(`/price-calculation/${calculationType}`, {
      params: { solInvested }
    });

    if (response.data && response.data.success) {
      const result = response.data.result;
      calculationCache.set(cacheKey, {
        result,
        timestamp: Date.now()
      });
      return result;
    }

    throw new Error('Backend price calculation failed');
  } catch (error) {
    console.error('[PriceCalculation] Backend calculation error:', error);
    throw error;
  }
}

/**
 * Unified price calculation that prioritizes backend but falls back to frontend
 */
export async function calculatePrice(solInvested = 0, preferBackend = true) {
  try {
    if (preferBackend) {
      try {
        const backendPrice = await getBackendPriceCalculation(solInvested, 'price');
        return new BN(backendPrice);
      } catch (error) {
        console.warn('[PriceCalculation] Backend calculation failed, using frontend:', error);
      }
    }

    // Fallback to frontend calculation
    return calculatePriceFrontend(solInvested);
  } catch (error) {
    console.error('[PriceCalculation] Both backend and frontend calculations failed:', error);
    return new BN(28); // Minimum price as ultimate fallback
  }
}

/**
 * Calculate tokens received for SOL amount
 */
export async function calculateTokensForSol(solAmount, currentSolInvested = 0, preferBackend = true) {
  try {
    if (preferBackend) {
      try {
        const backendResult = await getBackendPriceCalculation(currentSolInvested, 'tokensForSol');
        const tokensForSol = backendResult.tokensForSol;
        const solAmountBN = toBN(solAmount);
        return tokensForSol.mul(solAmountBN).div(new BN('1000000000')); // Convert to lamports
      } catch (error) {
        console.warn('[PriceCalculation] Backend tokens calculation failed, using frontend:', error);
      }
    }

    // Frontend calculation
    const solAmountBN = toBN(solAmount);
    const currentSolBN = toBN(currentSolInvested);

    const solInLamports = solAmountBN.mul(LAMPORTS_PER_SOL);
    const currentSolInLamports = currentSolBN.mul(LAMPORTS_PER_SOL);

    const currentVirtualSol = INITIAL_VIRTUAL_SOL.mul(LAMPORTS_PER_SOL).add(currentSolInLamports);
    const newVirtualSol = currentVirtualSol.add(solInLamports);

    if (newVirtualSol.isZero()) {
      return new BN(0);
    }

    const currentVirtualTokens = CONSTANT_K.mul(LAMPORTS_PER_SOL).div(currentVirtualSol);
    const newVirtualTokens = CONSTANT_K.mul(LAMPORTS_PER_SOL).div(newVirtualSol);

    return currentVirtualTokens.sub(newVirtualTokens);
  } catch (error) {
    console.error('[PriceCalculation] Tokens calculation failed:', error);
    return new BN(0);
  }
}

/**
 * Calculate SOL received for token amount
 */
export async function calculateSolForTokens(tokenAmount, currentSolInvested = 0, preferBackend = true) {
  try {
    if (preferBackend) {
      try {
        const backendResult = await getBackendPriceCalculation(currentSolInvested, 'solForTokens');
        const solForTokens = backendResult.solForTokens;
        const tokenAmountBN = toBN(tokenAmount);
        return solForTokens.mul(tokenAmountBN).div(new BN('1000000')); // Convert to lamports
      } catch (error) {
        console.warn('[PriceCalculation] Backend SOL calculation failed, using frontend:', error);
      }
    }

    // Frontend calculation
    const tokenAmountBN = toBN(tokenAmount);
    const currentSolBN = toBN(currentSolInvested);

    const currentSolInLamports = currentSolBN.mul(LAMPORTS_PER_SOL);
    const currentVirtualSol = INITIAL_VIRTUAL_SOL.mul(LAMPORTS_PER_SOL).add(currentSolInLamports);

    if (currentVirtualSol.isZero()) {
      return new BN(0);
    }

    const currentVirtualTokens = CONSTANT_K.mul(LAMPORTS_PER_SOL).div(currentVirtualSol);
    const newVirtualTokens = currentVirtualTokens.sub(tokenAmountBN);

    if (newVirtualTokens.isZero()) {
      return new BN(0);
    }

    const newVirtualSol = CONSTANT_K.mul(LAMPORTS_PER_SOL).div(newVirtualTokens);

    return newVirtualSol.sub(currentVirtualSol);
  } catch (error) {
    console.error('[PriceCalculation] SOL calculation failed:', error);
    return new BN(0);
  }
}

/**
 * Calculate buy cost with fees
 */
export async function calculateBuyCost(solAmount, currentSolInvested, volume, creatorWallet, referrerWallet = null, graduated = false) {
  try {
    if (!graduated) {
      // Bonding curve calculation
      const tokensReceived = await calculateTokensForSol(solAmount, currentSolInvested);
      const baseCost = tokensReceived.mul(await calculatePrice(currentSolInvested)).div(LAMPORTS_PER_SOL);

      // Apply Trustfun fees
      const taxRate = Trustfun_TAX_CONFIG.TOTAL_TAX_RATE;
      const totalCost = baseCost.mul(new BN('10000')).div(new BN('10000').sub(taxRate));

      return {
        baseCost: fromBN(baseCost),
        totalCost: fromBN(totalCost),
        tokensReceived: fromBN(tokensReceived),
        fees: fromBN(totalCost.sub(baseCost))
      };
    } else {
      // Raydium calculation
      const tokensReceived = await calculateTokensForSol(solAmount, currentSolInvested);
      const baseCost = tokensReceived.mul(await calculatePrice(currentSolInvested)).div(LAMPORTS_PER_SOL);

      // Apply Raydium fees
      const taxRate = RAYDIUM_TAX_CONFIG.TOTAL_TAX_RATE;
      const totalCost = baseCost.mul(new BN('10000')).div(new BN('10000').sub(taxRate));

      return {
        baseCost: fromBN(baseCost),
        totalCost: fromBN(totalCost),
        tokensReceived: fromBN(tokensReceived),
        fees: fromBN(totalCost.sub(baseCost))
      };
    }
  } catch (error) {
    console.error('[PriceCalculation] Buy cost calculation failed:', error);
    return {
      baseCost: 0,
      totalCost: 0,
      tokensReceived: 0,
      fees: 0
    };
  }
}

/**
 * Calculate sell payout with fees
 */
export async function calculateSellPayout(tokenAmount, currentSolInvested, volume, creatorWallet, referrerWallet = null, graduated = false) {
  try {
    if (!graduated) {
      // Bonding curve calculation
      const basePayout = await calculateSolForTokens(tokenAmount, currentSolInvested);

      // Apply Trustfun fees
      const taxRate = Trustfun_TAX_CONFIG.TOTAL_TAX_RATE;
      const totalPayout = basePayout.mul(new BN('10000').sub(taxRate)).div(new BN('10000'));

      return {
        basePayout: fromBN(basePayout),
        totalPayout: fromBN(totalPayout),
        tokensSold: fromBN(toBN(tokenAmount)),
        fees: fromBN(basePayout.sub(totalPayout))
      };
    } else {
      // Raydium calculation
      const basePayout = await calculateSolForTokens(tokenAmount, currentSolInvested);

      // Apply Raydium fees
      const taxRate = RAYDIUM_TAX_CONFIG.TOTAL_TAX_RATE;
      const totalPayout = basePayout.mul(new BN('10000').sub(taxRate)).div(new BN('10000'));

      return {
        basePayout: fromBN(basePayout),
        totalPayout: fromBN(totalPayout),
        tokensSold: fromBN(toBN(tokenAmount)),
        fees: fromBN(basePayout.sub(totalPayout))
      };
    }
  } catch (error) {
    console.error('[PriceCalculation] Sell payout calculation failed:', error);
    return {
      basePayout: 0,
      totalPayout: 0,
      tokensSold: 0,
      fees: 0
    };
  }
}

/**
 * Calculate bonding curve progress percentage
 */
export function calculateBondingCurvePercent(solInvested = 0) {
  try {
    const validatedSolInvested = validateNumericInput(solInvested, 'solInvested', 0, 0, Number.MAX_SAFE_INTEGER);
    const solInLamports = toBN(validatedSolInvested).mul(LAMPORTS_PER_SOL);

    const currentVirtualSol = INITIAL_VIRTUAL_SOL.mul(LAMPORTS_PER_SOL).add(solInLamports);
    const currentVirtualTokens = CONSTANT_K.mul(LAMPORTS_PER_SOL).div(currentVirtualSol);

    const tokensSold = INITIAL_VIRTUAL_TOKENS.sub(currentVirtualTokens);
    const progressPercent = tokensSold.mul(new BN('10000')).div(GRADUATION_CONFIG.AVAILABLE_TOKENS_FOR_SALE);

    return Math.min(fromBN(progressPercent) / 100, 100);
  } catch (error) {
    console.error('[PriceCalculation] Bonding curve percent calculation failed:', error);
    return 0;
  }
}

/**
 * Utility functions
 */
export function lamportsToSol(lamports) {
  try {
    const lamportsBN = toBN(lamports);
    return fromBN(lamportsBN.div(LAMPORTS_PER_SOL));
  } catch (error) {
    console.error('[PriceCalculation] Lamports to SOL conversion failed:', error);
    return 0;
  }
}

export function solToLamports(sol) {
  try {
    const solBN = toBN(sol);
    return solBN.mul(LAMPORTS_PER_SOL);
  } catch (error) {
    console.error('[PriceCalculation] SOL to lamports conversion failed:', error);
    return new BN(0);
  }
}

export function formatPrice(lamports) {
  try {
    const lamportsBN = toBN(lamports);
    const solPrice = fromBN(lamportsBN.div(LAMPORTS_PER_SOL));

    // Use smart formatting for better display
    if (solPrice >= 1) {
      return solPrice.toFixed(2);
    } else if (solPrice >= 0.001) {
      return solPrice.toFixed(5);
    } else if (solPrice >= 0.000001) {
      return solPrice.toFixed(8);
    } else {
      return solPrice.toExponential(2);
    }
  } catch (error) {
    console.error('[PriceCalculation] Price formatting failed:', error);
    return '0.000000000';
  }
}

/**
 * Clear calculation cache
 */
export function clearCalculationCache() {
  calculationCache.clear();
}

/**
 * Get cache statistics
 */
export function getCacheStats() {
  return {
    size: calculationCache.size,
    entries: Array.from(calculationCache.entries()).map(([key, value]) => ({
      key,
      timestamp: value.timestamp,
      age: Date.now() - value.timestamp
    }))
  };
}

/**
 * Validate price calculation synchronization
 */
export async function validatePriceSynchronization(solInvested = 0) {
  try {
    const frontendPrice = calculatePriceFrontend(solInvested);
    const backendPrice = await getBackendPriceCalculation(solInvested, 'price');

    const frontendPriceNum = fromBN(frontendPrice);
    const backendPriceNum = Number(backendPrice);

    const difference = Math.abs(frontendPriceNum - backendPriceNum);
    const percentageDiff = (difference / Math.max(frontendPriceNum, backendPriceNum)) * 100;

    return {
      synchronized: percentageDiff < 0.01, // 0.01% tolerance
      frontendPrice: frontendPriceNum,
      backendPrice: backendPriceNum,
      difference,
      percentageDiff
    };
  } catch (error) {
    console.error('[PriceCalculation] Synchronization validation failed:', error);
    return {
      synchronized: false,
      error: error.message
    };
  }
}

export default {
  calculatePrice,
  calculateTokensForSol,
  calculateSolForTokens,
  calculateBuyCost,
  calculateSellPayout,
  calculateBondingCurvePercent,
  lamportsToSol,
  solToLamports,
  formatPrice,
  clearCalculationCache,
  getCacheStats,
  validatePriceSynchronization
}; 