import { createContext, useContext } from 'react';
import { useQuery } from '@tanstack/react-query';
import solPriceService from '../services/solPriceService';

const SolPriceContext = createContext({ price: null, isLoading: true, error: null });

export function SolPriceProvider({ children }) {
  const query = useQuery({
    queryKey: ['solPrice'],
    queryFn: () => solPriceService.getSolPrice(),
    refetchInterval: 60000,
    staleTime: 30000,
    refetchOnWindowFocus: false
  });

  const value = {
    price: typeof query.data === 'number' ? query.data : null,
    isLoading: query.isLoading || query.isFetching,
    error: query.error || null
  };

  return (
    <SolPriceContext.Provider value={value}>
      {children}
    </SolPriceContext.Provider>
  );
}

export function useSolPrice() {
  return useContext(SolPriceContext);
}
