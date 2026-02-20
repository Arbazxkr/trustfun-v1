import BN from 'bn.js';
import {
  INITIAL_VIRTUAL_TOKEN_RESERVES,
  INITIAL_VIRTUAL_SOL_RESERVES,
  INITIAL_REAL_TOKEN_RESERVES,
  BondingCurveState,
  TradeQuote,
  TokenMetrics
} from './types';

/**
 * TrustFUN Bonding Curve Calculations
 *
 * Implements the AMM formula: y = virtual_token_reserves - K/(virtual_sol_reserves + x)
 * Where:
 * - y = tokens received
 * - x = SOL invested (in lamports)
 * - K = virtual_sol_reserves * virtual_token_reserves
 */

const BASIS_POINTS_DENOMINATOR = new BN('10000');
const LAMPORTS_PER_SOL = new BN('1000000000');
const PRECISION_SCALE = new BN('1000000000'); // 1e9, matches on-chain scaling for buy math

/**
 * Calculate tokens received for buying with SOL
 * Formula: y = virtual_token_reserves - K/(virtual_sol_reserves + x)
 * Returns incremental tokens from current position
 */
export function getBuyTokenAmountFromSolAmount(
  solAmount: BN,
  currentSolInvested: BN,
  virtualTokenReserves: BN = INITIAL_VIRTUAL_TOKEN_RESERVES,
  virtualSolReserves: BN = INITIAL_VIRTUAL_SOL_RESERVES
): BN {
  if (solAmount.isZero()) {
    return new BN(0);
  }

  // Calculate K = virtual_sol_reserves * virtual_token_reserves
  const constantK = virtualSolReserves.mul(virtualTokenReserves);
  const vtScaled = virtualTokenReserves.mul(PRECISION_SCALE);
  const kScaled = constantK.mul(PRECISION_SCALE);

  const xCurrent = currentSolInvested;
  const denominatorCurrent = virtualSolReserves.add(xCurrent);

  if (denominatorCurrent.isZero()) {
    throw new Error('Division by zero in bonding curve calculation');
  }

  const yCurrentScaled = vtScaled.sub(kScaled.div(denominatorCurrent));

  const totalSolInvested = currentSolInvested.add(solAmount);
  const denominatorTotal = virtualSolReserves.add(totalSolInvested);

  if (denominatorTotal.isZero()) {
    throw new Error('Division by zero in bonding curve calculation');
  }

  const yTotalScaled = vtScaled.sub(kScaled.div(denominatorTotal));

  if (yTotalScaled.lte(yCurrentScaled)) {
    return new BN(0);
  }

  const incrementalTokensScaled = yTotalScaled.sub(yCurrentScaled);
  return incrementalTokensScaled.div(PRECISION_SCALE);
}

/**
 * Calculate SOL received for selling tokens
 * This is the inverse operation of the buy formula
 */
export function getSellSolAmountFromTokenAmount(
  tokenAmount: BN,
  currentSolInvested: BN,
  virtualTokenReserves: BN = INITIAL_VIRTUAL_TOKEN_RESERVES,
  virtualSolReserves: BN = INITIAL_VIRTUAL_SOL_RESERVES
): BN {
  if (tokenAmount.isZero()) {
    return new BN(0);
  }

  // Convert token amount to the scaled representation
  const deltaT = tokenAmount;
  const a = virtualTokenReserves;
  const b = virtualSolReserves;
  const x0 = currentSolInvested;

  // K = A * B
  const k = a.mul(b);

  // Use high precision scaling
  const scale = new BN('1000000000000000000'); // 1e18

  // Step 1: Calculate 1/(B + x0) with scaling
  const bPlusX0 = b.add(x0);
  if (bPlusX0.isZero()) {
    throw new Error('Division by zero in sell calculation');
  }
  const invStart = scale.div(bPlusX0);

  // Step 2: Calculate Δt/K with scaling
  const deltaTScaled = deltaT.mul(scale).div(k);
  if (k.isZero()) {
    throw new Error('Division by zero: K cannot be zero');
  }

  // Step 3: Calculate 1/(B + x0) + Δt/K
  const invEnd = invStart.add(deltaTScaled);
  if (invEnd.isZero()) {
    throw new Error('Division by zero in inverse calculation');
  }

  // Step 4: Calculate x1 = 1 / (1/(B + x1)) - B
  const x1Scaled = scale.div(invEnd);
  const x1 = x1Scaled.sub(b);

  // Step 5: Calculate gross payout = x0 - x1
  if (x1.gte(x0)) {
    return new BN(0); // No payout if x1 >= x0
  }

  const dx = x0.sub(x1);

  // Safety check: minimum 1 lamport
  if (dx.lt(new BN(1))) {
    return new BN(0);
  }

  return dx;
}

/**
 * Calculate fee-adjusted token amount for buy operations
 */
export function calculateTokensForSolWithFees(
  global: { creatorFeeBps: BN; platformFeeBps: BN },
  bondingCurve: Partial<BondingCurveState> & { currentSolInvested: BN },
  solAmount: BN
): BN {
  const totalFeeBps = global.creatorFeeBps.add(global.platformFeeBps);

  if (solAmount.isZero()) {
    return new BN(0);
  }

  // Calculate net SOL for bonding curve (remove fees first)
  const netSolForCurve = solAmount
    .mul(BASIS_POINTS_DENOMINATOR.sub(totalFeeBps))
    .div(BASIS_POINTS_DENOMINATOR);

  const virtualTokenReserves =
    bondingCurve.virtualTokenReserves ?? INITIAL_VIRTUAL_TOKEN_RESERVES;
  const virtualSolReserves =
    bondingCurve.virtualSolReserves ?? INITIAL_VIRTUAL_SOL_RESERVES;
  const realTokenReserves =
    bondingCurve.realTokenReserves ?? INITIAL_REAL_TOKEN_RESERVES;

  const tokens = getBuyTokenAmountFromSolAmount(
    netSolForCurve,
    bondingCurve.currentSolInvested,
    virtualTokenReserves,
    virtualSolReserves
  );

  return tokens.gt(realTokenReserves) ? realTokenReserves : tokens;
}

/**
 * Calculate fee-adjusted SOL amount for sell operations
 */
export function calculateSolForTokensWithFees(
  global: { creatorFeeBps: BN; platformFeeBps: BN },
  bondingCurve: { currentSolInvested: BN },
  tokenAmount: BN
): BN {
  if (tokenAmount.isZero()) {
    return new BN(0);
  }

  // Calculate gross SOL received
  const grossSol = getSellSolAmountFromTokenAmount(
    tokenAmount,
    bondingCurve.currentSolInvested
  );

  // Calculate total fees
  const totalFeeBps = global.creatorFeeBps.add(global.platformFeeBps);
  const totalFee = grossSol.mul(totalFeeBps).div(BASIS_POINTS_DENOMINATOR);

  // Return net SOL to user
  return grossSol.sub(totalFee);
}

/**
 * Get a buy quote with fees and slippage calculation
 */
export function getBuyQuote(
  global: { creatorFeeBps: BN; platformFeeBps: BN },
  bondingCurve: BondingCurveState,
  solAmount: BN,
  slippageTolerance: number = 0.01 // 1% default
): TradeQuote {
  const totalFeeBps = global.creatorFeeBps.add(global.platformFeeBps);
  const netSolForCurve = solAmount
    .mul(BASIS_POINTS_DENOMINATOR.sub(totalFeeBps))
    .div(BASIS_POINTS_DENOMINATOR);
  const totalFee = solAmount.sub(netSolForCurve);

  const rawTokens = getBuyTokenAmountFromSolAmount(
    netSolForCurve,
    bondingCurve.currentSolInvested,
    bondingCurve.virtualTokenReserves,
    bondingCurve.virtualSolReserves
  );
  const tokensReceived = rawTokens.gt(bondingCurve.realTokenReserves)
    ? bondingCurve.realTokenReserves
    : rawTokens;

  // Calculate price impact (simplified)
  const currentPrice = getCurrentPrice(bondingCurve);
  const newSolInvested = bondingCurve.currentSolInvested.add(netSolForCurve);
  const newPrice = getPriceAtSolAmount(bondingCurve, newSolInvested);
  const priceImpact = currentPrice > 0 ? (newPrice - currentPrice) / currentPrice : 0;

  // Calculate slippage tolerance
  const minTokensOut = tokensReceived.mul(new BN(Math.floor((1 - slippageTolerance) * 10000))).div(new BN(10000));

  return {
    tokensReceived,
    fee: totalFee,
    totalCost: solAmount,
    priceImpact,
    slippage: slippageTolerance
  };
}

/**
 * Get a sell quote with fees and slippage calculation
 */
export function getSellQuote(
  global: { creatorFeeBps: BN; platformFeeBps: BN },
  bondingCurve: BondingCurveState,
  tokenAmount: BN,
  slippageTolerance: number = 0.01 // 1% default
): TradeQuote {
  const grossSol = getSellSolAmountFromTokenAmount(
    tokenAmount,
    bondingCurve.currentSolInvested,
    bondingCurve.virtualTokenReserves,
    bondingCurve.virtualSolReserves
  );

  const totalFeeBps = global.creatorFeeBps.add(global.platformFeeBps);
  const totalFee = grossSol.mul(totalFeeBps).div(BASIS_POINTS_DENOMINATOR);
  const netSolReceived = grossSol.sub(totalFee);

  // Calculate price impact (simplified)
  const currentPrice = getCurrentPrice(bondingCurve);
  const newSolInvested = bondingCurve.currentSolInvested.sub(grossSol);
  const newPrice = getPriceAtSolAmount(bondingCurve, newSolInvested);
  const priceImpact = currentPrice > 0 ? (currentPrice - newPrice) / currentPrice : 0;

  // Calculate slippage tolerance
  const minSolReceived = netSolReceived.mul(new BN(Math.floor((1 - slippageTolerance) * 10000))).div(new BN(10000));

  return {
    solReceived: netSolReceived,
    fee: totalFee,
    totalCost: grossSol,
    priceImpact,
    slippage: slippageTolerance
  };
}

/**
 * Get current price in SOL per token
 */
export function getCurrentPrice(bondingCurve: BondingCurveState): number {
  // Price can be calculated even when curve is complete

  // Marginal price: dx/dy = (Vs + x)^2 / K
  // This gives the price of the next token in lamports
  const k = bondingCurve.virtualSolReserves.mul(bondingCurve.virtualTokenReserves);
  const currentDenominator = bondingCurve.virtualSolReserves.add(bondingCurve.currentSolInvested);

  if (currentDenominator.isZero()) {
    return 0;
  }

  // Calculate marginal price in lamports per token
  // (Vs + x)^2 / K gives lamports per base unit
  // Divide by 1e6 to get lamports per token (accounting for 6 decimals)
  // Use scaled calculation to avoid precision loss: (Vs+x)^2 * 1e6 / K
  const scaledNumerator = currentDenominator.mul(currentDenominator).mul(new BN('1000000'));
  const pricePerToken = scaledNumerator.div(k);

  return pricePerToken.toNumber();
}

/**
 * Get price at a specific SOL investment level
 */
export function getPriceAtSolAmount(bondingCurve: BondingCurveState, solAmount: BN): number {
  const k = bondingCurve.virtualSolReserves.mul(bondingCurve.virtualTokenReserves);
  const denominator = bondingCurve.virtualSolReserves.add(solAmount);

  if (denominator.isZero()) {
    return 0;
  }

  // Marginal price: dx/dy = (Vs + x)^2 / K
  // Returns lamports per token
  // Use scaled calculation: (Vs+x)^2 * 1e6 / K
  const scaledNumerator = denominator.mul(denominator).mul(new BN('1000000'));
  const pricePerToken = scaledNumerator.div(k);

  return pricePerToken.toNumber();
}

/**
 * Get token metrics for display
 */
export function getTokenMetrics(bondingCurve: BondingCurveState): TokenMetrics {
  const currentPrice = getCurrentPrice(bondingCurve);
  const marketCap = currentPrice * (bondingCurve.realTokenReserves.toNumber() / 1_000_000); // Assuming 6 decimals
  const liquidity = bondingCurve.realSolReserves.toNumber() / LAMPORTS_PER_SOL.toNumber();
  const progress = bondingCurve.realTokenReserves.isZero() ? 100 :
    ((INITIAL_REAL_TOKEN_RESERVES.toNumber() - bondingCurve.realTokenReserves.toNumber()) / INITIAL_REAL_TOKEN_RESERVES.toNumber()) * 100;

  return {
    price: currentPrice,
    marketCap,
    liquidity,
    progress: Math.max(0, Math.min(100, 100 - progress)) // Invert to show completion
  };
}

/**
 * Check if bonding curve is complete (ready for migration)
 */
export function isBondingCurveComplete(bondingCurve: BondingCurveState): boolean {
  return bondingCurve.realTokenReserves.isZero();
}

/**
 * Calculate progress percentage (0-100)
 */
export function getProgressPercentage(bondingCurve: BondingCurveState): number {
  if (bondingCurve.realTokenReserves.isZero()) {
    return 100;
  }

  const remaining = bondingCurve.realTokenReserves.toNumber();
  const initial = INITIAL_REAL_TOKEN_RESERVES.toNumber();
  return Math.max(0, Math.min(100, ((initial - remaining) / initial) * 100));
}
