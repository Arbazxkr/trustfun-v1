import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useSolPrice } from '../contexts/solPriceContext';
import apiClient from '../services/apiClient';
import { getBondingCurveData } from '../services/bondingCurveService';
import raydiumPriceService from '../services/raydiumPriceService';

/**
 * Unified token data hook
 * - Fetches token detail from backend
 * - Chooses pricing source based on status (bonding curve vs Raydium)
 * - Converts to USD using centralized SOL price
 * - Returns a normalized shape for UI consumers
 */
export function useTokenData(mintAddress) {
  const { price: solPrice } = useSolPrice();

  const query = useQuery({
    queryKey: ['tokenData', mintAddress],
    enabled: !!mintAddress,
    refetchInterval: 15000, // 15s cadence
    staleTime: 10000,
    queryFn: async () => {
      // 1) Token detail
      const detailResp = await apiClient.get(`/tokens/${mintAddress}`, { timeout: 7000 });
      if (!detailResp?.success || !detailResp?.data) {
        throw new Error('Token detail not found');
      }
      const token = detailResp.data;

      // 2) Price source selection
      let priceSOL = 0;
      let priceUSD = 0;
      let progress = null;
      let currentSupply = token.currentSupply || 0;
      let totalSupply = token.totalSupply || 1000000000; // default 1B

      if (token.status === 'graduated' || token.graduated) {
        // Graduated → Raydium
        const ray = await raydiumPriceService.getRaydiumMarketInfo(mintAddress).catch(() => null);
        if (ray && typeof ray.priceInSOL === 'number') priceSOL = ray.priceInSOL;
        if (ray && typeof ray.priceInUSD === 'number') priceUSD = ray.priceInUSD;
      } else {
        // Active on bonding curve
        const curve = await getBondingCurveData(mintAddress, null, solPrice).catch(() => null);
        if (curve) {
          progress = curve.progress ?? null;
          currentSupply = curve.currentSupply ?? currentSupply;
          totalSupply = curve.totalSupply ?? totalSupply;
          if (typeof curve.price === 'number') priceSOL = curve.price;
          if (typeof curve.priceInUSD === 'number') priceUSD = curve.priceInUSD;
        }
      }

      // 3) USD conversion fallback if needed
      if ((!priceUSD || priceUSD <= 0) && priceSOL && solPrice) {
        priceUSD = priceSOL * solPrice;
      }

      // 4) Market cap (fallback if backend didn’t provide)
      let marketCapUSD = token.marketCap ?? 0;
      if ((!marketCapUSD || marketCapUSD <= 0) && priceUSD && totalSupply) {
        marketCapUSD = priceUSD * totalSupply;
      }

      // 5) Volume/holders (pass-through if available)
      const volume24h = token.volume24h ?? token.volume ?? 0;
      const holders = token.numHolders ?? token.holdersCount ?? null;

      return {
        token,
        status: token.status || (token.graduated ? 'graduated' : 'active'),
        priceSOL: priceSOL || 0,
        priceUSD: priceUSD || 0,
        progress,
        supply: {
          current: currentSupply,
          total: totalSupply,
        },
        marketCapUSD,
        volume24h,
        holders,
        lastUpdated: Date.now(),
        source: (token.status === 'graduated' || token.graduated) ? 'raydium' : 'bonding_curve',
      };
    },
  });

  // Stable, consumer-friendly return
  return useMemo(() => ({
    data: query.data || null,
    isLoading: query.isLoading || query.isFetching,
    error: query.error || null,
    refetch: query.refetch,
  }), [query.data, query.isLoading, query.isFetching, query.error, query.refetch]);
}
