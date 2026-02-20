import { useParams } from 'next/navigation';
import { useWalletStore, useLoadingStore, useErrorStore } from '../../store';
import toast from 'react-hot-toast';
import { Connection } from '@solana/web3.js';
import { useWallet } from '@solana/wallet-adapter-react';
import { smartBuyRaydiumToken, smartSellRaydiumToken } from '../../services/raydiumTradingService.js';

export function useTradeTransactions() {
  const { address } = useParams();

  // Wallet adapter (supports all wallet types - Phantom, Solflare, etc.)
  const walletAdapter = useWallet();

  // Wallet state (for checking if connected)
  const wallet = useWalletStore(state => state?.wallet);

  // Loading states
  const setLoadingState = useLoadingStore(state => state?.setLoadingState);
  const clearLoading = useLoadingStore(state => state?.clearLoading);

  // Error handling
  const setError = useErrorStore(state => state?.setError);
  const clearError = useErrorStore(state => state?.clearError);

  // Premium toast styling
  const toastStyles = {
    buy: {
      style: {
        border: '1px solid rgba(16, 185, 129, 0.2)',
        background: 'rgba(0,0,0,0.9)',
        color: '#10b981',
        backdropFilter: 'blur(10px)',
      },
      iconTheme: {
        primary: '#10b981',
        secondary: '#000',
      },
    },
    sell: {
      style: {
        border: '1px solid rgba(239, 68, 68, 0.2)',
        background: 'rgba(0,0,0,0.9)',
        color: '#ef4444',
        backdropFilter: 'blur(10px)',
      },
      iconTheme: {
        primary: '#ef4444',
        secondary: '#000',
      },
    },
    error: {
      style: {
        border: '1px solid rgba(239, 68, 68, 0.2)',
        background: 'rgba(0,0,0,0.9)',
        color: '#ef4444',
        backdropFilter: 'blur(10px)',
      },
      iconTheme: {
        primary: '#ef4444',
        secondary: '#000',
      },
    },
    loading: {
      style: {
        border: '1px solid rgba(234, 179, 8, 0.2)',
        background: 'rgba(0,0,0,0.9)',
        color: '#EAB308',
        backdropFilter: 'blur(10px)',
      },
      iconTheme: {
        primary: '#EAB308',
        secondary: '#000',
      },
    },
  };

  // Helper to format numbers with K, M, B suffixes
  const formatNumber = (num) => {
    if (!num) return '0';
    if (num >= 1e9) return (num / 1e9).toFixed(2) + 'B';
    if (num >= 1e6) return (num / 1e6).toFixed(2) + 'M';
    if (num >= 1e3) return (num / 1e3).toFixed(2) + 'K';
    return num.toFixed(2);
  };

  const buyLoadingKey = `buy-${address || 'unknown'}`;
  const sellLoadingKey = `sell-${address || 'unknown'}`;

  const buyToken = async (amount, slippage, tokenInfo) => {
    if (!wallet) {
      toast.error('Please connect your wallet first');
      return;
    }

    if (!amount || amount <= 0) {
      toast.error('Please enter a valid amount', toastStyles.error);
      return;
    }

    // Validate slippage
    if (!slippage || slippage < 0 || slippage > 100) {
      toast.error('Please enter a valid slippage (0-100%)', toastStyles.error);
      return;
    }

    setLoadingState('component', buyLoadingKey, 'loading');
    clearError();

    try {
      console.log('🔍 Starting buy transaction with params:', { amount, slippage });
      console.log('🔍 Token info:', tokenInfo);

      // === ALL TOKENS USE RAYDIUM SDK ===
      // Detect if graduated (AMM) or non-graduated (Launchpad)
      const isGraduated = tokenInfo?.migrateAmmId || tokenInfo?.graduated || tokenInfo?.complete;
      const tradeType = isGraduated ? 'AMM Swap' : 'Launchpad Buy';


      toast.loading('Preparing transaction...', { id: 'buy-transaction', ...toastStyles.loading });

      // Check if wallet is connected (supports all wallet types via wallet adapter)
      if (!walletAdapter.connected || !walletAdapter.publicKey) {
        throw new Error('Wallet is not connected. Please connect your wallet first.');
      }

      // Validate that wallet has signing capabilities
      if (!walletAdapter.signAllTransactions) {
        throw new Error('This wallet does not support signing transactions.');
      }

      // Get RPC endpoint (use same as wallet adapter provider)
      const rpcEndpoint = process.env.NEXT_PUBLIC_SOLANA_RPC_URL || 'https://mainnet.helius-rpc.com/?api-key=27c7be83-a1d6-4853-aea0-84780643f593';
      const connection = new Connection(rpcEndpoint, 'confirmed');

      // Use wallet adapter directly (supports Phantom, Solflare, etc.)
      const raydiumWallet = {
        publicKey: walletAdapter.publicKey,
        signAllTransactions: walletAdapter.signAllTransactions.bind(walletAdapter)
      };

      // Call Raydium smart buy (automatically uses launchpad or AMM based on graduation status)
      const txId = await smartBuyRaydiumToken({
        wallet: raydiumWallet,
        connection,
        tokenInfo,
        solAmount: amount,
        slippage: slippage / 100, // Convert from percentage to decimal
        callbacks: {
          onSent: (signature) => {
            console.log('✅ Transaction sent:', signature);
            toast.loading('Transaction sent, confirming...', { id: 'buy-transaction', ...toastStyles.loading });
          },
          onConfirmed: (signature) => {
            console.log('✅ Transaction confirmed:', signature);
          },
          onError: (error) => {
            console.error('❌ Transaction error:', error);
          }
        }
      });

      toast.dismiss('buy-transaction');

      // Calculate estimated tokens received based on price (simplified estimation for toast)
      // Since we don't have the exact output amount here, we'll format the user's input SOL
      const tokenSymbol = tokenInfo?.symbol || 'TOKEN';

      // Construct message: "Buy {Amount} {Symbol} with {SOL} SOL"
      // Note: We don't have the exact token output amount here without return value from SDK
      // For now, we'll format the SOL amount nicely
      toast.success(
        `Bought ${tokenSymbol} for ${amount} SOL`,
        { duration: 5000, ...toastStyles.buy }
      );

      setLoadingState('component', buyLoadingKey, 'success');
      return { success: true, result: { signature: txId } };
    } catch (error) {
      console.error('❌ Buy transaction error:', error);
      toast.dismiss('buy-transaction');

      // Handle specific error types
      if (error.message.includes('Transaction declined by user')) {
        toast.error('❌ Transaction cancelled by user', toastStyles.error);
      } else if (error.response?.data?.error) {
        toast.error(error.response.data.error, toastStyles.error);
      } else {
        toast.error(error.message || 'Buy transaction failed', toastStyles.error);
      }

      setLoadingState('component', buyLoadingKey, 'error');
      setError('Buy transaction failed: ' + (error.message || 'Unknown error'));
      return { success: false, error };
    } finally {
      clearLoading('component', buyLoadingKey);
    }
  };

  const sellToken = async (amount, slippage, tokenInfo) => {
    if (!wallet) {
      toast.error('Please connect your wallet first', toastStyles.error);
      return;
    }

    if (!amount || amount <= 0) {
      toast.error('Please enter a valid amount', toastStyles.error);
      return;
    }

    // Validate slippage
    if (!slippage || slippage < 0 || slippage > 100) {
      toast.error('Please enter a valid slippage (0-100%)', toastStyles.error);
      return;
    }

    setLoadingState('component', sellLoadingKey, 'loading');
    clearError();

    try {
      console.log('🔍 Starting sell transaction with params:', { amount, slippage });
      console.log('🔍 Token info:', tokenInfo);

      // === ALL TOKENS USE RAYDIUM SDK ===
      // Detect if graduated (AMM) or non-graduated (Launchpad)
      const isGraduated = tokenInfo?.migrateAmmId || tokenInfo?.graduated || tokenInfo?.complete;
      const tradeType = isGraduated ? 'AMM Swap' : 'Launchpad Sell';


      toast.loading('Preparing transaction...', { id: 'sell-transaction', ...toastStyles.loading });

      // Check if wallet is connected (supports all wallet types via wallet adapter)
      if (!walletAdapter.connected || !walletAdapter.publicKey) {
        throw new Error('Wallet is not connected. Please connect your wallet first.');
      }

      // Validate that wallet has signing capabilities
      if (!walletAdapter.signAllTransactions) {
        throw new Error('This wallet does not support signing transactions.');
      }

      // Get RPC endpoint (use same as wallet adapter provider)
      const rpcEndpoint = process.env.NEXT_PUBLIC_SOLANA_RPC_URL || 'https://mainnet.helius-rpc.com/?api-key=27c7be83-a1d6-4853-aea0-84780643f593';
      const connection = new Connection(rpcEndpoint, 'confirmed');

      // Use wallet adapter directly (supports Phantom, Solflare, etc.)
      const raydiumWallet = {
        publicKey: walletAdapter.publicKey,
        signAllTransactions: walletAdapter.signAllTransactions.bind(walletAdapter)
      };

      // Call Raydium smart sell (automatically uses launchpad or AMM based on graduation status)
      const txId = await smartSellRaydiumToken({
        wallet: raydiumWallet,
        connection,
        tokenInfo,
        tokenAmount: amount,
        slippage: slippage / 100, // Convert from percentage to decimal
        callbacks: {
          onSent: (signature) => {
            console.log('✅ Transaction sent:', signature);
            toast.loading('Transaction sent, confirming...', { id: 'sell-transaction', ...toastStyles.loading });
          },
          onConfirmed: (signature) => {
            console.log('✅ Transaction confirmed:', signature);
          },
          onError: (error) => {
            console.error('❌ Transaction error:', error);
          }
        }
      });

      toast.dismiss('sell-transaction');

      const tokenSymbol = tokenInfo?.symbol || 'TOKEN';
      const formattedAmount = formatNumber(Number(amount));

      // Message: "Sold {formattedAmount} {Symbol}"
      // Note: We don't have the exact SOL received without SDK return value
      toast.success(
        `Sold ${formattedAmount} ${tokenSymbol}`,
        { duration: 5000, ...toastStyles.sell }
      );

      setLoadingState('component', sellLoadingKey, 'success');
      return { success: true, result: { signature: txId } };
    } catch (error) {
      console.error('❌ Sell transaction error:', error);
      toast.dismiss('sell-transaction');

      // Handle specific error types
      if (error.message.includes('Transaction declined by user')) {
        toast.error('❌ Transaction cancelled by user', toastStyles.error);
      } else if (error.response?.data?.error) {
        toast.error(error.response.data.error, toastStyles.error);
      } else {
        toast.error(error.message || 'Sell transaction failed', toastStyles.error);
      }

      setLoadingState('component', sellLoadingKey, 'error');
      setError('Sell transaction failed: ' + (error.message || 'Unknown error'));
      return { success: false, error };
    } finally {
      clearLoading('component', sellLoadingKey);
    }
  };

  return {
    // Actions
    buyToken,
    sellToken
  };
}
