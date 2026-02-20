/**
 * Optimistic Trading Updates with TanStack Query v4
 * Provides instant UI feedback for trading actions with automatic rollback
 */

import { useQueryClient, useMutation } from '@tanstack/react-query';
import { useSolPrice } from '../contexts/solPriceContext';
import { calculateTokensForSol, calculateSolForTokens } from '../utils/bondingCurve';
import { LAMPORTS_PER_SOL } from '@solana/web3.js';

/**
 * Hook for optimistic buy updates
 */
export function useOptimisticBuy() {
  const queryClient = useQueryClient();
  const { price: solPrice } = useSolPrice();

  return useMutation({
    mutationFn: async ({ mintAddress, amount, tokenInfo }) => {
      // This will be called by the actual trade hook
      // We just need to return the expected result for optimistic updates
      const amountLamports = Math.floor(Number(amount) * LAMPORTS_PER_SOL);
      const currentSolInvested = Number(tokenInfo?.currentSolInvestedLamports ?? tokenInfo?.currentSolInvested ?? 0);
      const remainingTokens = Number(tokenInfo?.bondingCurveTokensRemaining ?? 800_000_000_000_000);

      const expectedTokens = calculateTokensForSol(amountLamports, currentSolInvested, remainingTokens);
      const newSolInvested = currentSolInvested + amountLamports;
      const newProgress = Math.min((newSolInvested / (79_228_162.5 * LAMPORTS_PER_SOL)) * 100, 100); // 79.228 SOL target

      return {
        expectedTokens,
        newSolInvested,
        newProgress,
        newPrice: calculateTokensForSol(LAMPORTS_PER_SOL, newSolInvested, remainingTokens - expectedTokens)
      };
    },
    onMutate: async ({ mintAddress, amount, tokenInfo }) => {
      // Cancel outgoing refetches
      await queryClient.cancelQueries({ queryKey: ['tokenData', mintAddress] });

      // Snapshot previous value for rollback
      const previousData = queryClient.getQueryData(['tokenData', mintAddress]);

      // SAFE APPROACH: Don't predict values that might be wrong
      // Just show transaction status - UI can display "updating..." indicators
      queryClient.setQueryData(['tokenData', mintAddress], (old) => {
        if (!old) return old;
        return {
          ...old,
          // Add transaction status instead of predicted values
          transactionStatus: {
            type: 'buy',
            amount: Number(amount),
            status: 'pending', // 'pending' | 'confirmed' | 'failed'
            timestamp: Date.now()
          },
          // Don't change actual data - wait for real blockchain updates
          // UI can show loading states based on transactionStatus
        };
      });

      return { previousData, mintAddress };
    },
    onError: (err, variables, context) => {
      // Mark transaction as failed and rollback status
      queryClient.setQueryData(['tokenData', context.mintAddress], (old) => ({
        ...old,
        transactionStatus: {
          ...old?.transactionStatus,
          status: 'failed',
          error: err.message
        }
      }));

      // Don't rollback data immediately - let real-time updates handle it
      // Just clear failed status after a delay
      setTimeout(() => {
        queryClient.setQueryData(['tokenData', context.mintAddress], (old) => ({
          ...old,
          transactionStatus: null
        }));
      }, 3000);
    },
    onSettled: (data, error, variables) => {
      // Always refetch after mutation settles - this will get real blockchain data
      queryClient.invalidateQueries({
        queryKey: ['tokenData', variables.mintAddress],
        refetchType: 'active' // Only refetch if component is still active
      });

      // Mark as confirmed if successful
      if (!error) {
        queryClient.setQueryData(['tokenData', variables.mintAddress], (old) => ({
          ...old,
          transactionStatus: {
            ...old?.transactionStatus,
            status: 'confirmed'
          }
        }));

        // Clear confirmed status after showing success briefly
        setTimeout(() => {
          queryClient.setQueryData(['tokenData', variables.mintAddress], (old) => ({
            ...old,
            transactionStatus: null
          }));
        }, 2000);
      }
    }
  });
}

/**
 * Hook for optimistic sell updates
 */
export function useOptimisticSell() {
  const queryClient = useQueryClient();
  const { price: solPrice } = useSolPrice();

  return useMutation({
    mutationFn: async ({ mintAddress, tokenAmount, tokenInfo }) => {
      // Calculate expected SOL return
      const tokenAmountBase = Math.floor(Number(tokenAmount) * 1_000_000); // Assuming 6 decimals
      const currentSolInvested = Number(tokenInfo?.currentSolInvestedLamports ?? tokenInfo?.currentSolInvested ?? 0);

      const expectedSolLamports = calculateSolForTokens(tokenAmountBase, currentSolInvested);
      const newSolInvested = Math.max(currentSolInvested - expectedSolLamports, 0);
      const remainingTokens = Number(tokenInfo?.bondingCurveTokensRemaining ?? 800_000_000_000_000);
      const newProgress = Math.min((newSolInvested / (79_228_162.5 * LAMPORTS_PER_SOL)) * 100, 100);

      return {
        expectedSol: expectedSolLamports / LAMPORTS_PER_SOL,
        newSolInvested,
        newProgress,
        newPrice: calculateTokensForSol(LAMPORTS_PER_SOL, newSolInvested, remainingTokens + tokenAmountBase)
      };
    },
    onMutate: async ({ mintAddress, tokenAmount, tokenInfo }) => {
      // Cancel outgoing refetches
      await queryClient.cancelQueries({ queryKey: ['tokenData', mintAddress] });

      // Snapshot previous value for rollback
      const previousData = queryClient.getQueryData(['tokenData', mintAddress]);

      // SAFE APPROACH: Show transaction status instead of predicted values
      queryClient.setQueryData(['tokenData', mintAddress], (old) => {
        if (!old) return old;
        return {
          ...old,
          // Add transaction status instead of predicted values
          transactionStatus: {
            type: 'sell',
            amount: Number(tokenAmount),
            status: 'pending', // 'pending' | 'confirmed' | 'failed'
            timestamp: Date.now()
          },
          // Don't change actual data - wait for real blockchain updates
        };
      });

      return { previousData, mintAddress };
    },
    onError: (err, variables, context) => {
      // Mark transaction as failed
      queryClient.setQueryData(['tokenData', context.mintAddress], (old) => ({
        ...old,
        transactionStatus: {
          ...old?.transactionStatus,
          status: 'failed',
          error: err.message
        }
      }));

      // Clear failed status after delay
      setTimeout(() => {
        queryClient.setQueryData(['tokenData', context.mintAddress], (old) => ({
          ...old,
          transactionStatus: null
        }));
      }, 3000);
    },
    onSettled: (data, error, variables) => {
      // Always refetch after mutation settles - this will get real blockchain data
      queryClient.invalidateQueries({
        queryKey: ['tokenData', variables.mintAddress],
        refetchType: 'active'
      });

      // Mark as confirmed if successful
      if (!error) {
        queryClient.setQueryData(['tokenData', variables.mintAddress], (old) => ({
          ...old,
          transactionStatus: {
            ...old?.transactionStatus,
            status: 'confirmed'
          }
        }));

        // Clear confirmed status after showing success briefly
        setTimeout(() => {
          queryClient.setQueryData(['tokenData', variables.mintAddress], (old) => ({
            ...old,
            transactionStatus: null
          }));
        }, 2000);
      }
    }
  });
}

/**
 * Hook for invalidating token data cache
 */
export function useInvalidateTokenData() {
  const queryClient = useQueryClient();

  return {
    invalidateToken: (mintAddress) => {
      queryClient.invalidateQueries({ queryKey: ['tokenData', mintAddress] });
    },
    invalidateAllTokens: () => {
      queryClient.invalidateQueries({ queryKey: ['tokenData'] });
    },
    prefetchToken: (mintAddress) => {
      queryClient.prefetchQuery({
        queryKey: ['tokenData', mintAddress],
        staleTime: 1000,
      });
    }
  };
}
