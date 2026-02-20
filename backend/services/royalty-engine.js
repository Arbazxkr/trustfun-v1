import CreatorRoyalty from '../models/CreatorRoyalty.js';
import axios from 'axios';
import cron from 'node-cron';

const PLATFORM_FEE_PERCENT = 0.01; // 1%
const ROYALTY_SHARE = 0.10; // 10%

class RoyaltyEngine {
    constructor() {
        this.isRunning = false;
    }

    init() {
        console.log('👑 Royalty Engine V2 (High-Frequency) Initialized');

        // Run every 5 minutes for near real-time updates
        cron.schedule('*/5 * * * *', () => {
            this.processRoyalties();
        });

        // Initial Run on startup
        // this.processRoyalties();
    }

    async processRoyalties() {
        if (this.isRunning) return;
        this.isRunning = true;
        const startTime = Date.now();
        console.log('🔄 Processing 5-min Royalty Check...');

        try {
            const royalties = await CreatorRoyalty.find();

            for (const royalty of royalties) {
                await this.updateTokenRoyalty(royalty);
            }

            const duration = ((Date.now() - startTime) / 1000).toFixed(2);
            console.log(`✅ Royalty Check Complete (${duration}s)`);

        } catch (error) {
            console.error('❌ Error processing royalties:', error);
        } finally {
            this.isRunning = false;
        }
    }

    async updateTokenRoyalty(royalty) {
        try {
            const { tokenMint, lastCheckedVolume } = royalty;

            // Fetch current "24h Volume Snapshot" from Raydium
            const response = await axios.get(`https://api-v3.raydium.io/pools/info/mint?mint1=${tokenMint}`)
                .catch(err => null);

            if (!response?.data?.data) return;

            const poolData = response.data.data;
            const currentVolumeSnapshot = parseFloat(poolData.day?.volume || 0);

            let diffVolume = 0;

            if (currentVolumeSnapshot >= lastCheckedVolume) {
                // Normal case: Volume increased during the day
                diffVolume = currentVolumeSnapshot - lastCheckedVolume;
            } else {
                // Reset case: Raydium reset the 24h counter (New Day)
                // Assume the entire current snapshot is new volume since reset
                // (We lose the volume between last check and reset moment, acceptable margin of error < 5 mins)
                diffVolume = currentVolumeSnapshot;
            }

            if (diffVolume > 0) {
                const newEarnings = diffVolume * PLATFORM_FEE_PERCENT * ROYALTY_SHARE;

                // Atomic Update
                royalty.lastCheckedVolume = currentVolumeSnapshot;
                royalty.totalEarnings += newEarnings;
                royalty.pendingEarnings += newEarnings;
                royalty.lastCheckedAt = new Date();

                await royalty.save();
                console.log(`💰 +${newEarnings.toFixed(4)} SOL for ${royalty.tokenSymbol} (Vol: +${diffVolume.toFixed(2)})`);
            } else {
                // Just update timestamp if no volume
                royalty.lastCheckedAt = new Date();
                await royalty.save();
            }

        } catch (err) {
            console.error(`Failed to update royalty for ${royalty.tokenSymbol}:`, err.message);
        }
    }
}

export default new RoyaltyEngine;
