import React from 'react';
import useSWRInfinite from 'swr/infinite';
import axios from 'axios';

// Simplified approach like Raydium - let React handle re-renders efficiently
// No complex diffing needed - React's reconciliation is fast enough

// Raydium Launchpad API - Direct calls like Raydium demo (no proxy needed)
const isDevnet = process.env.NEXT_PUBLIC_SOLANA_NETWORK === 'devnet' ||
  process.env.NEXT_PUBLIC_RPC_ENDPOINT?.includes('devnet') ||
  false; // Default to mainnet

const LAUNCHPAD_API_BASE = isDevnet
  ? 'https://launch-mint-v1-devnet.raydium.io'
  : 'https://launch-mint-v1.raydium.io';

// Raydium-style retry mechanism for rate limiting
const skipRetryStatus = new Set([400, 403, 404, 500]);
const timeoutId = {};

// Platform ID for search - Use actual Trustfun platform ID from devnet
const Trustfun_PLATFORM_ID = 'B9xPLpz61u7dX4q2ELuZWMb6bkodgv37aHcsfRGoLgo'; // Actual Trustfun platform ID

/**
 * Raydium Mint List Hook - Simplified like Raydium's actual implementation
 * Fetches paginated token list from Raydium's launchpad API with proper infinite scroll
 * Simple data processing without complex diffing - let React handle re-renders efficiently
 * Implements useSWRInfinite for true pagination like Raydium
 * Supports dynamic platform filtering like Raydium's advanced controls
 *
 * @param {Object} options
 * @param {string} options.sort - Sort field: 'marketCap' | 'new' | 'lastTrade' | 'finishingRate' | 'trending'
 * @param {string} options.mintType - Token type: 'default' | 'heating' | 'graduated'
 * @param {string} options.search - Search query (optional)
 * @param {boolean} options.includeNsfw - Include NSFW tokens
 * @param {number} options.size - Items per page (default: 100)
 * @param {number} options.refreshInterval - Refresh interval in ms (default: 5s)
 * @param {boolean} options.shouldFetch - Enable/disable fetching
 * @param {boolean} options.notRefresh - Disable refresh (for performance)
 * @param {string} options.platformId - Platform filter: 'Trustfun' | 'Raydium' | 'all' (default: 'all')
 * @returns {Object} { data, isLoading, hasMore, loadMore, error, mutate }
 */
export function useRaydiumMintList({
  sort = 'lastTrade',
  mintType = 'default',
  search = '',
  includeNsfw = true,
  size = 100,
  refreshInterval = 5000,
  shouldFetch = true,
  notRefresh = false,
  platformId = 'all' // Show all platforms by default
} = {}) {
  // Direct API calls to Raydium (no proxy needed - CORS properly configured)

  // Map our sort fields to Raydium's API
  const raydiumSortMap = {
    'marketCap': 'marketCap',
    'new': 'new',
    'lastTrade': 'lastTrade',
    'finishingRate': 'finishingRate',
    'trending': 'lastTrade' // Use lastTrade as trending proxy
  };

  const apiSort = raydiumSortMap[sort] || 'lastTrade';

  // Track nextPageId for each page (like Raydium)
  const nextPageRef = React.useRef(new Map());

  // Fetcher function
  const fetcher = async (url) => {
    try {
      const response = await axios.get(url);

      if (response.data && response.data.success) {
        return response.data;
      } else {
        return { success: true, data: { rows: [] } };
      }
    } catch (error) {
      console.error('Failed to fetch tokens:', error.message);
      throw error;
    }
  };

  // Use SWR Infinite for proper pagination (like Raydium)
  const {
    data,
    setSize,
    size: page,
    error,
    isLoading,
    mutate
  } = useSWRInfinite(
    (index) => {
      if (!shouldFetch) return null;

      // Build platform filter - omit platformId parameter if 'all' is selected
      const platformFilter = (platformId && platformId !== 'all')
        ? `platformId=${platformId}&`
        : '';

      // Build base URL parameters
      const baseParams = `${platformFilter}sort=${apiSort}&size=${size}&mintType=${mintType}&includeNsfw=${includeNsfw}`;

      // Add search parameter if provided
      const searchParams = search ? `${baseParams}&search=${encodeURIComponent(search)}` : baseParams;

      if (index === 0) {
        return `${LAUNCHPAD_API_BASE}/get/list?${searchParams}`;
      }
      if (index > 0 && nextPageRef.current.get(`${apiSort}-${mintType}-${platformId}`)?.[index]) {
        const nextPageId = nextPageRef.current.get(`${apiSort}-${mintType}-${platformId}`)?.[index];
        return `${LAUNCHPAD_API_BASE}/get/list?${searchParams}&nextPageId=${nextPageId}`;
      }
      return null;
    },
    fetcher,
    {
      revalidateAll: !notRefresh,
      revalidateFirstPage: !notRefresh,
      revalidateIfStale: !notRefresh,
      revalidateOnFocus: !notRefresh,
      revalidateOnReconnect: !notRefresh,
      dedupingInterval: notRefresh ? 0 : refreshInterval,
      focusThrottleInterval: notRefresh ? 0 : refreshInterval,
      refreshInterval: notRefresh ? 0 : refreshInterval,
      keepPreviousData: true,
      // Raydium-style 429 rate limiting retry mechanism
      onErrorRetry: (error, key, config, revalidate, { retryCount: apiRetryCount }) => {
        // Don't retry on certain status codes or network errors
        if (skipRetryStatus.has(error.response?.status) || error.code === 'ERR_NETWORK') return;

        // Detect 429 rate limiting errors
        const is429 = error.message?.includes('429') || error.response?.status === 429;

        // Stop retrying after 10 attempts
        if (apiRetryCount >= 10) return;

        // Clear any existing timeout for this key
        if (timeoutId[key]) {
          clearTimeout(timeoutId[key]);
        }

        // Exponential backoff: 429 errors wait longer (apiRetryCount * 1000ms)
        // Normal errors wait 5 seconds
        const delay = is429 ? apiRetryCount * 1000 : 5000;

        timeoutId[key] = window.setTimeout(() => revalidate({ retryCount: apiRetryCount }), delay);
      }
    }
  );

  // Process data like Raydium - simple flattening and deduplication
  const processedData = React.useMemo(() => {
    const mintSet = new Set();

    // Update nextPageRef with pagination data (like Raydium)
    data?.forEach((d, idx) => {
      const cacheKey = `${apiSort}-${mintType}-${platformId}`;
      const pageData = nextPageRef.current.get(cacheKey) || {};
      // Store nextPageId if it exists, regardless of previous state
      if (d.data.nextPageId) {
        nextPageRef.current.set(cacheKey, { ...pageData, [idx + 1]: d.data.nextPageId });
      }
    });

    // Simple flattening and deduplication like Raydium
    return (
      data
        ?.map((d) => d.data.rows)
        .flat()
        .filter((d) => {
          if (mintSet.has(d.mint)) return false;
          mintSet.add(d.mint);
          return true;
        }) || []
    );
  }, [data, apiSort, mintType, platformId]);

  // Check if we have more pages (like Raydium)
  const hasMore = data && !!data[data.length - 1]?.data.nextPageId;

  // Load more function (Simpler, closer to Raydium implementation)
  const loadMore = React.useCallback(() => {
    // 1. Check if we actually have more data
    if (!hasMore || isLoading || !data) return;

    // 2. Get the next page ID securely
    const lastPage = data[data.length - 1];
    const nextPageId = lastPage?.data?.nextPageId;

    if (!nextPageId) return;

    // 3. Update the ref cache for the NEXT page index (current size)
    const cacheKey = `${apiSort}-${mintType}-${platformId}`;
    const pageData = nextPageRef.current.get(cacheKey) || {};

    nextPageRef.current.set(cacheKey, {
      ...pageData,
      [size]: nextPageId // Store for the next page index
    });

    // 4. Increment SWR page size
    setSize((s) => s + 1);
  }, [hasMore, isLoading, data, apiSort, mintType, platformId, setSize, size]);

  // Cleanup on sort/mintType/platformId changes (like Raydium)
  React.useEffect(() => {
    return () => {
      setSize(1);
      nextPageRef.current = new Map();
    };
  }, [apiSort, mintType, platformId, size, setSize]);

  return {
    data: processedData,
    isLoading: isLoading || (!data && !error),
    hasMore,
    loadMore,
    error,
    mutate
  };
}

/**
 * Raydium Top Mint List Hook
 * Fetches top tokens by different metrics
 * 
 * @param {Object} options
 * @param {boolean} options.includeNsfw - Include NSFW tokens
 * @param {number} options.refreshInterval - Refresh interval in ms (default: 10s)
 * @returns {Object} { topLastTrade, topMarketCap, isLoading, error, mutate }
 */
export function useRaydiumTopMintList({
  includeNsfw = true,
  refreshInterval = 10000
} = {}) {
  // Fetch top by last trade
  const topLastTrade = useRaydiumMintList({
    sort: 'lastTrade',
    mintType: 'default',
    includeNsfw,
    size: 10,
    refreshInterval
  });

  // Fetch top by market cap
  const topMarketCap = useRaydiumMintList({
    sort: 'marketCap',
    mintType: 'default',
    includeNsfw,
    size: 10,
    refreshInterval
  });

  return {
    topLastTrade: topLastTrade.data.slice(0, 10),
    topMarketCap: topMarketCap.data.slice(0, 10),
    isLoading: topLastTrade.isLoading || topMarketCap.isLoading,
    error: topLastTrade.error || topMarketCap.error,
    mutate: () => {
      topLastTrade.mutate();
      topMarketCap.mutate();
    }
  };
}

/**
 * Raydium Search Hook
 * Search tokens by name or symbol
 * 
 * @param {Object} options
 * @param {string} options.searchTerm - Search query
 * @param {number} options.limit - Max results (default: 50)
 * @returns {Object} { data, isLoading, error }
 */
export function useRaydiumSearch({
  searchTerm,
  limit = 50
} = {}) {
  const LAUNCHPAD_API_BASE = '/api/raydium/launchpad';

  const fetcher = async (url) => {
    try {
      const response = await axios.get(url);
      return response.data?.data?.rows || [];
    } catch (error) {
      console.error('❌ Failed to search tokens:', error);
      return [];
    }
  };

  const { data, error, isLoading } = useSWR(
    searchTerm ? `${LAUNCHPAD_API_BASE}?platformId=${Trustfun_PLATFORM_ID}&sort=lastTrade&size=${limit}&mintType=default&includeNsfw=false&search=${encodeURIComponent(searchTerm)}` : null,
    fetcher,
    {
      revalidateOnFocus: false,
      dedupingInterval: 5000
    }
  );

  return {
    data: data || [],
    isLoading,
    error
  };
}

export default useRaydiumMintList;

