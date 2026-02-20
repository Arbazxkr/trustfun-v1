import { useEffect, useRef } from 'react';
import { useSolPrice } from '../contexts/solPriceContext';
import { useTokenData } from '../hooks/useTokenData';
import realTimeMetricsService from '../services/realTimeMetricsService';

export function useRealTimeMetrics(tokenMintAddress) {
  const { price: solPrice } = useSolPrice();
  const serviceRef = useRef(null);

  // Unified token snapshot
  const { data: unified } = useTokenData(tokenMintAddress);

  useEffect(() => {
    if (!serviceRef.current) {
      serviceRef.current = realTimeMetricsService;
    }
    if (solPrice && typeof solPrice === 'number' && solPrice > 0) {
      serviceRef.current.updateSolPrice(solPrice);
    }
  }, [solPrice]);

  // Consumers can combine unified + service metrics as needed
  return { service: serviceRef.current, unified };
} 