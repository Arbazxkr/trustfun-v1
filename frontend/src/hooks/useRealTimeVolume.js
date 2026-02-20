/**
 * Real-Time Volume Tracking Hook
 * Tracks trading volume using account change listeners and NATS events
 */

import { useState, useEffect, useCallback, useRef } from 'react';
import { useSolanaConnection } from '../contexts/SolanaConnectionContext';
import { PublicKey } from '@solana/web3.js';
import { decodeBondingCurveAccount } from '../utils/solana/decodeBondingCurveAccount';

export function useRealTimeVolume(tokenAddress, tokenStatus) { // 24 hours default
  const [volumeData, setVolumeData] = useState({
    currentVolume: 0,
    volume24h: 0,
    volumeChange24h: 0,
    tradeCount: 0,
    lastTrade: null,
    volumeByHour: new Array(24).fill(0), // Volume per hour for last 24 hours
    priceHistory: [], // Price points for volume-weighted calculations
    lastUpdate: null
  });

  const [isSubscribed, setIsSubscribed] = useState(false);

  // Skip all operations for draft tokens or when token status is unknown (they don't exist on-chain yet)
  const isDraftToken = !tokenStatus || tokenStatus === 'draft';

  // Define refs before any functions that may reference them
  // This avoids any potential temporal dead zone edge-cases during early returns
  const volumeHistoryRef = useRef([]);

  // Always define the updateVolumeMetrics function, even for draft tokens
  const updateVolumeMetrics = useCallback((tradeAmount, tradePrice, timestamp) => {
    // For draft tokens, do nothing
    if (isDraftToken) return;


    // Defensive validation to prevent undefined errors
    if (tradeAmount === undefined || tradeAmount === null) {
      return;
    }
    if (tradePrice === undefined || tradePrice === null) {
      return;
    }

    // Then check types and values
    if (typeof tradeAmount !== 'number' || isNaN(tradeAmount) || tradeAmount <= 0) {
      return;
    }
    if (typeof tradePrice !== 'number' || isNaN(tradePrice) || tradePrice <= 0) {
      return;
    }
    if (typeof timestamp !== 'number' || isNaN(timestamp)) {
      timestamp = Date.now();
    }

    setVolumeData(prev => {
      // Ensure prev state is properly structured
      if (!prev || typeof prev !== 'object') {
        return prev;
      }

      const currentVolume = typeof prev.currentVolume === 'number' ? prev.currentVolume : 0;
      const volumeByHour = Array.isArray(prev.volumeByHour) ? prev.volumeByHour : new Array(24).fill(0);
      const priceHistory = Array.isArray(prev.priceHistory) ? prev.priceHistory : [];
      const tradeCount = typeof prev.tradeCount === 'number' ? prev.tradeCount : 0;

      const newVolume = currentVolume + tradeAmount;
      const now = timestamp;

      // Update hourly volume (last 24 hours)
      const hourIndex = new Date(now).getHours();
      const newVolumeByHour = [...volumeByHour];
      newVolumeByHour[hourIndex] = (newVolumeByHour[hourIndex] || 0) + tradeAmount;

      // Calculate 24h volume change (simplified - compare to yesterday same hour)
      const yesterdaySameHour = new Date(now - 24 * 60 * 60 * 1000).getHours();
      const yesterdayVolume = volumeByHour[yesterdaySameHour] || 0;
      const todayVolume = newVolumeByHour[hourIndex] || 0;
      const volumeChange24h = yesterdayVolume > 0 ? ((todayVolume - yesterdayVolume) / yesterdayVolume) * 100 : 0;

      // Update price history for VWAP calculations
      const newPriceHistory = [...priceHistory, { price: tradePrice, volume: tradeAmount, timestamp: now }];
      // Keep only last 1000 trades for performance
      if (newPriceHistory.length > 1000) {
        newPriceHistory.shift();
      }

      return {
        ...prev,
        currentVolume: newVolume,
        volume24h: newVolumeByHour.reduce((sum, vol) => sum + vol, 0),
        volumeChange24h,
        tradeCount: tradeCount + 1,
        lastTrade: { amount: tradeAmount, price: tradePrice, timestamp: now },
        volumeByHour: newVolumeByHour,
        priceHistory: newPriceHistory,
        lastUpdate: now
      };
    });

    // Store in history for analytics (ultra-defensive)
    try {
      if (volumeHistoryRef && volumeHistoryRef.current && Array.isArray(volumeHistoryRef.current)) {
        volumeHistoryRef.current.push({
          amount: tradeAmount,
          price: tradePrice,
          timestamp,
          cumulativeVolume: (typeof volumeData.currentVolume === 'number' ? volumeData.currentVolume : 0) + tradeAmount
        });

        // Keep only last 10000 trades in memory
        if (volumeHistoryRef.current.length > 10000) {
          volumeHistoryRef.current.shift();
        }
      }
    } catch (historyError) {
      // Volume history update failed silently
    }

  }, [isDraftToken, volumeData?.currentVolume ?? 0]);

  // Keep hook order stable; avoid early return. Consumers can ignore outputs for drafts.

  const { subscribeToAccount } = useSolanaConnection();
  const subscriptionRef = useRef(null);
  // Use ref to avoid useEffect dependency issues
  const isSubscribedRef = useRef(false);

  // Calculate VWAP (Volume Weighted Average Price)
  const getVWAP = (windowMs) => {
    try {
      // Resolve and validate time window inside body to avoid default-param transpilation issues
      let timeWindow = (typeof windowMs === 'number' && !isNaN(windowMs) && windowMs > 0)
        ? windowMs
        : 24 * 60 * 60 * 1000; // default 24h
      // Always ensure valid array ref
      if (!volumeHistoryRef || typeof volumeHistoryRef.current === 'undefined') {
        volumeHistoryRef.current = [];
      }

      const history = Array.isArray(volumeHistoryRef.current)
        ? volumeHistoryRef.current
        : [];

      const cutoffTime = Date.now() - timeWindow;

      // Filter valid trades
      const relevantTrades = Array.isArray(history)
        ? history.filter(
          (t) =>
            t &&
            typeof t === 'object' &&
            typeof t.timestamp === 'number' &&
            !isNaN(t.timestamp) &&
            t.timestamp >= cutoffTime
        )
        : [];

      if (!Array.isArray(relevantTrades)) {
        return 0;
      }

      if (relevantTrades.length === 0) {
        return 0;
      }

      let totalVolume = 0;
      let totalVolumePrice = 0;

      for (const trade of relevantTrades) {
        if (
          trade &&
          typeof trade.amount === 'number' &&
          typeof trade.price === 'number' &&
          !isNaN(trade.amount) &&
          !isNaN(trade.price) &&
          trade.amount > 0 &&
          trade.price > 0
        ) {
          totalVolume += trade.amount;
          totalVolumePrice += trade.amount * trade.price;
        }
      }

      return totalVolume > 0 && isFinite(totalVolumePrice / totalVolume)
        ? totalVolumePrice / totalVolume
        : 0;
    } catch (error) {
      return 0;
    }
  };

  // Get volume metrics for different time periods
  const getVolumeMetrics = () => {
    try {
      // Ultra-defensive: ensure we have a valid ref and array
      if (!volumeHistoryRef || !volumeHistoryRef.current) {
        return {
          '1h': { volume: 0, tradeCount: 0 },
          '6h': { volume: 0, tradeCount: 0 },
          '24h': { volume: 0, tradeCount: 0 },
          '7d': { volume: 0, tradeCount: 0 }
        };
      }

      // Ensure we have a valid array to work with
      const history = Array.isArray(volumeHistoryRef.current) ? volumeHistoryRef.current : [];

      const now = Date.now();
      const periods = {
        '1h': 60 * 60 * 1000,
        '6h': 6 * 60 * 60 * 1000,
        '24h': 24 * 60 * 60 * 1000,
        '7d': 7 * 24 * 60 * 60 * 1000
      };

      const metrics = {};
      for (const [period, ms] of Object.entries(periods)) {
        try {
          const cutoffTime = now - ms;

          // Safe filtering
          let periodTrades;
          try {
            periodTrades = history.filter(trade =>
              trade &&
              typeof trade === 'object' &&
              typeof trade.timestamp === 'number' &&
              !isNaN(trade.timestamp) &&
              trade.timestamp >= cutoffTime
            );
          } catch (filterError) {
            periodTrades = [];
          }

          if (Array.isArray(periodTrades)) {
            const volume = periodTrades.reduce((sum, trade) => {
              const amount = trade?.amount;
              return sum + (typeof amount === 'number' && !isNaN(amount) ? amount : 0);
            }, 0);
            const tradeCount = periodTrades.length;
            metrics[period] = { volume: isFinite(volume) ? volume : 0, tradeCount };
          } else {
            metrics[period] = { volume: 0, tradeCount: 0 };
          }
        } catch (periodError) {
          metrics[period] = { volume: 0, tradeCount: 0 };
        }
      }

      return metrics;
    } catch (error) {
      return {
        '1h': { volume: 0, tradeCount: 0 },
        '6h': { volume: 0, tradeCount: 0 },
        '24h': { volume: 0, tradeCount: 0 },
        '7d': { volume: 0, tradeCount: 0 }
      };
    }
  };

  // Subscribe to NATS events for trade updates (as backup to account listeners)
  useEffect(() => {
    if (!tokenAddress) return;

    const handleTradeEvent = (event) => {
      try {
        // Extract trade data from NATS event
        const tradeData = event.data || event;
        if (!tradeData || typeof tradeData !== 'object') {
          return;
        }

        const tradeAmount = tradeData.amount || tradeData.volume || 0;
        const tradePrice = tradeData.price || tradeData.priceSOL || 0;

        // Additional validation to ensure numeric values
        const numericTradeAmount = Number(tradeAmount);
        const numericTradePrice = Number(tradePrice);

        if (numericTradeAmount > 0 && numericTradePrice > 0 && !isNaN(numericTradeAmount) && !isNaN(numericTradePrice)) {
          updateVolumeMetrics(numericTradeAmount, numericTradePrice, event.timestamp || Date.now());
        }
      } catch (error) {
        // Trade event processing failed silently
      }
    };

    // This would integrate with your existing NATS/WebSocket system
    // For now, we'll rely primarily on account change listeners

    return () => {
      // Cleanup NATS subscriptions if any
    };
  }, [tokenAddress, updateVolumeMetrics]);

  // Subscribe to bonding curve account changes (primary volume source)
  useEffect(() => {
    if (!tokenAddress || isSubscribedRef.current) return;

    const setupSubscription = async () => {
      try {
        // Derive bonding curve PDA
        const mint = new PublicKey(tokenAddress);
        const programId = new PublicKey(process.env.NEXT_PUBLIC_Trustfun_PROGRAM_ID || '2vxgwXFWX623e4TimDmpiNm87BYZs5deQEhRzoZPHVrc');

        const [bondingCurvePda] = PublicKey.findProgramAddressSync(
          [Buffer.from('bonding_curve'), mint.toBuffer()],
          programId
        );


        // Track previous SOL invested for volume calculation
        let previousSolInvested = null;

        // Subscribe to account changes
        const unsubscribe = await subscribeToAccount(bondingCurvePda, (accountInfo) => {
          // Validate account info structure
          if (!accountInfo?.data || !Buffer.isBuffer(accountInfo.data)) {
            return;
          }

          try {
            // Decode bonding curve account data
            const decoded = decodeBondingCurveAccount(accountInfo.data);
            if (!decoded || typeof decoded.currentSolInvested === 'undefined') {
              return;
            }

            const currentSolInvested = Number(decoded.currentSolInvested);

            // Validate that we have numeric values
            if (isNaN(currentSolInvested) || !decoded.realTokenReserves) {
              return;
            }

            // Calculate volume from SOL invested changes
            if (previousSolInvested !== null && currentSolInvested > previousSolInvested) {
              const solVolume = currentSolInvested - previousSolInvested;

              // Estimate token volume using current price
              // This is approximate - real implementation would track individual trades
              const tokenReserves = Number(decoded.realTokenReserves);
              if (tokenReserves > 0) {
                const estimatedPrice = currentSolInvested / tokenReserves * (10 ** 9); // Rough price calc
                const estimatedTokenVolume = solVolume / estimatedPrice;

                // Validate calculated values
                if (!isNaN(estimatedTokenVolume) && !isNaN(estimatedPrice) &&
                  estimatedTokenVolume > 0 && estimatedPrice > 0 &&
                  isFinite(estimatedTokenVolume) && isFinite(estimatedPrice)) {
                  // Update volume metrics
                  updateVolumeMetrics(estimatedTokenVolume, estimatedPrice, Date.now());

                }
              }
            }

            previousSolInvested = currentSolInvested;

          } catch (error) {
            // Account change processing failed silently
          }
        }, 'confirmed');

        subscriptionRef.current = unsubscribe;
        isSubscribedRef.current = true;
        setIsSubscribed(true);


      } catch (error) {
        // Volume tracking subscription setup failed silently
      }
    };

    setupSubscription();

    return () => {
      if (subscriptionRef.current) {
        subscriptionRef.current().catch(() => { });
        subscriptionRef.current = null;
      }
      isSubscribedRef.current = false;
      setIsSubscribed(false);
    };
  }, [tokenAddress]); // Remove all changing deps to prevent infinite re-renders

  return {
    volumeData,
    isSubscribed,
    getVWAP,
    getVolumeMetrics,
    // Utility functions
    updateVolume: updateVolumeMetrics, // For manual updates if needed
    resetVolume: useCallback(() => {
      setVolumeData({
        currentVolume: 0,
        volume24h: 0,
        volumeChange24h: 0,
        tradeCount: 0,
        lastTrade: null,
        volumeByHour: new Array(24).fill(0),
        priceHistory: [],
        lastUpdate: null
      });
      // Safe reset of volume history
      try {
        if (volumeHistoryRef && volumeHistoryRef.current) {
          volumeHistoryRef.current = [];
        }
      } catch (resetError) {
        // Volume history reset failed silently
      }
    }, [])
  };
}
