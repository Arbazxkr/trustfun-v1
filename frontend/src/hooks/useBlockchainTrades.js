/**
 * Blockchain-based trades hook - fetches trades directly from Solana blockchain
 * Primary: Parse transactions from program accounts
 * Fallback: None (blockchain is the source of truth)
 * Individual Trade Pages: Use this instead of NATS/API for direct blockchain data
 */

import { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { useParams } from 'next/navigation';
import { Connection, PublicKey, LAMPORTS_PER_SOL } from '@solana/web3.js';
import { formatLargeNumber } from '../utils/formatters';
import { useSolPrice } from '../contexts/solPriceContext';

// Helius RPC endpoint for chart, trades, and holders
const HELIUS_RPC_URL = 'https://mainnet.helius-rpc.com/?api-key=27c7be83-a1d6-4853-aea0-84780643f593';

// Helper function to format time ago
function getTimeAgo(timestamp) {
  if (!timestamp) return 'now';

  const now = Date.now();
  const tradeTime = new Date(timestamp).getTime();

  // Check if timestamp is valid
  if (isNaN(tradeTime)) return 'now';

  const diff = now - tradeTime;
  const seconds = Math.floor(diff / 1000);
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);
  const days = Math.floor(hours / 24);

  if (days > 0) return `${days}d`;
  if (hours > 0) return `${hours}h`;
  if (minutes > 0) return `${minutes}m`;
  if (seconds > 0) return `${seconds}s`;
  return 'now';
}

// Helper function for number formatting (1k, 100k, 1m)
function formatNumber(num) {
  if (!num || num === 0) return '0';
  return formatLargeNumber(num, { showCurrency: false, decimals: 1 });
}

// Parse transaction logs to extract trade data
function parseTransactionForTrades(transaction, programId, tokenAddress) {
  try {
    const { meta, transaction: tx, slot } = transaction;
    if (!meta || !meta.logMessages) return null;

    // Only process successful transactions
    if (meta.err !== null) {
      return null;
    }

    const logs = meta.logMessages;
    const signature = tx.signatures[0];

    // Extract account keys
    const accountKeys = tx.message.accountKeys.map(key => key.toString());

    // CRITICAL: Verify this transaction involves the specific token mint address
    // Trustfun transactions include the token mint address in the account keys
    if (!tokenAddress || !accountKeys.includes(tokenAddress)) {
      return null; // Skip transactions that don't involve this token
    }

    // Look for Trustfun buy/sell events in logs
    const buyEvent = logs.find(log => log.includes('Instruction: BuyTokens'));
    const sellEvent = logs.find(log => log.includes('Instruction: SellTokens'));

    if (!buyEvent && !sellEvent) return null;

    const userAccount = accountKeys[0]; // First account is usually the signer/user

    // Get SOL balances (in lamports)
    const preBalances = meta.preBalances || [];
    const postBalances = meta.postBalances || [];

    // Get token balances (already in UI format with decimals applied)
    const preTokenBalances = meta.preTokenBalances || [];
    const postTokenBalances = meta.postTokenBalances || [];

    let tokenAmount = 0;
    let solAmount = 0;
    let tradeType = '';

    // Find user's token account balance change for this specific token
    const findTokenBalanceChange = (preBalances, postBalances, mintAddress, ownerAddress) => {
      // Find pre-balance for this token and owner
      const preBalance = preBalances.find(
        balance => balance.mint === mintAddress && balance.owner === ownerAddress
      );

      // Find post-balance for this token and owner
      const postBalance = postBalances.find(
        balance => balance.mint === mintAddress && balance.owner === ownerAddress
      );

      // Use uiAmount (human-readable) if available, otherwise calculate from raw amount
      const preAmount = preBalance?.uiTokenAmount?.uiAmount ??
        (preBalance?.uiTokenAmount?.amount ?
          Number(preBalance.uiTokenAmount.amount) / Math.pow(10, preBalance.uiTokenAmount.decimals || 0) :
          0);

      const postAmount = postBalance?.uiTokenAmount?.uiAmount ??
        (postBalance?.uiTokenAmount?.amount ?
          Number(postBalance.uiTokenAmount.amount) / Math.pow(10, postBalance.uiTokenAmount.decimals || 0) :
          0);

      return postAmount - preAmount; // Positive = received tokens, Negative = sent tokens
    };

    if (buyEvent) {
      tradeType = 'buy';
      // For buys: user pays SOL, receives tokens
      const userSolChange = preBalances[0] - postBalances[0]; // SOL decrease
      const userTokenChange = findTokenBalanceChange(preTokenBalances, postTokenBalances, tokenAddress, userAccount);

      solAmount = userSolChange;
      tokenAmount = userTokenChange; // Should be positive for buys
    } else if (sellEvent) {
      tradeType = 'sell';
      // For sells: user receives SOL, sends tokens
      const userSolChange = postBalances[0] - preBalances[0]; // SOL increase
      const userTokenChange = findTokenBalanceChange(preTokenBalances, postTokenBalances, tokenAddress, userAccount);

      solAmount = userSolChange;
      tokenAmount = Math.abs(userTokenChange); // Make positive (should be negative for sells)
    }

    if (tokenAmount === 0 || solAmount === 0) return null;

    // Calculate USD value using SOL price (will be updated by hook)
    const solAmountInSOL = solAmount / LAMPORTS_PER_SOL;
    const pricePerToken = solAmountInSOL / tokenAmount;

    return {
      id: signature,
      signature: signature,
      type: tradeType,
      user: userAccount,
      userShort: `${userAccount.slice(0, 4)}...${userAccount.slice(-4)}`,
      amount: tokenAmount,
      formattedAmount: formatNumber(tokenAmount),
      solAmount: solAmountInSOL,
      pricePerToken: pricePerToken,
      tradeValueUsd: 0, // Will be calculated with SOL price
      formattedValue: '$0.00', // Will be calculated with SOL price
      timestamp: new Date(transaction.blockTime * 1000),
      timeAgo: getTimeAgo(new Date(transaction.blockTime * 1000)),
      slot: slot,
      source: 'blockchain_parsed',
      logs: logs.slice(0, 5) // Keep first 5 logs for debugging
    };

  } catch (error) {
    console.error('Error parsing transaction for trades:', error);
    return null;
  }
}

export function useBlockchainTrades(tokenInfo, options = {}) {
  const { address } = useParams();
  const { price: solPrice } = useSolPrice();
  const { limit = 50, refreshInterval = 30000 } = options; // 30s refresh

  // Use Helius RPC connection for trades (dedicated connection)
  const heliusConnection = useMemo(() => new Connection(HELIUS_RPC_URL), []);

  // Blockchain trades state
  const [blockchainTrades, setBlockchainTrades] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const [lastUpdate, setLastUpdate] = useState(null);
  const [hasMore, setHasMore] = useState(true);
  const [isLoadingMore, setIsLoadingMore] = useState(false);

  // Refs
  const isMountedRef = useRef(true);
  const abortControllerRef = useRef(null);
  const lastSignatureRef = useRef(null); // Track last fetched signature for incremental updates

  // Check if we should skip operations
  const shouldSkip = !tokenInfo || !address || tokenInfo?.status === 'draft';

  // Fetch trades directly from blockchain
  const fetchBlockchainTrades = useCallback(async (isIncremental = false, loadMore = false) => {
    if (!address || !tokenInfo || shouldSkip || !isMountedRef.current) {
      setBlockchainTrades([]);
      return;
    }

    try {
      setIsLoading(true);
      setError(null);

      // Cancel any existing request
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
      abortControllerRef.current = new AbortController();

      // Get program account signatures (Trustfun program)
      const programId = new PublicKey(process.env.NEXT_PUBLIC_Trustfun_PROGRAM_ID || '2vxgwXFWX623e4TimDmpiNm87BYZs5deQEhRzoZPHVrc');

      let signatures = [];
      let options = {};

      if (isIncremental && lastSignatureRef.current) {
        // Incremental update: only fetch newer signatures
        options = {
          until: lastSignatureRef.current, // Stop at the last signature we processed
          limit: 20 // Smaller limit for incremental updates
        };
      } else if (loadMore && blockchainTrades.length > 0) {
        // Load more: fetch older signatures
        const oldestTrade = blockchainTrades[blockchainTrades.length - 1];
        if (oldestTrade) {
          options = {
            before: oldestTrade.signature, // Get signatures before the oldest we have
            limit: limit // Full limit for pagination
          };
        }
      } else {
        // Initial load: get recent signatures - reduced to prevent 429 rate limiting
        options = { limit: Math.min(limit, 15) }; // Max 15 signatures to prevent rate limiting
      }

      signatures = await heliusConnection.getSignaturesForAddress(programId, options);

      // Parse transactions to find trades
      const tradePromises = signatures.map(async (sigInfo) => {
        try {
          const transaction = await heliusConnection.getTransaction(sigInfo.signature, {
            commitment: 'confirmed',
            maxSupportedTransactionVersion: 0
          });

          if (!transaction) return null;

          // Parse the transaction for trade data
          return parseTransactionForTrades(transaction, programId, address);
        } catch (error) {
          console.error('Error fetching transaction:', sigInfo.signature, error);
          return null;
        }
      });

      // Wait for all transaction parsing to complete
      const parsedTrades = await Promise.all(tradePromises);

      // Filter out null results and valid trades only
      const validTrades = parsedTrades
        .filter(trade => trade !== null)
        .slice(0, limit); // Limit to requested number

      // Update USD values with current SOL price
      const newTradesWithUSD = validTrades.map(trade => ({
        ...trade,
        tradeValueUsd: trade.solAmount * (solPrice || 0),
        formattedValue: `$${(trade.solAmount * (solPrice || 0)).toFixed(2)}`
      }));

      // Update state based on operation type
      if (isIncremental) {
        // Add new trades to the beginning (most recent first)
        setBlockchainTrades(prevTrades => {
          const combined = [...newTradesWithUSD, ...prevTrades];
          // Remove duplicates and keep only the most recent
          const uniqueTrades = combined.filter((trade, index, self) =>
            index === self.findIndex(t => t.signature === trade.signature)
          );
          return uniqueTrades.slice(0, limit); // Keep max limit
        });
      } else if (loadMore) {
        // Add older trades to the end
        setBlockchainTrades(prevTrades => {
          const combined = [...prevTrades, ...newTradesWithUSD];
          // Remove duplicates
          const uniqueTrades = combined.filter((trade, index, self) =>
            index === self.findIndex(t => t.signature === trade.signature)
          );
          return uniqueTrades;
        });
        // Check if we got fewer trades than requested (no more data)
        setHasMore(newTradesWithUSD.length >= limit);
        setIsLoadingMore(false);
      } else {
        // Initial load or full refresh
        setBlockchainTrades(newTradesWithUSD.slice(0, limit));
        setHasMore(newTradesWithUSD.length >= limit);
      }

      // Update the last signature reference for incremental updates
      if (newTradesWithUSD.length > 0) {
        lastSignatureRef.current = newTradesWithUSD[0].signature;
      }

      setLastUpdate(Date.now());

    } catch (error) {
      if (error.name === 'AbortError') {
        return;
      }

      console.error('❌ [BLOCKCHAIN-TRADES] Error fetching blockchain trades:', error);
      setError(error.message);
      setBlockchainTrades([]);
    } finally {
      setIsLoading(false);
    }
  }, [address, tokenInfo, shouldSkip, limit, solPrice, heliusConnection]);

  // Load more trades (pagination)
  const loadMoreTrades = useCallback(async () => {
    if (isLoadingMore || !hasMore || shouldSkip) return;

    console.log('📄 [BLOCKCHAIN-TRADES] Loading more trades...');
    setIsLoadingMore(true);
    await fetchBlockchainTrades(false, true);
  }, [hasMore, isLoadingMore, shouldSkip, fetchBlockchainTrades]);

  // Initial load and periodic incremental refresh
  useEffect(() => {
    if (shouldSkip) return;


    // Initial fetch
    fetchBlockchainTrades(false, false);

    // Set up periodic incremental refresh
    const intervalId = setInterval(() => {
      if (isMountedRef.current && !shouldSkip) {
        fetchBlockchainTrades(true, false); // Incremental update
      }
    }, refreshInterval);

    return () => {
      clearInterval(intervalId);
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };
  }, [address, shouldSkip, fetchBlockchainTrades, refreshInterval]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      isMountedRef.current = false;
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };
  }, []);

  // Update USD values when SOL price changes
  useEffect(() => {
    if (blockchainTrades.length > 0 && solPrice) {
      const updatedTrades = blockchainTrades.map(trade => ({
        ...trade,
        tradeValueUsd: trade.solAmount * solPrice,
        formattedValue: `$${(trade.solAmount * solPrice).toFixed(2)}`
      }));
      setBlockchainTrades(updatedTrades);
    }
  }, [solPrice]);

  return {
    // State
    blockchainTrades: Array.isArray(blockchainTrades) ? blockchainTrades : [],
    isLoading,
    error,
    lastUpdate,
    hasMore,
    isLoadingMore,

    // Status
    isConnected: true, // Always connected to blockchain
    connectionStatus: 'blockchain_direct',
    dataSource: 'blockchain_parsed',

    // Actions
    refetch: () => fetchBlockchainTrades(false, false),
    refresh: () => fetchBlockchainTrades(true, false), // Incremental refresh
    loadMore: loadMoreTrades,

    // Utilities
    getTimeAgo
  };
}
