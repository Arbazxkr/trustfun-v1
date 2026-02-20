/**
 * Transaction Queue Manager for Trustfun
 * Manages multiple transaction batches with priority, concurrency control, and resource management
 */

import React from 'react';
import { TransactionBuilder, TransactionStatus, WalletType } from './transactionBuilder';
import { useSolanaConnection } from '../contexts/SolanaConnectionContext';

const MAX_CONCURRENT_BATCHES = 2; // Max parallel batches per wallet type
const QUEUE_CHECK_INTERVAL = 1000; // Check queue every 1 second
const BATCH_TIMEOUT = 5 * 60 * 1000; // 5 minutes per batch

/**
 * Queue Item Priority Levels
 */
export const Priority = {
  HIGH: 3,    // Emergency transactions (immediate)
  NORMAL: 2,  // User-initiated transactions
  LOW: 1,     // Background operations
  IDLE: 0     // Maintenance tasks
};

/**
 * Queue Item Status
 */
export const QueueStatus = {
  QUEUED: 'queued',
  PROCESSING: 'processing',
  COMPLETED: 'completed',
  FAILED: 'failed',
  CANCELLED: 'cancelled'
};

/**
 * Queue Item representing a transaction batch
 */
class QueueItem {
  constructor({ id, builder, priority = Priority.NORMAL, walletType, onProgress, onComplete, onError, timeout = BATCH_TIMEOUT }) {
    this.id = id;
    this.builder = builder;
    this.priority = priority;
    this.walletType = walletType;
    this.status = QueueStatus.QUEUED;
    this.onProgress = onProgress;
    this.onComplete = onComplete;
    this.onError = onError;
    this.createdAt = Date.now();
    this.startedAt = null;
    this.completedAt = null;
    this.timeout = timeout;
    this.timeoutId = null;
    this.result = null;
    this.error = null;
  }

  start() {
    this.status = QueueStatus.PROCESSING;
    this.startedAt = Date.now();

    // Set timeout
    this.timeoutId = setTimeout(() => {
      this.fail(new Error('Transaction batch timeout'));
    }, this.timeout);
  }

  complete(result) {
    this.clearTimeout();
    this.status = QueueStatus.COMPLETED;
    this.completedAt = Date.now();
    this.result = result;
    this.onComplete?.(result);
  }

  fail(error) {
    this.clearTimeout();
    this.status = QueueStatus.FAILED;
    this.completedAt = Date.now();
    this.error = error;
    this.onError?.(error);
  }

  cancel() {
    this.clearTimeout();
    this.status = QueueStatus.CANCELLED;
    this.completedAt = Date.now();
    this.builder?.cancel();
  }

  clearTimeout() {
    if (this.timeoutId) {
      clearTimeout(this.timeoutId);
      this.timeoutId = null;
    }
  }

  getDuration() {
    if (!this.startedAt) return 0;
    const endTime = this.completedAt || Date.now();
    return endTime - this.startedAt;
  }
}

/**
 * Transaction Queue Manager
 */
export class TransactionQueue {
  constructor() {
    this.queue = [];
    this.processing = new Map(); // walletType -> Set of processing items
    this.isRunning = false;
    this.checkInterval = null;
    this.stats = {
      totalProcessed: 0,
      totalFailed: 0,
      totalCancelled: 0,
      averageProcessingTime: 0
    };

    this.start();
  }

  /**
   * Add a transaction batch to the queue
   */
  add(builder, options = {}) {
    const {
      priority = Priority.NORMAL,
      onProgress,
      onComplete,
      onError,
      timeout,
      walletType
    } = options;

    const id = `batch-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    const detectedWalletType = walletType || this.detectWalletType(builder);

    const queueItem = new QueueItem({
      id,
      builder,
      priority,
      walletType: detectedWalletType,
      onProgress,
      onComplete,
      onError,
      timeout
    });

    // Set up progress callback
    builder.config.progressCallback = (progress) => {
      onProgress?.(progress);
    };

    // Add to queue with priority sorting
    this.queue.push(queueItem);
    this.sortQueue();

    console.log(`📋 Added batch ${id} to queue (priority: ${priority}, wallet: ${detectedWalletType})`);

    return id;
  }

  /**
   * Add multiple transactions as a batch
   */
  addBatch(transactions, options = {}) {
    const builder = new TransactionBuilder(
      transactions[0]?.connection,
      transactions[0]?.wallet,
      transactions[0]?.user,
      options.builderConfig || {}
    );

    // Add all transactions to builder
    transactions.forEach(tx => {
      if (tx.type === 'buy') {
        builder.addBuyTransaction(tx.amount, tx.slippage, tx.tokenInfo, tx.tokenAddress);
      } else if (tx.type === 'sell') {
        builder.addSellTransaction(tx.amount, tx.slippage, tx.tokenInfo, tx.tokenAddress);
      }
    });

    return this.add(builder, options);
  }

  /**
   * Detect wallet type from builder
   */
  detectWalletType(builder) {
    try {
      return builder.detectWalletType();
    } catch (error) {
      return WalletType.CUSTODIAL; // Default fallback
    }
  }

  /**
   * Sort queue by priority (higher priority first)
   */
  sortQueue() {
    this.queue.sort((a, b) => {
      // Higher priority first
      if (a.priority !== b.priority) {
        return b.priority - a.priority;
      }
      // Earlier creation time first (FIFO within same priority)
      return a.createdAt - b.createdAt;
    });
  }

  /**
   * Start the queue processor
   */
  start() {
    if (this.isRunning) return;

    this.isRunning = true;
    this.checkInterval = setInterval(() => {
      this.processQueue();
    }, QUEUE_CHECK_INTERVAL);

    console.log('🚀 Transaction queue started');
  }

  /**
   * Stop the queue processor
   */
  stop() {
    this.isRunning = false;
    if (this.checkInterval) {
      clearInterval(this.checkInterval);
      this.checkInterval = null;
    }

    // Cancel all processing items
    this.processing.forEach(items => {
      items.forEach(item => item.cancel());
    });
    this.processing.clear();

    console.log('🛑 Transaction queue stopped');
  }

  /**
   * Process the queue (called periodically)
   */
  async processQueue() {
    if (!this.isRunning) return;

    // Process each wallet type separately to respect concurrency limits
    const walletTypes = [WalletType.PHANTOM, WalletType.CUSTODIAL];

    for (const walletType of walletTypes) {
      await this.processWalletType(walletType);
    }
  }

  /**
   * Process items for a specific wallet type
   */
  async processWalletType(walletType) {
    const processingCount = this.processing.get(walletType)?.size || 0;

    if (processingCount >= MAX_CONCURRENT_BATCHES) {
      return; // Max concurrency reached
    }

    // Find next item for this wallet type
    const nextItem = this.queue.find(item =>
      item.status === QueueStatus.QUEUED &&
      item.walletType === walletType
    );

    if (!nextItem) return;

    // Move to processing
    this.queue = this.queue.filter(item => item !== nextItem);
    nextItem.start();

    if (!this.processing.has(walletType)) {
      this.processing.set(walletType, new Set());
    }
    this.processing.get(walletType).add(nextItem);

    console.log(`⚡ Processing batch ${nextItem.id} for ${walletType}`);

    try {
      const result = await nextItem.builder.execute();
      nextItem.complete(result);

      // Update stats
      this.stats.totalProcessed++;
      if (nextItem.getDuration() > 0) {
        this.stats.averageProcessingTime =
          (this.stats.averageProcessingTime * (this.stats.totalProcessed - 1) + nextItem.getDuration()) /
          this.stats.totalProcessed;
      }

      console.log(`✅ Batch ${nextItem.id} completed in ${nextItem.getDuration()}ms`);

    } catch (error) {
      console.error(`❌ Batch ${nextItem.id} failed:`, error);
      nextItem.fail(error);
      this.stats.totalFailed++;
    } finally {
      // Remove from processing
      this.processing.get(walletType).delete(nextItem);
    }
  }

  /**
   * Cancel a specific batch
   */
  cancel(batchId) {
    // Check in queue
    const queueItem = this.queue.find(item => item.id === batchId);
    if (queueItem) {
      queueItem.cancel();
      this.queue = this.queue.filter(item => item !== queueItem);
      this.stats.totalCancelled++;
      return true;
    }

    // Check in processing
    for (const [walletType, items] of this.processing) {
      const processingItem = Array.from(items).find(item => item.id === batchId);
      if (processingItem) {
        processingItem.cancel();
        items.delete(processingItem);
        this.stats.totalCancelled++;
        return true;
      }
    }

    return false;
  }

  /**
   * Get queue status
   */
  getStatus() {
    const queued = this.queue.length;
    const processing = Array.from(this.processing.values()).reduce((sum, set) => sum + set.size, 0);

    return {
      isRunning: this.isRunning,
      queued,
      processing,
      total: queued + processing,
      byWalletType: {
        [WalletType.PHANTOM]: {
          queued: this.queue.filter(item => item.walletType === WalletType.PHANTOM).length,
          processing: this.processing.get(WalletType.PHANTOM)?.size || 0
        },
        [WalletType.CUSTODIAL]: {
          queued: this.queue.filter(item => item.walletType === WalletType.CUSTODIAL).length,
          processing: this.processing.get(WalletType.CUSTODIAL)?.size || 0
        }
      },
      stats: this.stats
    };
  }

  /**
   * Get details of a specific batch
   */
  getBatchDetails(batchId) {
    // Check in queue
    const queueItem = this.queue.find(item => item.id === batchId);
    if (queueItem) {
      return {
        id: queueItem.id,
        status: queueItem.status,
        priority: queueItem.priority,
        walletType: queueItem.walletType,
        createdAt: queueItem.createdAt,
        transactions: queueItem.builder.getStatus()
      };
    }

    // Check in processing
    for (const [walletType, items] of this.processing) {
      const processingItem = Array.from(items).find(item => item.id === batchId);
      if (processingItem) {
        return {
          id: processingItem.id,
          status: processingItem.status,
          priority: processingItem.priority,
          walletType: processingItem.walletType,
          createdAt: processingItem.createdAt,
          startedAt: processingItem.startedAt,
          transactions: processingItem.builder.getStatus()
        };
      }
    }

    return null;
  }

  /**
   * Clear completed batches from memory
   */
  clearCompleted() {
    this.queue = this.queue.filter(item =>
      ![QueueStatus.COMPLETED, QueueStatus.FAILED, QueueStatus.CANCELLED].includes(item.status)
    );
  }

  /**
   * Emergency stop - cancel all batches
   */
  emergencyStop() {
    console.warn('🚨 Emergency stop triggered - cancelling all batches');

    // Cancel queued items
    this.queue.forEach(item => {
      item.cancel();
      this.stats.totalCancelled++;
    });
    this.queue = [];

    // Cancel processing items
    this.processing.forEach(items => {
      items.forEach(item => {
        item.cancel();
        this.stats.totalCancelled++;
      });
    });
    this.processing.clear();
  }
}

/**
 * React Hook for Transaction Queue
 */
export const useTransactionQueue = () => {
  const { connection } = useSolanaConnection();

  // Create singleton queue instance
  const [queue] = React.useState(() => new TransactionQueue());

  React.useEffect(() => {
    return () => {
      // Cleanup on unmount
      queue.stop();
    };
  }, [queue]);

  const addToQueue = (builder, options = {}) => {
    return queue.add(builder, options);
  };

  const addBatchToQueue = (transactions, options = {}) => {
    return queue.addBatch(transactions, options);
  };

  const cancelBatch = (batchId) => {
    return queue.cancel(batchId);
  };

  const getQueueStatus = () => {
    return queue.getStatus();
  };

  const getBatchDetails = (batchId) => {
    return queue.getBatchDetails(batchId);
  };

  const emergencyStop = () => {
    queue.emergencyStop();
  };

  return {
    addToQueue,
    addBatchToQueue,
    cancelBatch,
    getQueueStatus,
    getBatchDetails,
    emergencyStop,
    Priority,
    QueueStatus,
    TransactionStatus,
    WalletType
  };
};
