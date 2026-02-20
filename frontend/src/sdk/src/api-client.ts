import axios, { AxiosInstance } from 'axios';
import { PublicKey } from '@solana/web3.js';

// Simple logger utility
function createLogger(name: string) {
  return {
    debug: (message: string, ...args: any[]) => {
      if (process.env.NODE_ENV === 'development') {
        console.debug(`[${name}] ${message}`, ...args);
      }
    },
    error: (message: string, ...args: any[]) => {
      console.error(`[${name}] ${message}`, ...args);
    }
  };
}

// ============================================================================
// API TYPES & INTERFACES
// ============================================================================

export interface ApiToken {
  address: string;
  symbol: string;
  name: string;
  decimals: number;
  logoURI?: string;
  tags?: string[];
  // Additional fields that backend returns
  description?: string;
  image?: string;
  marketCap?: number;
  volumeTotal?: number;
  currentPrice?: number;
  progress?: number;
  bondingCurvePercent?: number;
  graduated?: boolean;
  status?: string;
  creator?: string;
  creatorWallet?: string;
  createdAt?: string;
  updatedAt?: string;
  nsfw?: boolean;
}

export interface ApiTokenList {
  name: string;
  timestamp: string;
  version: {
    major: number;
    minor: number;
    patch: number;
  };
  tokens: ApiToken[];
}

export interface ApiPoolInfo {
  id: string;
  mintA: {
    address: string;
    symbol: string;
    name: string;
    decimals: number;
  };
  mintB: {
    address: string;
    symbol: string;
    name: string;
    decimals: number;
  };
  price: number;
  mintAmountA: number;
  mintAmountB: number;
  feeRate: number;
  openTime: string;
  programId: string;
  ammConfig: {
    id: string;
    index: number;
    protocolFeeRate: number;
    tradeFeeRate: number;
    tickSpacing: number;
    fundFeeRate: number;
  };
}

export interface ApiPoolListResponse {
  success: boolean;
  data: {
    count: number;
    data: ApiPoolInfo[];
    hasNextPage: boolean;
  };
}

export interface ApiTokenResponse {
  success: boolean;
  data: {
    [mint: string]: ApiToken;
  };
}

export interface PulseMetrics {
  tokenId: string;
  price: number;
  marketCap: number;
  volume24h: number;
  holders: number;
  liquidity: number;
  progress: number;
  buyTxCount: number;
  sellTxCount: number;
  txCount24h: number;
  createdAt: string;
}

export interface PulseMetricsResponse {
  success: boolean;
  data: PulseMetrics[];
  pagination?: {
    page: number;
    limit: number;
    total: number;
    pages: number;
  };
}

export interface ApiConfig {
  baseURL?: string;
  timeout?: number;
  logRequests?: boolean;
}

export interface PoolListFilters {
  page?: number;
  limit?: number;
  sort?: 'volume' | 'liquidity' | 'price' | 'created';
  order?: 'asc' | 'desc';
  search?: string;
  creator?: string;
}

export interface TokenAnalytics {
  tokenId: string;
  holders: number;
  volume24h: number;
  txCount24h: number;
  price: number;
  marketCap: number;
}

// ============================================================================
// API CLIENT SERVICE
// ============================================================================

export class ApiService {
  private api: AxiosInstance;
  private logRequests: boolean;
  private logger = createLogger('Trustfun_Api');

  constructor(config: ApiConfig = {}) {
    this.logRequests = config.logRequests || false;

    this.api = axios.create({
      baseURL: config.baseURL || 'https://api.Trustfun.xyz',
      timeout: config.timeout || 10000,
      headers: {
        'Content-Type': 'application/json',
      },
    });

    this.setupInterceptors();
  }

  private setupInterceptors() {
    // Request interceptor
    this.api.interceptors.request.use(
      (config) => {
        if (this.logRequests) {
          this.logger.debug(`${config.method?.toUpperCase()} ${config.baseURL}${config.url}`);
        }
        return config;
      },
      (error) => {
        this.logger.error('Request failed:', error);
        return Promise.reject(error);
      }
    );

    // Response interceptor
    this.api.interceptors.response.use(
      (response) => {
        if (this.logRequests) {
          this.logger.debug(`${response.config.method?.toUpperCase()} ${response.config.url} ${response.status}`);
        }
        return response;
      },
      (error) => {
        this.logger.error(`API Error: ${error.config?.method?.toUpperCase()} ${error.config?.url}`, error.message);
        return Promise.reject(error);
      }
    );
  }

  // ============================================================================
  // TOKEN OPERATIONS
  // ============================================================================

  /**
   * Get list of all tokens
   * Backend returns array directly, not wrapped in ApiTokenList format
   */
  async getTokenList(filters?: {
    page?: number;
    limit?: number;
    search?: string;
    status?: string;
    sort?: string;
  }): Promise<ApiToken[]> {
    const params = new URLSearchParams();
    if (filters?.page) params.append('page', filters.page.toString());
    if (filters?.limit) params.append('limit', filters.limit.toString());
    if (filters?.search) params.append('search', filters.search);
    if (filters?.status) params.append('status', filters.status);
    if (filters?.sort) params.append('sort', filters.sort);

    const response = await this.api.get(`/api/tokens?${params.toString()}`);
    return response.data;
  }

  /**
   * Get token information by mint addresses
   */
  async getTokenInfo(mints: string[]): Promise<ApiTokenResponse> {
    const response = await this.api.post('/api/tokens/info', { mints });
    return response.data;
  }

  /**
   * Get single token information
   */
  async getToken(tokenId: string): Promise<{ success: boolean; data: any }> {
    const response = await this.api.get(`/api/tokens/${tokenId}`);
    return response.data;
  }

  /**
   * Get token price
   */
  async getTokenPrice(tokenId: string): Promise<{ success: boolean; data: { price: number; marketCap: number } }> {
    const response = await this.api.get(`/api/tokens/${tokenId}/price`);
    return response.data;
  }

  /**
   * Get token volume
   */
  async getTokenVolume(tokenId: string, timeframe: string = '24h'): Promise<{ success: boolean; data: { volume: number } }> {
    const response = await this.api.get(`/api/tokens/${tokenId}/volume?timeframe=${timeframe}`);
    return response.data;
  }

  // ============================================================================
  // POOL OPERATIONS (TrustX Pools - Limited Support)
  // ============================================================================

  /**
   * Get TrustX pools by token pair (for graduated tokens)
   * Note: Trustfun uses bonding curve initially, then graduates to TrustX pools
   */
  async getTrustXPools(tokenAddress: string): Promise<{ success: boolean; data: any[] }> {
    // TrustX pools are associated with graduated tokens
    const response = await this.api.get(`/api/tokens/${tokenAddress}`);
    if (response.data.success && response.data.data.graduation?.trustxPool) {
      return {
        success: true,
        data: [response.data.data.graduation.trustxPool]
      };
    }
    return { success: true, data: [] };
  }

  // ============================================================================
  // ANALYTICS & METRICS
  // ============================================================================

  /**
   * Get pulse metrics for all tokens
   */
  async getPulseMetrics(filters?: {
    page?: number;
    limit?: number;
    sort?: 'volume' | 'holders' | 'price' | 'created';
  }): Promise<PulseMetricsResponse> {
    const params = new URLSearchParams();
    if (filters?.page) params.append('page', filters.page.toString());
    if (filters?.limit) params.append('limit', filters.limit.toString());
    if (filters?.sort) params.append('sort', filters.sort);

    const response = await this.api.get(`/api/tokens/pulse-metrics?${params.toString()}`);
    return response.data;
  }

  /**
   * Get pulse metrics for specific token
   */
  async getTokenPulseMetrics(tokenId: string): Promise<{ success: boolean; data: PulseMetrics }> {
    const response = await this.api.get(`/api/tokens/pulse-metrics/${tokenId}`);
    return response.data;
  }

  /**
   * Get trending tokens (using token list with trending sort)
   */
  async getTrendingTokens(limit: number = 50): Promise<any[]> {
    // Use the token list with trending sort
    return await this.getTokenList({
      sort: 'trending',
      limit
    });
  }

  /**
   * Get market overview (using global stats)
   */
  async getMarketOverview(): Promise<{ success: boolean; data: any }> {
    // Get global statistics as market overview
    return await this.getGlobalStats();
  }

  /**
   * Get tokens by creator
   */
  async getTokensByCreator(creatorAddress: string, filters?: {
    page?: number;
    limit?: number;
    status?: string;
  }): Promise<{ success: boolean; data: any[] }> {
    const params = new URLSearchParams();
    if (filters?.page) params.append('page', filters.page.toString());
    if (filters?.limit) params.append('limit', filters.limit.toString());
    if (filters?.status) params.append('status', filters.status);

    const response = await this.api.get(`/api/tokens/creator/${creatorAddress}?${params.toString()}`);
    return response.data;
  }

  /**
   * Get token analytics counts
   */
  async getTokenAnalyticsCounts(tokenId: string): Promise<{ success: boolean; data: TokenAnalytics }> {
    const response = await this.api.get(`/api/tokens/${tokenId}/analytics-counts`);
    return response.data;
  }

  /**
   * Get token holders
   */
  async getTokenHolders(tokenId: string, filters?: {
    page?: number;
    limit?: number;
  }): Promise<{ success: boolean; data: any[] }> {
    const params = new URLSearchParams();
    if (filters?.page) params.append('page', filters.page.toString());
    if (filters?.limit) params.append('limit', filters.limit.toString());

    const response = await this.api.get(`/api/tokens/${tokenId}/holders?${params.toString()}`);
    return response.data;
  }

  // ============================================================================
  // UTILITY METHODS
  // ============================================================================

  /**
   * Search tokens by query (using token list with search parameter)
   */
  async searchTokens(query: string, limit: number = 20): Promise<any[]> {
    // Use the token list endpoint with search parameter
    return await this.getTokenList({
      search: query,
      limit
    });
  }

  /**
   * Get global statistics
   */
  async getGlobalStats(): Promise<{ success: boolean; data: any }> {
    const response = await this.api.get('/api/analytics/global-stats');
    return response.data;
  }

  /**
   * Get recent trades
   */
  async getRecentTrades(limit: number = 50): Promise<{ success: boolean; data: any[] }> {
    const response = await this.api.get(`/api/trades/recent?limit=${limit}`);
    return response.data;
  }

  /**
   * Get trade history for a token
   */
  async getTokenTradeHistory(tokenId: string, filters?: {
    page?: number;
    limit?: number;
    type?: 'buy' | 'sell' | 'all';
    timeframe?: string;
  }): Promise<{ success: boolean; data: any[] }> {
    const params = new URLSearchParams();
    if (filters?.page) params.append('page', filters.page.toString());
    if (filters?.limit) params.append('limit', filters.limit.toString());
    if (filters?.type) params.append('type', filters.type);
    if (filters?.timeframe) params.append('timeframe', filters.timeframe);

    const response = await this.api.get(`/api/tokens/${tokenId}/trades?${params.toString()}`);
    return response.data;
  }

  /**
   * Health check
   */
  async healthCheck(): Promise<{ success: boolean; data: { status: string; timestamp: string } }> {
    const response = await this.api.get('/api/health');
    return response.data;
  }
}

// ============================================================================
// UTILITY FUNCTIONS
// ============================================================================

export async function endlessRetry<T>(
  name: string,
  call: () => Promise<T>,
  interval = 1000
): Promise<T> {
  let result: T | undefined;

  while (result == undefined) {
    try {
      result = await call();
    } catch (err) {
      console.error(`Request ${name} failed, retry after ${interval} ms`, err);
      await new Promise(resolve => setTimeout(resolve, interval));
    }
  }

  return result;
}
