import React, { useState, useEffect } from 'react';
import { useWalletStore, useUserStore, useLoadingStore, useErrorStore } from '../store';
import api from '../services/api';

export default function Dashboard() {
  const wallet = useWalletStore(state => state.wallet);
  const user = useUserStore(state => state.user);
  const updateUser = useUserStore(state => state.updateUser);
  const startLoading = useLoadingStore(state => state.startLoading);
  const stopLoading = useLoadingStore(state => state.stopLoading);
  const getLoadingState = useLoadingStore(state => state.getLoadingState);
  const setError = useErrorStore(state => state.setError);
  const clearError = useErrorStore(state => state.clearError);
  
  // Local state
  const [tokens, setTokens] = useState([]);
  const [earnings, setEarnings] = useState(0);
  const [refs, setRefs] = useState(0);
  const [refEarn, setRefEarn] = useState(0);
  
  // Get loading state
  const loadingKey = 'dashboard';
  const loadingState = getLoadingState('component', loadingKey);
  const loading = loadingState?.state === 'loading';

  useEffect(() => {
    if (!wallet || typeof wallet !== 'string' || wallet.length < 20) return;
    
    const fetchDashboard = async () => {
      startLoading('component', loadingKey, { operation: 'fetch_dashboard' });
      clearError('dashboard');
      
      try {
        const tokensRes = await api.getCreatorDashboard(wallet);
        setTokens(tokensRes.tokens || []);
        setEarnings(tokensRes.earnings || 0);
        setRefs(tokensRes.refs || 0);
        setRefEarn(tokensRes.refEarn || 0);
        
        // Update user with dashboard data
        updateUser({
          tokens: tokensRes.tokens || [],
          earnings: tokensRes.earnings || 0,
          referrals: tokensRes.refs || 0,
          referralEarnings: tokensRes.refEarn || 0
        });
        
        stopLoading('component', loadingKey, true);
      } catch (error) {
        console.error('Failed to fetch dashboard:', error);
        setError('dashboard', 'Failed to load dashboard data', 'medium', { 
          operation: 'fetch_dashboard',
          error: error.message 
        });
        stopLoading('component', loadingKey, false);
      }
    };
    
    fetchDashboard();
  }, [wallet, loadingKey, startLoading, stopLoading, setError, clearError, updateUser]);

  if (!wallet) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-primary text-xl">Connect your wallet to view your dashboard.</div>
      </div>
    );
  }

  return (
    <div className="grid md:grid-cols-2 gap-6">
      <div className="glass rounded-xl p-6 border-l-4 border-primary shadow-inset">
        <h4 className="text-xl font-bold text-primary mb-2">My Tokens</h4>
        <p className="text-accent">{tokens.length} launched • {earnings} SOL earned</p>
      </div>

      <div className="glass rounded-xl p-6 border-l-4 border-accent shadow-inset">
        <h4 className="text-xl font-bold text-accent mb-2">Referrals</h4>
        <p className="text-accent">{refs} referred • {refEarn} SOL earned</p>
      </div>
    </div>
  );
} 