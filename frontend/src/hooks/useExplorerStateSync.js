import { useEffect, useRef, useState } from 'react';
import { TokenService } from '../services/apiService';
import useTokenStore from '../store/stores/tokenStore';

// Extend Window interface for global tracking function
declare global {
  interface Window {
    trackWebSocketUpdate?: (tokenId: string) => void;
  }
}

interface LiveTokenData {
  _id: string;
  marketCap24h?: number;
  priceChange24h?: number;
  volume24h?: number;
  volumeChange24h?: number;
  currentPrice?: number;
  currentSupply?: number;
  totalHolders?: number;
  lastUpdated?: string;
}

interface UseExplorerStateSyncReturn {
  isSyncing: boolean;
  lastSyncTime: Date | null;
  syncError: string | null;
  tokensUpdated: number;
}

export function useExplorerStateSync(intervalMs = 10000): UseExplorerStateSyncReturn {
  const [isSyncing, setIsSyncing] = useState(false);
  const [lastSyncTime, setLastSyncTime] = useState<Date | null>(null);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [tokensUpdated, setTokensUpdated] = useState(0);
  
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const lastWebSocketUpdateRef = useRef<Record<string, number>>({});
  const updateToken = useTokenStore(state => state.updateToken);
  const tokens = useTokenStore(state => state.tokens());

  // Track WebSocket updates to avoid conflicts
  const trackWebSocketUpdate = (tokenId: string) => {
    lastWebSocketUpdateRef.current[tokenId] = Date.now();
  };

  // Expose the tracking function globally so WebSocket handlers can use it
  useEffect(() => {
    if (typeof window !== 'undefined') {
      (window as any).trackWebSocketUpdate = trackWebSocketUpdate;
    }
  }, []);

  useEffect(() => {
    async function syncLiveData() {
      if (isSyncing || tokens.length === 0) return;
      
      setIsSyncing(true);
      setSyncError(null);
      
      try {
        // Silent background sync - no user-facing logs
        
                                // Fetch live data for all tokens in batches
                        const batchSize = 20; // Process 20 tokens at a time for faster updates
        let updatedCount = 0;
        
        for (let i = 0; i < tokens.length; i += batchSize) {
          const batch = tokens.slice(i, i + batchSize);
          
          // Fetch live data for this batch
          const liveDataPromises = batch.map(async (token) => {
            try {
              const tokenId = token._id || token.id;
              if (!tokenId) return null;
              
              // Skip tokens that were recently updated via WebSocket (within last 5 seconds)
              const lastWebSocketUpdate = lastWebSocketUpdateRef.current[tokenId];
              const timeSinceWebSocketUpdate = lastWebSocketUpdate ? Date.now() - lastWebSocketUpdate : Infinity;
              
              if (timeSinceWebSocketUpdate < 5000) {
                // Token was recently updated via WebSocket, skip polling update
                return null;
              }
              
              // Get live token state from backend
              const liveData = await TokenService.getTokenState(tokenId);
              
              if (liveData && liveData.data) {
                const updates: Partial<LiveTokenData> = {};
                
                // Update market cap and price data
                if (liveData.data.marketCap24h !== undefined) {
                  updates.marketCap24h = liveData.data.marketCap24h;
                }
                if (liveData.data.priceChange24h !== undefined) {
                  updates.priceChange24h = liveData.data.priceChange24h;
                }
                if (liveData.data.volume24h !== undefined) {
                  updates.volume24h = liveData.data.volume24h;
                }
                if (liveData.data.volumeChange24h !== undefined) {
                  updates.volumeChange24h = liveData.data.volumeChange24h;
                }
                if (liveData.data.currentPrice !== undefined) {
                  updates.currentPrice = liveData.data.currentPrice;
                }
                if (liveData.data.currentSupply !== undefined) {
                  updates.currentSupply = liveData.data.currentSupply;
                }
                if (liveData.data.totalHolders !== undefined) {
                  updates.totalHolders = liveData.data.totalHolders;
                }
                if (liveData.data.lastUpdated) {
                  updates.lastUpdated = liveData.data.lastUpdated;
                }
                
                // Only update if we have actual changes
                if (Object.keys(updates).length > 0) {
                  updateToken(tokenId, updates);
                  return tokenId;
                }
              }
              
              return null;
            } catch (error) {
              // Silent error handling - only log critical errors
              return null;
            }
          });
          
          // Wait for batch to complete
          const results = await Promise.allSettled(liveDataPromises);
          const successfulUpdates = results
            .filter(result => result.status === 'fulfilled' && result.value !== null)
            .length;
          
          updatedCount += successfulUpdates;
          
                                    // Minimal delay between batches for faster updates
                          if (i + batchSize < tokens.length) {
                            await new Promise(resolve => setTimeout(resolve, 50));
                          }
        }
        
        setTokensUpdated(updatedCount);
        setLastSyncTime(new Date());
        
        // Silent background sync - only log errors
        
      } catch (error) {
        console.error('❌ Explorer State Sync Error:', error);
        setSyncError(error instanceof Error ? error.message : 'Unknown sync error');
      } finally {
        setIsSyncing(false);
      }
    }
    
    // Start periodic syncing
    timerRef.current = setInterval(syncLiveData, intervalMs);
    
                        // Run initial sync immediately for faster startup
                    const initialSyncTimer = setTimeout(syncLiveData, 500);
    
    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
      clearTimeout(initialSyncTimer);
    };
  }, [tokens.length, intervalMs, isSyncing, updateToken]);

  return {
    isSyncing,
    lastSyncTime,
    syncError,
    tokensUpdated
  };
} 