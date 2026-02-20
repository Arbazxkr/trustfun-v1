import { useState, useEffect } from 'react';
import { useLoadingStore } from '../../store';
import { useSolPrice } from '../../contexts/solPriceContext';
import { useTokenData } from '../../hooks/useTokenData';
import apiClient from '../../services/apiClient';
import { toast } from 'react-hot-toast';

export function useTradeData(address) {
  const [tokenInfo, setTokenInfo] = useState(null);
  const [otherDevTokens, setOtherDevTokens] = useState([]);
  const [loadingOtherTokens, setLoadingOtherTokens] = useState(false);
  
  const { setLoadingState } = useLoadingStore();
  const { price: solPrice } = useSolPrice();
  
  const loadingKey = `trade-${address}`;

  // Unified token data (normalized pricing + supply + mcap)
  const { data: unifiedToken, isLoading: unifiedLoading, error: unifiedError, refetch: refetchUnified } = useTokenData(address);

  useEffect(() => {
    if (!address) return;

    if (tokenInfo) {
      setLoadingState('component', loadingKey, 'success');
      return;
    }

    setLoadingState('component', loadingKey, 'loading');

    const fetchTokenData = async () => {
      try {
        const resp = await apiClient.get(`/tokens/${address}`, { timeout: 5000 });
        if (resp.success && resp.data) {
          setTokenInfo(resp.data);
          setLoadingState('component', loadingKey, 'success');
        } else {
          throw new Error('No token data received');
        }
      } catch (error) {
        setLoadingState('component', loadingKey, 'error');
        toast.error('Failed to load token data. Please try again.');
      }
    };

    fetchTokenData();
  }, [address, setLoadingState, loadingKey]);

  useEffect(() => {
    if (tokenInfo && tokenInfo.creatorWallet) {
      setLoadingOtherTokens(true);
      const fetchOtherDevTokens = async () => {
        try {
          const devWallet = tokenInfo.creatorWallet || tokenInfo.devWallet || tokenInfo.developer || '';
          const apiBaseUrl = '/api';
          const url = `${apiBaseUrl}/tokens/creator/${devWallet}`;
          const response = await fetch(url);
          const data = await response.json();
          if (data && data.success && data.tokens) {
            const filteredTokens = data.tokens
              .filter(token => token.address !== address && token.placeholderTokenAddress !== address)
              .map(token => ({
                name: token.name || 'Unknown Token',
                address: token.address || token.placeholderTokenAddress,
                mcap: token.marketCap || 0,
                status: token.status || 'live'
              }));
            setOtherDevTokens(filteredTokens);
          } else {
            setOtherDevTokens([]);
          }
        } catch (e) {
          setOtherDevTokens([]);
        } finally {
          setLoadingOtherTokens(false);
        }
      };
      fetchOtherDevTokens();
    }
  }, [tokenInfo, address]);

  // Expose a normalized view for consumers
  const normalized = {
    token: tokenInfo,
    priceSOL: unifiedToken?.priceSOL ?? null,
    priceUSD: unifiedToken?.priceUSD ?? null,
    marketCapUSD: unifiedToken?.marketCapUSD ?? (tokenInfo?.marketCap ?? null),
    progress: unifiedToken?.progress ?? null,
    supply: unifiedToken?.supply ?? { current: tokenInfo?.currentSupply ?? null, total: tokenInfo?.totalSupply ?? null },
    volume24h: unifiedToken?.volume24h ?? (tokenInfo?.volume24h ?? tokenInfo?.volume ?? null),
    holders: unifiedToken?.holders ?? (tokenInfo?.numHolders ?? tokenInfo?.holdersCount ?? null),
    status: unifiedToken?.status ?? (tokenInfo?.graduated ? 'graduated' : tokenInfo?.status ?? 'active'),
    lastUpdated: unifiedToken?.lastUpdated ?? null,
    source: unifiedToken?.source ?? null,
  };

  return {
    tokenInfo,
    otherDevTokens,
    loadingOtherTokens,
    solPrice,
    unified: normalized,
    isLoading: unifiedLoading,
    error: unifiedError,
    refetch: refetchUnified,
  };
}
