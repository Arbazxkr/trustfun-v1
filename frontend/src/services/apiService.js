// API Service Layer - Domain-specific API methods
// This service provides clean, type-safe methods for different business domains
// and uses the underlying API client for all communication

import apiClient from './apiClient.js';
import secureStorage from '../utils/secureStorage';
import useWalletStore from '../store/stores/walletStore';
import useUserStore from '../store/stores/userStore';
import ipfsService from './ipfsService.js';

// Normalize any transaction format (base64 string, plain object with instructions, or web3 Transaction)
async function toWeb3Transaction(txLike, mevProtection = false) {
  try {

    // Guard against null/undefined input
    if (!txLike) {
      throw new Error('Transaction data is null or undefined');
    }

    const { Transaction, PublicKey, TransactionInstruction } = await import('@solana/web3.js');

    // Guard against missing web3.js classes
    if (!Transaction || !PublicKey || !TransactionInstruction) {
      throw new Error('Solana web3.js classes not available');
    }

    // Case 1: already a Transaction (has serialize)
    if (txLike && typeof txLike === 'object' && typeof txLike.serialize === 'function') {
      return txLike;
    }

    // Case 2: base64 encoded transaction
    if (typeof txLike === 'string') {
      return Transaction.from(Buffer.from(txLike, 'base64'));
    }

    // Case 3: plain JSON object with instructions
    if (txLike && typeof txLike === 'object' && Array.isArray(txLike.instructions)) {

      // Guard against missing required fields
      if (!txLike.recentBlockhash) {
        throw new Error('Transaction missing recentBlockhash');
      }

      const t = new Transaction({
        recentBlockhash: txLike.recentBlockhash,
        feePayer: txLike.feePayer ? new PublicKey(txLike.feePayer) : undefined,
      });

      // Convert original instructions
      const originalInstructions = txLike.instructions.map((ix, index) => {

        // Guard against missing instruction fields
        if (!ix.programId) {
          throw new Error(`Instruction ${index} missing programId`);
        }

        const keys = (ix.keys || []).map((k, keyIndex) => {
          // Guard against missing key fields
          if (!k.pubkey && !k.pubKey && !k) {
            throw new Error(`Instruction ${index} key ${keyIndex} missing pubkey`);
          }

          return {
            pubkey: new PublicKey(k.pubkey || k.pubKey || k),
            isSigner: !!k.isSigner,
            isWritable: !!k.isWritable,
          };
        });

        // Support Buffer-like shape from JSON: { type: 'Buffer', data: [...] }
        const dataArray = Array.isArray(ix.data)
          ? ix.data
          : (ix.data && Array.isArray(ix.data.data))
            ? ix.data.data
            : [];

        return new TransactionInstruction({
          keys,
          programId: new PublicKey(ix.programId),
          data: Buffer.from(dataArray),
        });
      });

      // Add MEV protection if enabled
      let finalInstructions = originalInstructions;
      if (mevProtection && txLike.feePayer) {
        try {

          // Import MEV protection service
          const mevProtectionService = (await import('./mevProtectionService.js')).default;

          // Create a mock wallet object for the fee payer
          const payerWallet = {
            publicKey: new PublicKey(txLike.feePayer)
          };

          // Create MEV protection instructions
          const mevInstructions = await mevProtectionService.createMEVProtectionInstructions(
            originalInstructions,
            1400000, // defaultUnits
            true, // frontRunningProtection
            0.001, // tipAmount
            payerWallet
          );

          if (mevInstructions && mevInstructions.length > originalInstructions.length) {
            finalInstructions = mevInstructions;
          } else {
          }
        } catch (error) {
          console.warn('⚠️ Failed to add MEV protection:', error);
        }
      }

      if (finalInstructions.length) {
        t.add(...finalInstructions);
      }
      return t;
    }

    throw new Error(`Unsupported transaction format: ${typeof txLike}`);
  } catch (error) {
    console.error('❌ toWeb3Transaction failed:', error);
    throw new Error(`Transaction conversion failed: ${error.message}`);
  }
}

// Robust signer for Phantom that tolerates format mismatches
async function signAndSendWithPhantom(txLike, mevProtection = false) {
  try {

    // Defensive check for browser environment
    if (typeof window === 'undefined') {
      throw new Error('Cannot sign transaction in server environment');
    }

    // Guard against null/undefined input
    if (!txLike) {
      throw new Error('Transaction data is null or undefined');
    }

    const { Connection } = await import('@solana/web3.js');

    // Guard against missing Connection class
    if (!Connection) {
      throw new Error('Solana Connection class not available');
    }

    const tx = await toWeb3Transaction(txLike, mevProtection);

    // Guard against failed transaction conversion
    if (!tx) {
      throw new Error('Failed to convert transaction format');
    }


    // Always sign locally, then broadcast via our own RPC to avoid wallet RPC 403s
    if (!window.solana) {
      throw new Error('Phantom wallet is not installed');
    }

    if (typeof window.solana.signTransaction !== 'function') {
      throw new Error('Phantom wallet does not support signTransaction');
    }

    const signed = await window.solana.signTransaction(tx);

    // Guard against failed signing
    if (!signed) {
      throw new Error('Transaction signing failed - no signed transaction returned');
    }


    let raw;
    if (signed && typeof signed.serialize === 'function') {
      raw = signed.serialize();
    } else if (signed?.serializedMessage) {
      raw = signed.serializedMessage;
    } else {
      raw = tx.serialize();
    }

    // Guard against missing raw transaction
    if (!raw) {
      throw new Error('Failed to serialize signed transaction');
    }


    // Convert to base64 for backend
    const serializedTransaction = Buffer.from(raw).toString('base64');

    // Send to our backend /send-transaction endpoint with MEV protection
    const backendUrl = process.env.NEXT_PUBLIC_BACKEND_URL || 'https://api.Trustfun.xyz';
    const response = await fetch(`${backendUrl}/api/send-transaction`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        serializedTransaction: serializedTransaction,
        retries: 5,
        frontRunningProtection: mevProtection,
        encoding: 'base64'
      })
    });

    const result = await response.json();

    if (!result.success) {
      throw new Error(`Backend broadcasting failed: ${result.error}`);
    }


    // Return a mock signature for compatibility (backend handles the actual broadcasting)
    return 'mev_protected_transaction_' + Date.now();
  } catch (error) {
    console.error('❌ Transaction signing failed:', error);
    throw new Error(`Transaction signing failed: ${error.message}`);
  }
}

// === TOKEN API SERVICE ===
export class TokenService {
  // Get all tokens
  static async getTokens() {
    const response = await apiClient.get('/token');
    return response.data;
  }

  // Get specific token by ID with IPFS metadata
  static async getToken(tokenId) {
    try {
      // First, get basic token data from MongoDB
      const response = await apiClient.get(`/tokens/${tokenId}`);
      const tokenData = response.data;

      // If token has IPFS metadata URI, fetch from IPFS
      if (tokenData.metadataUri && typeof tokenData.metadataUri === 'string' && tokenData.metadataUri.startsWith('ipfs://')) {

        const ipfsResult = await ipfsService.fetchMetadata(tokenData.metadataUri);

        if (ipfsResult.success && ipfsService.validateMetadata(ipfsResult.data)) {

          // Merge IPFS metadata with MongoDB data
          return {
            ...tokenData,
            // Override with IPFS metadata (more trustworthy)
            name: ipfsResult.data.name,
            symbol: ipfsResult.data.symbol,
            description: ipfsResult.data.description || tokenData.description,
            image: ipfsResult.data.image || tokenData.image,
            // Map social links from IPFS metadata
            website: ipfsResult.data.external_url || ipfsResult.data.extensions?.website || tokenData.website,
            twitter: ipfsResult.data.twitter || ipfsResult.data.extensions?.twitter || tokenData.twitter,
            telegram: ipfsResult.data.telegram || ipfsResult.data.extensions?.telegram || tokenData.telegram,
            // Add IPFS source info
            metadataSource: 'ipfs',
            ipfsMetadata: ipfsResult.data
          };
        } else {
          console.warn('⚠️ IPFS metadata fetch failed, using MongoDB data:', ipfsResult.error);
        }
      }

      // Return MongoDB data (with fallback info)
      return {
        ...tokenData,
        metadataSource: 'mongodb'
      };

    } catch (error) {
      if (process.env.NODE_ENV === 'development') {
        console.error('❌ Error fetching token:', error);
      }
      throw error;
    }
  }

  // Get token by address (for URL-based access)
  static async getTokenByAddress(address) {
    try {
      const response = await apiClient.get(`/tokens/${address}`);
      const tokenData = response.data;

      // If token has IPFS metadata URI, fetch from IPFS
      if (tokenData.metadataUri && typeof tokenData.metadataUri === 'string' && tokenData.metadataUri.startsWith('ipfs://')) {

        const ipfsResult = await ipfsService.fetchMetadata(tokenData.metadataUri);

        if (ipfsResult.success && ipfsService.validateMetadata(ipfsResult.data)) {

          // Merge IPFS metadata with MongoDB data
          return {
            ...tokenData,
            // Override with IPFS metadata (more trustworthy)
            name: ipfsResult.data.name,
            symbol: ipfsResult.data.symbol,
            description: ipfsResult.data.description || tokenData.description,
            image: ipfsResult.data.image || tokenData.image,
            // Map social links from IPFS metadata
            website: ipfsResult.data.external_url || ipfsResult.data.extensions?.website || tokenData.website,
            twitter: ipfsResult.data.twitter || ipfsResult.data.extensions?.twitter || tokenData.twitter,
            telegram: ipfsResult.data.telegram || ipfsResult.data.extensions?.telegram || tokenData.telegram,
            // Add IPFS source info
            metadataSource: 'ipfs',
            ipfsMetadata: ipfsResult.data
          };
        } else {
          console.warn('⚠️ IPFS metadata fetch failed, using MongoDB data:', ipfsResult.error);
        }
      }

      // Return MongoDB data (with fallback info)
      return {
        ...tokenData,
        metadataSource: 'mongodb'
      };

    } catch (error) {
      console.error('❌ Error fetching token by address:', error);
      throw error;
    }
  }

  // Get token with enhanced metadata (for detailed views)
  static async getTokenWithFullMetadata(tokenId) {
    try {

      const tokenData = await TokenService.getToken(tokenId);

      // If we have IPFS metadata, enhance it
      if (tokenData.metadataSource === 'ipfs' && tokenData.ipfsMetadata) {
        const enhancedData = {
          ...tokenData,
          // Include additional IPFS metadata fields
          attributes: tokenData.ipfsMetadata.attributes || [],
          properties: tokenData.ipfsMetadata.properties || {},
          external_url: tokenData.ipfsMetadata.external_url,
          animation_url: tokenData.ipfsMetadata.animation_url,
          background_color: tokenData.ipfsMetadata.background_color
        };
        return enhancedData;
      }

      return tokenData;

    } catch (error) {
      console.error('❌ Error fetching token with full metadata:', error);
      throw error;
    }
  }

  // Launch new token
  static async launchToken(tokenData) {
    // Allow both custodial (session) and Phantom flows. Only require an active wallet in store.
    const walletStore = useWalletStore.getState();
    if (!walletStore.isConnected || !walletStore.wallet) {
      throw new Error('Please connect your wallet first before launching tokens.');
    }

    // Check if we have a raw file to upload
    if (tokenData.image && typeof tokenData.image === 'object' && tokenData.image instanceof File) {
      // Handle raw file upload

      const formData = new FormData();

      // Add all text fields
      Object.keys(tokenData).forEach(key => {
        if (key !== 'image') {
          formData.append(key, tokenData[key]);
        }
      });

      // Add the raw file
      formData.append('image', tokenData.image);

      // Debug FormData contents
      for (let [key, value] of formData.entries()) {
      }

      // Gateway expects plural '/tokens' under /api/v1 by default
      const response = await apiClient.post('/tokens', formData);
      return response.data;
    } else {
      // Handle base64 or URL image (legacy)
      const response = await apiClient.post('/tokens', tokenData);
      return response.data;
    }
  }

  // Buy token with Phantom wallet integration
  static async buyToken(tokenId, amount, slippage = 5.0, mevProtection = false) {
    try {
      // Get wallet store to check connection state
      const walletStore = useWalletStore.getState();

      // Check if wallet is connected using the store's connection state
      if (!walletStore.isConnected || !walletStore.wallet) {
        throw new Error('Wallet not connected. Please connect your wallet first.');
      }

      // Get wallet address from store
      const buyerWallet = walletStore.wallet;

      // Check if user is authenticated (OAuth/custodial wallet)
      const { isAuthenticated, user } = useUserStore.getState();

      // If user is authenticated and has a custodial wallet, use custodial flow
      if (isAuthenticated && user && user.wallet === buyerWallet) {

        // For custodial wallets, use the fixed token controller (not anchor)
        const response = await apiClient.post(`/tokens/${tokenId}/buy`, {
          buyerWallet,
          amount,
          slippage: slippage,
          mevProtectionEnabled: mevProtection
        });

        if (!response.data.success) {
          throw new Error(response.data.error || 'Failed to buy token');
        }

        return response.data;
      }

      // For Phantom wallets, check if Phantom is available
      if (typeof window === 'undefined' || !window.solana || !window.solana.isPhantom) {
        throw new Error('Phantom wallet is not installed. Please install Phantom wallet to trade.');
      }

      // Resolve token by DB id or by mint address
      const isBase58Mint = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(String(tokenId));
      let tokenDocId = String(tokenId);
      let token;
      try {
        if (isBase58Mint) {
          const byAddr = await this.getTokenByAddress(tokenId);
          token = byAddr;
          tokenDocId = byAddr?._id || tokenDocId;
        } else {
          const tokenResponse = await apiClient.get(`/token/${tokenId}`);
          token = tokenResponse.data;
          tokenDocId = token?._id || tokenDocId;
        }
      } catch {
        if (isBase58Mint) {
          const byAddr = await this.getTokenByAddress(tokenId);
          token = byAddr;
          tokenDocId = byAddr?._id || tokenDocId;
        }
      }
      if (!token || !tokenDocId) throw new Error('Token not found');

      // If it's a draft token, use the deploy endpoint
      if (token.status === 'draft') {

        // Use the mint address for deployment, not the MongoDB ID
        const mintAddress = token.address || token.contractAddress || token.placeholderTokenAddress || tokenId;

        // Determine wallet type based on authentication status
        const { isAuthenticated, user } = useUserStore.getState();
        const walletType = (isAuthenticated && user && user.wallet === buyerWallet) ? 'custodial' : 'phantom';


        // Call the deploy endpoint for draft tokens
        const deployResponse = await apiClient.post(`/tokens/${mintAddress}/deploy`, {
          buyerWallet,
          amount,
          slippage: slippage, // Keep as percentage (backend expects percentage, not decimal)
          walletType: walletType
        });

        if (!deployResponse.data.success) {
          throw new Error(deployResponse.data.error || 'Failed to deploy token');
        }

        // Handle custodial wallet response (already deployed)
        if (deployResponse.data.deployed) {
          return {
            success: true,
            signature: deployResponse.data.signature,
            tokenMintAddress: deployResponse.data.tokenAddress,
            message: 'Token deployed successfully with custodial wallet!',
            deployed: true
          };
        }

        // Show total cost to user
        if (deployResponse.data.costBreakdown) {
          const { costBreakdown, tokenCalculation } = deployResponse.data;
        }

        // Handle Phantom wallet response (requires signing)
        if (deployResponse.data.requiresSigning && deployResponse.data.transaction) {

          // Normalize transaction from backend into web3 Transaction
          const transaction = await toWeb3Transaction(deployResponse.data.transaction, mevProtection);

          // Sign and send the transaction
          try {
            // Always sign a normalized Transaction object
            const signature = await signAndSendWithPhantom(transaction, mevProtection);

            if (!signature) {
              throw new Error('Transaction was not sent. Please try again.');
            }


            // Now confirm the transaction with the backend
            const confirmResponse = await apiClient.post(`/tokens/${tokenDocId}/deploy/confirm`, {
              signature: typeof signature === 'string' ? signature : signature?.signature,
              buyerWallet,
              amount,
              slippage: slippage // Keep as percentage (backend expects percentage, not decimal)
            });

            if (!confirmResponse.data.success) {
              throw new Error(confirmResponse.data.error || 'Failed to confirm deployment');
            }


            // Return the confirmation result
            return {
              success: true,
              signature: signature.signature,
              tokenMintAddress: deployResponse.data.tokenMintAddress,
              message: 'Token deployed and confirmed successfully!',
              purchase: confirmResponse.data.purchase
            };
          } catch (error) {
            if (error.message.includes('User rejected') || error.message.includes('User denied') || error.message.includes('User cancelled') || error.message.includes('User declined')) {
              throw new Error('Transaction declined by user');
            }
            throw error;
          }
        }

        return deployResponse.data;
      }

      // For active tokens, use the regular buy flow

      // Get transaction data from backend
      const transactionResponse = await apiClient.post(`/tokens/${tokenDocId}/buy`, {
        buyerWallet,
        amount,
        slippage: slippage
      });

      if (!transactionResponse.data.success) {
        throw new Error(transactionResponse.data.error || 'Failed to prepare transaction');
      }

      // Check if this is a Phantom transaction that needs signing
      if (transactionResponse.data.mode === 'phantom_unsigned') {

        const { transaction, expectedResult } = transactionResponse.data;

        // Show transaction details like .fun


        // Normalize transaction from backend into web3 Transaction
        const web3Transaction = await toWeb3Transaction(transaction, mevProtection);

        // Sign and send the transaction
        try {
          // Always sign a normalized Transaction object
          const signature = await signAndSendWithPhantom(web3Transaction, mevProtection);

          if (!signature) {
            throw new Error('Transaction was not sent. Please try again.');
          }


          // Return the expected result with the signature
          return {
            success: true,
            signature: typeof signature === 'string' ? signature : signature?.signature,
            ...expectedResult,
            message: 'Transaction signed and sent successfully!'
          };
        } catch (error) {
          if (error.message.includes('User rejected') || error.message.includes('User denied') || error.message.includes('User cancelled') || error.message.includes('User declined')) {
            throw new Error('Transaction declined by user');
          }
          throw error;
        }
      } else {
        // Regular response for custodial wallets or completed transactions
        return transactionResponse.data;
      }


    } catch (error) {
      console.error('Buy token error:', error);
      throw error;
    }
  }

  // Sell token with Phantom wallet integration
  static async sellToken(tokenId, amount, mevProtection = false) {
    try {
      // Get wallet store to check connection state
      const walletStore = useWalletStore.getState();

      // Check if wallet is connected using the store's connection state
      if (!walletStore.isConnected || !walletStore.wallet) {
        throw new Error('Wallet not connected. Please connect your wallet first.');
      }

      // Get wallet address from store
      const sellerWallet = walletStore.wallet;

      // Check if user is authenticated (OAuth/custodial wallet)
      const { isAuthenticated, user } = useUserStore.getState();

      // If user is authenticated and has a custodial wallet, use custodial flow
      if (isAuthenticated && user && user.wallet === sellerWallet) {

        // For custodial wallets, use the fixed token controller (not anchor)
        const response = await apiClient.post(`/tokens/${tokenId}/sell`, {
          sellerWallet,
          amount
        });

        if (!response.data.success) {
          throw new Error(response.data.error || 'Failed to sell token');
        }

        return response.data;
      }

      // For Phantom wallets, check if Phantom is available
      if (typeof window === 'undefined' || !window.solana || !window.solana.isPhantom) {
        throw new Error('Phantom wallet is not installed. Please install Phantom wallet to trade.');
      }

      // Get transaction data from backend
      const transactionResponse = await apiClient.post(`/tokens/${tokenId}/sell`, {
        sellerWallet,
        amount
      });

      if (!transactionResponse.data.success) {
        throw new Error(transactionResponse.data.error || 'Failed to prepare transaction');
      }

      // Check if this is a Phantom transaction that needs signing
      if (transactionResponse.data.mode === 'phantom_unsigned') {

        const { transaction, expectedResult } = transactionResponse.data;

        // Show transaction details like .fun


        // Normalize transaction from backend into web3 Transaction
        const web3Transaction = await toWeb3Transaction(transaction, mevProtection);

        // Sign and send the transaction
        try {
          // Always sign a normalized Transaction object
          const signature = await signAndSendWithPhantom(web3Transaction, mevProtection);

          if (!signature) {
            throw new Error('Transaction was not sent. Please try again.');
          }


          // Return the expected result with the signature
          return {
            success: true,
            signature: typeof signature === 'string' ? signature : signature?.signature,
            ...expectedResult,
            message: 'Sell transaction signed and sent successfully!'
          };
        } catch (error) {
          if (error.message.includes('User rejected') || error.message.includes('User denied') || error.message.includes('User cancelled') || error.message.includes('User declined')) {
            throw new Error('Transaction declined by user');
          }
          throw error;
        }
      } else {
        // Regular response for custodial wallets or completed transactions
        return transactionResponse.data;
      }
    } catch (error) {
      console.error('Sell token error:', error);
      throw error;
    }
  }

  // Get token analytics
  static async getTokenAnalytics(tokenId) {
    const response = await apiClient.get(`/tokens/${tokenId}/analytics`);
    return response.data;
  }

  // Get token analytics counts
  static async getTokenAnalyticsCounts(tokenId) {
    const response = await apiClient.get(`/tokens/${tokenId}/analytics/counts`);
    return response.data;
  }

  // Get token holders
  static async getTokenHolders(tokenId) {
    const response = await apiClient.get(`/tokens/${tokenId}/holders`);
    return response.data;
  }

  // Get tokens by creator wallet
  static async getTokensByCreator(creatorWallet) {
    const response = await apiClient.get(`/tokens/creator/${creatorWallet}`);
    return response.data;
  }

  // Get OHLCV data
  static async getOHLCV({ interval = '1m', token }) {
    const response = await apiClient.get(`/tokens/${token}/ohlcv?interval=${interval}`);
    return response.data;
  }



  // Get token price
  static async getTokenPrice(tokenId) {
    const response = await apiClient.get(`/tokens/${tokenId}/price`);
    return response.data;
  }

  // Get token background operation status
  static async getTokenStatus(tokenId) {
    const response = await apiClient.get(`/tokens/${tokenId}/status`);
    return response.data;
  }

  // Get state hash
  static async getStateHash(tokenId) {
    const response = await apiClient.get(`/tokens/${tokenId}/state-hash`);
    return response.data;
  }

  // Get token state
  static async getTokenState(tokenId) {
    const response = await apiClient.get(`/tokens/${tokenId}/state`);
    return response.data;
  }

  // Get pulse metrics for all tokens
  static async getPulseMetrics() {
    const response = await apiClient.get('/tokens/pulse-metrics');
    return response.data;
  }

  // Get pulse metrics for specific token
  static async getTokenPulseMetrics(tokenId) {
    const response = await apiClient.get(`/tokens/pulse-metrics/${tokenId}`);
    return response.data;
  }
}

// === USER API SERVICE ===
export class UserService {
  // Connect wallet
  static async connectWallet(address, chain, options = {}) {
    const payload = {
      walletAddress: address,
      chain,
      ...options
    };

    // Add referrer code if available
    if (options.referralCode) {
      payload.referralCode = options.referralCode;
    }

    const response = await apiClient.post('/connect-wallet', payload);
    return response.data;
  }

  // Get user data
  static async getUser(wallet) {
    try {
      const response = await apiClient.get(`/user/${wallet}`);
      return response.data;
    } catch (error) {
      console.error('Failed to fetch user data:', error);
      // Return null if user not found or other error
      return null;
    }
  }

  // Update user data
  static async updateUser(updates) {
    try {
      const response = await apiClient.put('/user', updates);
      return response.data;
    } catch (error) {
      console.error('Failed to update user data:', error);
      throw error;
    }
  }

  // Get username
  static async getUsername(wallet) {
    const response = await apiClient.get(`/username/${wallet}`);
    const data = response.data;

    // Handle both response formats
    if (data?.username) {
      // Format 1: { username: "value" }
      return { username: data.username };
    } else if (data?.data?.username) {
      // Format 2: { success: true, data: { username: "value" } }
      return { username: data.data.username };
    } else {
      // No username found
      return { username: null };
    }
  }

  // Set username
  static async setUsername(wallet, username) {
    const response = await apiClient.post('/username', { wallet, username });
    return response.data;
  }

  // Update avatar URL for the user
  static async setAvatar(wallet, avatarUrl) {
    const response = await apiClient.post('/user/avatar', { wallet, avatarUrl });
    return response.data;
  }

  // Get user dashboard
  static async getUserDashboard(wallet) {
    const response = await apiClient.get(`/user/${wallet}`);
    return response.data;
  }

  // Get user earnings
  static async getEarnings(wallet) {
    const response = await apiClient.get(`/token/earnings/${wallet}`);
    return response.data;
  }

  // Get earnings history
  static async getEarningsHistory(wallet, period = '30d') {
    const response = await apiClient.get(`/token/earnings/${wallet}/history?period=${period}`);
    return response.data;
  }

  // Get user token trades
  static async getUserTokenTrades(wallet, tokenId) {
    const response = await apiClient.get(`/wallets/${wallet}/trades?tokenId=${tokenId}`);
    return response.data;
  }

  // Get wallet score
  static async getWalletScore(address) {
    const response = await apiClient.get(`/token/wallet-score/${address}`);
    return response.data;
  }

  // Get wallet relationships
  static async getWalletRelationships(walletAddress) {
    const response = await apiClient.get(`/wallets/${walletAddress}/relationships`);
    return response.data;
  }
}

// === CREATOR API SERVICE ===
export class CreatorService {
  // Get creator stats
  static async getCreatorStats(creatorWallet) {
    const response = await apiClient.get(`/token/creator-dashboard/${creatorWallet}`);
    return response.data;
  }

  // Get creator dashboard
  static async getCreatorDashboard(wallet) {
    const response = await apiClient.get(`/token/creator-dashboard/${wallet}`);
    return response.data;
  }

  // Get token analytics for creator
  static async getTokenAnalytics(tokenId, creatorWallet) {
    const response = await apiClient.get(`/token/${tokenId}/analytics`);
    return response.data;
  }

  // Token settings update is disabled for security reasons
  // Only admins can modify token settings
  static async updateTokenSettings(tokenId, creatorWallet, updates) {
    throw new Error('Token settings update is disabled. Only platform admins can modify token settings for security reasons.');
  }
}

// === REFERRAL API SERVICE ===
export class ReferralService {
  // Get successful referrals
  static async getSuccessfulReferrals(wallet) {
    const response = await apiClient.get(`/referrals/successful-referrals?wallet=${wallet}`);
    return response.data;
  }

  // Get failed referrals
  static async getFailedReferrals(wallet) {
    const response = await apiClient.get(`/referrals/failed-referrals?wallet=${wallet}`);
    return response.data;
  }

  // Get referral analytics
  static async getReferralAnalytics(wallet) {
    const response = await apiClient.get(`/referrals/analytics?wallet=${wallet}`);
    return response.data;
  }

  // Get leaderboard
  static async getLeaderboard() {
    const response = await apiClient.get('/referrals/leaderboard');
    return response.data;
  }

  // Add referrer after registration
  static async addReferrer(wallet, referralCode) {
    const response = await apiClient.post('/referrals/add-referrer', {
      wallet,
      referralCode
    });
    return response.data;
  }
}







// === ANALYTICS API SERVICE ===
export class AnalyticsService {




  // Get historical patterns
  static async getHistoricalPatterns(address, timeframe = '30d') {
    const response = await apiClient.get(`/analytics/${address}/patterns?timeframe=${timeframe}`);
    return response.data;
  }

  // Get security audit
  static async getSecurityAudit(address) {
    const response = await apiClient.get(`/analytics/${address}/security-audit`);
    return response.data;
  }
}



// === UTILITY API SERVICE ===
export class UtilityService {
  // Send email
  static async sendEmail(to, subject, body) {
    const response = await apiClient.post('/utility/email', { to, subject, body });
    return response.data;
  }

  // Send push notification
  static async sendPush(to, title, message) {
    const response = await apiClient.post('/utility/push', { to, title, message });
    return response.data;
  }

  // Get FAQs
  static async getFAQs() {
    const response = await apiClient.get('/utility/faqs');
    return response.data;
  }

  // Setup monitoring
  static async setupMonitoring(address, alerts = {}, webhooks = []) {
    const response = await apiClient.post(`/utility/monitoring/${address}`, {
      alerts,
      webhooks
    });
    return response.data;
  }

  // Get monitoring status
  static async getMonitoringStatus(address) {
    const response = await apiClient.get(`/utility/monitoring/${address}/status`);
    return response.data;
  }
}

// === LEGACY COMPATIBILITY ===
// Export a legacy API object for backward compatibility
const legacyAPI = {
  // Token methods
  getTokens: TokenService.getTokens,
  getToken: TokenService.getToken,
  launchToken: TokenService.launchToken,
  buyToken: TokenService.buyToken,
  sellToken: TokenService.sellToken,
  getTokenAnalytics: TokenService.getTokenAnalytics,
  getTokenAnalyticsCounts: TokenService.getTokenAnalyticsCounts,
  getOHLCV: TokenService.getOHLCV,
  getTrendingTokens: TokenService.getTrendingTokens,
  flagToken: TokenService.flagToken,

  // User methods
  connectWallet: UserService.connectWallet,
  getUsername: UserService.getUsername,
  setUsername: UserService.setUsername,
  getEarnings: UserService.getEarnings,
  getEarningsHistory: UserService.getEarningsHistory,
  getUserTokenTrades: UserService.getUserTokenTrades,
  getWalletScore: UserService.getWalletScore,
  getWalletRelationships: UserService.getWalletRelationships,

  // Creator methods
  getCreatorStats: CreatorService.getCreatorStats,
  getCreatorDashboard: CreatorService.getCreatorDashboard,
  getTokenAnalytics: CreatorService.getTokenAnalytics,
  updateTokenSettings: CreatorService.updateTokenSettings,

  // Referral methods
  getSuccessfulReferrals: ReferralService.getSuccessfulReferrals,
  getFailedReferrals: ReferralService.getFailedReferrals,
  getReferralAnalytics: ReferralService.getReferralAnalytics,
  getLeaderboard: ReferralService.getLeaderboard,

  // Trust methods






  // Analytics methods





  // Utility methods
  sendEmail: UtilityService.sendEmail,
  sendPush: UtilityService.sendPush,
  getFAQs: UtilityService.getFAQs,
  setupMonitoring: UtilityService.setupMonitoring,
  getMonitoringStatus: UtilityService.getMonitoringStatus
};

export default legacyAPI; 