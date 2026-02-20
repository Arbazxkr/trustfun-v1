import React, { useCallback, useEffect, forwardRef, useMemo, useImperativeHandle } from 'react';
import { useRaydiumSearch } from '../hooks/raydium/useRaydiumSearch';
import { useRaydiumMintList } from '../hooks/raydium/useRaydiumMintList';
import { useSolPrice } from '../contexts/solPriceContext';

// Search result data structure
// {
//   searchTerm?: string;
//   data: any[];
//   hasMore?: boolean;
//   onLoadMore?: () => void;
//   isLoading?: boolean;
// }

// Props structure:
// {
//   includeNsfw?: boolean;
//   onSearchResultChange?: (props: any) => void;
// }

import { useRouter } from 'next/navigation';
import { PublicKey } from '@solana/web3.js';

export const SearchInput = forwardRef(({ includeNsfw = true, onSearchResultChange, className, placeholder }, ref) => {
  const router = useRouter();
  const [searchTerm, setSearchTerm] = React.useState('');
  const { price: solPrice } = useSolPrice();

  // Use the search hook when there's a search term (like Raydium)
  const {
    data: searchData,
    hasNextPage: searchHasMore,
    onLoadMore: searchLoadMore,
    isLoading: searchLoading
  } = useRaydiumSearch({
    search: searchTerm,
    platformId: 'B9xPLpz61u7dX4q2ELuZWMb6bkodgv37aHcsfRGoLgo', // Trustfun platform ID
    size: 50,
    includeNsfw,
    refreshInterval: 0 // No auto-refresh for search
  });

  // Transform raw Raydium data to TokenCard format
  const transformedData = useMemo(() => {
    if (!searchData || !Array.isArray(searchData) || searchData.length === 0) {
      return [];
    }

    const transformed = searchData.map(token => {
      // Calculate price in USD using SOL price
      const priceInSol = token.price || 0;
      const priceInUsd = priceInSol * (solPrice || 0);

      // Calculate market cap
      const marketCap = token.marketCap || (token.supply * priceInSol * (solPrice || 0));

      return {
        // Core identifiers
        address: token.mint,
        mint: token.mint,
        id: token.mint,

        // Token metadata
        name: token.name,
        symbol: token.symbol,
        image: token.imgUrl,
        image_uri: token.imgUrl,
        description: token.description,

        // Creator info
        creatorWallet: token.creator,
        creator: token.creator,
        createdAt: token.createAt,
        created_timestamp: token.createAt ? new Date(token.createAt).getTime() : null,

        // Price and market data
        currentPrice: priceInSol,
        current_price: priceInSol,
        priceUsd: priceInUsd,
        price_usd: priceInUsd,
        marketCap: marketCap,
        market_cap: marketCap,
        usd_market_cap: marketCap,

        // Volume data
        volume24h: token.volumeU || 0,
        volumeTotal: token.volumeU || 0,
        volume_24h: token.volumeU || 0,

        // Supply data
        totalSupply: token.supply,
        total_supply: token.supply,

        // Bonding curve progress
        bondingCurvePercent: token.finishingRate || 0,
        progress: token.finishingRate || 0,
        finishingRate: token.finishingRate || 0,

        // Status
        status: token.migrateAmmId ? 'launched' : 'active',
        complete: !!token.migrateAmmId,
        graduated: !!token.migrateAmmId,

        // Holder count
        holderCount: token.holderCount || 0,
        holders: token.holderCount || 0,

        // Platform info
        platformInfo: token.platformInfo,
        platform: 'Trustfun',

        // Raw data for debugging
        _rawApiData: token
      };
    });
    return transformed;
  }, [searchData, solPrice]);

  // No client-side filtering needed - API handles it via /get/search endpoint
  const data = transformedData;

  useEffect(() => {
    onSearchResultChange?.({
      searchTerm,
      data: data || [],
      hasMore: searchHasMore,
      onLoadMore: searchLoadMore,
      isLoading: searchLoading
    });
  }, [onSearchResultChange, searchTerm, data, searchHasMore, searchLoadMore, searchLoading]);

  const handleInputChange = useCallback(
    (e) => {
      const value = e.target.value;
      setSearchTerm(value || '');

      // Check for direct address paste and redirect
      if (value && value.length >= 32 && value.length <= 44) {
        try {
          new PublicKey(value); // Throws if invalid
          router.push(`/trade/${value}`);
          return;
        } catch (err) {
          // invalid address, ignore
        }
      }
    },
    [router]
  );

  const clearSearch = useCallback(() => {
    setSearchTerm('');
  }, []);

  useImperativeHandle(ref, () => ({
    clear: clearSearch
  }));

  return (
    <div className="relative w-full max-w-md">
      <input
        ref={ref}
        type="text"
        value={searchTerm}
        onChange={handleInputChange}
        placeholder={placeholder || "Search tokens..."}
        className={className || "w-full bg-[#0a0a0a] border border-white/10 rounded-xl px-4 py-3 text-white placeholder-gray-500 outline-none focus:border-yellow-500/50 focus:shadow-[0_0_15px_-3px_rgba(234,179,8,0.3)] focus:ring-0 focus:ring-offset-0 transition-colors duration-300 font-light tracking-wide"}
        autoComplete="off"
      />
      <div className="absolute right-4 top-1/2 -translate-y-1/2 flex items-center gap-2">
        {searchTerm && (
          <button
            onClick={clearSearch}
            className="p-1.5 rounded-lg text-gray-500 hover:text-white hover:bg-white/10 transition-colors duration-200"
          >
            <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        )}
        <div className="pointer-events-none">
          <svg className="w-5 h-5 text-yellow-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
        </div>
      </div>
    </div>
  );
});

SearchInput.displayName = 'SearchInput';

export default SearchInput;
