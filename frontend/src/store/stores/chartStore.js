/**
 * Chart Store - Domain-specific store for chart management
 * Handles chart settings, tracked wallets, and chart overlays
 */

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { CHART_TYPES, TIMEFRAME_TYPES, METRIC_TYPES } from '../types';

const useChartStore = create(
  persist(
    (set, get) => ({
      // === STATE ===

      // Chart configuration
      chartType: CHART_TYPES.CANDLESTICK,
      timeframe: TIMEFRAME_TYPES.ONE_MINUTE,
      metric: METRIC_TYPES.PRICE,

      // Chart overlays
      overlays: {
        buySellBubbles: true,
        volumeProfile: false,
        supportResistance: false,
        trendLines: false,
        fibonacci: false
      },

      // Chart display options
      volumeVisible: true,
      logScale: false,
      autoUpdate: true,
      showGrid: true,
      showLegend: true,

      // Tracked wallets and emoji mapping for chart overlays
      trackedWallets: [],
      walletEmojis: {},

      // Chart data preferences
      dataPreferences: {
        maxDataPoints: 1000,
        updateInterval: 5000, // 5 seconds
        showRealTime: true,
        cacheData: true
      },

      // Chart appearance
      appearance: {
        theme: 'dark', // 'light' | 'dark'
        colors: {
          up: '#00ff88',
          down: '#ff4444',
          volume: '#666666',
          grid: '#333333',
          text: '#ffffff'
        },
        fontSize: '12px',
        lineWidth: 1
      },

      // Chart interactions
      interactions: {
        zoomEnabled: true,
        panEnabled: true,
        tooltipEnabled: true,
        crosshairEnabled: true,
        selectionEnabled: false
      },

      // Chart indicators
      indicators: {
        sma: { enabled: false, period: 20 },
        ema: { enabled: false, period: 12 },
        rsi: { enabled: false, period: 14 },
        macd: { enabled: false },
        bollinger: { enabled: false, period: 20, stdDev: 2 }
      },

      // === ACTIONS ===

      // Chart type actions
      setChartType: (chartType) => {
        if (!Object.values(CHART_TYPES).includes(chartType)) {
          throw new Error(`Invalid chart type: ${chartType}`);
        }
        set({ chartType });
      },

      // Timeframe actions
      setTimeframe: (timeframe) => {
        if (!Object.values(TIMEFRAME_TYPES).includes(timeframe)) {
          throw new Error(`Invalid timeframe: ${timeframe}`);
        }
        set({ timeframe });
      },

      // Metric actions
      setMetric: (metric) => {
        if (!Object.values(METRIC_TYPES).includes(metric)) {
          throw new Error(`Invalid metric: ${metric}`);
        }
        set({ metric });
      },

      // Overlay actions
      setOverlays: (overlays) => {
        set(state => ({
          overlays: { ...state.overlays, ...overlays }
        }));
      },

      toggleOverlay: (overlayName) => {
        set(state => ({
          overlays: {
            ...state.overlays,
            [overlayName]: !state.overlays[overlayName]
          }
        }));
      },

      // Display option actions
      setVolumeVisible: (volumeVisible) => {
        set({ volumeVisible });
      },

      setLogScale: (logScale) => {
        set({ logScale });
      },

      setAutoUpdate: (autoUpdate) => {
        set({ autoUpdate });
      },

      setShowGrid: (showGrid) => {
        set({ showGrid });
      },

      setShowLegend: (showLegend) => {
        set({ showLegend });
      },

      // Tracked wallet actions
      addTrackedWallet: (wallet) => {
        if (!wallet || typeof wallet !== 'string') {
          throw new Error('Invalid wallet address');
        }

        set(state => {
          if (state.trackedWallets.includes(wallet)) {
            return state; // Already tracked
          }
          return { trackedWallets: [...state.trackedWallets, wallet] };
        });
      },

      removeTrackedWallet: (wallet) => {
        set(state => ({
          trackedWallets: state.trackedWallets.filter(w => w !== wallet),
          walletEmojis: {
            ...state.walletEmojis,
            [wallet]: undefined // Remove emoji mapping
          }
        }));
      },

      setWalletEmoji: (wallet, emoji) => {
        if (!wallet || typeof wallet !== 'string') {
          throw new Error('Invalid wallet address');
        }

        set(state => ({
          walletEmojis: {
            ...state.walletEmojis,
            [wallet]: emoji
          }
        }));
      },

      clearTrackedWallets: () => {
        set({ trackedWallets: [], walletEmojis: {} });
      },

      // Data preference actions
      setDataPreferences: (preferences) => {
        set(state => ({
          dataPreferences: { ...state.dataPreferences, ...preferences }
        }));
      },

      // Appearance actions
      setAppearance: (appearance) => {
        set(state => ({
          appearance: { ...state.appearance, ...appearance }
        }));
      },

      setChartColors: (colors) => {
        set(state => ({
          appearance: {
            ...state.appearance,
            colors: { ...state.appearance.colors, ...colors }
          }
        }));
      },

      // Interaction actions
      setInteractions: (interactions) => {
        set(state => ({
          interactions: { ...state.interactions, ...interactions }
        }));
      },

      // Indicator actions
      setIndicators: (indicators) => {
        set(state => ({
          indicators: { ...state.indicators, ...indicators }
        }));
      },

      toggleIndicator: (indicatorName) => {
        set(state => ({
          indicators: {
            ...state.indicators,
            [indicatorName]: {
              ...state.indicators[indicatorName],
              enabled: !state.indicators[indicatorName].enabled
            }
          }
        }));
      },

      setIndicatorSettings: (indicatorName, settings) => {
        set(state => ({
          indicators: {
            ...state.indicators,
            [indicatorName]: {
              ...state.indicators[indicatorName],
              ...settings
            }
          }
        }));
      },

      // === COMPUTED SELECTORS ===

      // Check if wallet is tracked
      isWalletTracked: (wallet) => {
        return get().trackedWallets.includes(wallet);
      },

      // Get wallet emoji
      getWalletEmoji: (wallet) => {
        return get().walletEmojis[wallet] || '👤';
      },

      // Get tracked wallets with emojis
      getTrackedWalletsWithEmojis: () => {
        const state = get();
        return state.trackedWallets.map(wallet => ({
          address: wallet,
          emoji: state.walletEmojis[wallet] || '👤'
        }));
      },

      // Get active overlays
      getActiveOverlays: () => {
        const state = get();
        return Object.entries(state.overlays)
          .filter(([_, enabled]) => enabled)
          .map(([name, _]) => name);
      },

      // Get active indicators
      getActiveIndicators: () => {
        const state = get();
        return Object.entries(state.indicators)
          .filter(([_, config]) => config.enabled)
          .map(([name, config]) => ({ name, ...config }));
      },

      // Get chart configuration
      getChartConfig: () => {
        const state = get();
        return {
          type: state.chartType,
          timeframe: state.timeframe,
          metric: state.metric,
          overlays: state.overlays,
          display: {
            volumeVisible: state.volumeVisible,
            logScale: state.logScale,
            autoUpdate: state.autoUpdate,
            showGrid: state.showGrid,
            showLegend: state.showLegend
          },
          data: state.dataPreferences,
          appearance: state.appearance,
          interactions: state.interactions,
          indicators: state.indicators
        };
      },

      // Get chart export data
      getChartExportData: () => {
        const state = get();
        return {
          config: state.getChartConfig(),
          trackedWallets: state.getTrackedWalletsWithEmojis(),
          timestamp: Date.now()
        };
      },

      // Import chart configuration
      importChartConfig: (config) => {
        if (!config || typeof config !== 'object') {
          throw new Error('Invalid chart configuration');
        }

        set({
          chartType: config.type || CHART_TYPES.CANDLESTICK,
          timeframe: config.timeframe || TIMEFRAME_TYPES.ONE_MINUTE,
          metric: config.metric || METRIC_TYPES.PRICE,
          overlays: config.overlays || { buySellBubbles: true },
          volumeVisible: config.display?.volumeVisible ?? true,
          logScale: config.display?.logScale ?? false,
          autoUpdate: config.display?.autoUpdate ?? true,
          showGrid: config.display?.showGrid ?? true,
          showLegend: config.display?.showLegend ?? true,
          dataPreferences: config.data || get().dataPreferences,
          appearance: config.appearance || get().appearance,
          interactions: config.interactions || get().interactions,
          indicators: config.indicators || get().indicators
        });
      },

      // Reset chart to defaults
      resetChartToDefaults: () => {
        set({
          chartType: CHART_TYPES.CANDLESTICK,
          timeframe: TIMEFRAME_TYPES.ONE_MINUTE,
          metric: METRIC_TYPES.PRICE,
          overlays: { buySellBubbles: true },
          volumeVisible: true,
          logScale: false,
          autoUpdate: true,
          showGrid: true,
          showLegend: true,
          trackedWallets: [],
          walletEmojis: {},
          dataPreferences: {
            maxDataPoints: 1000,
            updateInterval: 5000,
            showRealTime: true,
            cacheData: true
          },
          appearance: {
            theme: 'dark',
            colors: {
              up: '#00ff88',
              down: '#ff4444',
              volume: '#666666',
              grid: '#333333',
              text: '#ffffff'
            },
            fontSize: '12px',
            lineWidth: 1
          },
          interactions: {
            zoomEnabled: true,
            panEnabled: true,
            tooltipEnabled: true,
            crosshairEnabled: true,
            selectionEnabled: false
          },
          indicators: {
            sma: { enabled: false, period: 20 },
            ema: { enabled: false, period: 12 },
            rsi: { enabled: false, period: 14 },
            macd: { enabled: false },
            bollinger: { enabled: false, period: 20, stdDev: 2 }
          }
        });
      }
    }),
    {
      name: 'Trustfun-chart-store',
      partialize: (state) => ({
        chartType: state.chartType,
        timeframe: state.timeframe,
        metric: state.metric,
        overlays: state.overlays,
        volumeVisible: state.volumeVisible,
        logScale: state.logScale,
        autoUpdate: state.autoUpdate,
        showGrid: state.showGrid,
        showLegend: state.showLegend,
        trackedWallets: state.trackedWallets,
        walletEmojis: state.walletEmojis,
        dataPreferences: state.dataPreferences,
        appearance: state.appearance,
        interactions: state.interactions,
        indicators: state.indicators
      })
    }
  )
);

export default useChartStore; 