#!/usr/bin/env node

/**
 * Calculate SOL collected in bonding curve when 800M tokens are sold
 * First token price: 0.000000027 SOL (27 lamports)
 * Total supply: 1B tokens
 * Graduation threshold: 800M tokens (80%)
 */

// TrustFun AMM bonding curve constants (UPDATED to match corrected codebase)
const INITIAL_VIRTUAL_SOL = 30; // 30 SOL in virtual pool
const INITIAL_VIRTUAL_TOKENS = 1_073_000_000_000_000; // 1,073,000,000,000,000 tokens (UPDATED: trustfun exact)
const TOTAL_SUPPLY = 1_000_000_000; // 1B total tokens
const RESERVED_TOKENS = 206_900_000; // Reserved tokens (not for sale)
const AVAILABLE_TOKENS = TOTAL_SUPPLY - RESERVED_TOKENS; // 793,100,000 tokens for sale
const CONSTANT_K = 32_190_005_730_000_000_000; // 32,190,005,730,000,000,000 (UPDATED: correct calculation)
const LAMPORTS_PER_SOL = 1_000_000_000; // 1 SOL = 1B lamports

// Tokens to sell for graduation (using actual available tokens)
const TOKENS_SOLD = 793_100_000; // 793.1M tokens (100% of available tokens)

/**
 * Calculate token price using trustfun bonding curve formula
 * Formula: y = 1,073,000,000,000,000 - 32,190,005,730,000,000,000/(30+x)
 * Where: y = total tokens received, x = total SOL invested
 * Price = average price (SOL / tokens) for the current state
 * @param {number} solInvested - SOL invested in bonding curve
 * @returns {number} - Token price in SOL
 */
function calculatePrice(solInvested = 0) {
  // trustfun constants (UPDATED to match corrected WORKING VALUES)
  const VIRTUAL_TOKEN_RESERVES = 1073000000000000; // 1,073,000,000,000,000 (WORKING VALUE)
  const VIRTUAL_SOL_RESERVES = 30; // 30 SOL
  const CONSTANT_K = 32190005730000000000; // 32,190,005,730,000,000,000 (WORKING VALUE)

  // Calculate total tokens received using trustfun formula
  // y = 1,073,000,000,000,000 - 32,190,005,730,000,000,000/(30+x)
  const x = solInvested;
  const y = VIRTUAL_TOKEN_RESERVES - (CONSTANT_K / (VIRTUAL_SOL_RESERVES + x));
  const totalTokensReceived = Math.max(0, y);
  
  // Calculate average price (SOL per token)
  let priceInSOL = 0;
  if (totalTokensReceived > 0) {
    priceInSOL = solInvested / totalTokensReceived;
  } else {
    // For very small amounts, use minimum price
    priceInSOL = 28 / LAMPORTS_PER_SOL; // 28 lamports in SOL
  }
  
  // Return price in SOL
  return priceInSOL;
}

/**
 * Calculate SOL needed for a specific number of tokens using TrustFun formula
 * Formula: y = 1,073,000,000,000,000 - CONSTANT_K / (30 + x)
 * Where: y = tokens received, x = SOL invested
 * @param {number} tokenAmount - Number of tokens
 * @param {number} currentSolInvested - Current SOL invested
 * @returns {number} - SOL needed
 */
function calculateSolForTokens(tokenAmount, currentSolInvested = 0) {
  // Calculate tokens before investment
  const denominatorBefore = INITIAL_VIRTUAL_SOL + currentSolInvested;
  if (denominatorBefore === 0) {
    return 0; // Prevent division by zero
  }
  
  const tokensBefore = INITIAL_VIRTUAL_TOKENS - (CONSTANT_K / denominatorBefore);
  
  // Calculate tokens after investment (we need to find the SOL amount that gives us tokenAmount more tokens)
  const tokensAfter = tokensBefore + tokenAmount;
  
  // Reverse the formula to find SOL needed
  // tokensAfter = INITIAL_VIRTUAL_TOKENS - (CONSTANT_K / (INITIAL_VIRTUAL_SOL + totalSolAfter))
  // CONSTANT_K / (INITIAL_VIRTUAL_SOL + totalSolAfter) = INITIAL_VIRTUAL_TOKENS - tokensAfter
  // (INITIAL_VIRTUAL_SOL + totalSolAfter) = CONSTANT_K / (INITIAL_VIRTUAL_TOKENS - tokensAfter)
  // totalSolAfter = (CONSTANT_K / (INITIAL_VIRTUAL_TOKENS - tokensAfter)) - INITIAL_VIRTUAL_SOL
  
  const denominatorAfter = INITIAL_VIRTUAL_TOKENS - tokensAfter;
  if (denominatorAfter === 0) {
    return 0; // Prevent division by zero
  }
  
  const totalSolAfter = (CONSTANT_K / denominatorAfter) - INITIAL_VIRTUAL_SOL;
  const solNeeded = totalSolAfter - currentSolInvested;
  
  return Math.max(0, solNeeded);
}


// Calculate SOL collected using batch simulation
let totalSolCollected = 0;
let currentSolInvested = 0;
const batchSize = 10_000_000; // 10M tokens per batch
const batches = Math.ceil(TOKENS_SOLD / batchSize);


for (let i = 0; i < batches; i++) {
  const tokensInBatch = Math.min(batchSize, TOKENS_SOLD - (i * batchSize));
  const currentPrice = calculatePrice(currentSolInvested);
  
  // Calculate SOL needed for this batch
  const solForBatch = calculateSolForTokens(tokensInBatch, currentSolInvested);
  
  totalSolCollected += solForBatch;
  currentSolInvested += solForBatch;
  
  if (i % 5 === 0 || i === batches - 1) {
    const initialPrice = calculatePrice(0);
    const priceIncrease = ((currentPrice / initialPrice - 1) * 100);
  }
}

const finalPrice = calculatePrice(currentSolInvested);
const initialPrice = calculatePrice(0);
const priceIncrease = ((finalPrice / initialPrice - 1) * 100);


// Show detailed price progression

const priceCheckpoints = [10, 25, 50, 75, 100]; // % of tokens sold
priceCheckpoints.forEach(percent => {
  const tokensSoldAtCheckpoint = (TOKENS_SOLD * percent) / 100;
  let solInvestedAtCheckpoint = 0;
  let currentSolInvested = 0;
  const batchSize = 1_000_000; // 1M tokens per batch
  const batches = Math.ceil(tokensSoldAtCheckpoint / batchSize);
  
  for (let i = 0; i < batches; i++) {
    const tokensInBatch = Math.min(batchSize, tokensSoldAtCheckpoint - (i * batchSize));
    const solForBatch = calculateSolForTokens(tokensInBatch, currentSolInvested);
    solInvestedAtCheckpoint += solForBatch;
    currentSolInvested += solForBatch;
  }
  
  const priceAtCheckpoint = calculatePrice(solInvestedAtCheckpoint);
  const priceIncrease = ((priceAtCheckpoint / initialPrice - 1) * 100);
  
});

// Mathematical integration method

// For TrustFun AMM: Price = (Virtual SOL + Real SOL) / Virtual Tokens
// Virtual Tokens = Constant K / (Virtual SOL + Real SOL)
// This is a constant product AMM formula

// Calculate SOL invested using the AMM formula
const solInvestedFromPrice = (CONSTANT_K / (INITIAL_VIRTUAL_TOKENS - TOKENS_SOLD)) - INITIAL_VIRTUAL_SOL;

// Alternative calculation using the final price
const theoreticalSolInvested = totalSolCollected;


// Buy/Sell scenarios with pool system

const initialPoolBalance = 100_000_000; // 100M tokens in pool
const buyAmount = 50_000_000; // 50M tokens
const sellAmount = 30_000_000; // 30M tokens


// Scenario 1: Pool has enough tokens
let poolBalance = initialPoolBalance;

// Take from pool
const poolTokensUsed = Math.min(poolBalance, buyAmount);
const remainingToMint = buyAmount - poolTokensUsed;
poolBalance -= poolTokensUsed;


// Return to pool
poolBalance += sellAmount;

// Scenario 2: Pool is empty
poolBalance = 0;

const poolTokensUsed2 = Math.min(poolBalance, buyAmount);
const remainingToMint2 = buyAmount - poolTokensUsed2;
poolBalance -= poolTokensUsed2;


// Return to pool
poolBalance += sellAmount;

// Calculate SOL implications
const solForBuy = calculateSolForTokens(buyAmount, 0);
const solForSell = calculateSolForTokens(sellAmount, solForBuy);



const graduationThresholds = [70, 75, 80, 85, 90]; // percentages

graduationThresholds.forEach(threshold => {
  const tokensSold = (TOTAL_SUPPLY * threshold) / 100;
  
  // Calculate SOL collected at this threshold
  let totalSolCollected = 0;
  let currentSolInvested = 0;
  const batchSize = 10_000_000; // 10M tokens per batch
  const batches = Math.ceil(tokensSold / batchSize);
  
  for (let i = 0; i < batches; i++) {
    const tokensInBatch = Math.min(batchSize, tokensSold - (i * batchSize));
    const solForBatch = calculateSolForTokens(tokensInBatch, currentSolInvested);
    totalSolCollected += solForBatch;
    currentSolInvested += solForBatch;
  }
  
  const finalPrice = calculatePrice(currentSolInvested);
  const priceIncrease = ((finalPrice / initialPrice - 1) * 100);
  
}); 