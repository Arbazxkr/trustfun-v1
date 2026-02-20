/**
 * Frontend Wallet Signature Verification Utilities
 * Handles signing messages and verifying wallet ownership
 */

import { bs58 } from 'bs58';

/**
 * Sign a message with the connected wallet
 * @param {string} message - Message to sign
 * @param {Object} wallet - Connected wallet object
 * @returns {Promise<Object>} - Signature data
 */
export const signMessage = async (message, wallet) => {
  try {
    if (!wallet || !wallet.signMessage) {
      throw new Error('Wallet not connected or does not support message signing');
    }

    // Encode the message
    const encodedMessage = new TextEncoder().encode(message);

    // Sign the message
    const signature = await wallet.signMessage(encodedMessage);

    // Convert to base58 for API transmission
    const signatureBase58 = bs58.encode(signature);

    return {
      success: true,
      signature: signatureBase58,
      message: message,
      wallet: wallet.publicKey?.toBase58?.() || wallet.publicKey
    };
  } catch (error) {
    console.error('Error signing message:', error);
    return {
      success: false,
      error: error.message
    };
  }
};

/**
 * Create a signature for admin operations
 * @param {Object} wallet - Connected wallet object
 * @returns {Promise<Object>} - Signature data
 */
export const createAdminSignature = async (wallet) => {
  const message = 'Sign this message to verify admin status for Trustfun';
  return await signMessage(message, wallet);
};

/**
 * Create a signature for trading operations
 * @param {string} operation - 'buy' or 'sell'
 * @param {string} tokenId - Token ID
 * @param {number} amount - Amount to trade
 * @param {Object} wallet - Connected wallet object
 * @returns {Promise<Object>} - Signature data
 */
export const createTradingSignature = async (operation, tokenId, amount, wallet) => {
  const message = `Sign this message to ${operation} ${amount} SOL worth of tokens (Token ID: ${tokenId}) for Trustfun`;
  return await signMessage(message, wallet);
};

/**
 * Create a signature for token creation
 * @param {string} tokenName - Name of the token
 * @param {string} tokenSymbol - Symbol of the token
 * @param {Object} wallet - Connected wallet object
 * @returns {Promise<Object>} - Signature data
 */
export const createTokenCreationSignature = async (tokenName, tokenSymbol, wallet) => {
  const message = `Sign this message to create token "${tokenName}" (${tokenSymbol}) on Trustfun`;
  return await signMessage(message, wallet);
};

/**
 * Test signature verification with the backend
 * @param {Object} signatureData - Signature data from signMessage
 * @returns {Promise<Object>} - API response
 */
export const testSignatureVerification = async (signatureData) => {
  // This function is for testing only and should not be called in production
  // Admin checks should only happen when user explicitly requests admin features
  console.warn('testSignatureVerification called - this should not happen in production');
  return {
    success: false,
    error: 'Admin signature verification is disabled in production'
  };
};

/**
 * Execute a trading operation (wallet connection already proves ownership)
 * @param {string} operation - 'buy' or 'sell'
 * @param {string} tokenId - Token ID
 * @param {number} amount - Amount to trade
 * @param {Object} wallet - Connected wallet object
 * @param {string} jwtToken - JWT authentication token
 * @returns {Promise<Object>} - Trading result
 */
export const executeTrading = async (operation, tokenId, amount, wallet, jwtToken) => {
  try {
    // Prepare request body
    const requestBody = {
      [operation === 'buy' ? 'buyerWallet' : 'sellerWallet']: wallet.publicKey?.toBase58?.() || wallet.publicKey,
      amount: amount
    };

    // Execute trading operation
    const backendUrl = process.env.NEXT_PUBLIC_BACKEND_URL || 'https://api.Trustfun.xyz';
    const response = await fetch(`${backendUrl}/api/token/${tokenId}/${operation}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${jwtToken}`
      },
      body: JSON.stringify(requestBody)
    });

    const result = await response.json();
    return result;
  } catch (error) {
    console.error(`Error executing ${operation} operation:`, error);
    return {
      success: false,
      error: error.message
    };
  }
};

/**
 * Create a token (wallet connection already proves ownership)
 * @param {Object} tokenData - Token creation data
 * @param {Object} wallet - Connected wallet object
 * @param {string} jwtToken - JWT authentication token
 * @returns {Promise<Object>} - Token creation result
 */
export const createToken = async (tokenData, wallet, jwtToken) => {
  try {
    // Prepare request body
    const requestBody = {
      ...tokenData,
      creatorWallet: wallet.publicKey?.toBase58?.() || wallet.publicKey
    };

    // Execute token creation
    const response = await fetch(`${backendUrl}/api/token/create`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${jwtToken}`
      },
      body: JSON.stringify(requestBody)
    });

    const result = await response.json();
    return result;
  } catch (error) {
    console.error('Error creating token:', error);
    return {
      success: false,
      error: error.message
    };
  }
}; 