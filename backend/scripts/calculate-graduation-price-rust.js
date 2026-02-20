#!/usr/bin/env node

/**
 * Calculate the exact price of a token when it graduates using the EXACT Rust implementation
 * Based on programs/trustfun/src/lib.rs get_buy_token_amount_from_sol_amount_quote function
 */


// Constants from lib.rs exactly
const VIRTUAL_TOKEN_RESERVES = 1_073_000_000_000_000; // 1,073,000,000,000,000 virtual tokens
const VIRTUAL_SOL_RESERVES = 30_000_000_000; // 30 SOL in lamports
const INITIAL_REAL_TOKEN_RESERVES = 800_000_000_000_000; // 800M real tokens (6 decimals)
const LAMPORTS_PER_SOL = 1_000_000_000;


/**
 * EXACT implementation of get_buy_token_amount_from_sol_amount_quote from lib.rs
 */
function getBuyTokenAmountFromSolAmountQuote(inputAmount, currentSolInvested, virtualTokenReserves, virtualSolReserves) {
    if (inputAmount === 0) {
        return 0;
    }

    // Calculate K = virtual_sol_reserves * virtual_token_reserves
    const constantK = BigInt(virtualSolReserves) * BigInt(virtualTokenReserves);

    // Work directly with lamports to avoid precision loss
    const currentSolInvestedLamports = currentSolInvested;

    // Calculate tokens for current SOL invested (in lamports)
    const xCurrent = BigInt(currentSolInvestedLamports);
    const denominatorCurrent = BigInt(virtualSolReserves) + xCurrent;
    const kTermCurrent = (constantK * 1000000000n) / denominatorCurrent;
    const currentTokens = (BigInt(virtualTokenReserves) * 1000000000n) - kTermCurrent;
    
    // Calculate tokens for current SOL + new SOL (both in lamports)
    const totalSolInvestedLamports = currentSolInvestedLamports + inputAmount;
    const xTotal = BigInt(totalSolInvestedLamports);
    const denominatorTotal = BigInt(virtualSolReserves) + xTotal;
    const kTermTotal = (constantK * 1000000000n) / denominatorTotal;
    const totalTokens = (BigInt(virtualTokenReserves) * 1000000000n) - kTermTotal;
    
    // Return incremental tokens (y_total - y_current)
    const incrementalTokens = totalTokens - currentTokens;
    const result = incrementalTokens / 1000000000n; // Convert back to token units
    
    return Number(result);
}

/**
 * Calculate current price using the bonding curve formula
 */
function calculateCurrentPrice(currentSolInvested) {
    const constantK = BigInt(VIRTUAL_SOL_RESERVES) * BigInt(VIRTUAL_TOKEN_RESERVES);
    const x = BigInt(currentSolInvested);
    const denominator = BigInt(VIRTUAL_SOL_RESERVES) + x;
    const kTerm = (constantK * 1000000000n) / denominator;
    const tokensSold = (BigInt(VIRTUAL_TOKEN_RESERVES) * 1000000000n) - kTerm;
    const remainingTokens = (BigInt(VIRTUAL_TOKEN_RESERVES) * 1000000000n) - tokensSold;
    
    if (remainingTokens <= 0n) {
        return 28; // Minimum price in lamports
    }
    
    const totalVirtualSol = BigInt(VIRTUAL_SOL_RESERVES) + x;
    const priceInLamports = totalVirtualSol / remainingTokens;
    
    return Math.max(Number(priceInLamports), 28);
}

// Simulate buying tokens until graduation (real_token_reserves reaches 0)
let currentSolInvested = 0;
let realTokenReserves = INITIAL_REAL_TOKEN_RESERVES;
let totalSolCollected = 0;
let batchSize = 1_000_000_000; // 1 SOL in lamports per batch
let batchCount = 0;


while (realTokenReserves > 0 && batchCount < 10000) { // Safety limit
    // Calculate tokens received for this batch
    const tokensReceived = getBuyTokenAmountFromSolAmountQuote(
        batchSize,
        currentSolInvested,
        VIRTUAL_TOKEN_RESERVES,
        VIRTUAL_SOL_RESERVES
    );
    
    // Check if we would exceed the remaining tokens
    if (tokensReceived > realTokenReserves) {
        // Calculate the exact amount needed to complete graduation
        const remainingTokens = realTokenReserves;
        const currentPrice = calculateCurrentPrice(currentSolInvested);
        const solNeeded = Math.ceil(remainingTokens * currentPrice / LAMPORTS_PER_SOL);
        const finalTokens = getBuyTokenAmountFromSolAmountQuote(
            solNeeded * LAMPORTS_PER_SOL,
            currentSolInvested,
            VIRTUAL_TOKEN_RESERVES,
            VIRTUAL_SOL_RESERVES
        );
        
        totalSolCollected += solNeeded;
        currentSolInvested += solNeeded * LAMPORTS_PER_SOL;
        realTokenReserves = 0;
        
        break;
    }
    
    // Process this batch
    totalSolCollected += batchSize / LAMPORTS_PER_SOL;
    currentSolInvested += batchSize;
    realTokenReserves -= tokensReceived;
    batchCount++;
    
    if (batchCount % 100 === 0 || realTokenReserves <= 0) {
        const currentPrice = calculateCurrentPrice(currentSolInvested);
        const priceInSOL = currentPrice / LAMPORTS_PER_SOL;
        const progress = ((INITIAL_REAL_TOKEN_RESERVES - realTokenReserves) / INITIAL_REAL_TOKEN_RESERVES) * 100;
        
    }
}

const finalPrice = calculateCurrentPrice(currentSolInvested);
const finalPriceInSOL = finalPrice / LAMPORTS_PER_SOL;
const initialPrice = 28 / LAMPORTS_PER_SOL;
const priceIncrease = ((finalPriceInSOL / initialPrice - 1) * 100);


// Calculate what happens after graduation

