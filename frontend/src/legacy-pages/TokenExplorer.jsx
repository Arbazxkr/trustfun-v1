import React, { useEffect, useState } from 'react';
import { useTokenStore, useLoadingStore, useErrorStore } from '../store';
import TokenCard from '../components/TokenCard';
import { FaSearch, FaFilter } from 'react-icons/fa';

export default function TokenExplorer() {
  const tokens = useTokenStore(state => state.tokens);
  const fetchTokens = useTokenStore(state => state.fetchTokens);
  const selectToken = useTokenStore(state => state.selectToken);
  const startLoading = useLoadingStore(state => state.startLoading);
  const stopLoading = useLoadingStore(state => state.stopLoading);
  const getLoadingState = useLoadingStore(state => state.getLoadingState);
  const setError = useErrorStore(state => state.setError);
  const clearError = useErrorStore(state => state.clearError);
  
  // Local state
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all');
  
  // Get loading state
  const loadingKey = 'token-explorer';
  const loadingState = getLoadingState('component', loadingKey);
  const loading = loadingState?.state === 'loading';

  useEffect(() => { 
    const loadTokens = async () => {
      startLoading('component', loadingKey, { operation: 'fetch_tokens' });
      clearError('explorer');
      
      try {
        await fetchTokens();
        stopLoading('component', loadingKey, true);
      } catch (error) {
        console.error('Failed to fetch tokens:', error);
        setError('explorer', 'Failed to load tokens', 'medium', { 
          operation: 'fetch_tokens',
          error: error.message 
        });
        stopLoading('component', loadingKey, false);
      }
    };
    
    loadTokens();
  }, [fetchTokens, loadingKey, startLoading, stopLoading, setError, clearError]);

  // Filter and search logic
  const filteredTokens = (Array.isArray(tokens) ? tokens : []).filter(token => {
    const matchesSearch = token.name?.toLowerCase().includes(search.toLowerCase()) || token.symbol?.toLowerCase().includes(search.toLowerCase());
    return matchesSearch;
  });

  return (
    <div className="min-h-screen w-full bg-[#0d0d0d] relative flex flex-col items-center py-16 font-mono overflow-x-hidden">
      {/* Optional: Subtle grid/particle background */}
      <div className="absolute inset-0 pointer-events-none z-0" style={{backgroundImage:'radial-gradient(rgba(0,255,179,0.07) 1px, transparent 1px)', backgroundSize:'24px 24px'}} />
      {/* Search + Filter Bar */}
      <div className="relative z-10 w-full max-w-4xl mb-10 flex flex-col md:flex-row items-center gap-4 px-2">
        <div className="flex-1 flex items-center bg-[#181818] border border-neon-green rounded-full px-4 py-2 shadow-[0_0_12px_#00ffb355] focus-within:shadow-[0_0_24px_#00ffb3] transition">
          <FaSearch className="text-neon-green mr-2" />
          <input
            className="flex-1 bg-transparent outline-none text-white placeholder:text-neon-green/60 font-mono text-lg"
            placeholder="Search tokens by name or symbol..."
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>
        <div className="flex gap-2">
          <button
            className={`bg-black border border-gray-700 rounded-full px-4 py-2 font-mono text-sm text-white hover:border-neon-green hover:text-neon-green transition ${filter==='all'?'bg-[#111]/80 border-neon-green text-neon-green':''}`}
            onClick={()=>setFilter('all')}
          >All</button>
          <button
            className={`bg-black border border-gray-700 rounded-full px-4 py-2 font-mono text-sm text-white hover:border-green-400 hover:text-green-400 transition ${filter==='safe'?'bg-[#111]/80 border-green-400 text-green-400':''}`}
            onClick={()=>setFilter('safe')}
          >Safe</button>
          <button
            className={`bg-black border border-gray-700 rounded-full px-4 py-2 font-mono text-sm text-white hover:border-yellow-400 hover:text-yellow-400 transition ${filter==='medium'?'bg-[#111]/80 border-yellow-400 text-yellow-400':''}`}
            onClick={()=>setFilter('medium')}
          >Medium</button>
          <button
            className={`bg-black border border-gray-700 rounded-full px-4 py-2 font-mono text-sm text-white hover:border-red-400 hover:text-red-400 transition ${filter==='risky'?'bg-[#111]/80 border-red-400 text-red-400':''}`}
            onClick={()=>setFilter('risky')}
          >Risky</button>
        </div>
      </div>
      {/* Token Grid */}
      <div className="relative z-10 max-w-6xl w-full grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
        {filteredTokens.length > 0 ? (
          filteredTokens.map(token => (
            <TokenCard
              key={token._id}
              token={token}
              onClick={(path) => window.location.href = path}
            />
          ))
        ) : (
          <div className="w-full h-40 flex items-center justify-center text-neon-green/60 font-mono">No tokens found or failed to load.</div>
        )}
      </div>
    </div>
  );
}
