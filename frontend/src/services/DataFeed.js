import { subscribeOnStream, unsubscribeFromStream, closeSocket, startSocket } from './streaming';
import { Connection } from '@solana/web3.js';

// Use Helius RPC from environment variable (with fallback)
const HELIUS_RPC_URL = typeof window !== 'undefined' && process.env.NEXT_PUBLIC_SOLANA_RPC_URL
  ? process.env.NEXT_PUBLIC_SOLANA_RPC_URL
  : 'https://mainnet.helius-rpc.com/?api-key=27c7be83-a1d6-4853-aea0-84780643f593';

const HELIUS_WS_URL = HELIUS_RPC_URL.replace('https://', 'wss://');

// Bar cache for fast loading (Raydium pattern)
// Only caches the LAST bar per pool for streaming updates
const lastBarsCache = new Map();

// Pagination tracking for historical data (Raydium pattern)
let nextPageKey = undefined;

export default class DataFeed {

  constructor({ connection, mintInfo, mintBInfo, curveType, userTimeFrame }) {

    // ✅ PERFORMANCE FIX: Reuse existing connection (Raydium pattern)
    // Creating new Connection adds 500-1000ms WebSocket handshake delay
    this.connection = connection;

    this.mintInfo = mintInfo;

    this.mintBInfo = mintBInfo;

    this.curveType = curveType;

    this.userTimeFrame = userTimeFrame;
  }

  static get configurationData() {

    return {

      supported_resolutions: ["1", "5", "15", "60", "240", "1D"],

      exchanges: [],

      symbols_types: [],

      supports_group_request: false,

      supports_marks: false,

      supports_search: false,

      supports_timescale_marks: false

    };

  }

  onReady(callback) {
    // onReady method call
    setTimeout(() => {
      callback(DataFeed.configurationData);
    }, 0);
  }

  searchSymbols(userInput, exchange, symbolType, onResultReadyCallback) {
    onResultReadyCallback([]);
  }

  resolveSymbol(symbolName, onSymbolResolvedCallback, onResolveErrorCallback) {
    // resolveSymbol method call
    try {

      if (!this.connection) {
        console.error('❌ [resolveSymbol]: No connection available!');
        onResolveErrorCallback('No connection available');
        return;
      }

      // Check if this is a birdeye symbol (format: mintAddress_quoteMint or mintAddress_quoteMint_marketcap)
      const isBirdeyeSymbol = symbolName.includes('_marketcap') || symbolName.includes('_So1111');
      const isMarketCap = symbolName.includes('_marketcap');

      // Extract token addresses from symbol name
      // Format: mintA_mintB or mintA_mintB_marketcap
      let baseMint, quoteMint;
      if (isBirdeyeSymbol) {
        const parts = symbolName.replace('_marketcap', '').split('_');
        baseMint = parts[0];
        quoteMint = parts[1] || 'So11111111111111111111111111111111111111112';
      } else {
        baseMint = symbolName;
        quoteMint = 'So11111111111111111111111111111111111111112';
      }

      if (isBirdeyeSymbol) {
        // Birdeye symbol - graduated token
        const mintInfo = this.mintInfo || {
          symbol: 'TOKEN',
          decimals: 9,
          mint: baseMint
        };

        const symbolInfo = {
          ticker: `${mintInfo.symbol || 'TOKEN'}`,
          name: symbolName,  // Keep full format for detection
          description: `${mintInfo.symbol || 'TOKEN'}`,
          type: 'birdeye data',
          session: '24x7',
          timezone: 'Etc/UTC',
          exchange: 'Trustfun',
          minmov: 1,
          // For market cap: use pricescale 1 to show raw values (formatter will handle K/M/B)
          // For price: use same high precision as non-graduated tokens for subscript notation
          pricescale: (() => {
            const scale = isMarketCap ? 1 : Math.pow(10, 9 + Math.floor((mintInfo?.decimals || 9) / 2));
            // Setting pricescale
            return scale;
          })(),
          has_intraday: true,
          has_no_volume: true,
          has_weekly_and_monthly: false,
          has_empty_bars: false,  // Allow chart to render with minimal bars
          supported_resolutions: ["1", "5", "15", "60", "240", "1D"],
          volume_precision: 4,
          data_status: 'streaming',
          format: 'price',
          visible_plots_set: 'ohlc',  // Show OHLC candles
          mintA: baseMint,  // Base token mint for birdeye API calls
          mintB: quoteMint,  // Quote token for birdeye API calls
          poolId: baseMint,  // Store actual token address
          full_name: `${mintInfo.symbol || 'TOKEN'}~Trustfun`,
          decimals: isMarketCap ? 0 : (9 + Math.floor((mintInfo?.decimals || 9) / 2))
        };

        setTimeout(() => onSymbolResolvedCallback(symbolInfo), 0);
        return;
      }

      // ✅ PERFORMANCE FIX: Use mintInfo if available, otherwise use defaults
      // This allows chart to start immediately without blocking
      const mintInfo = this.mintInfo || {
        symbol: 'TOKEN',
        decimals: 9,
        mint: symbolName
      };

      const symbolInfo = {

        ticker: `${mintInfo.symbol || 'TOKEN'}`,

        name: `${mintInfo.symbol || 'TOKEN'}`,

        description: `${mintInfo.symbol || 'TOKEN'}`,  // Token symbol only

        type: 'crypto',

        session: '24x7',

        timezone: 'Etc/UTC',

        exchange: 'Trustfun',

        minmov: 1,

        pricescale: Math.pow(10, 9 + Math.floor((mintInfo.decimals || 9) / 2)),

        has_intraday: true,

        has_no_volume: true,

        has_weekly_and_monthly: false,

        has_empty_bars: false,  // Allow chart to render with minimal bars

        supported_resolutions: ["1", "5", "15"],  // Only 1m, 5m, 15m for launchpad tokens

        volume_precision: 0,

        data_status: 'streaming',

        format: 'price',

        visible_plots_set: 'ohlc',  // Show OHLC candles

        poolId: symbolName,  // Pool ID for data fetching and streaming

        full_name: `${mintInfo.symbol || 'TOKEN'}~Trustfun`,  // Display name

        decimals: 9 + Math.floor((mintInfo.decimals || 9) / 2)  // Add decimals for price formatter

      };

      // Start WebSocket subscription for real-time updates (Raydium pattern)
      closeSocket(this.connection);
      startSocket({
        connection: this.connection,
        poolId: symbolName,
        curveType: this.curveType ?? 0,
        mintBDecimals: this.mintBInfo?.decimals ?? 9
      });

      setTimeout(() => onSymbolResolvedCallback(symbolInfo), 0);

    } catch (error) {
      console.error('❌ [resolveSymbol]: Error resolving symbol:', error);
      onResolveErrorCallback('Failed to resolve symbol: ' + error.message);
    }

  }

  async getBars(symbolInfo, resolution, periodParams, onHistoryCallback, onErrorCallback) {
    const { from, to, firstDataRequest } = periodParams;
    // getBars method call

    try {
      // Check if this is birdeye data
      const isBirdeye = symbolInfo.exchange === 'birdeye' || symbolInfo.type === 'birdeye data';

      if (isBirdeye) {
        // Use Birdeye API for graduated tokens
        return this._getBirdeyeBars(symbolInfo, resolution, from, to, firstDataRequest, onHistoryCallback, onErrorCallback);
      }

      // Use poolId for data fetching (contains the actual pool address)
      const tokenAddress = symbolInfo.poolId || symbolInfo.name.split('::')[0].split('_')[0];

      // Raydium pattern: Reset pagination on first request
      nextPageKey = firstDataRequest ? undefined : nextPageKey;

      // If not first request and no nextPageKey, we've reached the end of historical data
      if (!firstDataRequest && !nextPageKey) {
        // No more historical data available
        onHistoryCallback([], { noData: true });
        return;
      }

      // Raydium pattern: Simple and direct, no complex caching
      const intervalMap = {
        '1': '1m',
        '5': '5m',
        '15': '15m',
        '60': '1h',
        '240': '4h',
        '1D': '1d'
      };

      const interval = intervalMap[resolution] || '1m';

      // Direct call to Raydium API with pagination (domain is whitelisted)
      const url = `https://launch-history-v1.raydium.io/kline?poolId=${tokenAddress}&interval=${interval}&limit=300${nextPageKey ? `&nextPageKey=${nextPageKey}` : ''}`;
      // Fetching kline data

      const response = await fetch(url, {
        headers: {
          'Accept': 'application/json'
        },
        signal: AbortSignal.timeout(10000)
      });

      // Kline response received

      if (!response.ok) {
        const errorText = await response.text();
        console.error('❌ Kline API error:', response.status, errorText);
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      const data = await response.json();
      // Kline data received

      // Raydium API returns { success: true, data: { rows: [...], nextPageKey: ... } }
      const rows = data?.data?.rows || [];
      nextPageKey = data?.data?.nextPageKey;

      // If no rows, return noData (Raydium pattern line 138-143)
      if (!rows.length) {
        // No kline data rows returned
        onHistoryCallback([], { noData: true });
        return;
      }

      // Resolution to seconds mapping (Raydium pattern)
      const ResolutionToSeconds = {
        '1': 60,
        '5': 5 * 60,
        '15': 15 * 60,
        '60': 60 * 60,
        '240': 60 * 60 * 4,
        '1D': 60 * 60 * 24
      };
      const timeUnit = ResolutionToSeconds[resolution] || 60;

      // Raydium's bar aggregation logic (lines 145-186)
      const bars = [];
      let currentBar = undefined;

      rows.forEach((bar) => {
        const barTime = Math.floor(bar.t / timeUnit) * timeUnit;

        if (currentBar && barTime * 1000 < currentBar.time) {
          bars.push(currentBar);
          currentBar = undefined;
        }

        if (!currentBar) {
          currentBar = {
            time: barTime * 1000,
            low: Math.min(bar.o, bar.l, bar.h, bar.c),
            high: Math.max(bar.o, bar.l, bar.h, bar.c),
            open: bar.o,
            close: bar.c
          };
          return;
        }

        currentBar = {
          ...currentBar,
          close: bar.c,
          low: Math.min(bar.l, currentBar.low),
          high: Math.max(bar.h, currentBar.high)
        };
      });

      if (currentBar) bars.push(currentBar);

      // Initial pool price for first bar (Raydium uses 0.00000002799381608423)
      // For 1B supply bonding curve, initial price is ~0.000000028 SOL
      const initPoolPriceDecimal = 0.00000002799381608423;
      if (bars.length === 1) {
        bars[0].open = Math.min(initPoolPriceDecimal, bars[0].open);
        bars[0].low = Math.min(initPoolPriceDecimal, bars[0].low);
      }

      // Cache FIRST bar for streaming (Raydium caches bars[0], not last)
      if (firstDataRequest && bars.length > 0) {
        lastBarsCache.set(tokenAddress, { ...bars[0] });
      }

      // Return bars in REVERSE order (Raydium pattern line 201)
      // Returning bars
      onHistoryCallback([...bars].reverse(), { noData: false });

    } catch (error) {
      console.error('❌ [getBars] Error:', error);
      onErrorCallback(error.message);
    }
  }

  async _getBirdeyeBars(symbolInfo, resolution, from, to, firstDataRequest, onHistoryCallback, onErrorCallback) {
    try {
      const isMarketCap = symbolInfo.name.includes('_marketcap');
      const mintA = symbolInfo.mintA;
      const mintB = symbolInfo.mintB;

      // Resolution to seconds mapping (Raydium pattern)
      const ResolutionToSeconds = {
        '1': 60,
        '5': 5 * 60,
        '15': 15 * 60,
        '60': 60 * 60,
        '240': 60 * 60 * 4,
        '1D': 60 * 60 * 24
      };
      const timeUnit = ResolutionToSeconds[resolution] || 60;

      // Helper to convert SOL mint to wrapped SOL
      const solToWSol = (address) => {
        const SOL_MINT = 'So11111111111111111111111111111111111111112';
        const WSOL_MINT = 'So11111111111111111111111111111111111111112';
        return address === SOL_MINT ? WSOL_MINT : address;
      };

      // Use USDC for market cap view, otherwise use the quote token
      const USDC_MINT = 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v';
      const quoteAddress = isMarketCap ? USDC_MINT : solToWSol(mintB);

      // Map resolution to birdeye timeframe (Raydium pattern line 140)
      const frame = timeUnit >= ResolutionToSeconds['1D'] ? resolution :
        timeUnit <= ResolutionToSeconds['15'] ? `${resolution}m` : '15m';

      // Call Birdeye API directly (like Raydium) - no proxy to avoid rate limits
      const url = `https://birdeye-proxy.raydium.io/defi/ohlcv/base_quote?base_address=${solToWSol(mintA)}&quote_address=${quoteAddress}&type=${frame}&time_from=${from}&time_to=${to}`;
      // Fetching Birdeye data

      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 10000);

      const response = await fetch(url, {
        headers: { 'Accept': 'application/json' },
        signal: controller.signal
      });
      clearTimeout(timeout);

      // Birdeye response received

      if (!response.ok) {
        console.error('❌ [Birdeye] API error:', response.status, response.statusText);
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      const response_data = await response.json();
      // Birdeye API returns { success: true, data: { items: [...] } }
      // Raydium uses axios which auto-extracts, we use fetch so need to access data.data
      const data = response_data?.data || response_data;
      // Birdeye data received

      if (!data?.items?.length) {
        // No birdeye data items
        onHistoryCallback([], { noData: true });
        return;
      }

      // Raydium's bar aggregation logic (datafeedBirdeye.ts lines 158-189)
      const bars = [];
      let currentBar = undefined;
      const multiplier = isMarketCap && this.mintInfo?.supply ? this.mintInfo.supply : 1;

      data.items.forEach((bar) => {
        if (bar.unixTime >= from && bar.unixTime < to) {
          const barTime = Math.floor(bar.unixTime / timeUnit) * timeUnit;

          if (currentBar && barTime * 1000 > currentBar.time) {
            bars.push(currentBar);
            currentBar = undefined;
          }

          if (!currentBar) {
            currentBar = {
              time: barTime * 1000,
              low: bar.l * multiplier,
              high: bar.h * multiplier,
              open: bar.o * multiplier,
              close: bar.c * multiplier,
              volume: bar.vQuote
            };
            return;
          }

          currentBar = {
            ...currentBar,
            volume: (currentBar.volume || 0) + (bar.vQuote || 0),
            close: bar.c * multiplier,
            low: Math.min(bar.l * multiplier, currentBar.low),
            high: Math.max(bar.h * multiplier, currentBar.high)
          };
        }
      });

      if (currentBar) bars.push(currentBar);

      if (firstDataRequest && bars.length > 0) {
        const poolId = symbolInfo.poolId || symbolInfo.name;
        lastBarsCache.set(poolId, { ...bars[bars.length - 1] });
      }

      // Returning birdeye bars
      onHistoryCallback(bars, { noData: false });

    } catch (error) {
      console.error('[_getBirdeyeBars] Error fetching birdeye data:', error);
      onErrorCallback(error.message);
    }
  }

  subscribeBars(symbolInfo, resolution, onRealtimeCallback, subscriberUID, onResetCacheNeededCallback) {
    // Don't subscribe for birdeye data (no real-time updates for graduated tokens)
    if (symbolInfo.exchange === 'birdeye' || symbolInfo.type === 'birdeye data') {
      return;
    }

    const poolId = symbolInfo.poolId || symbolInfo.name;

    subscribeOnStream({
      symbolInfo,
      resolution,
      subscriberUID,
      // Use cached bar if available for faster initial display (Raydium pattern)
      lastDailyBar: lastBarsCache.get(poolId) || {
        time: Date.now(),
        open: 0,
        high: 0,
        low: 0,
        close: 0
      },
      curveType: this.curveType ?? 0,
      mintBDecimals: this.mintBInfo?.decimals ?? 9,
      initPrice: 0,
      onRealtimeCallback
    });
  }

  unsubscribeBars(subscriberUID) {
    unsubscribeFromStream(subscriberUID);
  }
}
