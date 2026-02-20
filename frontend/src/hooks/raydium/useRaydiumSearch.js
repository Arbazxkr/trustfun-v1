import React, { useState, useCallback, useEffect, useMemo } from 'react';
import useSWRInfinite from 'swr/infinite';
import axios from 'axios';

// Raydium Launchpad API - MAINNET
const LAUNCHPAD_API_BASE = 'https://launch-mint-v1.raydium.io';

// Debounce utility
function debounce(func, wait) {
  let timeout;
  return function executedFunction(...args) {
    const later = () => {
      clearTimeout(timeout);
      func(...args);
    };
    clearTimeout(timeout);
    timeout = setTimeout(later, wait);
  };
}

/**
 * Raydium Search Hook - Following Raydium's actual implementation
 * Uses the /get/search endpoint instead of /get/list with search parameter
 * Note: API searches ALL platforms, so we filter client-side for our platform
 * 
 * @param {Object} options
 * @param {string} options.search - Search query
 * @param {string} options.platformId - Platform ID to filter by (e.g., Trustfun platform)
 * @param {number} options.size - Items per page (default: 100)
 * @param {boolean} options.includeNsfw - Include NSFW tokens
 * @param {number} options.refreshInterval - Refresh interval in ms (default: 60s)
 * @returns {Object} { data, isLoading, hasNextPage, onLoadMore, isEmptyResult, error }
 */
export function useRaydiumSearch({
  search = '',
  platformId = '',
  size = 100,
  includeNsfw = true,
  refreshInterval = 60 * 1000
} = {}) {
  const [innerSearch, setInnerSearch] = useState('');

  // Debounced search handler (200ms like Raydium)
  const handleChange = useCallback(
    debounce((val) => {
      setInnerSearch(val);
    }, 200),
    []
  );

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
      throw error;
    }
  };

  // Use SWR Infinite for pagination
  const {
    data,
    setSize,
    size: page,
    error,
    isLoading,
    mutate
  } = useSWRInfinite(
    (index) => {
      // Only fetch if there's a search term
      if (!innerSearch || !innerSearch.trim()) {
        return null;
      }

      // Use the /get/search endpoint like Raydium
      const url = `${LAUNCHPAD_API_BASE}/get/search?text=${encodeURIComponent(innerSearch)}&size=${size}&page=${index}&includeNsfw=${includeNsfw}`;
      return url;
    },
    fetcher,
    {
      refreshInterval,
      dedupingInterval: refreshInterval,
      focusThrottleInterval: refreshInterval,
      keepPreviousData: true,
      revalidateOnFocus: false
    }
  );

  // Update inner search when search prop changes
  useEffect(() => {
    handleChange(search);
  }, [search, handleChange]);

  // Process data - flatten, filter, and apply platform filter
  const resultData = useMemo(() => {
    const flattened = data
      ?.map((d) => d?.data?.rows)
      .flat()
      .filter(Boolean) || [];

    // Filter by platform if platformId is specified
    if (platformId && platformId.trim()) {
      const filtered = flattened.filter(token => {
        const tokenPlatformId = token?.platformInfo?.pubKey;
        return tokenPlatformId === platformId;
      });
      return filtered;
    }

    return flattened;
  }, [data, platformId]);

  const isEmptyResult = !!refreshInterval && !isLoading && !(resultData.length && !error);
  const hasNextPage = (data?.[page - 1]?.data.rows.length || 0) >= size;

  const onLoadMore = useCallback(() => {
    setSize((s) => s + 1);
  }, [setSize, page]);

  return {
    data: resultData || [],
    hasNextPage,
    onLoadMore,
    isEmptyResult,
    isLoading,
    error,
    mutate
  };
}

export default useRaydiumSearch;
