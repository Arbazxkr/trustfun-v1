/**
 * Raydium Trade Adapter
 * Adapts Raydium data to match Trustfun's existing data structure
 * NO UI CHANGES - just swaps data source from backend to Raydium
 */

import { useMemo, useState, useEffect } from 'react';
import {
  useRaydiumToken,
  useRaydiumPool,
  useRaydiumTradeHistory,
  useRaydiumHolders,
  useRaydiumMarketCap
} from './useRaydiumToken';
import { useSolPrice } from '../../contexts/solPriceContext';
import { getTokenBalance } from '../../services/blockchain/solana';
import { useMainContext } from '../../contexts/MainContext';
import { getPoolKeys } from '../../services/raydiumTradingService';

/**
 * Complete adapter that replaces all Trustfun hooks at once
 * Use this in TradeApp.jsx to switch to Raydium
 * @param {string} address - Token mint address
 * @returns {Object} All Trustfun-compatible data
 */
export function useRaydiumTradeAdapter(address) {
  const { price: solPrice } = useSolPrice();
  const { wallet } = useMainContext();

  // State for wallet token balance
  const [walletTokenBalance, setWalletTokenBalance] = useState(0);

  // 1. Fetch core token info from Raydium API
  const { tokenInfo: raydiumMintInfo, isLoading: mintInfoLoading, error: mintInfoError, mutate: refetchMintInfo } = useRaydiumToken({
    mint: address,
    refreshInterval: 10000 // 10 seconds (faster than Raydium's 30s)
  });

  // 2. Fetch pool info using mintInfo's poolId
  const { poolInfo: raydiumPoolInfo, isLoading: poolInfoLoading, error: poolInfoError } = useRaydiumPool({
    poolId: raydiumMintInfo?.poolId,
    mint: address,
    creator: raydiumMintInfo?.creator,
    migrateAmmId: raydiumMintInfo?.migrateAmmId, // Pass migrateAmmId for graduated tokens
    refreshInterval: 3000 // 3 seconds (matching Raydium's onChain interval)
  });

  // 3. Fetch trade history
  const {
    trades: raydiumTrades,
    isLoading: tradesLoading,
    error: tradesError,
    hasMore,
    loadMore,
    mutate: refreshTrades
  } = useRaydiumTradeHistory({
    poolId: raydiumMintInfo?.poolId,
    limit: 50,
    refreshInterval: 5000 // 5 seconds for real-time trade updates
  });

  // 4. Fetch holders
  const {
    holders: raydiumHolders,
    isLoading: holdersLoading,
    error: holdersError,
    mutate: refreshHolders
  } = useRaydiumHolders({
    mint: address,
    supply: raydiumMintInfo?.supply,
    refreshInterval: 5000 // 5 seconds
  });

  // 5. Calculate market cap
  const { marketCap: raydiumMarketCap } = useRaydiumMarketCap({
    poolInfo: raydiumPoolInfo,
    mintInfo: raydiumMintInfo,
    solPrice
  });

  const isLoading = mintInfoLoading || poolInfoLoading;
  const isError = mintInfoError || poolInfoError;


  // Fetch user's wallet token balance
  useEffect(() => {
    const fetchWalletBalance = async () => {
      if (!wallet || !address) {
        setWalletTokenBalance(0);
        return;
      }

      try {
        // Use the mint address from raydiumMintInfo if available, fallback to URL param
        const tokenAddress = raydiumMintInfo?.mint || address;
        const balance = await getTokenBalance(wallet, tokenAddress);
        const numericBalance = Number(balance) || 0;
        setWalletTokenBalance(numericBalance);
      } catch (error) {
        setWalletTokenBalance(0);
      }
    };

    fetchWalletBalance();

    // Refresh balance every 5 seconds
    const interval = setInterval(fetchWalletBalance, 5000);
    return () => clearInterval(interval);
  }, [wallet, address, raydiumMintInfo?.symbol, raydiumMintInfo?.mint]);

  // Adapt Raydium data to match existing `tokenInfo` structure
  const adaptedTokenInfo = useMemo(() => {
    if (!raydiumMintInfo) return null;

    // Bonding curve data from pool info
    const bondingCurveData = {
      currentPrice: raydiumPoolInfo?.price?.toNumber() || 0,
      currentSupply: raydiumPoolInfo?.supply?.toNumber() || 0,
      totalSupply: raydiumMintInfo.supply || 0,
      reserveSol: raydiumPoolInfo?.reserveB?.toNumber() || 0,
      reserveToken: raydiumPoolInfo?.reserveA?.toNumber() || 0
    };

    // Extract vault addresses from Raydium pool info
    const vaultAddresses = raydiumPoolInfo?.vaultAddresses || {};

    return {
      // Core identification
      address: raydiumMintInfo.mint,
      mint: raydiumMintInfo.mint,
      name: raydiumMintInfo.name,
      symbol: raydiumMintInfo.symbol,
      image: raydiumMintInfo.imgUrl,
      image_uri: raydiumMintInfo.imgUrl,
      description: raydiumMintInfo.description,

      // Creator info
      creatorWallet: raydiumMintInfo.creator,
      creator: raydiumMintInfo.creator,
      createdAt: raydiumMintInfo.createAt,
      created_timestamp: raydiumMintInfo.createAt ? new Date(raydiumMintInfo.createAt).getTime() : null,

      // User wallet balance
      walletTokenBalance: walletTokenBalance,

      // Market data - Use Raydium API values directly
      market_cap: raydiumMintInfo.marketCap || raydiumMarketCap,
      marketCap: raydiumMintInfo.marketCap || raydiumMarketCap,
      usd_market_cap: raydiumMintInfo.marketCap || raydiumMarketCap,
      volume24h: raydiumMintInfo.volumeU || 0, // Volume in USD from Raydium
      volumeTotal: raydiumMintInfo.volumeU || 0,
      volumeU: raydiumMintInfo.volumeU || 0, // Direct volumeU field
      totalSupply: raydiumMintInfo.supply,
      total_supply: raydiumMintInfo.supply,
      currentPrice: raydiumPoolInfo?.price?.toNumber() || 0,

      // Raydium vault addresses for pool identification
      // For launchpad tokens, vault addresses might not be available in poolInfo
      // Use any available vault addresses or fallback to platform addresses
      poolVaultA: vaultAddresses.tokenVault || vaultAddresses.vaultA,
      poolVaultB: vaultAddresses.solVault || vaultAddresses.vaultB,
      current_price: raydiumPoolInfo?.price?.toNumber() || 0,

      // Status and progress
      status: raydiumMintInfo.migrateAmmId ? 'launched' : 'active',
      complete: !!raydiumMintInfo.migrateAmmId,
      graduated: !!raydiumMintInfo.migrateAmmId,
      migrateAmmId: raydiumMintInfo.migrateAmmId, // CRITICAL: For graduation detection
      bondingCurvePercent: raydiumMintInfo.finishingRate || 0, // Legacy field
      progress: raydiumMintInfo.finishingRate || 0, // Raydium's progress (0-100)
      finishingRate: raydiumMintInfo.finishingRate || 0, // Direct from Raydium
      holderCount: raydiumHolders?.length || 0, // From Solana RPC

      // Bonding curve
      bondingCurveData: bondingCurveData,

      // Pool info
      poolId: raydiumMintInfo.poolId,
      poolInfo: raydiumPoolInfo,
      poolKeys: getPoolKeys(raydiumMintInfo.poolId || raydiumMintInfo.migrateAmmId), // Get from cache for holder detection

      // Config
      configInfo: raydiumMintInfo.configInfo,
      mintB: raydiumMintInfo.mintB,
      decimals: raydiumMintInfo.decimals,

      // Platform info
      platformInfo: raydiumMintInfo.platformInfo,

      // Socials
      socials: {
        twitter: raydiumMintInfo.twitter,
        telegram: raydiumMintInfo.telegram,
        website: raydiumMintInfo.website,
      },
      twitter: raydiumMintInfo.twitter,
      telegram: raydiumMintInfo.telegram,
      website: raydiumMintInfo.website,

      // Flags
      nsfw: raydiumMintInfo.nsfw || false,
      hidden: false,

      // Holder count
      holderCount: raydiumHolders?.length || 0
    };
  }, [raydiumMintInfo, raydiumPoolInfo, raydiumMarketCap, raydiumHolders, walletTokenBalance]);

  // Adapt trades to match existing `liveTrades` structure
  const adaptedLiveTrades = useMemo(() => {
    if (!raydiumTrades || !Array.isArray(raydiumTrades)) return [];

    return raydiumTrades.map(trade => {
      const timeAgo = formatTimeAgo(trade.blockTime);

      return {
        id: trade.txid,
        signature: trade.txid,
        timeAgo,
        timestamp: trade.blockTime,
        type: trade.side, // 'buy' or 'sell'
        solAmount: trade.amountB,
        amount: trade.amountA,
        formattedAmount: formatNumber(trade.amountA),
        user: trade.owner,
        userShort: shortenAddress(trade.owner),
        txid: trade.txid
      };
    });
  }, [raydiumTrades]);

  // Adapt holders to match existing structure
  const adaptedHolders = useMemo(() => {
    if (!raydiumHolders || !Array.isArray(raydiumHolders)) return [];

    return raydiumHolders.map(holder => ({
      address: holder.address,
      rank: holder.rank,
      balance: holder.amount,
      amount: holder.amount,
      tokens: holder.amount,
      percentage: parseFloat(holder.percentage),
      percentageStr: `${holder.percentage}%`,
      uiAmount: holder.amount,
      tokenValue: holder.amount,
      usdValue: 0 // Calculate if needed with price
    }));
  }, [raydiumHolders]);

  // Refetch function for the adapter
  const refetch = () => {
    refetchMintInfo();
    refreshTrades();
    refreshHolders();
  };

  return {
    // Token info
    tokenInfo: adaptedTokenInfo,
    isLoading,
    isError,
    refetch,

    // Trades
    liveTrades: adaptedLiveTrades,
    blockchainTrades: adaptedLiveTrades,
    isLoadingTrades: tradesLoading,
    tradesError,
    refreshTrades: () => {
      refreshTrades();
      return {
        loadMore,
        hasMore,
        isLoadingMore: tradesLoading
      };
    },

    // Holders
    realTimeHolders: adaptedHolders,
    holdersLoading,
    holdersError,

    // Combined loading
    isLoadingAny: isLoading || tradesLoading || holdersLoading
  };
}

// Helper functions
function formatTimeAgo(timestamp) {
  if (!timestamp) return 'now';

  const now = Math.floor(Date.now() / 1000);
  const seconds = now - timestamp;

  if (seconds < 60) return `${seconds}s ago`;
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
  if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`;
  return `${Math.floor(seconds / 86400)}d ago`;
}

function shortenAddress(address) {
  if (!address) return '';
  return `${address.slice(0, 4)}...${address.slice(-4)}`;
}

function formatNumber(num) {
  if (!num) return '0';
  if (num >= 1000000) return `${(num / 1000000).toFixed(2)}M`;
  if (num >= 1000) return `${(num / 1000).toFixed(2)}K`;
  return num.toFixed(2);
}
