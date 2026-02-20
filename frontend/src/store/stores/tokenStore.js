/**
 * Token Store - Domain-specific store for token management
 * Implements normalized state structure for optimal performance
 */

import { create } from 'zustand';
import api from '../../services/api';
import { OPERATION_TYPES, LOADING_STATES, TOKEN_STATUS } from '../types';
import useLoadingStore from './loadingStore';

// Normalized token state structure
const createNormalizedTokenState = () => ({
  byId: {},           // { [tokenId]: Token }
  allIds: [],         // [tokenId1, tokenId2, ...]
  byCreator: {},      // { [creatorWallet]: [tokenId1, tokenId2, ...] }
  byStatus: {},       // { [status]: [tokenId1, tokenId2, ...] }
  byChain: {},        // { [chain]: [tokenId1, tokenId2, ...] }
  bySymbol: {},       // { [symbol]: tokenId }
  byAddress: {}       // { [address]: tokenId }
});

// Helper functions for normalized state
const addTokenToNormalizedState = (state, token) => {
  const { byId, allIds, byCreator, byStatus, byChain, bySymbol, byAddress } = state;
  
  // Derive a stable token identifier compatible with legacy and new API shapes
  const tokenId = token._id || token.id || token.address || token.contract || token.placeholderTokenAddress || token.mint || token.tokenAddress || token.symbol || `${token.name || 'token'}-${token.createdAt || ''}`;
  
  // Add to main storage
  byId[tokenId] = token;
  
  // Add to allIds if not already present
  if (!allIds.includes(tokenId)) {
    allIds.push(tokenId);
  }
  
  // Add to creator index
  if (token.creatorWallet) {
    if (!byCreator[token.creatorWallet]) {
      byCreator[token.creatorWallet] = [];
    }
    if (!byCreator[token.creatorWallet].includes(tokenId)) {
      byCreator[token.creatorWallet].push(tokenId);
    }
  }
  
  // Add to status index
  if (token.status) {
    if (!byStatus[token.status]) {
      byStatus[token.status] = [];
    }
    if (!byStatus[token.status].includes(tokenId)) {
      byStatus[token.status].push(tokenId);
    }
  }
  
  // Add to chain index
  if (token.chain) {
    if (!byChain[token.chain]) {
      byChain[token.chain] = [];
    }
    if (!byChain[token.chain].includes(tokenId)) {
      byChain[token.chain].push(tokenId);
    }
  }
  
  // Add to symbol index
  if (token.symbol) {
    bySymbol[token.symbol.toUpperCase()] = tokenId;
  }
  
  // Add to address index
  if (token.address) {
    byAddress[token.address] = tokenId;
  }
};

const removeTokenFromNormalizedState = (state, tokenId) => {
  const { byId, allIds, byCreator, byStatus, byChain, bySymbol, byAddress } = state;
  const token = byId[tokenId];
  
  if (!token) return;
  
  // Remove from main storage
  delete byId[tokenId];
  
  // Remove from allIds
  const allIdsIndex = allIds.indexOf(tokenId);
  if (allIdsIndex > -1) {
    allIds.splice(allIdsIndex, 1);
  }
  
  // Remove from creator index
  if (token.creatorWallet && byCreator[token.creatorWallet]) {
    const creatorIndex = byCreator[token.creatorWallet].indexOf(tokenId);
    if (creatorIndex > -1) {
      byCreator[token.creatorWallet].splice(creatorIndex, 1);
    }
    if (byCreator[token.creatorWallet].length === 0) {
      delete byCreator[token.creatorWallet];
    }
  }
  
  // Remove from status index
  if (token.status && byStatus[token.status]) {
    const statusIndex = byStatus[token.status].indexOf(tokenId);
    if (statusIndex > -1) {
      byStatus[token.status].splice(statusIndex, 1);
    }
    if (byStatus[token.status].length === 0) {
      delete byStatus[token.status];
    }
  }
  
  // Remove from chain index
  if (token.chain && byChain[token.chain]) {
    const chainIndex = byChain[token.chain].indexOf(tokenId);
    if (chainIndex > -1) {
      byChain[token.chain].splice(chainIndex, 1);
    }
    if (byChain[token.chain].length === 0) {
      delete byChain[token.chain];
    }
  }
  
  // Remove from symbol index
  if (token.symbol) {
    delete bySymbol[token.symbol.toUpperCase()];
  }
  
  // Remove from address index
  if (token.address) {
    delete byAddress[token.address];
  }
};

const useTokenStore = create((set, get) => ({
  // === STATE ===
  
  // Normalized token state
  normalizedTokens: createNormalizedTokenState(),
  cacheTimestamps: {}, // { [tokenId]: number }
  cacheTTLms: 60000, // 60s TTL to reduce unnecessary refetches
  
  // Selected token
  selectedToken: null,
  
  // Loading states
  isLoading: false,
  isRefreshing: false,
  lastFetch: null,
  
  // Error state
  error: null,
  
  // Filters and sorting
  filters: {
    status: null,
    chain: null,
    creator: null,
    search: ''
  },
  
  sortBy: {
    field: 'trending',
    direction: 'desc'
  },
  
  // Pagination
  pagination: {
    page: 1,
    limit: 50,
    total: 0,
    hasMore: true
  },
  
  // === COMPUTED SELECTORS ===
  
  // Get all tokens (for backward compatibility)
  tokens: () => {
    const state = get();
    return state.normalizedTokens.allIds.map(id => state.normalizedTokens.byId[id]);
  },
  
  // Get token by ID
  getTokenById: (id) => {
    const state = get();
    return state.normalizedTokens.byId[id] || null;
  },
  
  // Get tokens by creator
  getTokensByCreator: (creatorWallet) => {
    const state = get();
    const tokenIds = state.normalizedTokens.byCreator[creatorWallet] || [];
    return tokenIds.map(id => state.normalizedTokens.byId[id]);
  },
  
  // Get tokens by status
  getTokensByStatus: (status) => {
    const state = get();
    const tokenIds = state.normalizedTokens.byStatus[status] || [];
    return tokenIds.map(id => state.normalizedTokens.byId[id]);
  },
  
  // Get tokens by chain
  getTokensByChain: (chain) => {
    const state = get();
    const tokenIds = state.normalizedTokens.byChain[chain] || [];
    return tokenIds.map(id => state.normalizedTokens.byId[id]);
  },
  
  // Get token by symbol
  getTokenBySymbol: (symbol) => {
    const state = get();
    const tokenId = state.normalizedTokens.bySymbol[symbol?.toUpperCase()];
    return tokenId ? state.normalizedTokens.byId[tokenId] : null;
  },
  
  // Get token by address
  getTokenByAddress: (address) => {
    const state = get();
    const tokenId = state.normalizedTokens.byAddress[address];
    return tokenId ? state.normalizedTokens.byId[tokenId] : null;
  },

  isFreshByAddress: (address) => {
    const state = get();
    const id = state.normalizedTokens.byAddress[address];
    if (!id) return false;
    const ts = state.cacheTimestamps[id];
    if (!ts) return false;
    return Date.now() - ts < state.cacheTTLms;
  },
  
  // Get filtered and sorted tokens
  getFilteredTokens: () => {
    const state = get();
    let tokens = state.tokens();

    // Apply filters
    if (state.filters.status) {
      tokens = tokens.filter(token => token.status === state.filters.status);
    }
    if (state.filters.chain) {
      tokens = tokens.filter(token => token.chain === state.filters.chain);
    }
    if (state.filters.creator) {
      tokens = tokens.filter(token => token.creatorWallet === state.filters.creator);
    }

    // Flexible search filter
    if (state.filters.search && state.filters.search.trim()) {
      const searchLower = state.filters.search.toLowerCase().trim();
      
      tokens = tokens.filter(token => {
        const nameMatch = (token.name || '').toLowerCase().includes(searchLower);
        const symbolMatch = (token.symbol || '').toLowerCase().includes(searchLower);
        const contractMatch = (token.contract || '').toLowerCase().includes(searchLower);
        const placeholderMatch = (token.placeholderTokenAddress || '').toLowerCase().includes(searchLower);
        const idMatch = (token._id || token.id || '').toLowerCase().includes(searchLower);
        const addressMatch = (token.address || '').toLowerCase().includes(searchLower);
        return nameMatch || symbolMatch || contractMatch || placeholderMatch || idMatch || addressMatch;
      });
    }

    // Custom sorting logic
    switch (state.sortBy.field) {
      case 'featured':
        tokens.sort((a, b) => (b.txCount ?? b.tx ?? b.transactions ?? 0) - (a.txCount ?? a.tx ?? a.transactions ?? 0));
        break;
      case 'trending':
        tokens.sort((a, b) => {
          const aMetrics = a.trendingMetrics || { buyCount60min: 0, volume60min: 0, priceGrowth60min: 0 };
          const bMetrics = b.trendingMetrics || { buyCount60min: 0, volume60min: 0, priceGrowth60min: 0 };
          const aScore = (aMetrics.buyCount60min * 0.5) + (aMetrics.volume60min * 0.3) + (Math.max(aMetrics.priceGrowth60min, 0) * 0.2);
          const bScore = (bMetrics.buyCount60min * 0.5) + (bMetrics.volume60min * 0.3) + (Math.max(bMetrics.priceGrowth60min, 0) * 0.2);
          return bScore - aScore;
        });
        break;
      case 'market_cap':
        tokens.sort((a, b) => (b.marketCap24h || 0) - (a.marketCap24h || 0));
        break;
      case 'last_trade':
        tokens.sort((a, b) => new Date(b.lastTrade || b.updatedAt || 0) - new Date(a.lastTrade || a.updatedAt || 0));
        break;
      case 'volume_24h':
        tokens.sort((a, b) => (b.volume24h || 0) - (a.volume24h || 0));
        break;
      case 'price_change_24h':
        tokens.sort((a, b) => (b.priceChange24h || 0) - (a.priceChange24h || 0));
        break;
      case 'holders':
        tokens.sort((a, b) => b.totalHolders - a.totalHolders);
        break;
      case 'recent':
        tokens.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
        break;
      default:
        tokens.sort((a, b) => (b.txCount ?? b.tx ?? b.transactions ?? 0) - (a.txCount ?? a.tx ?? a.transactions ?? 0));
    }
    return tokens;
  },
  
  // === ACTIONS ===
  
  // Fetch tokens
  fetchTokens: async (options = {}) => {
    const operation = OPERATION_TYPES.FETCH_TOKENS;
    
    try {
      set({ 
        isLoading: true, 
        error: null 
      });
      
      const tokens = await api.getTokens(options);
      
      // Unwrap possible shapes from legacy/new backends
      const tokenArray = Array.isArray(tokens)
        ? tokens
        : Array.isArray(tokens?.data)
          ? tokens.data
          : Array.isArray(tokens?.tokens)
            ? tokens.tokens
            : [];
      
      // Normalize tokens
      const normalizedState = createNormalizedTokenState();
      tokenArray.forEach(token => {
        addTokenToNormalizedState(normalizedState, token);
      });
      
      // Build fresh cache timestamps for all normalized tokens
      const newCacheTimestamps = { ...get().cacheTimestamps };
      for (const id of normalizedState.allIds) {
        newCacheTimestamps[id] = Date.now();
      }

      set({
        normalizedTokens: normalizedState,
        cacheTimestamps: newCacheTimestamps,
        isLoading: false,
        lastFetch: Date.now(),
        pagination: {
          ...get().pagination,
          total: tokenArray.length
        }
      });
      
      // Mark tokens as loaded in the loading store
      const { markContentLoaded } = useLoadingStore.getState();
      markContentLoaded('tokens');
      
      console.log('✅ Tokens fetched:', tokenArray.length);
      
    } catch (error) {
      console.error('❌ Failed to fetch tokens:', error);
      set({ 
        isLoading: false, 
        error: error.message 
      });
      throw error;
    }
  },
  
  // Refresh tokens
  refreshTokens: async () => {
    set({ isRefreshing: true });
    try {
      await get().fetchTokens();
    } finally {
      set({ isRefreshing: false });
    }
  },
  
  // Add token
  addToken: (token) => {
    set(state => {
      const newNormalizedState = { ...state.normalizedTokens };
      addTokenToNormalizedState(newNormalizedState, token);
      const id = token._id || token.id;
      return {
        normalizedTokens: newNormalizedState,
        cacheTimestamps: { ...(state.cacheTimestamps || {}), [id]: Date.now() },
        pagination: {
          ...state.pagination,
          total: state.pagination.total + 1
        }
      };
    });
  },
  
  // Update token
  updateToken: (tokenId, updates) => {
    set(state => {
      const newNormalizedState = { ...state.normalizedTokens };
      
      // Remove old token from indexes
      removeTokenFromNormalizedState(newNormalizedState, tokenId);
      
      // Update token data
      const updatedToken = {
        ...newNormalizedState.byId[tokenId],
        ...updates
      };
      
      // Add updated token to indexes
      addTokenToNormalizedState(newNormalizedState, updatedToken);
      
      return { 
        normalizedTokens: newNormalizedState,
        cacheTimestamps: { ...(state.cacheTimestamps || {}), [tokenId]: Date.now() }
      };
    });
  },
  
  // Remove token
  removeToken: (tokenId) => {
    set(state => {
      const newNormalizedState = { ...state.normalizedTokens };
      removeTokenFromNormalizedState(newNormalizedState, tokenId);
      
      return {
        normalizedTokens: newNormalizedState,
        pagination: {
          ...state.pagination,
          total: Math.max(0, state.pagination.total - 1)
        }
      };
    });
  },
  
  // Set tokens (legacy compatibility)
  setTokens: (tokens) => {
    if (!Array.isArray(tokens)) {
      console.error('[TokenStore] setTokens called with non-array:', tokens);
      return;
    }
    const normalizedState = createNormalizedTokenState();
    tokens.forEach(token => {
      addTokenToNormalizedState(normalizedState, token);
    });
    // Mark all provided tokens as fresh in cache
    const newCacheTimestamps = { ...get().cacheTimestamps };
    for (const id of normalizedState.allIds) {
      newCacheTimestamps[id] = Date.now();
    }
    set({
      normalizedTokens: normalizedState,
      cacheTimestamps: newCacheTimestamps,
      pagination: {
        ...get().pagination,
        total: tokens.length
      }
    });
  },
  
  // Select token
  selectToken: (token) => {
    set({ selectedToken: token });
  },
  
  // Clear selected token
  clearSelectedToken: () => {
    set({ selectedToken: null });
  },
  
  // Set filters
  setFilters: (filters) => {
    set(state => ({
      filters: { ...state.filters, ...filters },
      pagination: { ...state.pagination, page: 1 } // Reset to first page
    }));
  },
  
  // Clear filters
  clearFilters: () => {
    set({
      filters: {
        status: null,
        chain: null,
        creator: null,
        search: ''
      },
      pagination: { ...get().pagination, page: 1 }
    });
  },
  
  // Set sort
  setSort: (field, direction = 'desc') => {
    set({ sortBy: { field, direction } });
  },
  
  // Set pagination
  setPagination: (pagination) => {
    set(state => ({
      pagination: { ...state.pagination, ...pagination }
    }));
  },
  
  // Clear error
  clearError: () => {
    set({ error: null });
  },
  
  // Get token statistics
  getTokenStats: () => {
    const state = get();
    const tokens = state.tokens;
    
    return {
      total: tokens.length,
      byStatus: Object.keys(state.normalizedTokens.byStatus).reduce((acc, status) => {
        acc[status] = state.normalizedTokens.byStatus[status].length;
        return acc;
      }, {}),
      byChain: Object.keys(state.normalizedTokens.byChain).reduce((acc, chain) => {
        acc[chain] = state.normalizedTokens.byChain[chain].length;
        return acc;
      }, {}),
      graduated: tokens.filter(t => t.graduated).length,
      flagged: tokens.filter(t => t.flagged).length,
      totalMarketCap: tokens.reduce((sum, t) => sum + (t.marketCap || 0), 0),
      totalVolume: tokens.reduce((sum, t) => sum + (t.volumeTotal || 0), 0)
    };
  }
}));

export default useTokenStore; 