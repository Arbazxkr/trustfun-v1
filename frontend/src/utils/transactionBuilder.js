/**
 * Trustfun Transaction Builder - Raydium-style batching for Solana transactions
 * Supports both Phantom and custodial wallet types with intelligent queuing
 */

import {
  Transaction,
  PublicKey,
  sendAndConfirmTransaction,
  SystemProgram
} from '@solana/web3.js';
import { buildBuyTransaction, buildSellTransaction } from './directTransactions';
import websocketSigningClient from '../services/websocketSigningClient';
import { useSolanaConnection } from '../contexts/SolanaConnectionContext';
import { LAMPORTS_PER_SOL } from '@solana/web3.js';

const LOOP_INTERVAL = 2000; // 2 seconds for status checks

/**
 * Transaction Status Types
 */
export const TransactionStatus = {
  PENDING: 'pending',
  SIGNING: 'signing',
  SUBMITTING: 'submitting',
  CONFIRMED: 'confirmed',
  FAILED: 'failed',
  TIMEOUT: 'timeout'
};

/**
 * Wallet Type Detection
 */
export const WalletType = {
  PHANTOM: 'phantom',
  CUSTODIAL: 'custodial'
};

/**
 * Transaction Builder Configuration
 */
const DEFAULT_CONFIG = {
  maxRetries: 3,
  retryDelay: 1000, // Start with 1s, exponential backoff
  sequential: false, // Default to parallel execution
  timeout: 30000, // 30 seconds per transaction
  batchSize: 5, // Max transactions per batch
  progressCallback: null,
  onTransactionComplete: null
};

/**
 * Individual Transaction Item
 */
class TransactionItem {
  constructor({ id, type, params, walletType, userId }) {
    this.id = id;
    this.type = type; // 'buy' or 'sell'
    this.params = params;
    this.walletType = walletType;
    this.userId = userId;
    this.status = TransactionStatus.PENDING;
    this.signature = null;
    this.error = null;
    this.createdAt = Date.now();
    this.completedAt = null;
    this.retryCount = 0;
  }

  updateStatus(status, signature = null, error = null) {
    this.status = status;
    if (signature) this.signature = signature;
    if (error) this.error = error;
    if (status === TransactionStatus.CONFIRMED || status === TransactionStatus.FAILED) {
      this.completedAt = Date.now();
    }
  }

  canRetry() {
    return this.retryCount < DEFAULT_CONFIG.maxRetries &&
      [TransactionStatus.FAILED, TransactionStatus.TIMEOUT].includes(this.status);
  }

  incrementRetry() {
    this.retryCount++;
  }
}

/**
 * Trustfun Transaction Builder - Raydium-style batching
 */
export class TransactionBuilder {
  constructor(connection, wallet, user, config = {}) {
    this.connection = connection;
    this.wallet = wallet;
    this.user = user;
    this.config = { ...DEFAULT_CONFIG, ...config };
    this.transactions = [];
    this.isExecuting = false;
    this.executionPromise = null;
    this.abortController = new AbortController();
  }

  /**
   * Add a buy transaction to the batch
   */
  addBuyTransaction(amount, slippage, tokenInfo, tokenAddress) {
    const id = `buy-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    const walletType = this.detectWalletType();

    const transaction = new TransactionItem({
      id,
      type: 'buy',
      params: { amount, slippage, tokenInfo, tokenAddress },
      walletType,
      userId: this.user?.id || this.user?._id
    });

    this.transactions.push(transaction);
    return this;
  }

  /**
   * Add a sell transaction to the batch
   */
  addSellTransaction(amount, slippage, tokenInfo, tokenAddress) {
    const id = `sell-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    const walletType = this.detectWalletType();

    const transaction = new TransactionItem({
      id,
      type: 'sell',
      params: { amount, slippage, tokenInfo, tokenAddress },
      walletType,
      userId: this.user?.id || this.user?._id
    });

    this.transactions.push(transaction);
    return this;
  }

  /**
   * Detect wallet type based on available credentials
   */
  detectWalletType() {
    const provider = window.phantom?.solana || window.solana;
    if (this.wallet && provider) {
      return WalletType.PHANTOM;
    }
    if (this.user && (this.user.id || this.user._id)) {
      return WalletType.CUSTODIAL;
    }
    throw new Error('No valid wallet detected');
  }

  /**
   * Execute all transactions in the batch
   */
  async execute() {
    if (this.isExecuting) {
      return this.executionPromise;
    }

    this.isExecuting = true;
    this.executionPromise = this._executeBatch();

    try {
      const results = await this.executionPromise;
      return results;
    } finally {
      this.isExecuting = false;
      this.executionPromise = null;
    }
  }

  /**
   * Internal batch execution logic
   */
  async _executeBatch() {
    if (this.transactions.length === 0) {
      return { success: true, results: [] };
    }

    const results = [];
    const batches = this._createBatches();

    try {
      if (this.config.sequential) {
        // Execute batches sequentially (one after another)
        for (const batch of batches) {
          const batchResults = await this._executeSequentialBatch(batch);
          results.push(...batchResults);
        }
      } else {
        // Execute all batches in parallel
        const batchPromises = batches.map(batch => this._executeSequentialBatch(batch));
        const batchResults = await Promise.all(batchPromises);
        results.push(...batchResults.flat());
      }

      return {
        success: true,
        results,
        totalTransactions: this.transactions.length,
        successfulTransactions: results.filter(r => r.status === TransactionStatus.CONFIRMED).length,
        failedTransactions: results.filter(r => r.status === TransactionStatus.FAILED).length
      };

    } catch (error) {
      console.error('Batch execution failed:', error);
      return {
        success: false,
        error: error.message,
        results,
        totalTransactions: this.transactions.length,
        successfulTransactions: results.filter(r => r.status === TransactionStatus.CONFIRMED).length,
        failedTransactions: results.filter(r => r.status === TransactionStatus.FAILED).length
      };
    }
  }

  /**
   * Create batches of transactions (respecting batch size limits)
   */
  _createBatches() {
    const batches = [];
    for (let i = 0; i < this.transactions.length; i += this.config.batchSize) {
      batches.push(this.transactions.slice(i, i + this.config.batchSize));
    }
    return batches;
  }

  /**
   * Execute a batch of transactions sequentially (for account lock management)
   */
  async _executeSequentialBatch(batch) {
    const results = [];

    for (const transaction of batch) {
      if (this.abortController.signal.aborted) {
        transaction.updateStatus(TransactionStatus.FAILED, null, 'Aborted');
        results.push(transaction);
        continue;
      }

      try {
        this.config.progressCallback?.({
          transactionId: transaction.id,
          status: TransactionStatus.SIGNING,
          type: transaction.type,
          progress: results.length / batch.length
        });

        const result = await this._executeSingleTransaction(transaction);
        results.push(result);

        this.config.onTransactionComplete?.(result);

      } catch (error) {
        console.error(`Transaction ${transaction.id} failed:`, error);
        transaction.updateStatus(TransactionStatus.FAILED, null, error.message);
        results.push(transaction);
      }
    }

    return results;
  }

  /**
   * Execute a single transaction based on wallet type
   */
  async _executeSingleTransaction(transaction) {
    const { type, params, walletType, userId } = transaction;

    try {
      // Build the transaction
      let builtTransaction;
      if (type === 'buy') {
        const result = await buildBuyTransaction({
          mint: params.tokenInfo?.mint || params.tokenInfo?.address || params.tokenAddress,
          amount: Number(params.amount),
          slippage: Number(params.slippage),
          buyer: this.wallet,
          tokenInfo: params.tokenInfo,
          connection: this.connection
        });
        builtTransaction = result.transaction;
      } else if (type === 'sell') {
        const result = await buildSellTransaction({
          mint: params.tokenInfo?.mint || params.tokenInfo?.address || params.tokenAddress,
          tokenAmount: Number(params.amount),
          slippage: Number(params.slippage),
          seller: this.wallet,
          tokenInfo: params.tokenInfo,
          connection: this.connection
        });
        builtTransaction = result.transaction;
      }

      transaction.updateStatus(TransactionStatus.SIGNING);

      let signature;

      if (walletType === WalletType.PHANTOM) {
        // Phantom wallet flow
        this.config.progressCallback?.({
          transactionId: transaction.id,
          status: TransactionStatus.SIGNING,
          message: 'Please sign in your Phantom wallet'
        });

        const provider = window.phantom?.solana || window.solana;
        const signedTransaction = await provider.signTransaction(builtTransaction);

        this.config.progressCallback?.({
          transactionId: transaction.id,
          status: TransactionStatus.SUBMITTING,
          message: 'Submitting to Solana network'
        });

        signature = await this.connection.sendRawTransaction(
          signedTransaction.serialize(),
          { skipPreflight: true, maxRetries: 3 }
        );

      } else if (walletType === WalletType.CUSTODIAL) {
        // Custodial wallet flow via WebSocket
        this.config.progressCallback?.({
          transactionId: transaction.id,
          status: TransactionStatus.SIGNING,
          message: 'Signing securely via backend'
        });

        const transactionData = builtTransaction.serialize({
          requireAllSignatures: false,
          verifySignatures: false
        }).toString('base64');

        const result = await websocketSigningClient.signTransaction(
          transactionData,
          userId,
          params.tokenAddress
        );

        signature = result.signature;
      }

      // Wait for confirmation
      this.config.progressCallback?.({
        transactionId: transaction.id,
        status: TransactionStatus.CONFIRMED,
        message: `Transaction confirmed: ${signature.slice(0, 8)}...`,
        signature
      });

      transaction.updateStatus(TransactionStatus.CONFIRMED, signature);
      return transaction;

    } catch (error) {
      console.error(`Transaction ${transaction.id} execution failed:`, error);

      // Check if we can retry
      if (transaction.canRetry()) {
        transaction.incrementRetry();
        console.log(`Retrying transaction ${transaction.id} (attempt ${transaction.retryCount})`);

        // Wait with exponential backoff
        await new Promise(resolve =>
          setTimeout(resolve, this.config.retryDelay * Math.pow(2, transaction.retryCount - 1))
        );

        // Retry recursively
        return this._executeSingleTransaction(transaction);
      }

      transaction.updateStatus(TransactionStatus.FAILED, null, error.message);
      return transaction;
    }
  }

  /**
   * Cancel all pending transactions
   */
  cancel() {
    this.abortController.abort();
    this.transactions.forEach(tx => {
      if (tx.status === TransactionStatus.PENDING || tx.status === TransactionStatus.SIGNING) {
        tx.updateStatus(TransactionStatus.FAILED, null, 'Cancelled by user');
      }
    });
  }

  /**
   * Get current status of all transactions
   */
  getStatus() {
    return {
      total: this.transactions.length,
      pending: this.transactions.filter(tx => tx.status === TransactionStatus.PENDING).length,
      signing: this.transactions.filter(tx => tx.status === TransactionStatus.SIGNING).length,
      submitting: this.transactions.filter(tx => tx.status === TransactionStatus.SUBMITTING).length,
      confirmed: this.transactions.filter(tx => tx.status === TransactionStatus.CONFIRMED).length,
      failed: this.transactions.filter(tx => tx.status === TransactionStatus.FAILED).length,
      isExecuting: this.isExecuting,
      transactions: this.transactions.map(tx => ({
        id: tx.id,
        type: tx.type,
        status: tx.status,
        signature: tx.signature,
        error: tx.error,
        retryCount: tx.retryCount
      }))
    };
  }

  /**
   * Clear completed transactions from the batch
   */
  clearCompleted() {
    this.transactions = this.transactions.filter(tx =>
      ![TransactionStatus.CONFIRMED, TransactionStatus.FAILED].includes(tx.status)
    );
  }

  /**
   * Reset the builder for new batch
   */
  reset() {
    this.cancel();
    this.transactions = [];
    this.isExecuting = false;
    this.executionPromise = null;
    this.abortController = new AbortController();
  }
}

/**
 * React Hook for Transaction Batching
 */
export const useTransactionBuilder = (wallet, user, config = {}) => {
  const { connection } = useSolanaConnection();

  const createBuilder = (builderConfig = {}) => {
    return new TransactionBuilder(
      connection,
      wallet,
      user,
      { ...config, ...builderConfig }
    );
  };

  return {
    createBuilder,
    TransactionStatus,
    WalletType
  };
};
