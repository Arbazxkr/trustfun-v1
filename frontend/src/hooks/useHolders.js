import { useMemo, useEffect } from 'react';
import useSWR from 'swr';
import { Connection, PublicKey } from '@solana/web3.js';
import { MintLayout } from '@solana/spl-token';
import Decimal from 'decimal.js';
import solanaSubscriptionService from '../services/solanaSubscriptionService';

// Helius RPC endpoint for chart, trades, and holders
const HELIUS_RPC_URL = 'https://mainnet.helius-rpc.com/?api-key=27c7be83-a1d6-4853-aea0-84780643f593';

/**
 * Simple holders hook - only handles data fetching like Raydium
 * No special address logic mixed in
 */
export function useHolders({
  mint,
  supply,
  refreshInterval = 5 * 1000,
  tokenStatus,
  tokenPrice = 0 // USD price per token
}) {
  const connection = useMemo(() => new Connection(HELIUS_RPC_URL), []);

  // Skip blockchain queries for draft tokens (they don't exist on-chain yet)
  const shouldFetch = !!mint && !!connection && tokenStatus !== 'draft';

  // SWR fetcher function (matches Raydium's approach)
  const fetcher = async () => {
    try {
      const mintPublicKey = new PublicKey(mint);

      // Trustfun tokens always have 1B fixed supply - no need to query
      const [largestAccounts, accountInfo] = await Promise.all([
        connection.getTokenLargestAccounts(mintPublicKey), // Get all holders (no num limit)
        connection.getAccountInfo(mintPublicKey)
      ]);

      return [largestAccounts, accountInfo];
    } catch (error) {
      console.error('❌ [HOLDERS] Failed to fetch holders for:', mint, error);
      throw error; // Re-throw so SWR knows it failed
    }
  };

  const { data, isLoading, error, mutate, ...rest } = useSWR(
    shouldFetch ? `holders-${mint}` : null, // Use stable string key
    fetcher,
    {
      refreshInterval,
      dedupingInterval: refreshInterval,
      focusThrottleInterval: refreshInterval,
      keepPreviousData: true,
      revalidateOnFocus: false, // Prevent unnecessary revalidations
      revalidateOnReconnect: false
    }
  );

  // Subscribe to real-time holder updates
  useEffect(() => {
    if (!mint) return;

    const handleHolderUpdate = (update) => {
      // Trigger revalidation of holders data
      mutate();
    };

    solanaSubscriptionService.subscribeToHolders(mint, handleHolderUpdate);

    return () => {
      solanaSubscriptionService.unsubscribeFromHolders(mint, handleHolderUpdate);
    };
  }, [mint, mutate]);

  const holders = useMemo(() => {
    try {
      // If no data but not loading and no error, return empty (initial state)
      if (!data) {
        if (isLoading) {
          return []; // Loading state
        } else if (error) {
          return []; // Error state
        } else {
          return []; // No data state
        }
      }

      if (!Array.isArray(data) || data.length < 2) {
        return [];
      }

      // Trustfun tokens always have 1B fixed supply - ignore the broken API supply
      const totalSupply = new Decimal(1000000000); // 1 Billion tokens (hardcoded)
      const allSupply = totalSupply;

      // Ensure data[0] exists and has value property
      if (!data[0] || !data[0].value || !Array.isArray(data[0].value)) {
        return [];
      }

      const rawHoldersCount = data[0].value.length;
      let holders = data[0].value.map((holder, idx) => {
        const amount = holder.uiAmount || 0;
        const percentage = allSupply.gt(0)
          ? new Decimal(amount).div(allSupply).mul(100).toDecimalPlaces(2).toNumber()
          : 0;
        const usdValue = tokenPrice > 0 ? new Decimal(amount).mul(tokenPrice).toDecimalPlaces(2).toNumber() : null;

        return {
          rank: idx + 1,
          address: holder.address.toBase58(),
          amount,
          percentage,
          usdValue
        };
      });

      // Filter out holders with 0 tokens (sold all tokens but ATA still exists)
      holders = holders.filter(holder => holder.amount > 0);

      // Re-rank after filtering
      holders = holders.map((holder, idx) => ({
        ...holder,
        rank: idx + 1
      }));

      return holders;
    } catch (processingError) {
      console.error('💥 [HOLDERS] Processing error for:', mint, processingError);
      return [];
    }
  }, [data, supply, tokenPrice, isLoading, error]);

  return {
    data: holders,
    isLoading,
    error,
    ...rest
  };
}
