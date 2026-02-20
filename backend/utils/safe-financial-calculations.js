/**
 * Safe Financial Calculations Utility
 * Prevents integer overflow in fee calculations using BigNumber.js
 * 
 * This module provides safe mathematical operations for financial calculations
 * that could exceed JavaScript's Number.MAX_SAFE_INTEGER limit.
 */

import BigNumber from 'bignumber.js';
import BN from 'bn.js';

// Configure BigNumber for financial calculations
BigNumber.config({
  DECIMAL_PLACES: 18, // Maximum precision for financial calculations
  ROUNDING_MODE: BigNumber.ROUND_DOWN, // Round down for fees to prevent overcharging
  EXPONENTIAL_AT: [-18, 36], // Prevent exponential notation for reasonable numbers
  ERRORS: false // Don't throw errors, return NaN instead
});

// Constants for fee calculations
const BASIS_POINTS_DENOMINATOR = new BigNumber('10000');
const MIN_FEE_AMOUNT = new BigNumber('1'); // Minimum fee in lamports
const MAX_SAFE_AMOUNT = new BigNumber('9007199254740991'); // Number.MAX_SAFE_INTEGER

/**
 * Convert any value to BigNumber safely
 * @param {any} value - Value to convert
 * @param {string} paramName - Parameter name for error logging
 * @returns {BigNumber} - BigNumber instance
 */
export function toBigNumber(value, paramName = 'value') {
  try {
    if (value === null || value === undefined || value === '') {
      console.warn(`[SafeFinancial] ${paramName} is null/undefined/empty, using 0`);
      return new BigNumber(0);
    }

    // Handle BN instances
    if (BN.isBN(value)) {
      return new BigNumber(value.toString());
    }

    // Handle BigNumber instances
    if (BigNumber.isBigNumber(value)) {
      return value;
    }

    // Convert to BigNumber
    const bn = new BigNumber(value);
    
    if (bn.isNaN()) {
      console.warn(`[SafeFinancial] ${paramName} is NaN (${value}), using 0`);
      return new BigNumber(0);
    }

    if (!bn.isFinite()) {
      console.warn(`[SafeFinancial] ${paramName} is infinite (${value}), using 0`);
      return new BigNumber(0);
    }

    return bn;
  } catch (error) {
    console.error(`[SafeFinancial] Error converting ${paramName} to BigNumber:`, error);
    return new BigNumber(0);
  }
}

/**
 * Convert BigNumber back to number safely
 * @param {BigNumber} bn - BigNumber to convert
 * @param {string} paramName - Parameter name for error logging
 * @returns {number} - Number value
 */
export function fromBigNumber(bn, paramName = 'bn') {
  try {
    if (!BigNumber.isBigNumber(bn)) {
      console.warn(`[SafeFinancial] ${paramName} is not a BigNumber, converting`);
      bn = toBigNumber(bn, paramName);
    }

    // Check if value exceeds safe integer limit
    if (bn.gt(MAX_SAFE_AMOUNT)) {
      console.warn(`[SafeFinancial] ${paramName} exceeds MAX_SAFE_INTEGER, returning maximum safe value`);
      return Number.MAX_SAFE_INTEGER;
    }

    if (bn.lt(0)) {
      console.warn(`[SafeFinancial] ${paramName} is negative, returning 0`);
      return 0;
    }

    return bn.toNumber();
  } catch (error) {
    console.error(`[SafeFinancial] Error converting ${paramName} from BigNumber:`, error);
    return 0;
  }
}

/**
 * Safe fee calculation using BigNumber to prevent overflow
 * @param {number|string|BigNumber} amount - Amount to calculate fees for
 * @param {number|string|BigNumber} totalFeeBps - Total fee in basis points
 * @param {number|string|BigNumber} creatorFeeBps - Creator fee in basis points
 * @param {number|string|BigNumber} referrerFeeBps - Referrer fee in basis points
 * @returns {Object} - Fee calculation result
 */
export function calculateFeesSafely(amount, totalFeeBps, creatorFeeBps, referrerFeeBps) {
  try {
    // Convert all inputs to BigNumber
    const amountBN = toBigNumber(amount, 'amount');
    const totalFeeBpsBN = toBigNumber(totalFeeBps, 'totalFeeBps');
    const creatorFeeBpsBN = toBigNumber(creatorFeeBps, 'creatorFeeBps');
    const referrerFeeBpsBN = toBigNumber(referrerFeeBps, 'referrerFeeBps');

    // Validation: Ensure fee basis points are valid
    if (totalFeeBpsBN.lte(0) || totalFeeBpsBN.gt(BASIS_POINTS_DENOMINATOR)) {
      return { 
        success: false, 
        error: 'InvalidFeeStructure',
        message: 'Total fee basis points must be between 1 and 10000'
      };
    }

    if (creatorFeeBpsBN.plus(referrerFeeBpsBN).gt(totalFeeBpsBN)) {
      return { 
        success: false, 
        error: 'InvalidFeeStructure',
        message: 'Creator + referrer fees cannot exceed total fee'
      };
    }

    // Validation: Ensure minimum amount for fee calculation
    if (amountBN.lt(MIN_FEE_AMOUNT)) {
      return { 
        success: false, 
        error: 'AmountTooSmall',
        message: 'Amount too small for fee calculation'
      };
    }

    // Calculate total fee with overflow protection
    const totalFee = amountBN.times(totalFeeBpsBN).dividedBy(BASIS_POINTS_DENOMINATOR).integerValue(BigNumber.ROUND_DOWN);
    
    // Ensure minimum fee amount
    const adjustedTotalFee = BigNumber.max(totalFee, MIN_FEE_AMOUNT);

    // Calculate individual fees using high-precision arithmetic
    const creatorFee = amountBN.times(creatorFeeBpsBN).dividedBy(BASIS_POINTS_DENOMINATOR).integerValue(BigNumber.ROUND_DOWN);
    const referrerFee = amountBN.times(referrerFeeBpsBN).dividedBy(BASIS_POINTS_DENOMINATOR).integerValue(BigNumber.ROUND_DOWN);
    
    // Calculate platform fee as remainder to ensure exact distribution
    const platformFee = adjustedTotalFee.minus(creatorFee).minus(referrerFee);

    // Validation: Ensure fees don't exceed total amount
    const totalCalculatedFees = creatorFee.plus(referrerFee).plus(platformFee);
    
    if (totalCalculatedFees.gt(adjustedTotalFee)) {
      return { 
        success: false, 
        error: 'FeeCalculationError',
        message: 'Calculated fees exceed total fee'
      };
    }

    // Calculate net amount
    const netAmount = amountBN.minus(adjustedTotalFee);

    // Validation: Ensure net amount is positive (with small tolerance for rounding)
    if (netAmount.lt(0)) {
      return { 
        success: false, 
        error: 'AmountTooSmall',
        message: 'Net amount after fees is negative'
      };
    }

    return {
      success: true,
      totalFee: fromBigNumber(adjustedTotalFee, 'totalFee'),
      creatorFee: fromBigNumber(creatorFee, 'creatorFee'),
      referrerFee: fromBigNumber(referrerFee, 'referrerFee'),
      platformFee: fromBigNumber(platformFee, 'platformFee'),
      netAmount: fromBigNumber(netAmount, 'netAmount'),
      // Return BigNumber versions for further calculations
      totalFeeBN: adjustedTotalFee,
      creatorFeeBN: creatorFee,
      referrerFeeBN: referrerFee,
      platformFeeBN: platformFee,
      netAmountBN: netAmount
    };

  } catch (error) {
    console.error('[SafeFinancial] Fee calculation error:', error);
    return { 
      success: false, 
      error: 'FeeCalculationError',
      message: error.message
    };
  }
}

/**
 * Safe multiplication with overflow protection
 * @param {number|string|BigNumber} a - First operand
 * @param {number|string|BigNumber} b - Second operand
 * @returns {number} - Result as number
 */
export function safeMultiply(a, b) {
  try {
    const aBN = toBigNumber(a, 'a');
    const bBN = toBigNumber(b, 'b');
    const result = aBN.times(bBN);
    return fromBigNumber(result, 'result');
  } catch (error) {
    console.error('[SafeFinancial] Multiplication error:', error);
    return 0;
  }
}

/**
 * Safe division with overflow protection
 * @param {number|string|BigNumber} a - Dividend
 * @param {number|string|BigNumber} b - Divisor
 * @param {number} decimalPlaces - Number of decimal places (default: 0)
 * @returns {number} - Result as number
 */
export function safeDivide(a, b, decimalPlaces = 0) {
  try {
    const aBN = toBigNumber(a, 'a');
    const bBN = toBigNumber(b, 'b');
    
    if (bBN.isZero()) {
      console.warn('[SafeFinancial] Division by zero attempted');
      return 0;
    }
    
    const result = aBN.dividedBy(bBN);
    
    if (decimalPlaces > 0) {
      return fromBigNumber(result.decimalPlaces(decimalPlaces, BigNumber.ROUND_DOWN));
    } else {
      return fromBigNumber(result.integerValue(BigNumber.ROUND_DOWN));
    }
  } catch (error) {
    console.error('[SafeFinancial] Division error:', error);
    return 0;
  }
}

/**
 * Safe addition with overflow protection
 * @param {number|string|BigNumber} a - First operand
 * @param {number|string|BigNumber} b - Second operand
 * @returns {number} - Result as number
 */
export function safeAdd(a, b) {
  try {
    const aBN = toBigNumber(a, 'a');
    const bBN = toBigNumber(b, 'b');
    const result = aBN.plus(bBN);
    return fromBigNumber(result, 'result');
  } catch (error) {
    console.error('[SafeFinancial] Addition error:', error);
    return 0;
  }
}

/**
 * Safe subtraction with overflow protection
 * @param {number|string|BigNumber} a - Minuend
 * @param {number|string|BigNumber} b - Subtrahend
 * @returns {number} - Result as number
 */
export function safeSubtract(a, b) {
  try {
    const aBN = toBigNumber(a, 'a');
    const bBN = toBigNumber(b, 'b');
    const result = aBN.minus(bBN);
    return fromBigNumber(result, 'result');
  } catch (error) {
    console.error('[SafeFinancial] Subtraction error:', error);
    return 0;
  }
}

/**
 * Validate if a value is within safe integer range
 * @param {any} value - Value to validate
 * @returns {boolean} - True if safe, false otherwise
 */
export function isSafeInteger(value) {
  try {
    const bn = toBigNumber(value, 'value');
    return bn.lte(MAX_SAFE_AMOUNT) && bn.gte(0);
  } catch (error) {
    return false;
  }
}

/**
 * Get the maximum safe value for a given calculation
 * @param {number} baseValue - Base value to check against
 * @returns {number} - Maximum safe value
 */
export function getMaxSafeValue(baseValue = Number.MAX_SAFE_INTEGER) {
  return Math.min(baseValue, Number.MAX_SAFE_INTEGER);
}

/**
 * Safe percentage calculation
 * @param {number|string|BigNumber} amount - Base amount
 * @param {number|string|BigNumber} percentage - Percentage (0-100)
 * @returns {number} - Percentage of amount
 */
export function calculatePercentage(amount, percentage) {
  try {
    const amountBN = toBigNumber(amount, 'amount');
    const percentageBN = toBigNumber(percentage, 'percentage');
    const result = amountBN.times(percentageBN).dividedBy(100);
    return fromBigNumber(result, 'result');
  } catch (error) {
    console.error('[SafeFinancial] Percentage calculation error:', error);
    return 0;
  }
}

/**
 * Safe basis points calculation
 * @param {number|string|BigNumber} amount - Base amount
 * @param {number|string|BigNumber} basisPoints - Basis points (0-10000)
 * @returns {number} - Basis points of amount
 */
export function calculateBasisPoints(amount, basisPoints) {
  try {
    const amountBN = toBigNumber(amount, 'amount');
    const basisPointsBN = toBigNumber(basisPoints, 'basisPoints');
    const result = amountBN.times(basisPointsBN).dividedBy(BASIS_POINTS_DENOMINATOR);
    return fromBigNumber(result, 'result');
  } catch (error) {
    console.error('[SafeFinancial] Basis points calculation error:', error);
    return 0;
  }
}

export default {
  toBigNumber,
  fromBigNumber,
  calculateFeesSafely,
  safeMultiply,
  safeDivide,
  safeAdd,
  safeSubtract,
  isSafeInteger,
  getMaxSafeValue,
  calculatePercentage,
  calculateBasisPoints
}; 