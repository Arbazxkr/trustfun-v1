import express from 'express';
import { Connection, PublicKey, VersionedTransaction, Keypair } from '@solana/web3.js';
import bs58 from 'bs58';
import axios from 'axios';
import fetch from 'node-fetch';
// CustodialWallet import removed
// kmsService import removed
import { validateBuyTrading, validateSellTrading } from '../middleware/validation.js';
import { apiCache } from '../middleware/api-cache.js';
import { sendErrorResponse } from '../utils/standardized-error-handler.js';
import imageService from '../services/image-service.js';
// poolService import removed
import logger from '../utils/logger.js';
import cacheService from '../services/cache-service.js';

const router = express.Router();

// ===== MIME TYPE DETECTION =====
/**
 * Detect MIME type from buffer by checking magic bytes
 */
function detectMimeType(buffer) {
  if (!buffer || buffer.length < 4) {
    return 'application/octet-stream';
  }

  // Check magic bytes for common image formats
  const magicBytes = buffer.slice(0, 12);

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (magicBytes[0] === 0x89 && magicBytes[1] === 0x50 && magicBytes[2] === 0x4E && magicBytes[3] === 0x47) {
    return 'image/png';
  }

  // JPEG: FF D8 FF
  if (magicBytes[0] === 0xFF && magicBytes[1] === 0xD8 && magicBytes[2] === 0xFF) {
    return 'image/jpeg';
  }

  // GIF: 47 49 46 38 (GIF8)
  if (magicBytes[0] === 0x47 && magicBytes[1] === 0x49 && magicBytes[2] === 0x46 && magicBytes[3] === 0x38) {
    return 'image/gif';
  }

  // WebP: 52 49 46 46 ... 57 45 42 50 (RIFF...WEBP)
  if (magicBytes[0] === 0x52 && magicBytes[1] === 0x49 && magicBytes[2] === 0x46 && magicBytes[3] === 0x46 &&
    magicBytes[8] === 0x57 && magicBytes[9] === 0x45 && magicBytes[10] === 0x42 && magicBytes[11] === 0x50) {
    return 'image/webp';
  }

  // BMP: 42 4D (BM)
  if (magicBytes[0] === 0x42 && magicBytes[1] === 0x4D) {
    return 'image/bmp';
  }

  // SVG: Check for XML/SVG text signatures
  const textStart = buffer.slice(0, 100).toString('utf8', 0, Math.min(100, buffer.length));
  if (textStart.includes('<svg') || textStart.includes('<?xml')) {
    return 'image/svg+xml';
  }

  // Default fallback
  return 'image/jpeg';
}

// ===== BLOCKCHAIN OPERATIONS =====
// Direct Solana blockchain data and operations

/**
 * Get wallet transactions from Solana blockchain
 * GET /api/external/blockchain/wallet/:walletAddress/transactions
 */
router.get('/blockchain/wallet/:walletAddress/transactions', async (req, res) => {
  try {
    const { walletAddress } = req.params;
    const { limit = 5 } = req.query;

    if (!walletAddress || !PublicKey.isOnCurve(new PublicKey(walletAddress))) {
      return res.status(400).json({
        success: false,
        error: 'Invalid wallet address'
      });
    }

    const connection = new Connection(
      process.env.SOLANA_RPC_URL || 'https://api.devnet.solana.com',
      'confirmed'
    );
    const pubKey = new PublicKey(walletAddress);

    // Get recent transactions for the wallet
    const signatures = await connection.getSignaturesForAddress(pubKey, {
      limit: parseInt(limit)
    });

    const transactions = await Promise.all(
      signatures.map(async (sig) => {
        try {
          const tx = await connection.getTransaction(sig.signature, {
            commitment: 'confirmed',
            maxSupportedTransactionVersion: 0
          });

          if (!tx) return null;

          // Extract relevant transaction data
          const transactionData = {
            signature: sig.signature,
            timestamp: new Date(tx.blockTime * 1000).toISOString(),
            slot: tx.slot,
            fee: tx.meta?.fee || 0,
            status: tx.meta?.err ? 'failed' : 'success',
            instructions: tx.transaction.message.instructions.length,
            accounts: tx.transaction.message.accountKeys.length
          };

          // Try to extract token transfers
          if (tx.meta && tx.meta.postTokenBalances && tx.meta.preTokenBalances) {
            const tokenTransfers = [];

            // Compare pre and post token balances to find transfers
            const preBalances = new Map();
            const postBalances = new Map();

            tx.meta.preTokenBalances.forEach(balance => {
              const key = `${balance.mint}-${balance.owner}`;
              preBalances.set(key, balance.uiTokenAmount.uiAmount || 0);
            });

            tx.meta.postTokenBalances.forEach(balance => {
              const key = `${balance.mint}-${balance.owner}`;
              postBalances.set(key, balance.uiTokenAmount.uiAmount || 0);
            });

            // Find differences
            for (const [key, postAmount] of postBalances) {
              const preAmount = preBalances.get(key) || 0;
              const difference = postAmount - preAmount;

              if (Math.abs(difference) > 0.000001) { // Ignore tiny rounding errors
                const [mint, owner] = key.split('-');
                tokenTransfers.push({
                  mint,
                  owner,
                  amount: difference,
                  direction: difference > 0 ? 'received' : 'sent'
                });
              }
            }

            transactionData.tokenTransfers = tokenTransfers;
          }

          return transactionData;
        } catch (error) {
          logger.warn(`Failed to get transaction ${sig.signature}:`, error.message);
          return null;
        }
      })
    );

    const validTransactions = transactions.filter(tx => tx !== null);

    res.json({
      success: true,
      data: {
        wallet: walletAddress,
        transactions: validTransactions,
        total: validTransactions.length
      }
    });

  } catch (error) {
    logger.error('Blockchain wallet transactions error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch blockchain transactions',
      details: error.message
    });
  }
});

/**
 * Get wallet relationships and connections
 * GET /api/external/blockchain/wallet-relationships
 */
router.get('/blockchain/wallet-relationships', async (req, res) => {
  try {
    const { wallet, depth = 2 } = req.query;

    if (!wallet || !PublicKey.isOnCurve(new PublicKey(wallet))) {
      return res.status(400).json({
        success: false,
        error: 'Invalid wallet address'
      });
    }

    // TODO: Implement actual wallet relationship analysis
    // This requires complex graph analysis of transaction patterns
    const relationships = {
      wallet,
      connections: [],
      analysis: {
        depth: parseInt(depth),
        status: 'not_implemented',
        message: 'Wallet relationship analysis not yet implemented'
      }
    };

    res.json({
      success: true,
      data: relationships
    });

  } catch (error) {
    logger.error('Wallet relationships error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to analyze wallet relationships',
      details: error.message
    });
  }
});

// Route /blockchain/tokens/:tokenAddress/price-history removed (TradeEvent deleted)

// ===== SOLSCAN INTEGRATION =====
// Proxy to Solscan public API with data transformation

/**
 * Get wallet transactions via Solscan API
 * GET /api/external/solscan/transactions
 */
router.get('/solscan/transactions', async (req, res) => {
  try {
    const { address, limit } = req.query;
    if (!address) {
      return sendErrorResponse(new Error('Missing address'));
    }

    const url = `https://public-api.solscan.io/account/transactions?address=${address}&limit=${limit || 10}`;
    const response = await fetch(url, {
      headers: { 'accept': 'application/json' }
    });

    if (!response.ok) {
      return sendErrorResponse(new Error('Failed to fetch from Solscan API'));
    }

    const data = await response.json();

    // Transform Solscan data to match frontend expectations
    let transformedTrades = [];

    if (data && Array.isArray(data)) {
      transformedTrades = data.map(tx => {
        // Extract token information from transaction
        let tokenSymbol = 'Unknown';
        let amount = 0;

        // Try to extract from token transfers
        if (tx.tokenTransfers && tx.tokenTransfers.length > 0) {
          const transfer = tx.tokenTransfers[0];
          tokenSymbol = transfer.token?.symbol || 'Unknown';
          amount = transfer.amount || 0;
        }

        return {
          signature: tx.txHash,
          timestamp: new Date(tx.blockTime * 1000).toISOString(),
          type: tx.txType || 'unknown',
          tokenSymbol,
          amount,
          fee: tx.fee || 0,
          status: tx.status || 'success'
        };
      });
    }

    res.json({
      success: true,
      data: {
        address,
        transactions: transformedTrades,
        source: 'solscan'
      }
    });

  } catch (error) {
    logger.error('Solscan transactions error:', error);
    sendErrorResponse(error);
  }
});

// ===== TRUSTX/RAYDIUM INTEGRATION =====
// External DEX integration for graduated tokens

/**
 * Get TrustX price information for graduated token
 * GET /api/external/trustx/price/:tokenAddress
 */
router.get('/trustx/price/:tokenAddress', apiCache, async (req, res) => {
  try {
    const { tokenAddress } = req.params;

    // Get token from database
    const { default: Token } = await import('../models/Token.js');
    const token = await Token.findOne({
      $or: [
        { address: tokenAddress },
        { contractAddress: tokenAddress },
        { mint: tokenAddress }
      ]
    });

    if (!token || !token.graduated) {
      return res.status(404).json({
        success: false,
        error: 'Token not found or not graduated'
      });
    }

    // Try cache first
    const cacheKey = `trustx_price:${tokenAddress}`;
    let priceData = await cacheService.get('price', cacheKey);

    if (!priceData) {
      // Get price from external DEX
      priceData = {
        tokenAddress,
        price: token.currentPrice || 0,
        marketCap: token.marketCap || 0,
        volume24h: token.volume24h || 0,
        source: 'trustx',
        lastUpdated: new Date().toISOString()
      };

      // Cache for 30 seconds
      await cacheService.set('price', cacheKey, priceData, '', 30);
    }

    res.json({
      success: true,
      data: priceData
    });

  } catch (error) {
    logger.error('TrustX price error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch TrustX price',
      details: error.message
    });
  }
});

/**
 * Get TrustX market information for graduated token
 * GET /api/external/trustx/market-info/:tokenAddress
 */
router.get('/trustx/market-info/:tokenAddress', apiCache, async (req, res) => {
  try {
    const { tokenAddress } = req.params;

    const { default: Token } = await import('../models/Token.js');
    const token = await Token.findOne({
      $or: [
        { address: tokenAddress },
        { contractAddress: tokenAddress }
      ]
    });

    if (!token || !token.graduated) {
      return res.status(404).json({
        success: false,
        error: 'Token not found or not graduated'
      });
    }

    const marketInfo = {
      tokenAddress,
      symbol: token.symbol,
      name: token.name,
      marketCap: token.marketCap || 0,
      volume24h: token.volume24h || 0,
      price: token.currentPrice || 0,
      holders: token.holders || 0,
      liquidity: token.liquidity || 0,
      raydiumPool: token.raydiumPool,
      lastUpdated: token.updatedAt
    };

    res.json({
      success: true,
      data: marketInfo
    });

  } catch (error) {
    logger.error('TrustX market info error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch market info',
      details: error.message
    });
  }
});
// Route /trustx/quote removed (poolService deleted)

// TrustX swap routes removed (custodial only)

/**
 * Get graduated tokens list
 * GET /api/external/trustx/graduated-tokens
 */
router.get('/trustx/graduated-tokens', apiCache, async (req, res) => {
  try {
    const { page = 1, limit = 20 } = req.query;

    const { default: Token } = await import('../models/Token.js');
    const tokens = await Token.find({ graduated: true })
      .sort({ marketCap: -1 })
      .skip((page - 1) * limit)
      .limit(parseInt(limit))
      .select('name symbol address marketCap volume24h holders raydiumPool');

    const total = await Token.countDocuments({ graduated: true });

    res.json({
      success: true,
      data: {
        tokens,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total,
          pages: Math.ceil(total / limit)
        }
      }
    });

  } catch (error) {
    logger.error('Graduated tokens error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch graduated tokens',
      details: error.message
    });
  }
});

// ===== IPFS PROXY =====
// IPFS metadata and image proxying

/**
 * Proxy IPFS metadata requests
 * GET /api/external/ipfs/metadata/:hash
 */
router.get('/ipfs/metadata/:hash', async (req, res) => {
  try {
    const { hash } = req.params;

    logger.debug('📤 Proxying IPFS metadata request for hash:', hash);

    // Try multiple IPFS gateways for redundancy
    const gateways = [
      `https://gateway.pinata.cloud/ipfs/${hash}`, // Working gateway first
      `https://ipfs.io/ipfs/${hash}`,
      `https://cloudflare-ipfs.com/ipfs/${hash}`,
      `https://dweb.link/ipfs/${hash}`,
      `https://red-abstract-kiwi-996.mypinata.cloud/ipfs/${hash}` // Private gateway last
    ];

    for (const gatewayUrl of gateways) {
      try {
        logger.debug('🔄 Trying gateway:', gatewayUrl);

        const response = await axios.get(gatewayUrl, {
          timeout: 30000, // Increased timeout to 30 seconds
          headers: {
            'Accept': 'application/json',
            'User-Agent': 'TrustFUN-IPFS-Proxy/1.0'
          }
        });

        if (response.status === 200) {
          logger.info('✅ Metadata fetched successfully from:', gatewayUrl);
          return res.json({
            success: true,
            data: response.data,
            source: gatewayUrl,
            hash: hash
          });
        }
      } catch (gatewayError) {
        logger.debug('❌ Gateway failed:', gatewayUrl, gatewayError.message);
        continue;
      }
    }

    // All gateways failed
    res.status(404).json({
      success: false,
      error: 'Metadata not found on any IPFS gateway',
      hash
    });

  } catch (error) {
    logger.error('IPFS metadata proxy error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to proxy IPFS metadata',
      details: error.message
    });
  }
});

/**
 * Proxy IPFS image requests with optimization
 * GET /api/external/ipfs/image/:hash
 */
router.get('/ipfs/image/:hash', async (req, res) => {
  try {
    const { hash } = req.params;
    const { width, height, quality = 80 } = req.query;

    logger.debug('📤 Proxying IPFS image request for hash:', hash);

    // Try multiple IPFS gateways for redundancy
    const gateways = [
      `https://gateway.pinata.cloud/ipfs/${hash}`,
      `https://ipfs.io/ipfs/${hash}`,
      `https://cloudflare-ipfs.com/ipfs/${hash}`,
      `https://dweb.link/ipfs/${hash}`,
      `https://red-abstract-kiwi-996.mypinata.cloud/ipfs/${hash}`
    ];

    let imageBuffer = null;
    let sourceUrl = null;
    let contentType = null;

    for (const gatewayUrl of gateways) {
      try {
        logger.debug('🔄 Trying gateway:', gatewayUrl);

        const response = await axios.get(gatewayUrl, {
          responseType: 'arraybuffer',
          timeout: 30000,
          headers: {
            'User-Agent': 'TrustFUN-IPFS-Proxy/1.0'
          }
        });

        if (response.status === 200) {
          imageBuffer = Buffer.from(response.data);
          sourceUrl = gatewayUrl;
          contentType = response.headers['content-type'];
          logger.info('✅ Image fetched successfully from:', gatewayUrl, 'Content-Type:', contentType);
          break;
        }
      } catch (gatewayError) {
        logger.debug('❌ Gateway failed:', gatewayUrl, gatewayError.message);
        continue;
      }
    }

    if (!imageBuffer) {
      return res.status(404).json({
        success: false,
        error: 'Image not found on any IPFS gateway',
        hash
      });
    }

    // Apply image optimization if requested
    if (width || height) {
      try {
        const optimizedBuffer = await imageService.optimizeForWeb(imageBuffer, {
          width: width ? parseInt(width) : null,
          height: height ? parseInt(height) : null,
          quality: parseInt(quality)
        });
        imageBuffer = optimizedBuffer;
      } catch (optimizationError) {
        logger.warn('Image optimization failed, serving original:', optimizationError.message);
      }
    }

    // Detect MIME type from buffer if not provided by gateway
    if (!contentType) {
      contentType = detectMimeType(imageBuffer);
    }

    // Set appropriate headers
    res.setHeader('Content-Type', contentType || 'image/jpeg'); // Fallback to JPEG
    res.setHeader('Cache-Control', 'public, max-age=86400'); // Cache for 24 hours
    res.setHeader('X-IPFS-Source', sourceUrl);
    res.setHeader('X-IPFS-Hash', hash);
    res.setHeader('X-Content-Type-Detected', contentType ? 'gateway' : 'buffer');

    res.send(imageBuffer);

  } catch (error) {
    logger.error('IPFS image proxy error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to proxy IPFS image',
      details: error.message
    });
  }
});

// ===== EXTERNAL SERVICES HEALTH =====

/**
 * External services health check
 * GET /api/external/health
 */
router.get('/health', async (req, res) => {
  try {
    const health = {
      status: 'healthy',
      timestamp: new Date().toISOString(),
      services: {
        solanaRpc: false,
        solscanApi: false,
        ipfsGateways: false,
        trustxIntegration: false // TODO: Implement real DEX health checks
      }
    };

    // Check Solana RPC
    try {
      const connection = new Connection(
        process.env.SOLANA_RPC_URL || 'https://api.devnet.solana.com',
        'confirmed'
      );
      await connection.getVersion();
      health.services.solanaRpc = true;
    } catch (error) {
      health.services.solanaRpc = false;
    }

    // Check Solscan API
    try {
      const response = await fetch('https://public-api.solscan.io/health', {
        timeout: 5000
      });
      health.services.solscanApi = response.ok;
    } catch (error) {
      health.services.solscanApi = false;
    }

    // Check IPFS gateways
    try {
      const testHash = 'QmYwAPJzv5CZsnAztxGfJcrrE8fWkH8XCR9KqFxv8HqAk'; // Known test hash
      const response = await axios.get(`https://ipfs.io/ipfs/${testHash}`, {
        timeout: 5000
      });
      health.services.ipfsGateways = response.status === 200;
    } catch (error) {
      health.services.ipfsGateways = false;
    }

    // Check TrustX DEX health (check if program is available)
    try {
      const connection = new Connection(
        process.env.SOLANA_RPC_URL || 'https://api.devnet.solana.com',
        'confirmed'
      );
      const trustxProgramId = new PublicKey('43d4ugqHL4WWzcLeu6qevNfpGxrFDaSQop7U6fPQUqNu');
      const accountInfo = await connection.getAccountInfo(trustxProgramId);
      health.services.trustxIntegration = accountInfo !== null;
    } catch (error) {
      health.services.trustxIntegration = false;
    }

    // Determine overall health status
    const allHealthy = Object.values(health.services).every(service => service);
    if (!allHealthy) {
      health.status = 'degraded';
    }

    res.status(allHealthy ? 200 : 503).json({
      success: true,
      health
    });

  } catch (error) {
    logger.error('External services health check error:', error);
    res.status(500).json({
      success: false,
      error: 'Health check failed',
      details: error.message
    });
  }
});

export default router;
