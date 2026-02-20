/**
 * Real-Time Market Data Hook
 * Provides live market statistics, order book, and market depth
 */

import { useState, useEffect, useCallback, useRef } from 'react';
import { useQuery } from '@tanstack/react-query';
import apiClient from '../services/apiClient';

export function useRealTimeMarketData(tokenAddress) {
  const [marketStats, setMarketStats] = useState({
    priceChange24h: 0,
    high24h: 0,
    low24h: 0,
    volume24h: 0,
    marketCap: 0,
    liquidity: 0,
    holders: 0,
    lastUpdate: null
  });

  const [orderBook, setOrderBook] = useState({
    bids: [], // [{price, amount, total}]
    asks: [], // [{price, amount, total}]
    spread: 0,
    spreadPercentage: 0
  });

  // Fetch market statistics with real-time updates
  const { data: statsData, refetch: refetchStats } = useQuery({
    queryKey: ['marketStats', tokenAddress],
    queryFn: async () => {
      const response = await apiClient.get(`/tokens/${tokenAddress}/stats`);
      return response.data;
    },
    enabled: !!tokenAddress,
    refetchInterval: 5000, // 5 second updates
    staleTime: 1000,
    onSuccess: (data) => {
      if (data) {
        setMarketStats({
          priceChange24h: data.priceChange24h || 0,
          high24h: data.high24h || 0,
          low24h: data.low24h || 0,
          volume24h: data.volume24h || 0,
          marketCap: data.marketCap || 0,
          liquidity: data.liquidity || 0,
          holders: data.holders || 0,
          lastUpdate: Date.now()
        });
      }
    }
  });

  // Fetch order book data (simplified - in reality this would be from a DEX)
  const { data: orderBookData, refetch: refetchOrderBook } = useQuery({
    queryKey: ['orderBook', tokenAddress],
    queryFn: async () => {
      // This would typically come from a DEX API
      // For now, we'll simulate order book based on current price
      const currentPrice = statsData?.currentPrice || 0;
      if (!currentPrice) return { bids: [], asks: [], spread: 0 };

      // Generate simulated order book
      const spread = currentPrice * 0.001; // 0.1% spread
      const levels = 10;
      const volumePerLevel = 1000; // tokens

      const bids = [];
      const asks = [];
      let bidTotal = 0;
      let askTotal = 0;

      for (let i = 0; i < levels; i++) {
        // Bids (buy orders below current price)
        const bidPrice = currentPrice - spread - (i * spread * 0.1);
        const bidAmount = volumePerLevel * (1 - i * 0.1); // Decreasing volume
        bidTotal += bidAmount;
        bids.push({
          price: Math.max(bidPrice, 0),
          amount: bidAmount,
          total: bidTotal
        });

        // Asks (sell orders above current price)
        const askPrice = currentPrice + spread + (i * spread * 0.1);
        const askAmount = volumePerLevel * (1 - i * 0.1); // Decreasing volume
        askTotal += askAmount;
        asks.push({
          price: askPrice,
          amount: askAmount,
          total: askTotal
        });
      }

      return {
        bids,
        asks,
        spread,
        spreadPercentage: (spread / currentPrice) * 100
      };
    },
    enabled: !!tokenAddress && !!statsData?.currentPrice,
    refetchInterval: 2000, // 2 second updates for order book
    staleTime: 500,
    onSuccess: (data) => {
      if (data) {
        setOrderBook(data);
      }
    }
  });

  // Calculate market depth at different percentage levels
  const getMarketDepth = useCallback((percentage = 1) => {
    const currentPrice = statsData?.currentPrice || 0;
    if (!currentPrice) return { bidDepth: 0, askDepth: 0 };

    const priceRange = currentPrice * (percentage / 100);

    const bidDepth = orderBook.bids
      .filter(bid => bid.price >= currentPrice - priceRange)
      .reduce((sum, bid) => sum + bid.amount, 0);

    const askDepth = orderBook.asks
      .filter(ask => ask.price <= currentPrice + priceRange)
      .reduce((sum, ask) => sum + ask.amount, 0);

    return { bidDepth, askDepth, totalDepth: bidDepth + askDepth };
  }, [orderBook, statsData]);

  // Get liquidity analysis
  const getLiquidityAnalysis = useCallback(() => {
    const depth1pct = getMarketDepth(1);
    const depth5pct = getMarketDepth(5);

    const liquidityScore = Math.min(
      (depth1pct.totalDepth / 10000) * 100, // Normalize to 0-100 score
      100
    );

    return {
      score: liquidityScore,
      rating: liquidityScore > 80 ? 'Excellent' :
              liquidityScore > 60 ? 'Good' :
              liquidityScore > 40 ? 'Fair' : 'Poor',
      depth1pct,
      depth5pct
    };
  }, [getMarketDepth]);

  // Force refresh all market data
  const refreshMarketData = useCallback(() => {
    refetchStats();
    refetchOrderBook();
  }, [refetchStats, refetchOrderBook]);

  return {
    // Market statistics
    marketStats,
    isStatsLoading: !statsData,

    // Order book
    orderBook,
    isOrderBookLoading: !orderBookData,

    // Analysis functions
    getMarketDepth,
    getLiquidityAnalysis,

    // Control functions
    refreshMarketData,

    // Raw data
    rawStats: statsData,
    rawOrderBook: orderBookData
  };
}
