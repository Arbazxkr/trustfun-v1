import useSWRInfinite from 'swr/infinite';
import apiClient from '../services/apiClient';

/**
 * Raydium-style trade history hook using SWR Infinite for pagination
 * Matches Raydium's useTradeHistory approach
 */
export function useTradeHistory({
  poolId,
  limit = 50,
  refreshInterval = 5 * 1000,
  minAmount,
  maxAmount
}) {
  const shouldFetch = !!poolId;

  // SWR fetcher (matches Raydium)
  const fetcher = (url) => apiClient.get(url);

  const getKey = (pageIndex, previousPageData) => {
    if (!shouldFetch) return null;
    if (pageIndex > 0 && (!previousPageData?.data?.nextPageKey)) return null;

    const params = new URLSearchParams({
      poolId,
      limit: limit.toString()
    });

    if (minAmount !== undefined) params.append('minAmount', minAmount.toString());
    if (maxAmount !== undefined) params.append('maxAmount', maxAmount.toString());
    if (pageIndex > 0 && previousPageData?.data?.nextPageKey) {
      params.append('nextPageKey', previousPageData.data.nextPageKey);
    }

    return `/analytics/trade?${params.toString()}`;
  };

  const { data, setSize, size, isLoading, ...rest } = useSWRInfinite(
    getKey,
    fetcher,
    {
      dedupingInterval: refreshInterval,
      focusThrottleInterval: refreshInterval,
      refreshInterval,
      keepPreviousData: true
    }
  );

  const hasMore = data && !!data[data.length - 1]?.data?.nextPageKey;
  const loadMore = () => {
    if (!hasMore) return;
    setSize((s) => s + 1);
  };

  const trades = data?.map((d) => d.data.rows).flat() || [];

  return {
    data: trades,
    hasMore,
    isLoading,
    loadMore,
    ...rest
  };
}
