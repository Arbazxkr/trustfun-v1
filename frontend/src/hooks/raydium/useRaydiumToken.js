/**
 * React hooks for Raydium token data
 * Wraps raydiumService with SWR for caching and real-time updates
 */

import useSWR from 'swr';
import useSWRInfinite from 'swr/infinite';
import { useMemo, useRef, useCallback } from 'react';
import { useConnection } from '@solana/wallet-adapter-react';
import raydiumService from '../../services/raydiumService';

/**
 * Fetch token metadata from Raydium
 * @param {Object} options
 * @param {string[]} options.mints - Array of token mint addresses
 * @param {number} options.refreshInterval - Refresh interval in ms (default: 30s)
 * @returns {Object} { data, isLoading, error, mutate }
 */
export function useRaydiumMintInfo({ mints = [], refreshInterval = 30000 }) {
  const { data, isLoading, error, mutate } = useSWR(
    mints.length > 0 ? ['raydium-mint-info', ...mints] : null,
    () => raydiumService.fetchMintInfo(mints),
    {
      refreshInterval,
      dedupingInterval: refreshInterval,
      revalidateOnFocus: false,
      keepPreviousData: true
    }
  );

  const isEmptyResult = !!mints.length && !isLoading && (!data || data.length === 0);

  return {
    data: data || [],
    isLoading,
    error,
    isEmptyResult,
    mutate
  };
}

/**
 * Fetch single token metadata with blockchain fallback
 * @param {Object} options
 * @param {string} options.mint - Token mint address
 * @param {number} options.refreshInterval - Refresh interval in ms
 * @returns {Object} { tokenInfo, isLoading, error, mutate }
 */
export function useRaydiumToken({ mint, refreshInterval = 30000 }) {
  const { data, isLoading, error, mutate, isEmptyResult } = useRaydiumMintInfo({
    mints: mint ? [mint] : [],
    refreshInterval
  });

  // Blockchain fallback when API returns empty (new tokens not indexed yet)
  const { data: blockchainData, isLoading: blockchainLoading } = useSWR(
    isEmptyResult && mint ? ['raydium-blockchain-fallback', mint] : null,
    async () => {
      try {
        // Fetch token data directly from blockchain
        return await raydiumService.fetchTokenFromBlockchain(mint);
      } catch (err) {
        console.warn('Blockchain fallback failed:', err);
        return null;
      }
    },
    {
      revalidateOnFocus: false,
      dedupingInterval: 5000
    }
  );

  // Use blockchain data if API returns empty
  const tokenInfo = data?.[0] || blockchainData || null;
  const combinedLoading = isLoading || (isEmptyResult && blockchainLoading);

  return {
    tokenInfo,
    isLoading: combinedLoading,
    error,
    mutate
  };
}

/**
 * Fetch pool information
 * @param {Object} options
 * @param {string} options.poolId - Pool ID
 * @param {string} options.mint - Token mint address
 * @param {string} options.creator - Creator address
 * @param {string} options.migrateAmmId - Migrated AMM pool ID (for graduated tokens)
 * @param {number} options.refreshInterval - Refresh interval in ms (default: 10s)
 * @returns {Object} { poolInfo, isLoading, error, mutate }
 */
export function useRaydiumPool({ poolId, mint, creator, migrateAmmId, refreshInterval = 10000 }) {
  const { data, isLoading, error, mutate } = useSWR(
    poolId ? ['raydium-pool', poolId, mint, creator, migrateAmmId] : null,
    () => raydiumService.fetchPoolInfo(poolId, mint, creator, migrateAmmId),
    {
      refreshInterval,
      dedupingInterval: refreshInterval,
      revalidateOnFocus: true,
      keepPreviousData: true
    }
  );

  return {
    poolInfo: data || null,
    isLoading,
    error,
    mutate
  };
}

/**
 * Fetch trade history with pagination
 * @param {Object} options
 * @param {string} options.poolId - Pool ID
 * @param {number} options.limit - Trades per page
 * @param {number} options.minAmount - Min amount filter
 * @param {number} options.maxAmount - Max amount filter
 * @param {number} options.refreshInterval - Refresh interval in ms (default: 10s)
 * @returns {Object} { trades, isLoading, hasMore, loadMore, error }
 */
export function useRaydiumTradeHistory({
  poolId,
  limit = 50,
  minAmount,
  maxAmount,
  refreshInterval = 10000
}) {
  const nextPageRef = useRef(new Map());

  const getKey = useCallback((pageIndex) => {
    if (!poolId) return null;
    if (pageIndex === 0) return ['raydium-trades', poolId, limit, minAmount, maxAmount, 0];
    if (!nextPageRef.current.get(pageIndex)) return null;
    return ['raydium-trades', poolId, limit, minAmount, maxAmount, pageIndex];
  }, [poolId, limit, minAmount, maxAmount]);

  const { data, size, setSize, isLoading, error } = useSWRInfinite(
    getKey,
    async ([, poolId, limit, minAmount, maxAmount, pageIndex]) => {
      const result = await raydiumService.fetchTradeHistory({
        poolId,
        limit,
        minAmount,
        maxAmount,
        nextPageKey: nextPageRef.current.get(pageIndex)
      });

      // Store next page key
      if (result.nextPageKey) {
        nextPageRef.current.set(pageIndex + 1, result.nextPageKey);
      }

      return result;
    },
    {
      refreshInterval,
      dedupingInterval: refreshInterval,
      revalidateOnFocus: true,
      keepPreviousData: true
    }
  );

  const trades = useMemo(
    () => data?.flatMap(page => page.rows) || [],
    [data]
  );

  const hasMore = data && data[data.length - 1]?.nextPageKey;

  const loadMore = useCallback(() => {
    if (hasMore) {
      setSize(size + 1);
    }
  }, [hasMore, setSize, size]);

  return {
    trades,
    isLoading,
    hasMore,
    loadMore,
    error
  };
}

/**
 * Fetch token holders
 * @param {Object} options
 * @param {string} options.mint - Token mint address
 * @param {number} options.supply - Token supply (optional)
 * @param {number} options.refreshInterval - Refresh interval in ms (default: 10s)
 * @returns {Object} { holders, isLoading, error, mutate }
 */
export function useRaydiumHolders({ mint, supply, refreshInterval = 10000 }) {
  const { connection } = useConnection();

  const { data, isLoading, error, mutate } = useSWR(
    mint && connection ? ['raydium-holders', mint, supply] : null,
    () => raydiumService.fetchHolders(connection, mint, supply),
    {
      refreshInterval,
      dedupingInterval: refreshInterval,
      revalidateOnFocus: true,
      keepPreviousData: true
    }
  );

  return {
    holders: data || [],
    isLoading,
    error,
    mutate
  };
}

/**
 * Calculate market cap from pool and mint info
 * @param {Object} options
 * @param {Object} options.poolInfo - Pool information
 * @param {Object} options.mintInfo - Mint information
 * @param {number} options.solPrice - SOL price in USD
 * @returns {Object} { currentMarketCap, marketCapRange }
 */
export function useRaydiumMarketCap({ poolInfo, mintInfo, solPrice }) {
  return useMemo(() => {
    if (!poolInfo || !mintInfo || !solPrice) {
      return { currentMarketCap: 0, marketCapRange: [0, 0, 0, 0] };
    }

    return raydiumService.calculateMarketCap(poolInfo, mintInfo, solPrice);
  }, [poolInfo, mintInfo, solPrice]);
}

