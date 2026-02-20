import {
  Connection,
  PublicKey
} from '@solana/web3.js';
import {
  TOKEN_PROGRAM_ID,
  getMint,
  Mint
} from '@solana/spl-token';
import { ApiService, ApiToken, PulseMetrics } from './api-client';

// ============================================================================
// TYPES & INTERFACES
// ============================================================================

export interface TokenInfo extends ApiToken {
  mint: PublicKey;
  programId: PublicKey;
  supply: bigint;
  decimals: number;
  freezeAuthority?: PublicKey;
  mintAuthority?: PublicKey;
  isInitialized: boolean;
  // Additional TrustFUN-specific fields
  status?: string;
  poolAddress?: string;
  createdAt?: string;
  creator?: string;
  pulseMetrics?: PulseMetrics;
}

export interface TokenList {
  name: string;
  timestamp: string;
  version: {
    major: number;
    minor: number;
    patch: number;
  };
  tokens: TokenInfo[];
  keywords?: string[];
}

export interface TokenMap {
  [mintAddress: string]: TokenInfo;
}

export interface MintGroup {
  [groupName: string]: PublicKey[];
}

export interface TokenSearchFilters {
  query?: string;
  tags?: string[];
  programId?: PublicKey;
  status?: string;
  creator?: string;
  minSupply?: bigint;
  maxSupply?: bigint;
  sortBy?: 'name' | 'symbol' | 'supply' | 'created' | 'volume';
  sortOrder?: 'asc' | 'desc';
  limit?: number;
  offset?: number;
}

export interface TokenSearchResult {
  tokens: TokenInfo[];
  total: number;
  hasMore: boolean;
  query: string;
  filters: TokenSearchFilters;
}

// ============================================================================
// TOKEN DISCOVERY SERVICE
// ============================================================================

export class TokenDiscoveryService {
  private connection: Connection;
  private api: ApiService;

  // Cached data (like Raydium's pattern)
  private _tokenList: TokenList | null = null;
  private _tokenMap: TokenMap = {};
  private _mintGroups: MintGroup = {};
  private lastUpdate: number = 0;

  // Cache settings
  private readonly CACHE_DURATION = 5 * 60 * 1000; // 5 minutes
  private readonly MAX_CACHE_SIZE = 10000;

  constructor(
    connection: Connection,
    api: ApiService
  ) {
    this.connection = connection;
    this.api = api;
  }

  // ============================================================================
  // CORE PROPERTIES (like Raydium's tokenList/tokenMap)
  // ============================================================================

  /**
   * Get the cached token list (like Raydium's tokenList)
   */
  get tokenList(): TokenInfo[] {
    return this._tokenList?.tokens || [];
  }

  /**
   * Get the cached token map (like Raydium's tokenMap)
   */
  get tokenMap(): TokenMap {
    return this._tokenMap;
  }

  /**
   * Get mint groups (like Raydium's mintGroup)
   */
  get mintGroup(): MintGroup {
    return this._mintGroups;
  }

  /**
   * Check if cache is stale
   */
  private isCacheStale(): boolean {
    return Date.now() - this.lastUpdate > this.CACHE_DURATION;
  }

  // ============================================================================
  // TOKEN INFORMATION RETRIEVAL
  // ============================================================================

  /**
   * Get token information by mint address (like Raydium's getTokenInfo)
   */
  async getTokenInfo(mint: PublicKey): Promise<TokenInfo | null> {
    const mintAddress = mint.toString();

    // Check cache first
    if (this._tokenMap[mintAddress] && !this.isCacheStale()) {
      return this._tokenMap[mintAddress];
    }

    try {
      // Try to get from API first (faster)
      const apiTokens = await this.api.getTokenInfo([mintAddress]);
      if (apiTokens.success && apiTokens.data[mintAddress]) {
        const apiToken = apiTokens.data[mintAddress];
        const tokenInfo = await this.enrichTokenInfo(apiToken, mint);
        this.cacheTokenInfo(tokenInfo);
        return tokenInfo;
      }

      // Fallback to RPC for on-chain data
      const rpcTokenInfo = await this.getTokenInfoFromRpc(mint);
      if (rpcTokenInfo) {
        this.cacheTokenInfo(rpcTokenInfo);
        return rpcTokenInfo;
      }

      return null;
    } catch (error) {
      console.error('Failed to get token info:', error);
      return null;
    }
  }

  /**
   * Get token information from RPC (fallback method)
   */
  private async getTokenInfoFromRpc(mint: PublicKey): Promise<TokenInfo | null> {
    try {
      const mintInfo = await getMint(this.connection, mint);

      // Create basic token info from RPC data
      const tokenInfo: TokenInfo = {
        mint,
        address: mint.toString(),
        symbol: 'UNKNOWN',
        name: 'Unknown Token',
        decimals: mintInfo.decimals,
        logoURI: undefined,
        tags: [],
        programId: TOKEN_PROGRAM_ID,
        supply: mintInfo.supply,
        freezeAuthority: mintInfo.freezeAuthority || undefined,
        mintAuthority: mintInfo.mintAuthority || undefined,
        isInitialized: mintInfo.isInitialized
      };

      return tokenInfo;
    } catch (error) {
      console.error('Failed to get token info from RPC:', error);
      return null;
    }
  }

  /**
   * Enrich API token data with on-chain information
   */
  private async enrichTokenInfo(apiToken: ApiToken, mint: PublicKey): Promise<TokenInfo> {
    try {
      const mintInfo = await getMint(this.connection, mint);

      const tokenInfo: TokenInfo = {
        ...apiToken,
        mint,
        programId: TOKEN_PROGRAM_ID,
        supply: mintInfo.supply,
        decimals: mintInfo.decimals,
        freezeAuthority: mintInfo.freezeAuthority || undefined,
        mintAuthority: mintInfo.mintAuthority || undefined,
        isInitialized: mintInfo.isInitialized
      };

      return tokenInfo;
    } catch {
      // Return API data only if RPC fails
      return {
        ...apiToken,
        mint,
        programId: TOKEN_PROGRAM_ID,
        supply: BigInt(0),
        decimals: apiToken.decimals,
        isInitialized: true
      };
    }
  }

  /**
   * Cache token information
   */
  private cacheTokenInfo(tokenInfo: TokenInfo): void {
    const mintAddress = tokenInfo.mint.toString();

    // Update token map
    this._tokenMap[mintAddress] = tokenInfo;

    // Limit cache size
    const keys = Object.keys(this._tokenMap);
    if (keys.length > this.MAX_CACHE_SIZE) {
      // Remove oldest entries (simple FIFO)
      const toRemove = keys.slice(0, keys.length - this.MAX_CACHE_SIZE);
      toRemove.forEach(key => delete this._tokenMap[key]);
    }

    this.lastUpdate = Date.now();
  }

  // ============================================================================
  // TOKEN LIST MANAGEMENT
  // ============================================================================

  /**
   * Load token list from API (like Raydium's token list loading)
   */
  async loadTokenList(forceRefresh: boolean = false): Promise<TokenList> {
    if (!forceRefresh && this._tokenList && !this.isCacheStale()) {
      return this._tokenList;
    }

    try {
      const apiResponse = await this.api.getTokenList();

      // Convert API tokens to TokenInfo format
      const tokens: TokenInfo[] = [];
      for (const apiToken of apiResponse) {
        try {
          const mint = new PublicKey(apiToken.address);
          const tokenInfo = await this.enrichTokenInfo(apiToken, mint);
          tokens.push(tokenInfo);
          this.cacheTokenInfo(tokenInfo);
        } catch (error) {
          console.warn(`Failed to load token ${apiToken.address}:`, error);
          // Still include basic info
          tokens.push({
            ...apiToken,
            mint: new PublicKey(apiToken.address),
            programId: TOKEN_PROGRAM_ID,
            supply: BigInt(0),
            decimals: apiToken.decimals,
            isInitialized: true
          });
        }
      }

      this._tokenList = {
        name: 'TrustFUN Token List',
        timestamp: new Date().toISOString(),
        version: { major: 1, minor: 0, patch: 0 },
        tokens,
        keywords: ['trustfun', 'solana', 'defi']
      };

      // Update mint groups
      this.updateMintGroups();

      return this._tokenList;
    } catch (error) {
      console.error('Failed to load token list:', error);
      throw error;
    }
  }

  /**
   * Update mint groups based on token tags
   */
  private updateMintGroups(): void {
    this._mintGroups = {};

    for (const token of this._tokenList?.tokens || []) {
      const tags = token.tags || [];

      // Group by tags
      for (const tag of tags) {
        if (!this._mintGroups[tag]) {
          this._mintGroups[tag] = [];
        }
        this._mintGroups[tag].push(token.mint);
      }

      // Default groups
      if (token.status === 'graduated') {
        if (!this._mintGroups.graduated) this._mintGroups.graduated = [];
        this._mintGroups.graduated.push(token.mint);
      }

      if (token.status === 'active') {
        if (!this._mintGroups.active) this._mintGroups.active = [];
        this._mintGroups.active.push(token.mint);
      }
    }
  }

  // ============================================================================
  // TOKEN SEARCH & FILTERING
  // ============================================================================

  /**
   * Search tokens with advanced filtering
   */
  async searchTokens(filters: TokenSearchFilters = {}): Promise<TokenSearchResult> {
    // Ensure we have fresh data
    await this.loadTokenList();

    let tokens = [...this._tokenList!.tokens];

    // Apply filters
    if (filters.query) {
      const query = filters.query.toLowerCase();
      tokens = tokens.filter(token =>
        token.name.toLowerCase().includes(query) ||
        token.symbol.toLowerCase().includes(query) ||
        token.address.toLowerCase().includes(query)
      );
    }

    if (filters.tags && filters.tags.length > 0) {
      tokens = tokens.filter(token =>
        token.tags && token.tags.some(tag => filters.tags!.includes(tag))
      );
    }

    if (filters.programId) {
      tokens = tokens.filter(token =>
        token.programId.equals(filters.programId!)
      );
    }

    if (filters.status) {
      tokens = tokens.filter(token => token.status === filters.status);
    }

    if (filters.creator) {
      tokens = tokens.filter(token => token.creator === filters.creator);
    }

    if (filters.minSupply !== undefined) {
      tokens = tokens.filter(token => token.supply >= filters.minSupply!);
    }

    if (filters.maxSupply !== undefined) {
      tokens = tokens.filter(token => token.supply <= filters.maxSupply!);
    }

    // Apply sorting
    if (filters.sortBy) {
      tokens.sort((a, b) => {
        let aValue: any, bValue: any;

        switch (filters.sortBy) {
          case 'name':
            aValue = a.name.toLowerCase();
            bValue = b.name.toLowerCase();
            break;
          case 'symbol':
            aValue = a.symbol.toLowerCase();
            bValue = b.symbol.toLowerCase();
            break;
          case 'supply':
            aValue = a.supply;
            bValue = b.supply;
            break;
          case 'created':
            aValue = a.createdAt ? new Date(a.createdAt).getTime() : 0;
            bValue = b.createdAt ? new Date(b.createdAt).getTime() : 0;
            break;
          case 'volume':
            aValue = a.pulseMetrics?.volume24h || 0;
            bValue = b.pulseMetrics?.volume24h || 0;
            break;
          default:
            return 0;
        }

        if (filters.sortOrder === 'desc') {
          return bValue > aValue ? 1 : bValue < aValue ? -1 : 0;
        } else {
          return aValue > bValue ? 1 : aValue < bValue ? -1 : 0;
        }
      });
    }

    // Apply pagination
    const total = tokens.length;
    const offset = filters.offset || 0;
    const limit = filters.limit || 50;
    const paginatedTokens = tokens.slice(offset, offset + limit);
    const hasMore = offset + limit < total;

    // Enrich with pulse metrics if available
    for (const token of paginatedTokens) {
      if (!token.pulseMetrics && token.address) {
        try {
          const pulseData = await this.api.getTokenPulseMetrics(token.address);
          if (pulseData.success) {
            token.pulseMetrics = pulseData.data;
          }
        } catch {
          // Ignore pulse metrics errors
        }
      }
    }

    return {
      tokens: paginatedTokens,
      total,
      hasMore,
      query: filters.query || '',
      filters
    };
  }

  // ============================================================================
  // UTILITY METHODS
  // ============================================================================

  /**
   * Get tokens by creator address
   */
  async getTokensByCreator(creator: string, filters?: TokenSearchFilters): Promise<TokenInfo[]> {
    return (await this.searchTokens({ ...filters, creator })).tokens;
  }

  /**
   * Get graduated tokens (tokens that have migrated to DEX)
   */
  async getGraduatedTokens(filters?: TokenSearchFilters): Promise<TokenInfo[]> {
    return (await this.searchTokens({ ...filters, status: 'graduated' })).tokens;
  }

  /**
   * Get active tokens (still in bonding curve phase)
   */
  async getActiveTokens(filters?: TokenSearchFilters): Promise<TokenInfo[]> {
    return (await this.searchTokens({ ...filters, status: 'active' })).tokens;
  }

  /**
   * Get trending tokens by volume
   */
  async getTrendingTokens(limit: number = 50): Promise<TokenInfo[]> {
    const result = await this.searchTokens({
      sortBy: 'volume',
      sortOrder: 'desc',
      limit
    });
    return result.tokens;
  }

  /**
   * Get recently created tokens
   */
  async getRecentTokens(limit: number = 50): Promise<TokenInfo[]> {
    const result = await this.searchTokens({
      sortBy: 'created',
      sortOrder: 'desc',
      limit
    });
    return result.tokens;
  }

  /**
   * Refresh token cache
   */
  async refreshCache(): Promise<void> {
    this._tokenList = null;
    this._tokenMap = {};
    this._mintGroups = {};
    this.lastUpdate = 0;

    await this.loadTokenList(true);
  }

  /**
   * Check if token exists
   */
  async tokenExists(mint: PublicKey): Promise<boolean> {
    const tokenInfo = await this.getTokenInfo(mint);
    return tokenInfo !== null;
  }

  /**
   * Get token supply
   */
  async getTokenSupply(mint: PublicKey): Promise<bigint> {
    const tokenInfo = await this.getTokenInfo(mint);
    return tokenInfo?.supply || BigInt(0);
  }

  /**
   * Get token decimals
   */
  async getTokenDecimals(mint: PublicKey): Promise<number> {
    const tokenInfo = await this.getTokenInfo(mint);
    return tokenInfo?.decimals || 0;
  }
}
