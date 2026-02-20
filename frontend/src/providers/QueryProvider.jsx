import React from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { SWRConfig } from 'swr';

// Create a client with SWR v2.2.0 equivalent features
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30 * 1000, // 30 seconds (more aggressive for trading data)
      gcTime: 5 * 60 * 1000, // 5 minutes (renamed from cacheTime in v4)
      retry: (failureCount, error) => {
        // Smart retry logic
        if (failureCount >= 3) return false;
        if (error?.status === 404) return false; // Don't retry 404s
        if (error?.status >= 500) return true; // Retry server errors
        return false;
      },
      retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 30000),
      refetchOnWindowFocus: 'always', // Better UX - refetch when user returns
      refetchOnReconnect: 'always', // Refetch when connection restored
      refetchOnMount: true, // Always refetch on mount for fresh data
      networkMode: 'online', // Only run queries when online
    },
    mutations: {
      retry: (failureCount, error) => {
        // Don't retry mutations by default (they're usually user actions)
        return false;
      },
      networkMode: 'online',
    },
  },
});

// Raydium-style SWR configuration
const swrConfig = {
  onErrorRetry: (error, key, config, revalidate, { retryCount: apiRetryCount }) => {
    // Don't retry on 404s or network errors
    if (error?.response?.status === 404 || error.code === 'ERR_NETWORK') return;
    // Don't retry rate limits or after 10 attempts
    if (error?.message?.includes('429') || apiRetryCount >= 10) return;

    // Retry after 5 seconds
    setTimeout(() => revalidate({ retryCount: apiRetryCount }), 5000);
  }
};

export const QueryProvider = ({ children }) => {
  return (
    <SWRConfig value={swrConfig}>
      <QueryClientProvider client={queryClient}>
        {children}
      </QueryClientProvider>
    </SWRConfig>
  );
};

export { queryClient };
