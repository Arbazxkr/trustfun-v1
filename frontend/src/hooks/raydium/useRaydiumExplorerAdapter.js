import { useMemo, useCallback } from 'react';
import { useRaydiumMintList } from './useRaydiumMintList';
import { useSolPrice } from '../../contexts/solPriceContext';

/**
 * Adapter hook to bridge Raydium data to ExplorerApp's expected format
 * Maps Raydium MintInfo to Trustfun token structure
 * Preserves all existing UI, filters, and trending functionality
 *
 * @param {Object} options
 * @param {string} options.sortField - Sort field from TradingContext ('trending', 'new', 'marketCap', etc.)
 * @param {string} options.search - Search query from TradingContext filters
 * @param {string} options.platformId - Platform ID filter ('Trustfun', 'Raydium', etc.)
 * @param {boolean} options.enableAnimations - Whether animations are enabled (controls refresh behavior)
 * @param {boolean} options.includeNsfw - Whether to include NSFW content
 * @param {number} options.refreshInterval - Refresh interval in ms (default: 5s)
 * @returns {Object} { tokens, isLoading, hasMore, loadMore, error, refetch }
 */
export function useRaydiumExplorerAdapter({
  sortField = 'trending',
  search = '',
  platformId = 'B9xPLpz61u7dX4q2ELuZWMb6bkodgv37aHcsfRGoLgo', // Trustfun platform ID
  enableAnimations = true,
  includeNsfw = false,
  refreshInterval = 5000,
  mintType // Optional override
} = {}) {
  const { price: solPrice } = useSolPrice();

  // Map Trustfun sort fields to Raydium sort fields
  // Note: 'graduated' and 'usd1' are handled specially, not as sort fields
  const raydiumSort = useMemo(() => {
    // USD1 filter uses hot sort (trending/most active)
    if (sortField === 'usd1') return 'hot';

    const sortMap = {
      'trending': 'hot',             // 🔥 Hot = trending/most active tokens
      'new': 'new',                  // Newest tokens
      'marketCap': 'marketCap',      // Market cap sorting
      'lastTrade': 'lastTrade',      // Last trade time
      'finishingRate': 'hot',        // ⚠️ Raydium API 500s on 'finishingRate', use 'hot' (trending) + client-side sort
      'volume': 'lastTrade'          // Fallback to lastTrade
    };
    return sortMap[sortField] || 'hot'; // Default to hot for trending
  }, [sortField]);

  // Handle graduated AND marketCap filters as mintType instead of sort
  const raydiumMintType = useMemo(() => {
    if (mintType) return mintType; // Use override if provided
    return (sortField === 'graduated' || sortField === 'marketCap') ? 'graduated' : 'default';
  }, [sortField, mintType]);

  // Fetch tokens from Raydium with platform filtering and animation control
  const {
    data: raydiumTokens,
    isLoading,
    isValidating,
    hasMore,
    loadMore,
    error,
    mutate
  } = useRaydiumMintList({
    sort: raydiumSort,
    search: search,
    mintType: raydiumMintType,
    includeNsfw: includeNsfw, // Dynamic NSFW filtering
    size: 100,
    refreshInterval: refreshInterval,
    shouldFetch: true,
    notRefresh: !enableAnimations, // Disable refresh when animations are off (like Raydium)
    platformId: platformId // Dynamic platform filtering
  });

  // Transform Raydium tokens to Trustfun format
  const transformedTokens = useMemo(() => {
    // ... (keep existing transformation logic)
    if (!raydiumTokens || raydiumTokens.length === 0) return [];

    const USD1_MINT = 'USD1ttGY1N17NEEHLmELoaybftRBUSErhqYiQzvEmuB';

    const mapped = raydiumTokens.map(token => {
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
        graduated: !!token.migrateAmmId,
        migrateAmmId: token.migrateAmmId,
        defaultCurve: token.defaultCurve,

        // Holder count (from Raydium or default)
        holderCount: token.holderCount || 0,
        holders: token.holderCount || 0,

        // Pool info
        poolId: token.poolId,
        poolInfo: token.poolInfo,

        // Platform info
        platformInfo: token.platformInfo,
        platform: 'Trustfun',

        // Socials
        socials: {
          twitter: token.twitter,
          telegram: token.telegram,
          website: token.website,
        },
        twitter: token.twitter,
        telegram: token.telegram,
        website: token.website,

        // Additional Raydium fields
        configInfo: token.configInfo,
        mintB: token.mintB,
        decimals: token.decimals,

        // Trending score (for sorting)
        trendingScore: token.finishingRate || 0,

        // Last trade timestamp
        lastTradeTime: token.lastTradeTime || token.createAt,

        // Raw Raydium data (for debugging)
        _raydiumData: token
      };
    });

    // Filter for USD1 tokens if USD1 filter is active
    // Filter out huge tokens (> $1B MC) to keep list clean
    // Also apply USD1 filter if active
    return mapped.filter(token => {
      // 1. Strict Filter: Only show tokens with default curve (Safe/Standard launches)
      if (token.defaultCurve !== true) return false;

      // 2. USD1 Filter (if active)
      if (sortField === 'usd1') {
        const USD1_MINT = 'USD1ttGY1N17NEEHLmELoaybftRBUSErhqYiQzvEmuB';
        return (
          token.mintB === USD1_MINT ||
          token.mintB?.address === USD1_MINT ||
          token.quoteMint === USD1_MINT ||
          token.configInfo?.mintB === USD1_MINT
        );
      }

      return true;
    });
  }, [raydiumTokens, solPrice, sortField]);

  // Refetch function
  const refetch = useCallback(() => {
    mutate();
  }, [mutate]);

  return {
    tokens: transformedTokens,
    // Spread all other props from Raydium hook (loadMore, hasMore, etc)
    isLoading,
    isValidating,
    hasMore,
    loadMore,
    error,
    mutate,
    refetch
  };
}

export default useRaydiumExplorerAdapter;

