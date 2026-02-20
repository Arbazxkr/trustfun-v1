import { useEffect, useRef, useState } from 'react';
import { TokenService } from '../services/apiService';

export function useStateSync(tokenId: string, getFrontendState: () => any, setFrontendState: (state: any) => void, intervalMs = 5000) {
  const [inSync, setInSync] = useState(true);
  const [lastChecked, setLastChecked] = useState<Date | null>(null);
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  
  // Safety check for function parameters
  const safeGetFrontendState = typeof getFrontendState === 'function' ? getFrontendState : () => ({});
  const safeSetFrontendState = typeof setFrontendState === 'function' ? setFrontendState : () => {};

  // Helper to hash state (simple JSON string hash for demo)
  function hashState(state: any) {
    try {
      if (!state) return '';
      return btoa(unescape(encodeURIComponent(JSON.stringify(state))));
    } catch (error) {
      console.error('Error hashing state:', error);
      return '';
    }
  }

  useEffect(() => {
    // Early return if no tokenId
    if (!tokenId) {
      console.log('useStateSync: No tokenId provided, skipping sync');
      return;
    }

    async function pollState() {
      try {
        console.log('🔄 useStateSync: Polling state for token:', tokenId);
        
        // 1. Get backend state hash using new API abstraction
        const backendResponse = await TokenService.getStateHash(tokenId);
        
        // Handle both old and new response formats
        let stateHash;
        if (backendResponse && backendResponse.data && backendResponse.data.hash) {
          // Old format: { success: true, data: { hash: "..." } }
          stateHash = backendResponse.data.hash;
        } else if (backendResponse && backendResponse.hash) {
          // New format: { hash: "..." }
          stateHash = backendResponse.hash;
        } else {
          console.warn('⚠️ useStateSync: No state hash in response');
          setInSync(true);
          setLastChecked(new Date());
          return;
        }
        
        // 2. Get frontend state and hash
        let frontendState;
        try {
          frontendState = safeGetFrontendState();
        } catch (error) {
          console.error('❌ useStateSync: Error getting frontend state:', error);
          setInSync(true);
          setLastChecked(new Date());
          return;
        }
        const frontendHash = hashState(frontendState);
        
        // 3. Compare
        if (frontendHash !== stateHash) {
          console.log('🔄 useStateSync: State out of sync, updating...');
          setInSync(false);
          
          // 4. Fetch full backend state and update using new API abstraction
          try {
            const backendStateResponse = await TokenService.getTokenState(tokenId);
            
            // Handle both old and new response formats
            let tokenData;
            if (backendStateResponse && backendStateResponse.data) {
              // Old format: { success: true, data: { ... } }
              tokenData = backendStateResponse.data;
            } else if (backendStateResponse) {
              // New format: { ... }
              tokenData = backendStateResponse;
            }
            
            if (tokenData) {
              try {
                safeSetFrontendState(tokenData);
              } catch (setError) {
                console.error('❌ useStateSync: Error setting frontend state:', setError);
              }
            }
          } catch (stateError) {
            console.error('❌ useStateSync: Error fetching token state:', stateError);
          }
        } else {
          setInSync(true);
        }
        setLastChecked(new Date());
      } catch (e) {
        console.error('❌ useStateSync: Error in pollState:', e);
        
        // Handle rate limiting specifically
        if (e && typeof e === 'object' && 'status' in e && e.status === 429) {
          console.warn('⚠️ useStateSync: Rate limited, backing off...');
          // Increase interval temporarily on rate limiting
          if (timerRef.current) {
            clearInterval(timerRef.current);
            timerRef.current = setInterval(pollState, Math.min(intervalMs * 2, 30000)); // Max 30 seconds
          }
        }
        
        setInSync(true); // Assume in sync on error
        setLastChecked(new Date());
      }
    }
    
    // Start polling
    timerRef.current = setInterval(pollState, intervalMs);
    pollState(); // Run immediately
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [tokenId, safeGetFrontendState, safeSetFrontendState, intervalMs]);

  return { inSync, lastChecked };
} 