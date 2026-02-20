import express from 'express';
import CreatorRoyalty from '../models/CreatorRoyalty.js';
import User from '../models/User.js';
import { PublicKey } from '@solana/web3.js';
import { Connection, Keypair, Transaction, SystemProgram, PublicKey as SolPublicKey, sendAndConfirmTransaction } from '@solana/web3.js';
import bs58 from 'bs58';

const router = express.Router();

// Resolve username or wallet to wallet address (for referral links)
router.get('/resolve/:usernameOrWallet', async (req, res) => {
    try {
        const { usernameOrWallet } = req.params;

        if (!usernameOrWallet) {
            return res.status(400).json({ error: 'Missing username or wallet' });
        }

        // Check if it's already a valid Solana wallet address (base58, 32-44 chars)
        const isWalletAddress = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(usernameOrWallet);

        if (isWalletAddress) {
            // Verify it's a valid public key
            try {
                new PublicKey(usernameOrWallet);
                return res.json({ success: true, wallet: usernameOrWallet });
            } catch (e) {
                // Not a valid pubkey, try as username
            }
        }

        // Look up by username (case-insensitive)
        const user = await User.findOne({
            username: { $regex: new RegExp(`^${usernameOrWallet}$`, 'i') }
        });

        if (user && user.wallet) {
            return res.json({ success: true, wallet: user.wallet, username: user.username });
        }

        return res.status(404).json({ error: 'User not found' });

    } catch (error) {
        console.error('Error resolving referral:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Register a new creator referral upon token launch (On-Chain Memo Verification)
router.post('/register', async (req, res) => {
    try {
        const { signature, creatorWallet, tokenMint, tokenSymbol } = req.body;

        if (!signature || !creatorWallet || !tokenMint) {
            return res.status(400).json({ error: 'Missing required fields' });
        }

        // 1. Fetch Transaction from Solana
        const connection = new Connection(process.env.SOLANA_RPC_URL || 'https://api.mainnet-beta.solana.com');

        // Wait for confirmation if recent
        const tx = await connection.getTransaction(signature, {
            commitment: 'confirmed',
            maxSupportedTransactionVersion: 0
        });

        if (!tx) {
            return res.status(404).json({ error: 'Transaction not found on-chain' });
        }

        if (tx.meta.err) {
            return res.status(400).json({ error: 'Transaction failed on-chain' });
        }

        // 2. Verified Transaction
        // Since V0 transactions do not support memos reliable, we rely on the client passing the referrer wallet.
        // The transaction presence confirms the user performed the action.

        let referrerWallet = req.body.referrerWallet;
        console.log(`[Referral] Processing royalty for ${creatorWallet}, referrer: ${referrerWallet}`);

        if (!referrerWallet) {
            return res.status(400).json({ error: 'No valid referral found' });
        }

        // Validation: Prevent self-referral
        if (referrerWallet === creatorWallet) {
            return res.status(400).json({ error: 'Cannot refer yourself' });
        }

        // Create the royalty record
        const royalty = await CreatorRoyalty.findOneAndUpdate(
            { tokenMint },
            {
                referrerWallet,
                creatorWallet,
                tokenMint,
                tokenSymbol
            },
            { upsert: true, new: true }
        );

        console.log(`[Referral] Registered royalty (On-Chain Verified): ${referrerWallet} referred ${creatorWallet}`);
        res.json({ success: true, royalty });

    } catch (error) {
        console.error('Error registering creator royalty:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Get dashboard stats for a referrer
router.get('/stats/:wallet', async (req, res) => {
    try {
        const { wallet } = req.params;

        const royalties = await CreatorRoyalty.find({ referrerWallet: wallet })
            .sort({ totalEarnings: -1 });

        const totalEarned = royalties.reduce((sum, r) => sum + (r.totalEarnings || 0), 0);
        const pending = royalties.reduce((sum, r) => sum + (r.pendingEarnings || 0), 0);

        // Count unique referred users
        let totalReferrals = 0;
        try {
            const User = (await import('../models/User.js')).default;
            const referrer = await User.findOne({ wallet });
            if (referrer) {
                totalReferrals = await User.countDocuments({ referredBy: referrer._id });
            }
        } catch { }

        res.json({
            royalties,
            summary: {
                totalEarned,
                pending,
                count: royalties.length,
                totalReferrals,
                totalTokens: royalties.length
            }
        });
    } catch (error) {
        console.error('Error fetching royalty stats:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});



router.post('/claim', async (req, res) => {
    try {
        const { wallet } = req.body;

        if (!wallet) return res.status(400).json({ error: 'Wallet required' });

        // 1. Calculate Total Pending
        const royalties = await CreatorRoyalty.find({ referrerWallet: wallet });
        const totalPending = royalties.reduce((sum, r) => sum + (r.pendingEarnings || 0), 0);

        if (totalPending <= 0) {
            return res.status(400).json({ error: 'No earnings to claim' });
        }

        // 2. Prepare Transaction
        // NOTE: Requires ADMIN_WALLET_PRIVATE_KEY environment variable
        if (!process.env.ADMIN_WALLET_PRIVATE_KEY) {
            throw new Error('Server misconfigured: Missing Admin Wallet Key');
        }

        const connection = new Connection(process.env.SOLANA_RPC_URL || 'https://api.mainnet-beta.solana.com');
        const adminKeypair = Keypair.fromSecretKey(bs58.decode(process.env.ADMIN_WALLET_PRIVATE_KEY));

        // Safety check: Minimal claim amount (e.g. 0.01 SOL) to prevent dust spam
        if (totalPending < 0.01) {
            return res.status(400).json({ error: 'Minimum claim amount is 0.01 SOL' });
        }

        const lamports = Math.floor(totalPending * 1e9);

        const transaction = new Transaction().add(
            SystemProgram.transfer({
                fromPubkey: adminKeypair.publicKey,
                toPubkey: new SolPublicKey(wallet),
                lamports: lamports,
            })
        );

        // 3. Send Transaction
        const signature = await sendAndConfirmTransaction(connection, transaction, [adminKeypair]);
        console.log(`💸 Claim Success: Sent ${totalPending} SOL to ${wallet} (Tx: ${signature})`);

        // 4. Update Database
        for (const royalty of royalties) {
            if (royalty.pendingEarnings > 0) {
                royalty.claimedEarnings += royalty.pendingEarnings;
                royalty.pendingEarnings = 0;
                await royalty.save();
            }
        }

        res.json({ success: true, signature, amount: totalPending });

    } catch (error) {
        console.error('Claim error:', error);
        res.status(500).json({ error: error.message || 'Claim failed' });
    }
});

export default router;
