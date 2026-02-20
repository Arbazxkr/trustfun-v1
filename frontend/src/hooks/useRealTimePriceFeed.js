/**
 * Real-Time Price Feed Hook
 * Provides live OHLCV data from Solana account change listeners
 */

import { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { Connection, PublicKey, LAMPORTS_PER_SOL } from '@solana/web3.js';
import { decodeBondingCurveAccount } from '../utils/solana/decodeBondingCurveAccount';

import { getCurrentPrice, getTokenMetrics } from '../sdk/src';
import { INITIAL_VIRTUAL_TOKEN_RESERVES, INITIAL_VIRTUAL_SOL_RESERVES } from '../sdk/src/types';
import BN from 'bn.js';

import { calculateTokensForSol } from '../utils/bondingCurve';

// Helius RPC endpoint for chart, trades, and holders
const HELIUS_RPC_URL = 'https://mainnet.helius-rpc.com/?api-key=27c7be83-a1d6-4853-aea0-84780643f593';

export function useRealTimePriceFeed(tokenAddress, tokenStatus) {

  const [priceFeed, setPriceFeed] = useState({
    currentPrice: 0,
    volume24h: 0,
    priceChange24h: 0,
    marketCap: 0, // Market cap in USD (will be calculated with SOL price)
    marketCapInSOL: 0, // Market cap in SOL (from bonding curve)
    bondingCurvePercent: 0,
    lastUpdate: null
  });

  const [ohlcvBars, setOhlcvBars] = useState([]);
  const [isSubscribed, setIsSubscribed] = useState(false);

  // Treat draft/unknown tokens as disconnected, but keep hook order stable
  const isDraftToken = !tokenStatus || tokenStatus === 'draft';

  // Use Helius RPC connection for chart (dedicated connection)
  const heliusConnection = useMemo(() => new Connection(HELIUS_RPC_URL), []);
  const subscriptionRef = useRef(null);
  const isSubscribedRef = useRef(false);
  const lastBarRef = useRef(null);
  const barsRef = useRef([]);
  const callbacksRef = useRef(new Set()); // Store registered callbacks

  // Derive bonding curve PDA (matches backend logic)
  const bondingCurvePda = useCallback(() => {
    if (!tokenAddress) return null;
    try {
      const mint = new PublicKey(tokenAddress);
      return PublicKey.findProgramAddressSync(
        [Buffer.from('bonding_curve'), mint.toBuffer()],
        new PublicKey(process.env.NEXT_PUBLIC_Trustfun_PROGRAM_ID || '4rn1aoYPJoeS1U8cW43GQmd2QSWeMYhwTc3w3d2PUbkC')
      )[0];
    } catch (error) {
      return null;
    }
  }, [tokenAddress]);

  // Calculate price from bonding curve data using Trustfun SDK
  const calculatePriceFromBondingCurve = useCallback((accountData) => {
    try {
      const decoded = decodeBondingCurveAccount(accountData);
      if (!decoded) return null;

      // Convert to SDK BondingCurveState format
      // Virtual reserves are constants, not stored in the account
      const bondingCurveState = {
        currentSolReserves: new BN(decoded.currentSolInvested.toString()),
        realTokenReserves: new BN(decoded.realTokenReserves.toString()),
        virtualTokenReserves: INITIAL_VIRTUAL_TOKEN_RESERVES,
        virtualSolReserves: INITIAL_VIRTUAL_SOL_RESERVES,
        complete: decoded.complete || false
      };

      // Use SDK for precise calculations
      // getCurrentPrice returns lamports per token, convert to SOL per token
      const currentPriceLamports = getCurrentPrice(bondingCurveState);
      const metrics = getTokenMetrics(bondingCurveState);

      if (isNaN(currentPriceLamports) || currentPriceLamports <= 0) return null;

      // Convert lamports to SOL per token
      const currentPriceInSOL = currentPriceLamports / LAMPORTS_PER_SOL;

      // Calculate market cap correctly: Price (SOL) * Total Supply (1B tokens) * SOL Price (USD)
      // Total supply is 1B tokens (1,000,000,000 with 6 decimals = 1,000,000,000,000,000)
      // But we need SOL price to convert to USD - this will be done in the component
      // For now, return market cap in SOL terms (price * totalSupply)
      const TOTAL_SUPPLY_TOKENS = 1_000_000_000; // 1B tokens (human-readable)
      const marketCapInSOL = currentPriceInSOL * TOTAL_SUPPLY_TOKENS;


      return {
        price: currentPriceInSOL, // Price in SOL per token
        priceLamports: currentPriceLamports, // Also keep lamports for reference
        progress: metrics.progressPercentage,
        solInvested: Number(bondingCurveState.currentSolReserves) / LAMPORTS_PER_SOL,
        remainingTokens: Number(bondingCurveState.realTokenReserves) / 1_000_000, // Convert to readable units
        marketCapInSOL: marketCapInSOL, // Market cap in SOL (needs to be multiplied by SOL price for USD)
        volume24h: metrics.volume24h
      };
    } catch (error) {
      return null;
    }
  }, []);

  // Handle account changes for real-time updates
  const handleAccountChange = useCallback((accountInfo) => {

    // Validate account info structure
    if (!accountInfo?.data || !Buffer.isBuffer(accountInfo.data)) {
      return;
    }

    const priceData = calculatePriceFromBondingCurve(accountInfo.data);
    if (!priceData) {
      return;
    }

    const now = Date.now();
    const currentPrice = priceData.price;


    // Update price feed state
    setPriceFeed(prev => ({
      ...prev,
      currentPrice,
      bondingCurvePercent: priceData.progress,
      marketCapInSOL: priceData.marketCapInSOL, // Market cap in SOL (from bonding curve)
      lastUpdate: now
    }));

    // Create OHLCV bar for real-time chart updates
    const currentMinute = Math.floor(now / 60000) * 60000; // Round to nearest minute

    setOhlcvBars(prevBars => {
      const bars = [...prevBars];
      const lastBar = bars[bars.length - 1];

      if (lastBar && lastBar.time === currentMinute) {
        // Update current minute bar
        const updatedBar = {
          ...lastBar,
          high: Math.max(lastBar.high, currentPrice),
          low: Math.min(lastBar.low, currentPrice),
          close: currentPrice,
          volume: lastBar.volume + 1 // Simplified volume tracking
        };
        bars[bars.length - 1] = updatedBar;
        lastBarRef.current = updatedBar;
      } else {
        // Create new minute bar
        const newBar = {
          time: currentMinute,
          open: currentPrice,
          high: currentPrice,
          low: currentPrice,
          close: currentPrice,
          volume: 1
        };
        bars.push(newBar);
        lastBarRef.current = newBar;

        // Keep only last 1000 bars to prevent memory issues
        if (bars.length > 1000) {
          bars.shift();
        }
      }

      barsRef.current = bars;

      // Notify all registered callbacks with the latest bar
      const latestBar = bars[bars.length - 1];
      if (latestBar) {
        callbacksRef.current.forEach((callback, index) => {
          try {
            callback(latestBar);
          } catch (error) {
            // Error calling chart callback
          }
        });
      } else {
        // No latest bar to notify callbacks
      }

      return bars;
    });


  }, [calculatePriceFromBondingCurve]);

  // Subscribe to bonding curve account changes
  useEffect(() => {
    if (!tokenAddress) {
      return;
    }

    if (isSubscribedRef.current) {
      return;
    }

    if (isDraftToken) {
      return;
    }

    const pda = bondingCurvePda();
    if (!pda) {
      return;
    }


    const subscribe = async () => {
      try {
        // First get initial state using Helius connection
        const accountInfo = await heliusConnection.getAccountInfo(pda, 'confirmed');
        if (accountInfo) {
          handleAccountChange(accountInfo);
        } else {
          // No initial account state available
        }

        // Wrap handler with logging
        const wrappedHandler = (accountInfo) => {
          handleAccountChange(accountInfo);
        };

        // Subscribe to changes using Helius connection
        const subscriptionId = await heliusConnection.onAccountChange(pda, wrappedHandler, 'confirmed');
        subscriptionRef.current = async () => {
          await heliusConnection.removeAccountChangeListener(subscriptionId);
        };
        isSubscribedRef.current = true;
        setIsSubscribed(true);

      } catch (error) {
        // Subscription failed silently
      }
    };

    subscribe();

    return () => {
      if (subscriptionRef.current) {
        subscriptionRef.current().catch((err) => {
        });
        subscriptionRef.current = null;
      }
      isSubscribedRef.current = false;
      setIsSubscribed(false);
    };
  }, [tokenAddress, heliusConnection, handleAccountChange]); // Add heliusConnection dependency

  // Get latest OHLCV bar for TradingView real-time updates
  const getLatestBar = useCallback(() => {
    return lastBarRef.current;
  }, []);

  // Get OHLCV bars for a specific time range
  const getBarsInRange = useCallback((from, to) => {
    return barsRef.current.filter(bar => bar.time >= from && bar.time <= to);
  }, []);

  // Register callback for real-time bar updates
  const registerCallback = useCallback((callback) => {
    callbacksRef.current.add(callback);

    // Immediately notify with latest bar if available
    if (lastBarRef.current) {
      try {
        callback(lastBarRef.current);
      } catch (error) {
        // Error sending existing bar to callback
      }
    } else {
      // No existing bar available to send to callback
    }

    // Return cleanup function
    return () => {
      const removed = callbacksRef.current.delete(callback);
    };
  }, [tokenAddress]);

  return {
    priceFeed,
    ohlcvBars,
    isSubscribed: isDraftToken ? false : isSubscribed,
    getLatestBar,
    getBarsInRange,
    registerCallback,
    // For TradingView integration
    currentPrice: priceFeed.currentPrice,
    lastUpdate: priceFeed.lastUpdate
  };
}
