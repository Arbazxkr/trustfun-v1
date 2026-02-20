import express from 'express';
import { Keypair, VersionedTransaction, PublicKey } from '@solana/web3.js';
import { v4 as uuidv4 } from 'uuid';
import bs58 from 'bs58';
import { generateVanityMint } from '../services/blockchain/solanaUtils.js';

const router = express.Router();

// ===== IN-MEMORY MINT STORAGE =====
// Temporary storage for mint keypairs (cleared after use)
const mintKeypairs = new Map();

// Auto-cleanup: Remove expired mints after 5 minutes
setInterval(() => {
    const now = Date.now();
    const EXPIRATION_TIME = 5 * 60 * 1000; // 5 minutes

    for (const [id, data] of mintKeypairs) {
        if (now - data.createdAt > EXPIRATION_TIME) {
            mintKeypairs.delete(id);
            console.log(`🧹 Cleaned up expired mint: ${id}`);
        }
    }
}, 60000); // Check every minute

// ===== ENDPOINT 1: GENERATE MINT =====
/**
 * Generate a new mint keypair for Raydium token creation
 * Returns mint public key and unique ID for later signing
 */
router.post('/generate-mint', async (req, res) => {
    try {
        console.log('🎫 Generating vanity mint for Raydium (ending with FUN or fun)...');

        // Generate vanity mint ending with "FUN" or "fun"
        let mintKeypair;
        let vanityInfo = { exact: false, attempts: 0, pattern: 'none' };

        try {
            // Try to generate vanity address for 10 seconds
            const vanityResult = await generateVanityMint('', 'end', 10000);
            mintKeypair = vanityResult.mintKeypair;
            vanityInfo = {
                exact: vanityResult.exact,
                attempts: vanityResult.attempts,
                pattern: vanityResult.usedVanity || 'FUN/fun',
                closest: vanityResult.closest
            };
            console.log(`✨ Vanity mint generated! Pattern: ${vanityInfo.pattern}, Exact: ${vanityInfo.exact}`);
        } catch (vanityError) {
            // Fallback to random keypair if vanity generation fails
            console.warn('⚠️ Vanity generation failed, using random keypair:', vanityError.message);
            mintKeypair = Keypair.generate();
            vanityInfo.pattern = 'random_fallback';
        }

        const mintId = uuidv4();

        // Store temporarily in memory
        mintKeypairs.set(mintId, {
            keypair: mintKeypair,
            createdAt: Date.now(),
            used: false,
            vanityInfo
        });

        const mintAddress = mintKeypair.publicKey.toBase58();
        console.log(`✅ Generated mint: ${mintAddress}`);
        console.log(`📝 Mint ID: ${mintId}`);
        console.log(`🎨 Vanity: ${vanityInfo.pattern} ${vanityInfo.exact ? '(exact match!)' : '(best effort)'}`);
        console.log(`💾 Stored mints in memory: ${mintKeypairs.size}`);

        res.json({
            success: true,
            mintId,
            mintPublicKey: mintAddress,
            vanity: vanityInfo,
            expiresIn: 300, // 5 minutes in seconds
            message: `Mint keypair generated successfully ${vanityInfo.exact ? '(vanity address!)' : ''}`
        });

    } catch (error) {
        console.error('❌ Error generating mint:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to generate mint keypair',
            details: error.message
        });
    }
});

// ===== ENDPOINT 2: SIGN RAYDIUM TRANSACTION =====
/**
 * Add mint signature to wallet-signed transaction
 * This implements Phantom's required signing order:
 * 1. Wallet signs first (done by frontend)
 * 2. Backend adds mint signature (this endpoint)
 */
router.post('/sign-transaction', async (req, res) => {
    try {
        const { tx, mintId } = req.body;

        // Validate input
        if (!tx || !mintId) {
            return res.status(400).json({
                success: false,
                error: 'Missing required fields: tx and mintId'
            });
        }

        console.log(`🔐 Signing transaction for mint ID: ${mintId}`);

        // Retrieve mint keypair from memory
        const mintData = mintKeypairs.get(mintId);

        if (!mintData) {
            console.error(`❌ Mint ID not found: ${mintId}`);
            return res.status(404).json({
                success: false,
                error: 'Mint keypair not found or expired',
                details: 'Mint ID may have expired (5 minute limit) or was already used'
            });
        }

        // Check if already used
        if (mintData.used) {
            console.error(`❌ Mint ID already used: ${mintId}`);
            mintKeypairs.delete(mintId); // Clean up
            return res.status(400).json({
                success: false,
                error: 'Mint keypair already used',
                details: 'Each mint can only be used once for security'
            });
        }

        // Deserialize the wallet-signed transaction
        let transaction;
        try {
            const txBuffer = Buffer.from(tx, 'base64');
            transaction = VersionedTransaction.deserialize(txBuffer);
            console.log('✅ Transaction deserialized successfully');
        } catch (deserializeError) {
            console.error('❌ Failed to deserialize transaction:', deserializeError);
            return res.status(400).json({
                success: false,
                error: 'Invalid transaction format',
                details: 'Transaction must be base64 encoded VersionedTransaction'
            });
        }

        // Add mint signature (partialSign)
        // This is the KEY: wallet signed FIRST, now we add mint signature SECOND
        try {
            transaction.sign([mintData.keypair]);
            console.log('✅ Mint signature added successfully');
            console.log(`🔑 Mint public key: ${mintData.keypair.publicKey.toBase58()}`);
        } catch (signError) {
            console.error('❌ Failed to sign transaction:', signError);
            return res.status(500).json({
                success: false,
                error: 'Failed to add mint signature',
                details: signError.message
            });
        }

        // Mark as used and clean up immediately
        mintData.used = true;
        mintKeypairs.delete(mintId);
        console.log(`🧹 Cleaned up mint ID: ${mintId}`);
        console.log(`💾 Remaining mints in memory: ${mintKeypairs.size}`);

        // Serialize and return fully signed transaction
        const fullySignedTx = Buffer.from(transaction.serialize()).toString('base64');

        res.json({
            success: true,
            tx: fullySignedTx,
            message: 'Transaction signed successfully',
            signingOrder: [
                '1. Wallet signed (frontend)',
                '2. Mint signed (backend)',
                '3. Ready to broadcast'
            ]
        });

    } catch (error) {
        console.error('❌ Error signing transaction:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to sign transaction',
            details: error.message
        });
    }
});

// ===== UTILITY ENDPOINT: GET STATUS =====
/**
 * Check status of mint keypair (for debugging)
 */
router.get('/mint-status/:mintId', (req, res) => {
    const { mintId } = req.params;
    const mintData = mintKeypairs.get(mintId);

    if (!mintData) {
        return res.json({
            success: true,
            exists: false,
            message: 'Mint not found or expired'
        });
    }

    const age = Date.now() - mintData.createdAt;
    const expiresIn = Math.max(0, (5 * 60 * 1000) - age);

    res.json({
        success: true,
        exists: true,
        used: mintData.used,
        mintPublicKey: mintData.keypair.publicKey.toBase58(),
        ageSeconds: Math.floor(age / 1000),
        expiresInSeconds: Math.floor(expiresIn / 1000)
    });
});

// ===== UTILITY ENDPOINT: CLEANUP =====
/**
 * Manually trigger cleanup (for admin/testing)
 */
router.post('/cleanup', (req, res) => {
    const before = mintKeypairs.size;
    const now = Date.now();
    const EXPIRATION_TIME = 5 * 60 * 1000;

    for (const [id, data] of mintKeypairs) {
        if (now - data.createdAt > EXPIRATION_TIME || data.used) {
            mintKeypairs.delete(id);
        }
    }

    const after = mintKeypairs.size;
    const cleaned = before - after;

    res.json({
        success: true,
        cleaned,
        before,
        after,
        message: `Cleaned up ${cleaned} mint keypair(s)`
    });
});

// ===== STATS ENDPOINT =====
/**
 * Get statistics about mint storage (for monitoring)
 */
router.get('/stats', (req, res) => {
    const stats = {
        totalMints: mintKeypairs.size,
        usedMints: 0,
        activeMints: 0
    };

    for (const [id, data] of mintKeypairs) {
        if (data.used) {
            stats.usedMints++;
        } else {
            stats.activeMints++;
        }
    }

    res.json({
        success: true,
        stats,
        cleanupInterval: '60 seconds',
        expirationTime: '5 minutes'
    });
});

export default router;
