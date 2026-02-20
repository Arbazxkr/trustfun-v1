import { create } from 'zustand'
import Decimal from 'decimal.js'
import { getTokenBalance } from '../services/blockchain/solana'

// Type declaration for Phantom wallet
declare global {
  interface Window {
    solana?: {
      publicKey?: {
        toBase58(): string
      }
      isConnected?: boolean
    }
  }
}

// Simple balance cache like Raydium's tokenAccountMap
interface BalanceCache {
  [key: string]: {
    amount: Decimal
    lastFetched: number
    isLoading: boolean
  }
}

interface TokenState {
  tokens: any[]
  selectedToken: any | null
  balanceCache: BalanceCache

  // Raydium compatibility properties (optional)
  tokenList?: any[]
  displayTokenList?: any[]
  tokenMap?: Map<string, any>
  mintGroup?: any
  whiteListMap?: Set<string>

  setTokens: (tokens: any[]) => void
  setSelectedToken: (token: any) => void

  // Raydium-style synchronous balance getter
  getTokenBalanceUiAmount: (params: { mint: string; decimals?: number }) => {
    rawAmount: Decimal
    amount: Decimal
    decimals: number
    text: string
    localeText: string
    isZero: boolean
    gt: (val: string) => boolean
  }
}

export const useTokenStore = create<TokenState>((set, get) => ({
  tokens: [],
  selectedToken: null,
  balanceCache: {},
  setTokens: (tokens) => set({ tokens }),
  setSelectedToken: (selectedToken) => set({ selectedToken }),

  // Raydium-style synchronous balance getter with async fetching
  getTokenBalanceUiAmount: ({ mint, decimals = 6 }) => {
    const cacheKey = `${mint}_${decimals}`
    const cache = get().balanceCache[cacheKey]

    // Return cached balance if available and fresh (< 30 seconds)
    if (cache && !cache.isLoading && Date.now() - cache.lastFetched < 30000) {
      return {
        rawAmount: cache.amount.mul(10 ** decimals), // Convert back to raw
        amount: cache.amount,
        decimals,
        text: cache.amount.toFixed(decimals),
        localeText: cache.amount.toFixed(decimals),
        isZero: cache.amount.isZero(),
        gt: (val: string) => cache.amount.gt(val)
      }
    }

    // If not cached or stale, trigger async fetch
    if (!cache || (!cache.isLoading && Date.now() - cache.lastFetched >= 30000)) {
      // Mark as loading
      set(state => ({
        balanceCache: {
          ...state.balanceCache,
          [cacheKey]: {
            amount: cache?.amount || new Decimal(0),
            lastFetched: cache?.lastFetched || 0,
            isLoading: true
          }
        }
      }))

      // Fetch balance asynchronously
      const fetchBalance = async () => {
        try {
          const provider = (window as any).phantom?.solana || (window as any).solana;
          const walletAddress = provider?.publicKey?.toBase58();
          if (!walletAddress) {
            set(state => ({
              balanceCache: {
                ...state.balanceCache,
                [cacheKey]: {
                  amount: new Decimal(0),
                  lastFetched: Date.now(),
                  isLoading: false
                }
              }
            }))
            return
          }

          const balance = await getTokenBalance(walletAddress, mint)
          const decimalAmount = new Decimal(balance || 0)

          set(state => ({
            balanceCache: {
              ...state.balanceCache,
              [cacheKey]: {
                amount: decimalAmount,
                lastFetched: Date.now(),
                isLoading: false
              }
            }
          }))
        } catch (error) {
          console.error('Error fetching balance for cache:', error)
          set(state => ({
            balanceCache: {
              ...state.balanceCache,
              [cacheKey]: {
                amount: new Decimal(0),
                lastFetched: Date.now(),
                isLoading: false
              }
            }
          }))
        }
      }

      fetchBalance()
    }

    // Return current cached value while fetching (or zero if first time)
    const currentAmount = cache?.amount || new Decimal(0)
    return {
      rawAmount: currentAmount.mul(10 ** decimals),
      amount: currentAmount,
      decimals,
      text: currentAmount.toFixed(decimals),
      localeText: currentAmount.toFixed(decimals),
      isZero: currentAmount.isZero(),
      gt: (val: string) => currentAmount.gt(val)
    }
  }
}))
