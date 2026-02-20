import mongoose from 'mongoose';
import dotenv from 'dotenv';
import eventDrivenTokenManager from '../services/websocket-service.js';
import Token from '../models/Token.js';
import logger from '../utils/logger.js';
import { getMongoConnectionOptions } from '../config/db.js';

dotenv.config();

// Simple stable hash for sharding
function hashString(value) {
  let hash = 5381;
  for (let i = 0; i < value.length; i++) {
    hash = ((hash << 5) + hash) + value.charCodeAt(i);
    hash = hash & 0xffffffff;
  }
  return Math.abs(hash);
}

async function connectDB() {
  if (!process.env.MONGODB_URI) {
    logger.warn('[WarmRefreshWorker] MONGODB_URI not set, exiting');
    process.exit(1);
  }
  const { uri, options } = getMongoConnectionOptions();
  await mongoose.connect(uri, options);
  logger.info('[WarmRefreshWorker] Connected to MongoDB');
}

async function selectShard(tokens, shardIndex, shardCount) {
  return tokens.filter(t => {
    const addr = t.address || t.contractAddress || '';
    if (!addr) return false;
    return (hashString(addr) % shardCount) === shardIndex;
  });
}

async function fetchCandidateTokens() {
  // Fetch minimal fields needed for classification
  const tokens = await Token.find({
    status: 'launched',
    graduated: false
  }).select('address contractAddress volume24h lastTrade updatedAt').lean();
  return tokens;
}

async function runWarmRefreshCycle() {
  const shardIndex = parseInt(process.env.SHARD_INDEX || '0', 10);
  const shardCount = parseInt(process.env.SHARD_COUNT || '1', 10);
  logger.info(`[WarmRefreshWorker] Starting cycle for shard ${shardIndex}/${shardCount}`);

  const all = await fetchCandidateTokens();

  // Classify and pick WARM tokens using manager's logic for consistency
  const warm = all.filter(t => eventDrivenTokenManager.classifyTokenActivity({
    volume24h: t.volume24h || 0,
    lastTrade: t.lastTrade || null
  }) === 'WARM');

  // Apply sharding
  const shard = await selectShard(warm, shardIndex, shardCount);
  const addresses = shard.map(t => t.address || t.contractAddress).filter(Boolean);

  logger.info(`[WarmRefreshWorker] WARM candidates: ${warm.length}, shard size: ${addresses.length}`);

  // Process in batches via getMultipleAccountsInfo
  const batchSize = 100;
  for (let i = 0; i < addresses.length; i += batchSize) {
    const batch = addresses.slice(i, i + batchSize);
    await eventDrivenTokenManager.refreshBatchWithMultipleAccounts(batch, 'WARM');
    if (i + batchSize < addresses.length) {
      await new Promise(r => setTimeout(r, 250));
    }
  }

  logger.info('[WarmRefreshWorker] Cycle completed');
}

async function main() {
  try {
    await connectDB();

    // Initialize manager connection (do NOT start its own intervals)
    // Constructor already sets up connection; no initialize() call here

    const intervalMs = parseInt(process.env.WORKER_INTERVAL_MS || `${3 * 60 * 1000}`, 10);

    // Initial run
    await runWarmRefreshCycle();

    const interval = setInterval(async () => {
      try {
        await runWarmRefreshCycle();
      } catch (err) {
        logger.warn('[WarmRefreshWorker] Cycle error:', err.message);
      }
    }, intervalMs);

    process.on('SIGTERM', async () => {
      logger.info('[WarmRefreshWorker] SIGTERM received, shutting down...');
      clearInterval(interval);
      try { await mongoose.connection.close(); } catch {}
      process.exit(0);
    });
  } catch (error) {
    logger.error('[WarmRefreshWorker] Fatal error:', error);
    process.exit(1);
  }
}

main();


