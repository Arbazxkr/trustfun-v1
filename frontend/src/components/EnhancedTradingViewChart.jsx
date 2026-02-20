import React, { useEffect, useMemo, useRef, useState } from 'react';
import './EnhancedTradingViewChart.css';
// Trustfun-style real-time streaming with Solana listeners
import { Curve, LaunchpadPool, LaunchpadPoolInfo } from '@raydium-io/raydium-sdk-v2';
import { Connection } from '@solana/web3.js';
import { createPublicKey as ToPublicKey } from '../utils/publicKey';

// Resolution to seconds mapping
const ResolutionToSeconds = {
  1: 60,
  5: 5 * 60,
  15: 15 * 60,
  60: 60 * 60,
  240: 60 * 60 * 4,
  '1D': 60 * 60 * 24
};

// Removed SOL price context - no longer needed after fixing birdeye data handling
import { formatLargeNumber, formatPriceDecimal, formatPriceWithSubscript } from '../utils/formatters';
import { useAppStore } from '../store/useAppStore';
import { Subject } from 'rxjs';
import DataFeed from '../services/DataFeed';
import { closeSocket, setArrowListener } from '../services/streaming';

import apiClient from '../services/apiClient.js'; // <- static import (prevent dynamic import race)

// Refresh coordination system (like Raydium's refreshChartSubject)
export const refreshChartSubject = new Subject();

// Chart state variables (no longer needed for arrows)

const EnhancedTradingViewChart = ({
  poolId: initialPoolId,
  height = '100%',
  id = 'tv-chart',
  birdeye,
  mintInfo,
  mintBInfo,
  curveType,
  needRefresh
}) => {
  // Client-side only component
  if (typeof window === 'undefined') {
    return (
      <div className="w-full h-full flex items-center justify-center bg-black/20 rounded-xl">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-cyan-400 mx-auto mb-4"></div>
          <p className="text-cyan-400 text-sm">Loading Trading Chart...</p>
        </div>
      </div>
    );
  }

  // Connection for datafeed
  // ✅ FIX: useAppStore is not initialized in your app, so create connection directly
  const storeConnection = useAppStore((s) => s.connection);

  const connection = useMemo(() => {
    if (storeConnection) {
      return storeConnection;
    }

    // Create connection directly since store is not initialized
    // Use Helius RPC from environment variable
    const rpcEndpoint = process.env.NEXT_PUBLIC_SOLANA_RPC_URL ||
      process.env.NEXT_PUBLIC_RPC_ENDPOINT ||
      'https://mainnet.helius-rpc.com/?api-key=27c7be83-a1d6-4853-aea0-84780643f593';
    const wsEndpoint = rpcEndpoint.replace('https://', 'wss://').replace('http://', 'ws://');

    return new Connection(rpcEndpoint, {
      commitment: 'confirmed',
      wsEndpoint: wsEndpoint
    });
  }, [storeConnection]);

  // INSTANT LOADING: Use initial poolId immediately, don't block on fetching
  // Raydium loads chart instantly with provided poolId
  const poolId = initialPoolId;

  const containerRef = useRef(null);
  const widgetRef = useRef(null);
  const datafeedRef = useRef(null);
  const isInitializing = useRef(false);
  const logoStartTimeRef = useRef(null);

  // For non-graduated tokens, always use 'price'. For graduated tokens, load from localStorage
  const [metric, setMetric] = useState(() => {
    // Non-graduated tokens always show price (no market cap available)
    if (!birdeye) return 'price';

    // Graduated tokens can switch between price and mcap
    if (typeof window !== 'undefined') {
      return localStorage.getItem('tradingView_metric') || 'mcap';
    }
    return 'mcap';
  }); // 'price' | 'mcap'
  const [currency, setCurrency] = useState(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('tradingView_currency') || 'usd';
    }
    return 'usd';
  }); // 'sol' | 'usd'
  const [isChartLoaded, setIsChartLoaded] = useState(false);
  const [reloadChartTag, setReloadChartTag] = useState(0);
  const [isDarkMode, setIsDarkMode] = useState(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('tradingView_theme') !== 'light';
    }
    return true;
  });


  // Simplified approach - no real-time connection needed

  // SOL price not needed - birdeye data is already in correct currency

  // User preferences persistence
  const [userTimeFrame, setUserTimeFrame] = useState(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('tradingView_timeFrame') || '1'; // Default to 1m (1 minute)
    }
    return '1';
  });

  const [userChartType, setUserChartType] = useState(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('tradingView_chartType') || 'Candles'; // Default to Candles
    }
    return 'Candles';
  });

  const tokenMintAddress = poolId;

  const extendedSymbol = useMemo(() => {
    const base = tokenMintAddress || '';
    if (!birdeye) return base;

    // For birdeye (graduated tokens), format is: mintA_mintB_marketcap
    // poolId format for graduated tokens is: "mintA_mintB"
    // Extract just the mintA if poolId contains underscore
    const mintA = base.includes('_') ? base.split('_')[0] : base;
    const quoteMint = 'So11111111111111111111111111111111111111112'; // SOL

    return metric === 'mcap'
      ? `${mintA}_${quoteMint}_marketcap`
      : `${mintA}_${quoteMint}`;
  }, [tokenMintAddress, birdeye, metric]);

  // ✅ PERFORMANCE FIX: Data polling (Raydium pattern)
  // Proactively check if data is available and reload chart when ready
  // Only runs when needRefresh is true (for newly created tokens)

  useEffect(() => {
    if (!poolId || birdeye || !needRefresh || !connection) return;

    const checkData = async () => {
      try {
        const isDevnet = (typeof window !== 'undefined' && (
          window.localStorage?.getItem('solana-network') === 'devnet' ||
          process.env.NEXT_PUBLIC_SOLANA_NETWORK === 'devnet'
        )) || false;

        const host = isDevnet
          ? 'https://launch-history-v1-devnet.raydium.io'
          : 'https://launch-history-v1.raydium.io';

        // Create manual abort controller for better browser compatibility
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 5000);

        const response = await fetch(`${host}/kline?poolId=${poolId}&interval=1m&limit=1`, {
          signal: controller.signal
        });
        clearTimeout(timeout);

        const data = await response.json();
        return data?.success && data?.data?.rows?.length > 0;
      } catch {
        return false;
      }
    };

    let count = 0;
    const interval = setInterval(() => {
      checkData().then((hasData) => {
        if (hasData || count++ >= 15) {
          clearInterval(interval);
          if (hasData) {
            setReloadChartTag(Date.now());
          }
        }
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [poolId, birdeye, needRefresh, connection]);

  // Format market cap values with abbreviations using the centralized formatter
  // Format market cap: USD shows K/M/B suffixes, SOL shows whole numbers
  const formatMarketCap = (value) => {
    if (!value || isNaN(value)) return '0';
    const num = Number(value);

    if (currency === 'sol') {
      // Market cap SOL: whole numbers like 29, 30 (values are already in SOL, not divided)
      return Math.round(num).toString();
    } else {
      // Market cap USD: K/M/B format (values are already divided by 1000)
      const actualValue = num * 1000;

      if (actualValue >= 1e9) {
        const billions = actualValue / 1e9;
        return billions % 1 === 0 ? `${billions}B` : `${billions.toFixed(1)}B`;
      } else if (actualValue >= 1e6) {
        const millions = actualValue / 1e6;
        return millions % 1 === 0 ? `${millions}M` : `${millions.toFixed(1)}M`;
      } else if (actualValue >= 1e3) {
        return num % 1 === 0 ? `${num}K` : `${num.toFixed(1)}K`;
      } else {
        return num % 1 === 0 ? `${num}K` : `${num.toFixed(1)}K`;
      }
    }
  };

  // Price formatting is now handled in priceFormatterFactory to match Raydium


  // INSTANT LOADING: Match Raydium - chart loads immediately with poolId
  // No blocking mechanisms or polling - data loads within chart itself


  // Main effect to initialize chart - Wait for connection (Raydium pattern)
  useEffect(() => {
    // ✅ CRITICAL: Wait for connection like Raydium (TVChart.tsx line 76)
    if (!poolId || !connection || isInitializing.current) {
      // Skipping chart init - waiting for connection
      return;
    }

    isInitializing.current = true;
    loadTradingViewLibrary();

    return () => {
      if (widgetRef.current) {
        try {
          widgetRef.current.remove();
          widgetRef.current = null;
        } catch (error) {
          console.error('Error cleaning up widget:', error);
        }
      }
      setArrowListener(undefined);
      datafeedRef.current = null;
      isInitializing.current = false;
    };
  }, [poolId, connection, reloadChartTag, mintInfo?.mint, mintBInfo?.address, curveType, metric]); // ✅ Re-init chart when metric (Price/MCap) changes

  // Update DataFeed mintInfo when it changes without reloading chart
  useEffect(() => {
    if (datafeedRef.current) {
      if (mintInfo) datafeedRef.current.mintInfo = mintInfo;
      if (mintBInfo) datafeedRef.current.mintBInfo = mintBInfo;
    }
  }, [mintInfo, mintBInfo]);

  // Update chart theme dynamically when isDarkMode changes
  useEffect(() => {
    if (!widgetRef.current) return;
    try {
      // Apply overrides immediately if widget is ready
      const applyTheme = () => {
        const themeOverrides = {
          "paneProperties.background": isDarkMode ? "#000000" : "#ffffff",
          "scalesProperties.textColor": isDarkMode ? "#ffffff" : "#1F2937",
          "scalesProperties.backgroundColor": isDarkMode ? "#000000" : "#ffffff",
          "scalesProperties.lineColor": isDarkMode ? "#2B2B43" : "#E6E6E6",
          "paneProperties.vertGridProperties.color": isDarkMode ? "rgba(255, 255, 255, 0.1)" : "rgba(0, 0, 0, 0.06)",
          "paneProperties.horzGridProperties.color": isDarkMode ? "rgba(255, 255, 255, 0.1)" : "rgba(0, 0, 0, 0.06)",
        };
        widgetRef.current.applyOverrides(themeOverrides);
      };

      // Check if ready (safe method)
      // Note: onChartReady might stack if called repeatedly, so simpler to try direct apply if we know it's loaded
      if (isChartLoaded) {
        applyTheme();
      } else {
        widgetRef.current.onChartReady(applyTheme);
      }
    } catch (e) {
      // Widget might not be fully initialized yet
    }
  }, [isDarkMode, isChartLoaded]);

  // Note: Chart now fully reloads when metric changes (see dependency in main useEffect)
  // This ensures proper pricescale is applied for Price vs MCap
  // No need for manual symbol update - full chart recreation handles it

  // Resize observer to ensure chart gets sized (prevents white screen if container was 0x0 at mount)
  useEffect(() => {
    if (!containerRef.current) return;
    const ro = new ResizeObserver(() => {
      try { if (widgetRef.current) widgetRef.current.resize(); } catch { }
    });
    if (containerRef.current) ro.observe(containerRef.current);
    return () => { try { ro?.disconnect?.(); } catch (e) { } };
  }, []);

  // Load TradingView library with optimizations
  const loadTradingViewLibrary = () => {
    if (typeof window === 'undefined') return;

    // Check if TradingView is already loaded (cache hit)
    if (window.TradingView?.widget) {
      createWidget();
      return;
    }


    // Optimized script loading with better performance
    const script = document.createElement('script');
    script.src = '/charting_library/charting_library.js';
    script.async = true;
    script.type = 'text/javascript';

    // Add preload hint for better performance
    const link = document.createElement('link');
    link.rel = 'preload';
    link.href = '/charting_library/charting_library.js';
    link.as = 'script';
    document.head.appendChild(link);

    script.onload = () => {
      createWidget();
    };
    script.onerror = (error) => {
      console.error('❌ Failed to load TradingView charting library:', error);
      setIsChartLoaded(true); // Remove loading screen even on error
      isInitializing.current = false;
    };
    document.head.appendChild(script);
  };

  const createWidget = () => {
    if (!containerRef.current) {
      console.error('❌ Container not available');
      return;
    }

    // Track logo display start time (Raydium-style UX)
    logoStartTimeRef.current = Date.now();

    // Detect Phantom wallet specifically (has rendering issues with chart symbols)
    const isPhantom = window.phantom?.solana?.isPhantom ||
      navigator.userAgent.includes('Phantom') ||
      window.location.href.includes('phantom');

    // Detect mobile/small screens (Phantom wallet, mobile browsers)
    const isMobile = window.innerWidth <= 768 || isPhantom;


    try {
      // Use the optimized TradingView widget constructor
      const Widget = window.TradingView?.widget;
      if (!Widget) {
        throw new Error('TradingView widget not available. Make sure charting_library.js is loaded.');
      }

      // Clean up existing widget
      if (widgetRef.current) {
        widgetRef.current.remove();
      }

      const symbol = extendedSymbol;

      // Sanitize timeframe for non-graduated tokens - Auto-switch to 1m if 1D/4h/1h is selected
      let interval = userTimeFrame || '1';
      if (!birdeye && !['1', '5', '15'].includes(interval)) {
        interval = '1';
        setUserTimeFrame('1');
        if (typeof window !== 'undefined') {
          localStorage.setItem('tradingView_timeFrame', '1');
        }
      }

      // Creating datafeed for symbol

      // Enhanced datafeed with real price data integration
      const datafeed = new DataFeed({
        connection,
        mintInfo,
        mintBInfo,
        curveType,
        userTimeFrame: interval
      });
      datafeedRef.current = datafeed;

      // Create widget with enhanced configuration using Widget class

      widgetRef.current = new Widget({
        symbol: symbol,
        datafeed: datafeed,
        container: containerRef.current,
        library_path: '/charting_library/',
        custom_css_url: '/tradingview-custom.css',
        locale: 'en',
        interval: interval,
        disabled_features: [
          "use_localstorage_for_settings",
          "save_chart_properties_to_local_storage",
          "volume_force_overlay",
          "create_volume_indicator_by_default",
          "header_symbol_search",
          "header_screenshot",
          "timeframes_toolbar",
          "display_market_status",  // Remove "market is open" green dot
          "symbol_info",  // Hide symbol info button (mobile friendly)
          "header_compare",  // Hide compare button (mobile friendly)
          "go_to_date",  // Hide go to date (mobile friendly)
          "chart_style_hilo"  // Remove HLC bars chart type
        ],
        enabled_features: [
          "study_templates",
          "side_toolbar_in_fullscreen_mode",
          "hide_left_toolbar_by_default",  // Hide left toolbar on small screens (Raydium pattern)
          "hide_right_toolbar"  // Hide right toolbar completely (Raydium pattern)
        ],
        time_frames: birdeye ? [
          { text: "1m", resolution: "1", description: "1 minute" },
          { text: "5m", resolution: "5", description: "5 minutes" },
          { text: "15m", resolution: "15", description: "15 minutes" },
          { text: "1h", resolution: "60", description: "1 hour" },
          { text: "4h", resolution: "240", description: "4 hours" },
          { text: "24h", resolution: "1D", description: "24 hours" }
        ] : [
          { text: "1m", resolution: "1", description: "1 minute" },
          { text: "5m", resolution: "5", description: "5 minutes" },
          { text: "15m", resolution: "15", description: "15 minutes" }
        ],
        default_interval: userTimeFrame,
        fullscreen: false,
        autosize: true,
        studies_overrides: {
          // Disable volume completely
          "volume.volume.color.0": "transparent",
          "volume.volume.color.1": "transparent",
          "volume.volume.transparency": 100
        },
        // theme: 'dark', // <- REMOVED: Let custom CSS handle all theming
        loading_screen: {
          backgroundColor: "#000000",
          foregroundColor: "#ffffff"
        },
        overrides: {

          // Pane properties
          "paneProperties.background": isDarkMode ? "#000000" : "#ffffff",
          "paneProperties.backgroundType": "solid",
          "paneProperties.vertGridProperties.color": isDarkMode ? "rgba(255, 255, 255, 0.1)" : "rgba(0, 0, 0, 0.06)",
          "paneProperties.horzGridProperties.color": isDarkMode ? "rgba(255, 255, 255, 0.1)" : "rgba(0, 0, 0, 0.06)",

          // Legend properties - keep enabled for data but hide on mobile
          "paneProperties.legendProperties.showLegend": !isMobile,  // Hide on mobile/Phantom
          "paneProperties.legendProperties.showBarChange": !isMobile,  // Hide on mobile
          "paneProperties.legendProperties.showVolume": false,
          "paneProperties.legendProperties.showSeriesTitle": true,  // Show symbol in legend
          "paneProperties.legendProperties.showSeriesOHLC": !isMobile,  // Hide on mobile
          "paneProperties.legendProperties.showPriceSource": false,
          "paneProperties.legendProperties.showStudyTitles": false,
          "paneProperties.legendProperties.showStudyArguments": false,
          "paneProperties.legendProperties.backgroundTransparency": isMobile ? 100 : 50,  // Transparent on mobile

          // Scale properties
          "scalesProperties.textColor": isDarkMode ? "#ffffff" : "#1F2937",
          "scalesProperties.backgroundColor": isDarkMode ? "#000000" : "#ffffff",
          "scalesProperties.scaleSeriesOnly": false,

          // Trustfun Brand Colors
          // Bullish/Up: #4ade80 (Tailwind green-400)
          // Bearish/Down: #f87171 (Tailwind red-400)

          // Candle Style (default)
          "mainSeriesProperties.candleStyle.upColor": "#4ade80",
          "mainSeriesProperties.candleStyle.downColor": "#f87171",
          "mainSeriesProperties.candleStyle.borderUpColor": "#4ade80",
          "mainSeriesProperties.candleStyle.borderDownColor": "#f87171",
          "mainSeriesProperties.candleStyle.wickUpColor": "#4ade80",
          "mainSeriesProperties.candleStyle.wickDownColor": "#f87171",

          // Hollow Candle Style
          "mainSeriesProperties.hollowCandleStyle.upColor": "#4ade80",
          "mainSeriesProperties.hollowCandleStyle.downColor": "#f87171",
          "mainSeriesProperties.hollowCandleStyle.borderUpColor": "#4ade80",
          "mainSeriesProperties.hollowCandleStyle.borderDownColor": "#f87171",
          "mainSeriesProperties.hollowCandleStyle.wickUpColor": "#4ade80",
          "mainSeriesProperties.hollowCandleStyle.wickDownColor": "#f87171",

          // Bar Style (OHLC bars)
          "mainSeriesProperties.barStyle.upColor": "#4ade80",
          "mainSeriesProperties.barStyle.downColor": "#f87171",
          "mainSeriesProperties.barStyle.barColorsOnPrevClose": true,
          "mainSeriesProperties.barStyle.dontDrawOpen": false,

          // Line Style (using Trustfun accent color)
          "mainSeriesProperties.lineStyle.color": "#fdba74",  // Tailwind orange-300
          "mainSeriesProperties.lineStyle.linewidth": 2,

          // Area Style (using Trustfun accent color with green gradient)
          "mainSeriesProperties.areaStyle.color1": "#4ade80",
          "mainSeriesProperties.areaStyle.color2": "#4ade80",
          "mainSeriesProperties.areaStyle.linecolor": "#4ade80",
          "mainSeriesProperties.areaStyle.linewidth": 2,
          "mainSeriesProperties.areaStyle.transparency": 90,

          // Baseline Style
          "mainSeriesProperties.baselineStyle.topLineColor": "#4ade80",
          "mainSeriesProperties.baselineStyle.bottomLineColor": "#f87171",
          "mainSeriesProperties.baselineStyle.topFillColor1": "#4ade80",
          "mainSeriesProperties.baselineStyle.topFillColor2": "#4ade80",
          "mainSeriesProperties.baselineStyle.bottomFillColor1": "#f87171",
          "mainSeriesProperties.baselineStyle.bottomFillColor2": "#f87171",
          "mainSeriesProperties.baselineStyle.transparency": 90
        },
        // header_toolbar is not a public widget option; avoid passing unknown schema props
        toolbar_bg: "rgba(0, 0, 0, 1)",
        saved_data: (() => {
          if (typeof window !== 'undefined') {
            const configKey = birdeye ? 'tradingView_birdeye_config' : 'tradingView_config';
            const savedConfig = localStorage.getItem(configKey);
            if (savedConfig) {
              try {
                return JSON.parse(savedConfig);
              } catch (e) {
                console.warn('⚠️ Failed to parse saved chart config:', e);
              }
            }
          }
          return undefined;
        })(),
        // Custom price formatter with subscript notation (Raydium pattern)
        custom_formatters: {
          priceFormatterFactory: (symbolInfo, minTick) => {
            if (symbolInfo === null) return null;

            // Check if this is a market cap symbol
            const isMarketCap = symbolInfo.name?.includes('_marketcap');
            // Price formatter factory initialized

            // Use decimals from symbolInfo (Raydium pattern)
            const decimals = symbolInfo.decimals || (mintInfo?.decimals ? 9 + Math.floor(mintInfo.decimals / 2) : 12);

            return {
              format: (price, signPositive) => {
                // Market cap: K/M/B format
                if (isMarketCap) {
                  if (!price || isNaN(price)) return '0';
                  const num = Number(price);

                  if (num >= 1e9) {
                    const billions = num / 1e9;
                    return billions % 1 === 0 ? `$${billions}B` : `$${billions.toFixed(2)}B`;
                  } else if (num >= 1e6) {
                    const millions = num / 1e6;
                    return millions % 1 === 0 ? `$${millions}M` : `$${millions.toFixed(2)}M`;
                  } else if (num >= 1e3) {
                    const thousands = num / 1e3;
                    return thousands % 1 === 0 ? `$${thousands}K` : `$${thousands.toFixed(2)}K`;
                  } else {
                    return `$${num.toFixed(2)}`;
                  }
                }

                // Price: Format with subscript notation
                return formatPriceWithSubscript(price.toFixed(20), {
                  maximumDecimalTrailingZeroes: 5,
                  decimalPlaces: decimals
                });
              }
            };
          }
        }
      });

      // Add enhanced custom controls after chart and header are both ready
      widgetRef.current.onChartReady(async () => {

        // Show chart immediately when ready (Raydium-style performance)
        const elapsedTime = Date.now() - (logoStartTimeRef.current || Date.now());
        setIsChartLoaded(true);

        // Set auto-scaling for price axis - exactly like Raydium
        const chartIns = widgetRef.current.activeChart();
        chartIns.removeAllShapes(); // clear all shapes - like Raydium
        const priceScale = chartIns.getPanes()[0].getMainSourcePriceScale();
        priceScale?.setAutoScale(true);
        const volumeScale = chartIns.getPanes()[1]?.getRightPriceScales()[0];
        volumeScale?.setAutoScale(true);

        // Apply overrides again in onChartReady - exactly like Raydium
        widgetRef.current.applyOverrides({
          timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
          'paneProperties.background': '#000000',
          'paneProperties.horzGridProperties.color': 'rgba(255, 255, 255, 0.2)',
          'paneProperties.vertGridProperties.color': 'rgba(255, 255, 255, 0.2)',
          'paneProperties.crossHairProperties.style': 1,
          // Hide legend on mobile/Phantom to prevent errors
          'paneProperties.legendProperties.showLegend': !isMobile,  // Hide on mobile
          'paneProperties.legendProperties.showBarChange': !isMobile,  // Hide on mobile
          'paneProperties.legendProperties.showVolume': false,
          'paneProperties.legendProperties.showSeriesTitle': true,  // Show symbol in legend
          'paneProperties.legendProperties.backgroundTransparency': isMobile ? 100 : 50,
          'paneProperties.legendProperties.showStudyTitles': false,
          'paneProperties.legendProperties.showStudyArguments': false,
          'paneProperties.legendProperties.showSeriesOHLC': !isMobile,  // Hide on mobile
          'paneProperties.legendProperties.showPriceSource': false,
          'paneProperties.legendProperties.showStudyTitles': false,
          'paneProperties.legendProperties.showStudyArguments': false,
          'paneProperties.topMargin': 10,
          'paneProperties.bottomMargin': 10,
          'paneProperties.backgroundType': 'solid',
          'scalesProperties.textColor': '#ECF5FF',
          'scalesProperties.backgroundColor': '#000000',
          'scalesProperties.lineColor': '#000000',
          'scalesProperties.fontSize': 12,
          'scalesProperties.showSeriesPrevCloseValue': false,
          'scalesProperties.showSymbolLabels': false,
          'scalesProperties.showStudyPlotLabels': false,
          'scalesProperties.showFundamentalNameLabel': false,
          'scalesProperties.scaleSeriesOnly': false,
          'chartEventsSourceProperties.breaks.visible': false,
          volumePaneSize: 'small'
        });

        // Apply studies overrides again - like Raydium
        widgetRef.current.applyStudiesOverrides({
          'volume.volume.color.0': '#FF4272',
          'volume.volume.color.1': '#4CDCC1',
          'relative strength index.plot.color': '#7774FF',
          'relative strength index.plot.linewidth': 1.5
        });

        // Set chart type from user preferences
        try {
          const chartTypeValues = {
            'Bars': 0,
            'Candles': 1,
            'Line': 2,
            'Area': 3,
            'Heikin Ashi': 4,
            'Hollow Candles': 5,
            'Baseline': 6,
            'HiLo': 7
          };
          const chartTypeValue = chartTypeValues[userChartType] ?? 1; // Default to Candles
          widgetRef.current.chart().setChartType(chartTypeValue);
        } catch (error) {
          console.warn('⚠️ Could not set chart type from preferences:', error);
        }

        // Arrow listener disabled - no up/down arrows wanted

        // Listen for time frame changes and persist them
        try {
          const chart = widgetRef.current.chart();
          chart.onIntervalChanged().subscribe(null, (interval) => {
            // Time frame changed
            const strInterval = String(interval);
            setUserTimeFrame(strInterval);
            if (typeof window !== 'undefined') {
              localStorage.setItem('tradingView_timeFrame', strInterval);
            }
          });

          // Listen for chart type changes and persist them
          chart.onChartTypeChanged().subscribe(null, (chartType) => {
            const chartTypeNames = {
              0: 'Bars',
              1: 'Candles',
              2: 'Line',
              3: 'Area',
              4: 'Heikin Ashi',
              5: 'Hollow Candles',
              6: 'Baseline',
              7: 'HiLo'
            };
            const chartTypeName = chartTypeNames[chartType] || 'Candles';
            setUserChartType(chartTypeName);
            if (typeof window !== 'undefined') {
              localStorage.setItem('tradingView_chartType', chartTypeName);
            }
          });
          // Chart config auto-save
          widgetRef.current.subscribe('onAutoSaveNeeded', () => {
            widgetRef.current.save((chartConfig) => {
              if (typeof window !== 'undefined') {
                const configKey = birdeye ? 'tradingView_birdeye_config' : 'tradingView_config';
                localStorage.setItem(configKey, JSON.stringify(chartConfig));
              }
            });
          });
        } catch (error) {
          console.warn('⚠️ Could not set up chart event listeners:', error);
        }

        try {
          // Wait until header is ready before creating header button
          await widgetRef.current.headerReady();
          const headerWidget = widgetRef.current.createButton();
          headerWidget.setAttribute('title', 'Price/MCap & Currency Toggle');

          // Create controls HTML
          const priceMcapHtml = birdeye ? `
              <div style="display: flex; align-items: center; gap: 8px;">
                <span id="price-btn" style="cursor: pointer; color: ${metric === 'price' ? '#fbbf24' : '#9ca3af'};">Price</span>
                <span style="color: #6b7280;">/</span>
                <span id="mcap-btn" style="cursor: pointer; color: ${metric === 'mcap' ? '#fbbf24' : '#9ca3af'};">MCap</span>
              </div>
              <div style="width: 1px; height: 16px; background: rgba(255,255,255,0.1); margin: 0 12px;"></div>
          ` : ``;

          const themeHtml = `
              <div style="display: flex; align-items: center; gap: 8px;">
                <span id="light-btn" style="cursor: pointer; display: flex; align-items: center; color: ${!isDarkMode ? '#fbbf24' : '#9ca3af'};" title="Light Mode">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="5"></circle><line x1="12" y1="1" x2="12" y2="3"></line><line x1="12" y1="21" x2="12" y2="23"></line><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"></line><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"></line><line x1="1" y1="12" x2="3" y2="12"></line><line x1="21" y1="12" x2="23" y2="12"></line><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"></line><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"></line></svg>
                </span>
                <span style="color: #6b7280;">/</span>
                <span id="dark-btn" style="cursor: pointer; display: flex; align-items: center; color: ${isDarkMode ? '#fbbf24' : '#9ca3af'};" title="Dark Mode">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"></path></svg>
                </span>
              </div>
          `;

          const controlsHtml = `
            <div id="chart-custom-controls" style="
              display: flex;
              gap: 12px;
              align-items: center;
              color: #9ca3af;
              font-size: 14px;
              font-weight: 600;
              padding: 0 8px;
              height: 100%;
            ">
              ${priceMcapHtml}
              ${themeHtml}
            </div>
          `;

          headerWidget.innerHTML = controlsHtml;

          // Helper to update colors via DOM
          const updateHeaderColors = (m, isDark) => {
            // Price/MCap
            if (birdeye) {
              const priceBtn = headerWidget.querySelector('#price-btn');
              const mcapBtn = headerWidget.querySelector('#mcap-btn');
              if (priceBtn) priceBtn.style.color = m === 'price' ? '#fbbf24' : '#9ca3af';
              if (mcapBtn) mcapBtn.style.color = m === 'mcap' ? '#fbbf24' : '#9ca3af';
            }
            // Theme
            const lightBtn = headerWidget.querySelector('#light-btn');
            const darkBtn = headerWidget.querySelector('#dark-btn');
            if (lightBtn) lightBtn.style.color = !isDark ? '#fbbf24' : '#9ca3af';
            if (darkBtn) darkBtn.style.color = isDark ? '#fbbf24' : '#9ca3af';
          };

          // Initialize colors
          updateHeaderColors(metric, isDarkMode);

          // Add click event listeners - Price/MCap
          if (birdeye) {
            headerWidget.querySelector('#price-btn')?.addEventListener('click', () => {
              setMetric('price');
              if (typeof window !== 'undefined') {
                localStorage.setItem('tradingView_metric', 'price');
              }
              // Optistically update DOM color (React state might be slow)
              updateHeaderColors('price', isDarkMode);
            });

            headerWidget.querySelector('#mcap-btn')?.addEventListener('click', () => {
              setMetric('mcap');
              if (typeof window !== 'undefined') {
                localStorage.setItem('tradingView_metric', 'mcap');
              }
              updateHeaderColors('mcap', isDarkMode);
            });
          }

          // Add click event listeners - Theme
          headerWidget.querySelector('#light-btn')?.addEventListener('click', () => {
            const newDark = false;
            setIsDarkMode(newDark);
            if (typeof window !== 'undefined') {
              localStorage.setItem('tradingView_theme', 'light');
            }
            updateHeaderColors(metric, newDark);
          });

          headerWidget.querySelector('#dark-btn')?.addEventListener('click', () => {
            const newDark = true;
            setIsDarkMode(newDark);
            if (typeof window !== 'undefined') {
              localStorage.setItem('tradingView_theme', 'dark');
            }
            updateHeaderColors(metric, newDark);
          });
          headerWidget.querySelector('#timeframe-select')?.addEventListener('change', (e) => {
            const newTimeFrame = e.target.value;
            setUserTimeFrame(newTimeFrame);
            if (typeof window !== 'undefined') {
              localStorage.setItem('tradingView_timeFrame', String(newTimeFrame));
            }

            // Update TradingView chart timeframe
            if (widgetRef.current && widgetRef.current.activeChart()) {
              try {
                widgetRef.current.activeChart().setResolution(newTimeFrame);
              } catch (chartError) {
                console.warn('⚠️ Failed to update chart resolution:', chartError);
              }
            }
          });

        } catch (error) {
          console.warn('⚠️ Could not add enhanced custom controls to chart header:', error);
        }
      });

      // Fallback timeout: if chart doesn't load within 3 seconds, hide loading overlay
      setTimeout(() => {
        if (!isChartLoaded) {
          setIsChartLoaded(true);
        }
      }, 3000);


    } catch (error) {
      console.error('❌ Error creating widget:', error);
      setIsChartLoaded(true); // Remove loading screen on error
      isInitializing.current = false;
    }
  };


  return (
    <div className="enhanced-trading-view-chart-container" style={{ position: 'relative', width: '100%', height: height || '100%' }}>


      {/* Loading overlay with Trustfun logo */}
      {!isChartLoaded && (
        <div
          className="chart-loading-overlay"
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: 'rgba(0, 0, 0, 1)',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 200,
            borderRadius: '8px'
          }}
        >
          <div className="Trustfun-logo-container" style={{ marginBottom: '20px' }}>
            <img
              src="/Trustfunxyz.PNG"
              alt="Trustfun Logo"
              className="Trustfun-logo animate-blink"
              style={{
                width: '120px',
                height: '120px',
                objectFit: 'contain',
                filter: 'drop-shadow(0 0 20px rgba(255, 255, 255, 0.3))'
              }}
              onError={(e) => {
                e.target.style.display = 'none';
                console.warn('Trustfun logo failed to load');
              }}
            />
          </div>

        </div>
      )}

      <div
        ref={containerRef}
        className="enhanced-trading-view-chart"
        style={{
          height: height,
          minHeight: height,
          overflow: 'visible',
          position: 'relative',
          marginBottom: '10px',
          zIndex: 100
        }}
      />
    </div>
  );
};

export default EnhancedTradingViewChart;
