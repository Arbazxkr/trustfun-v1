// Trustfun bonding curve calculations - matches lib.rs implementation
// Formula: y = 1,073,000,191 - (32,190,005,730 / (30 + x))
// Where: y = tokens received, x = SOL invested

// Constants matching lib.rs
const INITIAL_VIRTUAL_SOL = 30_000_000_000; // 30 SOL in lamports
const INITIAL_VIRTUAL_TOKENS = 1_073_000_191_000_000; // 1,073,000,191 tokens with 6 decimals
const CONSTANT_K = 32_190_005_730_000_000_000; // Constant product (K = 30 * 1,073,000,191)
const TOTAL_SUPPLY = 1_000_000_000_000_000; // 1B tokens with 6 decimals
const RESERVED_TOKENS = 206_900_000_000_000; // Reserved tokens (not for sale) with 6 decimals
const AVAILABLE_TOKENS = TOTAL_SUPPLY - RESERVED_TOKENS; // 793,100,000 tokens for sale with 6 decimals
const LAMPORTS_PER_SOL = 1_000_000_000; // 1 SOL = 1B lamports

// Graduation requirements
const GRADUATION_CONFIG = {
  AVAILABLE_TOKENS_FOR_SALE: 800_000_000_000_000, // 800M tokens available for sale with 6 decimals
  MIN_SOL_IN_CURVE: 60_000_000_000, // 60 SOL minimum in bonding curve
  INITIAL_RAYDIUM_SOL: 0, // Calculated dynamically as 93% of collected SOL
  INITIAL_RAYDIUM_TOKENS: 200_000_000_000_000 // 200M tokens for Raydium pool with 6 decimals
};

// Fee structure (matching lib.rs)
const FEE_STRUCTURE = {
  TOTAL_FEE_BPS: 100, // 1% total fee
  CREATOR_FEE_BPS: 50, // 0.5% creator fee
  REFERRER_FEE_BPS: 0, // 0.0% referrer fee (moved to platform)
  PLATFORM_FEE_BPS: 50 // 0.5% platform fee (includes former referrer fee)
};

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
  } else {
    numValue = Number(value);
  }

  // Check for NaN or infinite values
  if (isNaN(numValue) || !isFinite(numValue)) {
    console.warn(`[BondingCurve] ${paramName} is NaN/infinite (${value}), using default: ${defaultValue}`);
    return defaultValue;
  }

  // Check bounds
  if (numValue < minValue) {
    console.warn(`[BondingCurve] ${paramName} (${numValue}) below minimum (${minValue}), using default: ${defaultValue}`);
    return defaultValue;
  }

  if (numValue > maxValue) {
    console.warn(`[BondingCurve] ${paramName} (${numValue}) above maximum (${maxValue}), using default: ${defaultValue}`);
    return defaultValue;
  }

  return numValue;
}

/**
 * Calculate tokens received for SOL amount (matches lib.rs calculate_tokens_for_sol)
 * @param {number} solAmount - Amount of SOL in lamports
 * @param {number} currentSolReserves - Current SOL reserves in lamports
 * @param {number} realTokenReserves - Real token reserves (6 decimals)
 * @returns {number} - Tokens received (6 decimals)
 */
export function calculateTokensForSol(solAmount = 0, currentSolReserves = 0, realTokenReserves = 800_000_000_000_000) {
  // Validate inputs
  solAmount = validateNumericInput(solAmount, 'solAmount', 0, 0);
  currentSolReserves = validateNumericInput(currentSolReserves, 'currentSolReserves', 0, 0);
  realTokenReserves = validateNumericInput(realTokenReserves, 'realTokenReserves', 800_000_000_000_000, 0);

  if (solAmount === 0) return 0;

  // Convert lamports to SOL
  const x = currentSolReserves / LAMPORTS_PER_SOL; // Current SOL invested
  const newX = x + (solAmount / LAMPORTS_PER_SOL); // New SOL invested after purchase

  // Calculate tokens before investment
  const denominatorBefore = 30.0 + x;
  if (denominatorBefore <= 0) return 0;
  const tokensBefore = 1073000191.0 - (32190005730.0 / denominatorBefore);

  // Calculate tokens after investment
  const denominatorAfter = 30.0 + newX;
  if (denominatorAfter <= 0) return 0;
  const tokensAfter = 1073000191.0 - (32190005730.0 / denominatorAfter);

  // Tokens received = difference
  const tokensReceived = Math.max(tokensAfter - tokensBefore, 0);

  // Convert to token units (6 decimals)
  const tokensReceivedUnits = Math.floor(tokensReceived * 1_000_000);

  // Cap at real token reserves
  return Math.min(tokensReceivedUnits, realTokenReserves);
}

/**
 * Calculate SOL received for token amount (matches lib.rs calculate_sol_for_tokens)
 * @param {number} tokenAmount - Amount of tokens (6 decimals)
 * @param {number} currentSolReserves - Current SOL reserves in lamports
 * @returns {number} - SOL received in lamports
 */
export function calculateSolForTokens(tokenAmount = 0, currentSolReserves = 0) {
  // Validate inputs
  tokenAmount = validateNumericInput(tokenAmount, 'tokenAmount', 0, 0);
  currentSolReserves = validateNumericInput(currentSolReserves, 'currentSolReserves', 0, 0);

  if (tokenAmount === 0) return 0;

  // Convert lamports to SOL
  const x = currentSolReserves / LAMPORTS_PER_SOL; // Current SOL invested

  // Calculate current tokens
  const denominatorCurrent = 30.0 + x;
  if (denominatorCurrent <= 0) return 0;
  const currentTokens = 1073000191.0 - (32190005730.0 / denominatorCurrent);

  // Calculate tokens after selling
  const tokensToSell = tokenAmount / 1_000_000; // Convert to tokens with 6 decimals
  const tokensAfter = currentTokens - tokensToSell;
  if (tokensAfter <= 0) return 0;

  // Calculate SOL after selling
  const denominatorAfter = 32190005730.0 / (1073000191.0 - tokensAfter);
  const solAfter = denominatorAfter - 30.0;

  // SOL received = difference
  const solReceived = Math.max(x - solAfter, 0);

  // Convert to lamports
  return Math.floor(solReceived * LAMPORTS_PER_SOL);
}

/**
 * Calculate token price based on SOL invested (for display purposes)
 * @param {number} solInvested - Amount of SOL invested
 * @returns {number} - Token price in SOL
 */
export function calculatePrice(solInvested = 0) {
  // Validate input
  solInvested = validateNumericInput(solInvested, 'solInvested', 0, 0);

  // Use the actual bonding curve formula for price calculation
  const x = solInvested;
  const denominator = 30.0 + x;
  if (denominator <= 0) return 0;

  // Calculate current tokens
  const currentTokens = 1073000191.0 - (32190005730.0 / denominator);

  // Price is the derivative of the bonding curve
  // For display purposes, we'll use a simplified calculation
  const basePrice = 0.000001; // Base price
  return basePrice * Math.pow(1 + solInvested / 30, 2);
}

/**
 * Calculate bonding curve progress percentage
 * @param {number} solInvested - Amount of SOL invested
 * @returns {number} - Progress percentage (0-100)
 */
export function calculateBondingCurvePercent(solInvested = 0) {
  // Validate input
  solInvested = validateNumericInput(solInvested, 'solInvested', 0, 0);

  // Progress based on SOL invested vs maximum expected SOL
  const maxSol = 1000; // Assume 1000 SOL for 100% progress
  return Math.min((solInvested / maxSol) * 100, 100);
}

/**
 * Calculate bonding curve progress from remaining token supply
 * @param {number} remainingSupply - Remaining token supply
 * @returns {number} - Progress percentage (0-100)
 */
export function calculateBondingCurveProgressFromTokens(remainingSupply = 0) {
  // Validate input
  remainingSupply = validateNumericInput(remainingSupply, 'remainingSupply', 0, 0);

  // Convert remaining supply to progress percentage
  const totalSupply = 800_000_000; // 800M tokens total
  const soldSupply = totalSupply - remainingSupply;
  return Math.min((soldSupply / totalSupply) * 100, 100);
}

/**
 * Calculate buy transaction with fees (matches backend calculateBuy)
 * @param {number} solAmount - SOL amount in lamports
 * @param {number} currentSolInvested - Current SOL invested in lamports
 * @param {number} volume - Current trading volume
 * @param {string} creatorWallet - Creator wallet address
 * @param {string} buyerWallet - Buyer wallet address
 * @param {string} referrerWallet - Referrer wallet address (optional)
 * @param {boolean} graduated - Whether token is graduated
 * @returns {Object} - Buy calculation result
 */
export function calculateBuy(solAmount, currentSolInvested, volume, creatorWallet, buyerWallet, referrerWallet = null, graduated = false) {
  // Validate inputs
  solAmount = validateNumericInput(solAmount, 'solAmount', 0, 0);
  currentSolInvested = validateNumericInput(currentSolInvested, 'currentSolInvested', 0, 0);
  volume = validateNumericInput(volume, 'volume', 0, 0);

  if (graduated) {
    // For graduated tokens, use Raydium-style calculation
    const basePrice = 0.000001;
    const tokensReceived = Math.floor(solAmount / (basePrice * LAMPORTS_PER_SOL));

    return {
      tokensReceived,
      solSpent: solAmount,
      fees: {
        creator: Math.floor(solAmount * FEE_STRUCTURE.CREATOR_FEE_BPS / 10000),
        referrer: referrerWallet ? Math.floor(solAmount * FEE_STRUCTURE.REFERRER_FEE_BPS / 10000) : 0,
        platform: Math.floor(solAmount * FEE_STRUCTURE.PLATFORM_FEE_BPS / 10000)
      },
      price: basePrice,
      volume: volume + solAmount
    };
  }

  // Calculate tokens received using bonding curve formula
  const tokensReceived = calculateTokensForSol(solAmount, currentSolInvested);

  // Calculate fees
  const creatorFee = Math.floor(solAmount * FEE_STRUCTURE.CREATOR_FEE_BPS / 10000);
  const referrerFee = referrerWallet ? Math.floor(solAmount * FEE_STRUCTURE.REFERRER_FEE_BPS / 10000) : 0;
  const platformFee = Math.floor(solAmount * FEE_STRUCTURE.PLATFORM_FEE_BPS / 10000);

  return {
    tokensReceived,
    solSpent: solAmount,
    fees: {
      creator: creatorFee,
      referrer: referrerFee,
      platform: platformFee
    },
    price: calculatePrice(currentSolInvested / LAMPORTS_PER_SOL),
    volume: volume + solAmount
  };
}

/**
 * Calculate sell transaction with fees (matches backend calculateSell)
 * @param {number} tokenAmount - Token amount (6 decimals)
 * @param {number} currentSolInvested - Current SOL invested in lamports
 * @param {number} volume - Current trading volume
 * @param {string} creatorWallet - Creator wallet address
 * @param {string} sellerWallet - Seller wallet address
 * @param {string} referrerWallet - Referrer wallet address (optional)
 * @param {boolean} graduated - Whether token is graduated
 * @returns {Object} - Sell calculation result
 */
export function calculateSell(tokenAmount, currentSolInvested, volume, creatorWallet, sellerWallet, referrerWallet = null, graduated = false) {
  // Validate inputs
  tokenAmount = validateNumericInput(tokenAmount, 'tokenAmount', 0, 0);
  currentSolInvested = validateNumericInput(currentSolInvested, 'currentSolInvested', 0, 0);
  volume = validateNumericInput(volume, 'volume', 0, 0);

  if (graduated) {
    // For graduated tokens, use Raydium-style calculation
    const basePrice = 0.000001;
    const solReceived = Math.floor(tokenAmount * basePrice);

    return {
      tokensSold: tokenAmount,
      solReceived,
      fees: {
        creator: Math.floor(solReceived * FEE_STRUCTURE.CREATOR_FEE_BPS / 10000),
        referrer: referrerWallet ? Math.floor(solReceived * FEE_STRUCTURE.REFERRER_FEE_BPS / 10000) : 0,
        platform: Math.floor(solReceived * FEE_STRUCTURE.PLATFORM_FEE_BPS / 10000)
      },
      price: basePrice,
      volume: volume + solReceived
    };
  }

  // Calculate SOL received using bonding curve formula
  const solReceived = calculateSolForTokens(tokenAmount, currentSolInvested);

  // Calculate fees
  const creatorFee = Math.floor(solReceived * FEE_STRUCTURE.CREATOR_FEE_BPS / 10000);
  const referrerFee = referrerWallet ? Math.floor(solReceived * FEE_STRUCTURE.REFERRER_FEE_BPS / 10000) : 0;
  const platformFee = Math.floor(solReceived * FEE_STRUCTURE.PLATFORM_FEE_BPS / 10000);

  return {
    tokensSold: tokenAmount,
    solReceived,
    fees: {
      creator: creatorFee,
      referrer: referrerFee,
      platform: platformFee
    },
    price: calculatePrice(currentSolInvested / LAMPORTS_PER_SOL),
    volume: volume + solReceived
  };
}

/**
 * Check if token is ready for graduation
 * @param {number} remainingTokens - Remaining tokens in bonding curve
 * @param {number} solInvested - SOL invested in bonding curve
 * @returns {Object} - Graduation readiness status
 */
export function checkGraduationReadiness(remainingTokens, solInvested) {
  // Validate inputs
  remainingTokens = validateNumericInput(remainingTokens, 'remainingTokens', 0, 0);
  solInvested = validateNumericInput(solInvested, 'solInvested', 0, 0);

  const isReady = remainingTokens <= 0 && solInvested >= GRADUATION_CONFIG.MIN_SOL_IN_CURVE;

  return {
    isReady,
    remainingTokens,
    solInvested,
    minSolRequired: GRADUATION_CONFIG.MIN_SOL_IN_CURVE,
    tokensRequired: 0 // All tokens must be sold
  };
}

/**
 * Calculate graduation liquidity distribution (93% of collected SOL goes to Raydium)
 * @param {number} totalSolCollected - Total SOL collected in bonding curve
 * @returns {Object} - Liquidity distribution breakdown
 */
export function calculateGraduationLiquidityDistribution(totalSolCollected) {
  // Validate input
  totalSolCollected = validateNumericInput(totalSolCollected, 'totalSolCollected', 0, 0);

  const raydiumSolAmount = Math.floor(totalSolCollected * 0.93); // 93% to Raydium liquidity
  const treasurySolAmount = totalSolCollected - raydiumSolAmount; // 7% to treasury

  return {
    raydiumSolAmount,
    treasurySolAmount,
    totalSolCollected,
    raydiumPercentage: 93,
    treasuryPercentage: 7
  };
}

/**
 * Calculate Raydium pool creation cost (the only actual fee during graduation)
 * @param {number} raydiumSolAmount - SOL amount going to Raydium liquidity
 * @returns {Object} - Pool creation cost breakdown
 */
export function calculateRaydiumPoolCreationCost(raydiumSolAmount) {
  // Validate input
  raydiumSolAmount = validateNumericInput(raydiumSolAmount, 'raydiumSolAmount', 0, 0);

  // Raydium pool creation costs (estimated)
  const poolCreationFee = 0.001; // 0.001 SOL for pool creation
  const transactionFee = 0.0005; // 0.0005 SOL for transaction fees
  const totalCreationCost = poolCreationFee + transactionFee;

  return {
    poolCreationFee,
    transactionFee,
    totalCreationCost,
    raydiumSolAmount,
    netLiquiditySol: raydiumSolAmount - totalCreationCost
  };
}

/**
 * Generate chart data for bonding curve visualization
 * @param {number} maxSolInvested - Maximum SOL to calculate for
 * @param {number} points - Number of data points
 * @returns {Array} - Chart data points
 */
export function getChartData(maxSolInvested = 1000, points = 100) {
  // Validate inputs
  maxSolInvested = validateNumericInput(maxSolInvested, 'maxSolInvested', 1000, 0);
  points = validateNumericInput(points, 'points', 100, 1, 1000);

  const data = [];
  const step = maxSolInvested / points;

  for (let i = 0; i <= points; i++) {
    const solInvested = i * step;
    const price = calculatePrice(solInvested);
    const tokensReceived = calculateTokensForSol(solInvested * LAMPORTS_PER_SOL, 0);

    data.push({
      solInvested,
      price,
      tokensReceived: tokensReceived / 1_000_000, // Convert to tokens
      percentage: calculateBondingCurvePercent(solInvested)
    });
  }

  return data;
}

/**
 * Check liquidity status
 * @param {number} solInvested - SOL invested in bonding curve
 * @returns {Object} - Liquidity status
 */
export function getLiquidityStatus(solInvested = 0) {
  // Validate input
  solInvested = validateNumericInput(solInvested, 'solInvested', 0, 0);

  const hasLiquidity = solInvested >= 1; // At least 1 SOL
  const isHealthy = solInvested >= 10; // At least 10 SOL for healthy liquidity

  return {
    hasLiquidity,
    isHealthy,
    solInvested,
    status: hasLiquidity ? (isHealthy ? 'healthy' : 'low') : 'none'
  };
}

/**
 * Validate trading operation
 * @param {number} amount - Amount to trade
 * @param {number} currentSolInvested - Current SOL invested
 * @param {boolean} isBuy - Whether this is a buy operation
 * @returns {Object} - Validation result
 */
export function validateTradingOperation(amount, currentSolInvested, isBuy = true) {
  // Validate inputs
  amount = validateNumericInput(amount, 'amount', 0, 0);
  currentSolInvested = validateNumericInput(currentSolInvested, 'currentSolInvested', 0, 0);

  if (amount <= 0) {
    return { isValid: false, error: 'Amount must be greater than 0' };
  }

  if (isBuy) {
    // For buy operations, check if there are tokens available
    const tokensAvailable = calculateTokensForSol(amount, currentSolInvested);
    if (tokensAvailable <= 0) {
      return { isValid: false, error: 'No tokens available for this amount' };
    }
  } else {
    // For sell operations, check if there's enough SOL
    const solAvailable = calculateSolForTokens(amount, currentSolInvested);
    if (solAvailable <= 0) {
      return { isValid: false, error: 'No SOL available for this amount' };
    }
  }

  return { isValid: true };
}

// Export constants for use in other modules
export const BONDING_CURVE_CONSTANTS = {
  INITIAL_VIRTUAL_SOL,
  INITIAL_VIRTUAL_TOKENS,
  CONSTANT_K,
  TOTAL_SUPPLY,
  RESERVED_TOKENS,
  AVAILABLE_TOKENS,
  LAMPORTS_PER_SOL,
  GRADUATION_CONFIG,
  FEE_STRUCTURE
};

