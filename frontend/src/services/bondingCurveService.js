import { Connection, PublicKey, LAMPORTS_PER_SOL } from '@solana/web3.js';
import apiClient from './apiClient.js';

// Trustfun program configuration
const Trustfun_PROGRAM_ID = new PublicKey("3vT5aNbEiHHdV31hFFxfSmeAAzUtrWkiiFw3r5rQf9RH");
const Trustfun_CURVE_SEED = new TextEncoder().encode("bonding-curve");

// Cache for curve data to avoid excessive RPC calls
const curveCache = new Map();
const CACHE_DURATION = 10000; // 10 seconds

// Trustfun bonding curve constants (from your implementation)
const Trustfun_TOKEN_DECIMALS = 6;
const INITIAL_VIRTUAL_SOL = 30_000_000_000; // 30 SOL in lamports
const INITIAL_VIRTUAL_TOKENS = 1_073_000_191_000_000; // 1,073,000,191 tokens with 6 decimals
const CONSTANT_K = 32_190_005_730_000_000_000; // Constant product (K = 30 * 1,073,000,191)
const TOTAL_SUPPLY = 1_000_000_000_000_000; // 1B tokens with 6 decimals
const AVAILABLE_TOKENS = 800_000_000_000_000; // 800M tokens available for sale

function findTrustfunCurveAddress(tokenMint) {
  return PublicKey.findProgramAddressSync([
    Trustfun_CURVE_SEED,
    tokenMint.toBuffer(),
  ], Trustfun_PROGRAM_ID)[0];
}

// Utility functions for reading binary data
function readBytes(buf, offset, length) {
  const end = offset + length;
  if (end > buf.length) {
    throw new Error('Buffer overflow');
  }
  return buf.slice(offset, end);
}

function readU64(buf, offset) {
  const bytes = readBytes(buf, offset, 8);
  return bytes.readBigUInt64LE(0);
}

function readU32(buf, offset) {
  const bytes = readBytes(buf, offset, 4);
  return bytes.readUInt32LE(0);
}

function readBool(buf, offset) {
  const bytes = readBytes(buf, offset, 1);
  return bytes[0] !== 0;
}

// Get Trustfun curve state from token data
async function getTrustfunCurveState(tokenMintAddress) {
  try {
    // Get token data which now includes curveState
    const response = await apiClient.get(`/tokens/${tokenMintAddress}`);
    if (response.data && response.data.curveState) {
      return response.data.curveState;
    }
    return null;
  } catch (error) {
    console.error('Error fetching curve state:', error);
    return null;
  }
}

// Calculate Trustfun token price (in SOL) using your formula
function calculateTrustfunCurvePrice(curveState) {
  if (!curveState || typeof curveState !== "object") {
    throw new TypeError("curveState must be a TrustfunCurveState");
  }

  // If token is graduated, it's no longer on bonding curve - return null
  // Graduated tokens trade on Raydium DEX, not bonding curve
  if (curveState.graduated) {
    return null; // Indicates token is on DEX, not bonding curve
  }

  // Trustfun AMM Formula: Price = (Virtual SOL + Real SOL) / Virtual Tokens
  // Virtual Tokens = Constant K / (Virtual SOL + Real SOL)

  const currentVirtualSol = curveState.initialVirtualSol + curveState.solInvested;
  if (currentVirtualSol === 0) {
    return 28; // Return minimum price
  }

  // Calculate virtual tokens
  const currentVirtualTokens = (curveState.constantK * LAMPORTS_PER_SOL) / currentVirtualSol;
  if (currentVirtualTokens === 0) {
    return 28; // Return minimum price
  }

  // Calculate price in lamports
  const priceInLamports = currentVirtualSol / currentVirtualTokens;

  // Ensure minimum price
  return Math.max(priceInLamports, 28);
}

// Calculate Trustfun bonding curve progress percentage
function calculateTrustfunCurveProgress(curveState) {
  if (!curveState || typeof curveState !== "object") {
    return 0;
  }

  const tokensSold = curveState.initialVirtualTokens - curveState.currentVirtualTokens;
  const progress = (tokensSold / curveState.initialVirtualTokens) * 100;

  return Math.min(Math.max(progress, 0), 100); // Clamp between 0-100
}

// Main service function to get curve data
export async function getBondingCurveData(tokenMintAddress, rpcUrl = null, solPriceUSD = null) {
  const cacheKey = tokenMintAddress;
  const now = Date.now();

  console.log(`🔍 BondingCurve: Fetching data for ${tokenMintAddress}`);

  // Check cache first
  if (curveCache.has(cacheKey)) {
    const cached = curveCache.get(cacheKey);
    if (now - cached.timestamp < CACHE_DURATION) {
      console.log(`🔍 BondingCurve: Using cached data for ${tokenMintAddress}`);
      return cached.data;
    }
  }

  try {
    // Get curve state from backend API instead of direct blockchain
    const curveState = await getTrustfunCurveState(tokenMintAddress);
    console.log(`🔍 BondingCurve: Curve state for ${tokenMintAddress}:`, curveState);

    if (!curveState) {
      // Return default data if curve not found
      const defaultData = {
        progress: 0,
        price: 0,
        currentSupply: 0,
        totalSupply: 1000000,
        priceInUSD: 0
      };

      curveCache.set(cacheKey, {
        data: defaultData,
        timestamp: now
      });

      return defaultData;
    }

    const priceInSOL = calculateTrustfunCurvePrice(curveState);
    const progress = calculateTrustfunCurveProgress(curveState);

    // If token is graduated, it's on Raydium DEX - no bonding curve price
    if (curveState.graduated) {
      const curveData = {
        progress: 100, // 100% complete (graduated)
        price: null, // No bonding curve price (trades on DEX)
        currentSupply: curveState.currentSupply,
        totalSupply: curveState.totalSupply,
        priceInUSD: null, // No bonding curve price
        solInvested: curveState.solInvested,
        graduated: true,
        volume: curveState.volume,
        onDEX: true // Flag indicating token is on DEX
      };

      curveCache.set(cacheKey, {
        data: curveData,
        timestamp: now
      });

      return curveData;
    }

    // Use provided SOL price or fallback to 100
    const solPrice = solPriceUSD || 100;
    const priceInUSD = priceInSOL * solPrice;

    const curveData = {
      progress: Math.round(progress),
      price: priceInSOL,
      currentSupply: curveState.currentSupply,
      totalSupply: curveState.totalSupply,
      priceInUSD: priceInUSD,
      solInvested: curveState.solInvested,
      graduated: false,
      volume: curveState.volume,
      onDEX: false // Flag indicating token is on bonding curve
    };

    // Cache the result
    curveCache.set(cacheKey, {
      data: curveData,
      timestamp: now
    });

    return curveData;

  } catch (error) {
    console.error('Error getting bonding curve data:', error);

    // Return default data on error
    const defaultData = {
      progress: 0,
      price: 0,
      currentSupply: 0,
      totalSupply: 1000000,
      priceInUSD: 0
    };

    curveCache.set(cacheKey, {
      data: defaultData,
      timestamp: now
    });

    return defaultData;
  }
}

// Batch fetch curve data for multiple tokens
export async function getBondingCurveDataBatch(tokenMintAddresses, rpcUrl = null, solPriceUSD = null) {
  const promises = tokenMintAddresses.map(address =>
    getBondingCurveData(address, rpcUrl, solPriceUSD)
  );

  try {
    const results = await Promise.all(promises);
    const dataMap = new Map();

    tokenMintAddresses.forEach((address, index) => {
      dataMap.set(address, results[index]);
    });

    return dataMap;
  } catch (error) {
    console.error('Error fetching batch curve data:', error);
    return new Map();
  }
}

// Clear cache (useful for testing or manual refresh)
export function clearCurveCache() {
  curveCache.clear();
}

// Get cache stats
export function getCurveCacheStats() {
  return {
    size: curveCache.size,
    entries: Array.from(curveCache.keys())
  };
} 