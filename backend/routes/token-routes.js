import express from 'express';
import { PublicKey, Connection, Transaction } from '@solana/web3.js';
import { TOKEN_PROGRAM_ID } from '@solana/spl-token';
// import { Metaplex } from '@metaplex-foundation/js'; // Optional dependency
import { generateVanityMint } from '../services/blockchain/solanaUtils.js';
// Token controller imports removed

// Token deployment controller imports removed


import User from '../models/User.js';
import Token from '../models/Token.js';
// creatorDashboard import removed
// earningsController import removed
// Services removed as per request

import {
  validateTokenId,
  validateWalletParam,
  validateQuery,
  validateWallet,
  validateTokenCreation,
  sanitizeInput
} from '../middleware/validation.js';

import { sendErrorResponse } from '../utils/standardized-error-handler.js';
// cacheService import removed
import { CacheKeys } from '../services/cache-keys.js';

const router = express.Router();

// Initialize Solana connection with better RPC endpoint and retry logic
const connection = new Connection(
  process.env.SOLANA_RPC_URL || 'https://api.devnet.solana.com',
  'confirmed'
);

// Metaplex setup for token operations (optional)
const HELIUS_RPC = process.env.SOLANA_RPC_URL || 'https://mainnet.helius-rpc.com/?api-key=27c7be83-a1d6-4853-aea0-84780643f593';
const TRITON_RPC = 'https://rpc.triton.one/solana';

function getSolanaConnection() {
  let triedFallback = false;
  let conn = new Connection(HELIUS_RPC, 'confirmed');
  return conn;
}

const solanaConnection = getSolanaConnection();
// const metaplex = Metaplex.make(solanaConnection); // Optional dependency

// Simple retry function for rate-limited requests
async function retryWithBackoff(fn, maxRetries = 3, baseDelay = 1000) {
  for (let i = 0; i < maxRetries; i++) {
    try {
      return await fn();
    } catch (error) {
      if (error.message?.includes('429') || error.message?.includes('rate limited')) {
        if (i === maxRetries - 1) throw error;
        const delay = baseDelay * Math.pow(2, i);
        await new Promise(resolve => setTimeout(resolve, delay));
      } else {
        throw error;
      }
    }
  }
}

// Legacy token management routes removed

// Get recent trades for token
// Route /:id/recent-trades removed (TradeEvent deleted)

// Get all trades for token
// Route /:id/trades removed (TradeEvent deleted)

// ===== LIVE STREAMING TRADES (NEW SMART APPROACH) =====

// Get live streaming trades for token (max 50 recent transactions)
// Live trades route removed
// Stream status route removed

// Token creation & deployment routes removed

// ===== TRADING ROUTES =====



// ===== TOKEN LAUNCH & MIGRATION (from tokens.ts) =====

// Launch new token
// Token launch route removed

// Update token status after successful deployment
router.patch('/:id/status', async (req, res) => {
  try {
    const { id } = req.params;
    const { status, signature, deployedAddress } = req.body;

    if (!status) {
      return sendErrorResponse(new Error('Status is required'), req, res);
    }

    // Find and update the token - support both placeholder and deployed addresses
    const token = await Token.findOne({
      $or: [
        { address: id },
        { placeholderTokenAddress: id },
        { tokenMintAddress: id }
      ]
    });
    if (!token) {
      return sendErrorResponse(new Error('Token not found'), req, res);
    }

    // Only allow updating from 'draft' to 'launched'
    if (token.status !== 'draft' || status !== 'launched') {
      return sendErrorResponse(new Error('Invalid status transition'), req, res);
    }

    // Update token status and deployment info
    token.status = status;
    token.updatedAt = new Date();

    // If deployed address is provided, update it
    if (deployedAddress) {
      token.address = deployedAddress;
      token.contractAddress = deployedAddress;
    }

    await token.save();

    // Broadcast token launch event
    if (status === 'launched') {
      try {
        const websocketService = (await import('../services/websocket-service.js')).default;
        await websocketService.broadcastTokenLaunch(token.address, {
          signature,
          deployedAddress: token.address,
          timestamp: Date.now()
        });
      } catch (broadcastError) {
        console.warn('Failed to broadcast token launch:', broadcastError);
      }
    }

    res.json({
      success: true,
      message: `Token status updated to ${status}`,
      token: {
        id: token._id,
        address: token.address,
        status: token.status,
        updatedAt: token.updatedAt
      }
    });
  } catch (error) {
    console.error('Error updating token status:', error);
    sendErrorResponse(error, req, res);
  }
});



// Get graduation fee for market cap
router.get('/graduation-fee/:marketCap', (req, res) => {
  try {
    const marketCap = parseFloat(req.params.marketCap);

    // Calculate graduation fee based on market cap
    // This is a simplified calculation - adjust as needed
    const baseFee = 0.1; // 0.1 SOL base fee
    const feeMultiplier = Math.max(0.1, Math.min(1.0, marketCap / 100000)); // Scale with market cap
    const graduationFee = baseFee * feeMultiplier;

    res.json({
      success: true,
      marketCap,
      graduationFee,
      currency: 'SOL'
    });
  } catch (error) {
    console.error('Error calculating graduation fee:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to calculate graduation fee',
      details: error.message
    });
  }
});

// Migrate token to Raydium
router.post('/:id/migrate', async (req, res) => {
  try {
    const { id } = req.params;
    const { userPublicKey } = req.body;

    // Find token in database
    const token = await Token.findById(id);
    if (!token) {
      return res.status(404).json({
        success: false,
        error: 'Token not found'
      });
    }

    // Check if token is eligible for graduation
    if (token.marketCap < 50000) { // Example threshold
      return res.status(400).json({
        success: false,
        error: 'Token not eligible for graduation'
      });
    }

    // Implement Raydium migration logic here
    // This would involve:
    // 1. Creating Raydium pool
    // 2. Migrating liquidity
    // 3. Updating token status

    res.json({
      success: true,
      message: 'Token migration initiated',
      tokenId: id,
      status: 'pending'
    });
  } catch (error) {
    console.error('Error migrating token:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to migrate token',
      details: error.message
    });
  }
});

// Get token information
router.get('/:mint', async (req, res) => {
  try {
    const { mint } = req.params;

    // Get token info from Solana
    const mintPublicKey = new PublicKey(mint);
    const mintInfo = await connection.getAccountInfo(mintPublicKey);

    if (!mintInfo) {
      return res.status(404).json({
        success: false,
        error: 'Token not found on blockchain'
      });
    }

    // Parse token data
    const tokenData = {
      mint,
      supply: mintInfo.data.length > 0 ? mintInfo.data.readBigUInt64LE(0) : 0,
      decimals: mintInfo.data.length > 1 ? mintInfo.data[1] : 9,
      freezeAuthority: null, // Would need to parse full mint data
      mintAuthority: null    // Would need to parse full mint data
    };

    res.json({
      success: true,
      token: tokenData
    });
  } catch (error) {
    console.error('Error getting token info:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get token information',
      details: error.message
    });
  }
});

// ===== RISK ANALYSIS (from token.js) =====

// GET /api/tokens/risk?address=...
router.get('/risk', async (req, res) => {
  try {
    const { address } = req.query;
    if (!address) {
      return res.status(400).json({
        error: 'Missing token address',
        message: 'Token address is required'
      });
    }


    // Validate Solana address format
    let tokenPublicKey;
    try {
      tokenPublicKey = new PublicKey(address);
      if (!PublicKey.isOnCurve(tokenPublicKey)) {
        return res.status(400).json({
          error: 'Invalid Solana address format',
          message: 'Please provide a valid Solana token address'
        });
      }
    } catch (error) {
      return res.status(400).json({
        error: 'Invalid address format',
        message: 'Please provide a valid Solana address'
      });
    }

    // Get token account info
    const accountInfo = await retryWithBackoff(async () => {
      return await connection.getAccountInfo(tokenPublicKey);
    });

    if (!accountInfo) {
      return res.status(404).json({
        error: 'Token not found',
        message: 'This token address does not exist on Solana'
      });
    }

    // Basic risk analysis
    const riskScore = {
      overall: 'LOW',
      factors: {
        accountExists: true,
        programId: accountInfo.owner.toBase58(),
        isValidToken: accountInfo.owner.equals(TOKEN_PROGRAM_ID),
        dataLength: accountInfo.data.length,
        executable: accountInfo.executable,
        rentEpoch: accountInfo.rentEpoch
      }
    };

    // Determine risk level
    if (!accountInfo.owner.equals(TOKEN_PROGRAM_ID)) {
      riskScore.overall = 'HIGH';
      riskScore.factors.programRisk = 'Token not owned by SPL Token Program';
    } else if (accountInfo.executable) {
      riskScore.overall = 'MEDIUM';
      riskScore.factors.executableRisk = 'Token account is executable';
    } else {
      riskScore.overall = 'LOW';
    }


    res.json({
      success: true,
      tokenAddress: address,
      riskAnalysis: riskScore,
      analyzedAt: new Date().toISOString()
    });

  } catch (error) {
    console.error(`❌ Risk analysis failed for ${req.query.address}:`, error);
    res.status(500).json({
      error: 'Analysis failed',
      message: 'Unable to analyze token at this time',
      details: error.message
    });
  }
});

// ===== VANITY MINT GENERATION (from token.js) =====

// Generate vanity mint address
router.post('/vanity-search', async (req, res) => {
  try {
    const { prefix, suffix, length = 32 } = req.body;

    if (!prefix && !suffix) {
      return res.status(400).json({
        error: 'Missing search criteria',
        message: 'Please provide either prefix or suffix to search for'
      });
    }


    // Generate vanity mint
    const vanityMint = await generateVanityMint(prefix, suffix, length);


    res.json({
      success: true,
      vanityMint: {
        publicKey: vanityMint.publicKey.toBase58(),
        secretKey: Array.from(vanityMint.secretKey),
        found: true
      },
      searchCriteria: { prefix, suffix, length },
      foundAt: new Date().toISOString()
    });

  } catch (error) {
    console.error('❌ Vanity mint search failed:', error);
    res.status(500).json({
      error: 'Search failed',
      message: 'Unable to generate vanity mint address',
      details: error.message
    });
  }
});

// ===== TRANSACTION & WALLET ROUTES =====

// Send transaction with MEV protection
// Send transaction route removed

// Connect wallet
router.post('/connect-wallet', validateWallet, async (req, res) => {
  try {
    const { wallet, signature, message } = req.body;

    // Basic wallet connection validation
    if (!wallet || !signature) {
      return res.status(400).json({
        success: false,
        error: 'Wallet address and signature required'
      });
    }

    // Store wallet connection in cache
    const cacheKey = CacheKeys.walletConnection(wallet);
    // Cache storage removed
    /* await cacheService.set('user', cacheKey, {
      wallet,
      connectedAt: new Date(),
      signature,
      message
    }, '', 3600); */

    res.json({
      success: true,
      message: 'Wallet connected successfully',
      wallet
    });

  } catch (error) {
    console.error('Error connecting wallet:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to connect wallet',
      details: error.message
    });
  }
});

// ===== ANALYTICS & DASHBOARD ROUTES =====

// Get tokens by creator
// getTokensByCreator route removed

// Creator dashboard route removed

// Earnings route removed

// ===== UTILITY ROUTES =====

// Get trade page data for token
router.get('/trade-page-data/:address', validateTokenId, async (req, res) => {
  try {
    const { address } = req.params;

    // Get token data from cache or database
    const cacheKey = CacheKeys.tokenTradePage(address);
    let tradeData = null; // await cacheService.get('token', cacheKey);

    if (!tradeData) {
      // Fetch from database if not in cache
      const token = await Token.findOne({
        $or: [
          { _id: address },
          { tokenAddress: address },
          { contractAddress: address }
        ]
      }).populate('creator', 'username wallet');

      if (!token) {
        return res.status(404).json({
          success: false,
          error: 'Token not found'
        });
      }

      tradeData = {
        token: {
          id: token._id,
          address: token.tokenAddress || token.contractAddress,
          name: token.name,
          symbol: token.symbol,
          description: token.description,
          image: token.image,
          creator: token.creator,
          createdAt: token.createdAt,
          status: token.status
        },
        price: token.currentPrice || 0,
        marketCap: token.marketCap || 0,
        volume24h: token.volume24h || 0,
        holders: token.holders || 0,
        bondingCurve: {
          progress: token.bondingCurveProgress || 0,
          tokensRemaining: token.bondingCurveTokensRemaining || 0
        }
      };

      // Cache for 30 seconds
      // await cacheService.set('token', cacheKey, tradeData, '', 30);
    }

    res.json({
      success: true,
      data: tradeData
    });

  } catch (error) {
    console.error('Error fetching trade page data:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch trade page data',
      details: error.message
    });
  }
});

// Get wallet score
router.get('/wallet-score/:address', validateWalletParam, async (req, res) => {
  try {
    const { address } = req.params;

    // Calculate wallet score based on various factors
    const score = {
      address,
      score: 75, // Placeholder scoring logic
      factors: {
        transactionCount: 0,
        tokenHoldings: 0,
        reputation: 'GOOD'
      },
      calculatedAt: new Date()
    };

    // This would be replaced with actual scoring logic
    // analyzing transaction history, holdings, etc.

    res.json({
      success: true,
      walletScore: score
    });

  } catch (error) {
    console.error('Error calculating wallet score:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to calculate wallet score',
      details: error.message
    });
  }
});

export default router;