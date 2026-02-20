import { useState, useEffect, useCallback } from 'react';
import { useParams } from 'next/navigation';
import apiClient from '../../services/apiClient';
import { safeConsoleLog } from '../../utils/safeErrorDisplay';
import toast from 'react-hot-toast';

export function useTradePosition(wallet, tokenInfo, userTokenBalance) {
  const { address } = useParams();
  const [positionData, setPositionData] = useState({
    bought: { amount: 0, value: 0, avgPrice: 0 },
    sold: { amount: 0, value: 0, avgPrice: 0 },
    holding: { amount: 0, value: 0, currentValue: 0 },
    pnl: { absolute: 0, percentage: 0, isPositive: false }
  });
  const [isLoadingPosition, setIsLoadingPosition] = useState(false);
  const [tradeHistory, setTradeHistory] = useState([]);
  const [lastUpdate, setLastUpdate] = useState(null);

  // Fetch user's trade history for this token
  const fetchTradeHistory = useCallback(async () => {
    if (!wallet || !tokenInfo?.address || tokenInfo?.status === 'draft') {
      setTradeHistory([]);
      return;
    }

    try {
      setIsLoadingPosition(true);
      const response = await apiClient.get(`/trades/user/${wallet}/token/${tokenInfo.address}`);
      
      if (response.data?.trades) {
        setTradeHistory(response.data.trades);
        safeConsoleLog('📊 Trade history fetched:', response.data.trades.length, 'trades');
      }
    } catch (error) {
      console.error('❌ Error fetching trade history:', error);
      // Don't show toast for this as it's not critical
    } finally {
      setIsLoadingPosition(false);
    }
  }, [wallet, tokenInfo?.address, tokenInfo?.status]);

  // Calculate position data from trade history
  const calculatePosition = useCallback(() => {
    if (!tradeHistory.length || !tokenInfo?.currentPrice) {
      setPositionData({
        bought: { amount: 0, value: 0, avgPrice: 0 },
        sold: { amount: 0, value: 0, avgPrice: 0 },
        holding: { amount: 0, value: 0, currentValue: 0 },
        pnl: { absolute: 0, percentage: 0, isPositive: false }
      });
      return;
    }

    let totalBought = 0;
    let totalBoughtValue = 0;
    let totalSold = 0;
    let totalSoldValue = 0;

    // Process each trade
    tradeHistory.forEach(trade => {
      const amount = Number(trade.amount) || 0;
      const price = Number(trade.price) || 0;
      const value = amount * price;

      if (trade.type === 'buy') {
        totalBought += amount;
        totalBoughtValue += value;
      } else if (trade.type === 'sell') {
        totalSold += amount;
        totalSoldValue += value;
      }
    });

    // Calculate holdings
    const holding = totalBought - totalSold;
    const currentValue = holding * (tokenInfo.currentPrice / 1_000_000_000); // Convert from lamports
    const avgBuyPrice = totalBought > 0 ? totalBoughtValue / totalBought : 0;
    const avgSellPrice = totalSold > 0 ? totalSoldValue / totalSold : 0;

    // Calculate PnL
    const realizedPnL = totalSoldValue - (totalSold * avgBuyPrice);
    const unrealizedPnL = currentValue - (holding * avgBuyPrice);
    const totalPnL = realizedPnL + unrealizedPnL;
    const totalPnLPercentage = totalBoughtValue > 0 ? (totalPnL / totalBoughtValue) * 100 : 0;

    setPositionData({
      bought: {
        amount: totalBought,
        value: totalBoughtValue,
        avgPrice: avgBuyPrice
      },
      sold: {
        amount: totalSold,
        value: totalSoldValue,
        avgPrice: avgSellPrice
      },
      holding: {
        amount: holding,
        value: holding * avgBuyPrice,
        currentValue: currentValue
      },
      pnl: {
        absolute: totalPnL,
        percentage: totalPnLPercentage,
        isPositive: totalPnL >= 0
      }
    });

    setLastUpdate(new Date());
  }, [tradeHistory, tokenInfo?.currentPrice]);

  // Fetch trade history when wallet or token changes
  useEffect(() => {
    fetchTradeHistory();
  }, [fetchTradeHistory]);

  // Recalculate position when trade history or token price changes
  useEffect(() => {
    calculatePosition();
  }, [calculatePosition]);

  // Update holding amount when userTokenBalance changes
  useEffect(() => {
    if (userTokenBalance !== undefined) {
      setPositionData(prev => ({
        ...prev,
        holding: {
          ...prev.holding,
          amount: userTokenBalance
        }
      }));
    }
  }, [userTokenBalance]);

  // Refresh position data
  const refreshPosition = useCallback(async () => {
    await fetchTradeHistory();
    toast.success('Position data refreshed');
  }, [fetchTradeHistory]);

  // Get formatted position data for display
  const getFormattedPosition = useCallback(() => {
    const formatNumber = (num) => {
      if (num === 0) return '0';
      if (num >= 1_000_000_000) return `${(num / 1_000_000_000).toFixed(1)}B`;
      if (num >= 1_000_000) return `${(num / 1_000_000).toFixed(1)}M`;
      if (num >= 1_000) return `${(num / 1_000).toFixed(1)}K`;
      return num.toFixed(0);
    };

    const formatValue = (value) => {
      if (value === 0) return '$0';
      if (value >= 1_000_000) return `$${(value / 1_000_000).toFixed(1)}M`;
      if (value >= 1_000) return `$${(value / 1_000).toFixed(1)}K`;
      return `$${value.toFixed(2)}`;
    };

    return {
      bought: {
        amount: formatNumber(positionData.bought.amount),
        value: formatValue(positionData.bought.value),
        avgPrice: positionData.bought.avgPrice > 0 ? `$${(positionData.bought.avgPrice / 1_000_000_000).toFixed(6)}` : '-'
      },
      sold: {
        amount: formatNumber(positionData.sold.amount),
        value: formatValue(positionData.sold.value),
        avgPrice: positionData.sold.avgPrice > 0 ? `$${(positionData.sold.avgPrice / 1_000_000_000).toFixed(6)}` : '-'
      },
      holding: {
        amount: formatNumber(positionData.holding.amount),
        value: formatValue(positionData.holding.currentValue),
        avgPrice: positionData.bought.avgPrice > 0 ? `$${(positionData.bought.avgPrice / 1_000_000_000).toFixed(6)}` : '-'
      },
      pnl: {
        absolute: formatValue(positionData.pnl.absolute),
        percentage: `${positionData.pnl.percentage >= 0 ? '+' : ''}${positionData.pnl.percentage.toFixed(2)}%`,
        isPositive: positionData.pnl.isPositive
      }
    };
  }, [positionData]);

  return {
    // Raw position data
    positionData,
    
    // Formatted position data for display
    formattedPosition: getFormattedPosition(),
    
    // Trade history
    tradeHistory,
    
    // Loading state
    isLoadingPosition,
    
    // Last update timestamp
    lastUpdate,
    
    // Actions
    refreshPosition,
    fetchTradeHistory,
    
    // Helper functions
    getFormattedPosition
  };
}
