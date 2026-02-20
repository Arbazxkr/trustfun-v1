import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { NumericFormat } from 'react-number-format';
import { PublicKey, SystemProgram, Connection, Keypair } from '@solana/web3.js';
import { TOKEN_PROGRAM_ID, ASSOCIATED_TOKEN_PROGRAM_ID } from '@solana/spl-token';
import { SYSVAR_RENT_PUBKEY } from '@solana/web3.js';
import { TrustfunUtils, createTrustfunSDK, TrustfunInstructions, TrustfunHelpers } from '../sdk/src';
import { calculateTokensForSolWithFees } from '../sdk/src/calculations';
import { useNatsContext } from '../contexts/NatsContext';
import natsManager from '../services/natsManager';
import socketService from '../services/socketService';
import { useMainContext } from '../contexts/MainContext';
import api from '../services/api';
import { validateTokenForm, sanitizeText } from '../utils/sanitize.jsx';
import { Component as LumaSpin } from './ui/luma-spin';
import { HoverButton } from './ui/hover-button';
import GlareHover from './GlareHover';

// Spinner removal styles for number inputs
const inputNoSpinner = {
  MozAppearance: 'textfield',
  appearance: 'textfield',
};

// Custom animations for beautiful spinner
const spinnerStyles = `
  @keyframes shimmer {
    0% { transform: translateX(-100%); }
    100% { transform: translateX(100%); }
  }

  .animate-shimmer {
    animation: shimmer 1.5s ease-in-out infinite;
  }

  .animation-delay-75 {
    animation-delay: 0.075s;
  }
`;

// Number formatting utilities (like Raydium)
const userLocale =
  typeof window !== 'undefined'
    ? navigator.languages && navigator.languages.length
      ? navigator.languages[0]
      : navigator.language
    : 'en-US';

const detectedSeparator = new Intl.NumberFormat(userLocale, {
  style: 'decimal'
})
  .format(1.1)
  .substring(1, 2);

const thousandSeparator = detectedSeparator === ',' ? '.' : ',';

export default function LaunchTokenBuyModal({ open, onClose, onConfirm, tokenName, tokenId, isSubmitting, formData, imageFileRef }) {
  const [amount, setAmount] = useState('');
  const [outAmount, setOutAmount] = useState('');
  const [realTimePrice, setRealTimePrice] = useState(null);
  const [connectionStatus, setConnectionStatus] = useState('disconnected');
  const [globalState, setGlobalState] = useState(null);
  const [localIsSubmitting, setLocalIsSubmitting] = useState(false);
  const [bondingCurveState, setBondingCurveState] = useState(null);
  const [sdk, setSdk] = useState(null);
  const [balanceCheck, setBalanceCheck] = useState({ checked: false, sufficient: false, balance: 0 });

  // Get main context for wallet access
  const mainContext = useMainContext();
  // Use connected wallet's public key for consistency
  const wallet = window.solana?.publicKey?.toString() || mainContext?.wallet || null;

  // NATS connection for real-time updates
  const {
    isConnected: natsConnected,
    connectionStatus: natsConnectionStatus,
    subscribeToPriceUpdates,
    subscribeToTokenUpdates,
    unsubscribeFromPriceUpdates,
    unsubscribeFromTokenUpdates
  } = useNatsContext();

  useEffect(() => {
    if (open && tokenId && natsConnected) {
      // PUMP.FUN APPROACH: No complex subscriptions on board - just static content
      // Real-time updates only on individual token pages, not on the main board
      const priceSubscriptionId = null;
      const tokenSubscriptionId = null;

      return () => {
        // Cleanup subscriptions when modal closes
        if (priceSubscriptionId) {
          natsManager.unsubscribe('TRADING', priceSubscriptionId);
        }
        if (tokenSubscriptionId) {
          natsManager.unsubscribe('TRADING', tokenSubscriptionId);
        }
      };
    }
  }, [open, tokenId, natsConnected]);

  // Initialize SDK and get bonding curve data
  useEffect(() => {
    const initializeSdk = async () => {
      try {
        console.log('🔄 Initializing Trustfun SDK...');

        // Use devnet RPC URL for balance checking and transactions
        const rpcUrl = process.env.NEXT_PUBLIC_SOLANA_RPC_URL || 'https://api.devnet.solana.com';
        console.log('📡 Using RPC URL:', rpcUrl);

        // Create proper Solana connection object
        const connection = new Connection(rpcUrl, 'confirmed');
        console.log('🔗 Connection created');

        // Wallet signer function (like Raydium's wallet integration)
        const walletSigner = async (transaction) => {
          if (!window.solana?.isConnected) {
            throw new Error('Wallet not connected');
          }
          return await window.solana.signTransaction(transaction);
        };

        // Test BN availability before creating SDK
        try {
          const BNModule = await import('bn.js');
          const testBN = new BNModule.default(1);
          console.log('✅ BN test successful:', testBN.toString());
        } catch (bnError) {
          console.error('❌ BN test failed:', bnError);
          throw new Error(`BN is not working: ${bnError.message}`);
        }

        console.log('🏗️ Creating Trustfun SDK instance...');
        const sdkInstance = createTrustfunSDK(connection, {
          walletSigner: walletSigner
        });
        console.log('✅ SDK instance created');

        setSdk(sdkInstance);

        // Get global state
        const global = await sdkInstance.getGlobalState();
        setGlobalState(global);

        // For preview purposes, create a mock bonding curve state
        // In a real implementation, you'd get this from the actual token
        const mockBondingCurve = {
          virtualSolReserves: new BN('1073000000000'), // 1073 SOL
          virtualTokenReserves: new BN('1073000000000000'), // 1.073M tokens with 6 decimals
          realTokenReserves: new BN('1000000000000000'), // 1M tokens available
          currentSolInvested: new BN('0') // No investment yet for new tokens
        };
        setBondingCurveState(mockBondingCurve);
      } catch (error) {
        console.error('Failed to initialize SDK:', error);
      }
    };

    if (open) {
      initializeSdk();
    }
  }, [open]);

  // Check balance when modal opens (devnet balance check)
  useEffect(() => {
    const checkBalance = async () => {
      if (!wallet || !sdk || !open) return;

      try {
        console.log('🔍 Checking devnet balance for wallet:', wallet);
        const balance = await sdk.connection.getBalance(new PublicKey(wallet));
        const balanceSol = balance / 1_000_000_000;
        console.log('✅ Devnet balance checked:', balanceSol, 'SOL');

        // Simple check: need at least 0.03 SOL for token creation
        setBalanceCheck({
          checked: true,
          sufficient: balanceSol >= 0.03,
          balance: balanceSol
        });
      } catch (error) {
        console.error('❌ Devnet balance check failed:', error);
        setBalanceCheck({ checked: true, sufficient: false, balance: 0 });
      }
    };

    if (open) {
      checkBalance();
    }
  }, [open, wallet, sdk]);

  // Calculation function using Trustfun SDK
  const handleAmountChange = useCallback((val) => {
    if (!globalState || !bondingCurveState || !val) return '';

    try {
      const solAmount = new BN(Math.floor(parseFloat(val) * 1_000_000_000)); // Convert SOL to lamports
      const tokens = calculateTokensForSolWithFees(
        {
          creatorFeeBps: globalState.creatorFeeBps,
          platformFeeBps: globalState.platformFeeBps
        },
        {
          ...bondingCurveState,
          currentSolInvested: bondingCurveState.currentSolInvested
        },
        solAmount
      );

      // Convert to human readable format (6 decimal places for tokens)
      const tokenAmount = tokens.toNumber() / 1_000_000;
      return tokenAmount.toLocaleString(undefined, {
        minimumFractionDigits: 0,
        maximumFractionDigits: 6
      });
    } catch (error) {
      console.error('Calculation error:', error);
      return '0';
    }
  }, [globalState, bondingCurveState]);

  // Reset amounts when modal opens
  useEffect(() => {
    if (open) {
      setAmount('');
      setOutAmount('');
    }
  }, [open]);

  // Correct architecture: Server-side mint + SDK transaction (like Raydium)
  const handleConfirm = async () => {
    // Set local submitting state immediately
    setLocalIsSubmitting(true);

    const buyAmountSol = Number(amount) || 0;

    if (!wallet || !sdk || !formData) {
      setLocalIsSubmitting(false);
      throw new Error('Wallet not connected or SDK not initialized');
    }

    // Validate form data
    const validation = validateTokenForm(formData);
    if (!validation.isValid) {
      const firstError = Object.values(validation.errors)[0];
      setLocalIsSubmitting(false);
      throw new Error(firstError);
    }

    // Allow 0 SOL for draft creation only, require balance for buying
    if (buyAmountSol > 0 && !balanceCheck.sufficient) {
      setLocalIsSubmitting(false);
      throw new Error('Insufficient SOL balance. Need at least 0.03 SOL to continue.');
    }

    try {
      console.log('🎯 Step 1: Server-side mint generation and metadata upload...');

      // Step 1: Always create draft token (required)
      // Use raw file instead of base64 data for upload
      const tokenData = {
        ...formData,
        initialBuyAmount: buyAmountSol,
        creatorWallet: wallet
      };

      // Replace base64 image with raw file if available
      if (imageFileRef?.current && imageFileRef.current instanceof File) {
        console.log('🔍 Using raw file for upload:', imageFileRef.current.name, imageFileRef.current.size, 'bytes');
        tokenData.image = imageFileRef.current;
      } else {
        console.log('🔍 Using base64 data for upload (fallback)');
      }

      const launchResponse = await api.launchToken(tokenData, { wallet });

      if (!launchResponse?.token) {
        throw new Error('Failed to create token draft');
      }

      const draftToken = launchResponse.token;
      const mintAddress = draftToken.address || draftToken.contractAddress || draftToken.placeholderTokenAddress;
      const metadataUri = draftToken.image || formData.image;

      console.log('✅ Draft token created:', mintAddress, 'Metadata:', metadataUri);

      let signature = null;

      // Step 2: Only deploy if user entered an amount > 0
      if (buyAmountSol > 0) {
        console.log('🚀 Step 2: Using createAndBuy with existing draft keypair (like Raydium)...');

        // Reconstruct keypair from draft token's mintSecretKey
        const secretKey = Uint8Array.from(Buffer.from(draftToken.mintSecretKey, 'base64'));
        const existingKeypair = Keypair.fromSecretKey(secretKey);

        console.log('🔑 Reconstructed keypair for mint:', existingKeypair.publicKey.toString());

        // Use createAndBuy with existing keypair (like Raydium's createOnly: false)
        const result = await sdk.createAndBuy({
          name: formData.name,
          symbol: formData.symbol,
          uri: metadataUri,
          creator: new PublicKey(wallet), // User's wallet public key
          buyAmountSol: buyAmountSol,
          mintKeypair: existingKeypair // Pass existing keypair to SDK
        });

        if (!result.success) {
          throw new Error(result.error || 'Transaction failed');
        }

        signature = result.signature;
        console.log('✅ SDK createAndBuy completed:', signature);

        // UPDATE TOKEN STATUS TO LAUNCHED IN DATABASE
        try {
          console.log('📝 Updating token status to launched in database...');
          await api.updateTokenStatus(mintAddress, 'launched', {
            signature: signature,
            deployedAddress: mintAddress
          });
          console.log('✅ Token status updated to launched in database');
        } catch (statusError) {
          console.warn('⚠️ Failed to update token status in database:', statusError);
          // Don't fail the deployment - token is deployed on-chain
        }

        // Publish user action to NATS
        try {
          await socketService.publishTokenUpdate('user-action', {
            userId: wallet,
            action: 'buy',
            tokenId: mintAddress,
            amount: buyAmountSol,
            timestamp: Date.now(),
            signature: signature
          });
        } catch (natsError) {
          console.warn('❌ Failed to publish buy action to NATS:', natsError);
          // Don't fail the transaction for NATS errors
        }
      } else {
        console.log('📝 Draft created successfully - no deployment (0 SOL entered)');
      }

      // Call success callback with result
      onConfirm({
        amount: buyAmountSol,
        result: buyAmountSol > 0 ? { success: true, signature } : { success: true, draftOnly: true },
        tokenAddress: mintAddress,
        signature: signature
      });

    } catch (error) {
      console.error('❌ Transaction failed:', error);
      throw error;
    }
  };

  if (!open) return null;

  return (
    <>
      {/* Inject custom spinner styles */}
      <style dangerouslySetInnerHTML={{ __html: spinnerStyles }} />

      <div className="fixed top-0 left-0 w-screen h-screen z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm">
        <GlareHover
          width="100%"
          height="auto"
          background="transparent"
          borderRadius="1rem"
          borderColor="rgba(34, 211, 238, 0.3)"
          glareColor="#ffffff"
          glareOpacity={0.3}
          glareAngle={-45}
          glareSize={300}
          transitionDuration={800}
          className="max-w-md"
        >
          <div className="glass rounded-2xl p-8 w-full border-2 border-cyan-400/30 shadow-glow relative max-h-[90vh] overflow-y-auto">
            <button
              className="absolute top-3 right-3 text-cyan-400 text-2xl font-bold hover:text-white transition-colors"
              onClick={onClose}
              disabled={localIsSubmitting || isSubmitting}
              aria-label="Close"
            >
              ×
            </button>



            <h2 className="text-2xl font-bold text-cyan-400 text-center mb-2 font-space-grotesk">
              Choose how many {tokenName || '[token]'} you want to buy <span className="text-base text-gray-400">(optional)</span>
            </h2>

            <p className="text-center text-gray-300 mb-6 text-sm">
              tip: its optional but buying a small amount of coins helps support the project
            </p>

            {/* Real-time Price Display */}
            {realTimePrice && (
              <div className="mb-4 p-3 bg-cyan-400/10 rounded-lg border border-cyan-400/30">
                <div className="text-center">
                  <div className="text-cyan-400 text-sm font-medium">Real-time Price</div>
                  <div className="text-white text-lg font-bold">${realTimePrice.toFixed(6)}</div>
                </div>
              </div>
            )}

            <div className="flex items-center gap-2 mb-4">
              <div className="flex-1 bg-black/30 border border-cyan-400 rounded-lg overflow-hidden focus-within:border-cyan-400 focus-within:ring-1 focus-within:ring-cyan-400/50">
                <NumericFormat
                  inputMode="decimal"
                  value={amount}
                  autoComplete="off"
                  min={0}
                  onValueChange={(data) => {
                    setAmount(data.value);
                    setOutAmount(handleAmountChange(data.value) || '0');
                  }}
                  decimalSeparator={detectedSeparator}
                  thousandSeparator={thousandSeparator}
                  allowedDecimalSeparators={['.', ',']}
                  decimalScale={9}
                  allowLeadingZeros={false}
                  allowNegative={false}
                  valueIsNumericString
                  autoFocus={true}
                  placeholder="0.0 (optional)"
                  disabled={isSubmitting}
                  className="w-full bg-transparent px-4 py-3 text-lg text-white placeholder:text-gray-500 focus:outline-none"
                  style={{
                    fontWeight: '500',
                    fontSize: '20px',
                    lineHeight: '26px',
                    flex: 1,
                    width: '100%',
                    height: '100%',
                    overflow: 'hidden',
                    minWidth: 0,
                    border: 'none'
                  }}
                />
              </div>
              <span className="text-cyan-400 font-bold text-lg">SOL</span>
            </div>

            {/* Balance Validation Message */}
            {balanceCheck.checked && !balanceCheck.sufficient && (
              <div className="text-red-400 text-sm mb-2 text-center">
                Insufficient SOL balance - need at least 0.03 SOL to create a token
              </div>
            )}

            {/* Token Amount Display */}
            <div className="text-left mb-6">
              <div className="text-gray-400 text-sm flex items-center gap-1">
                ≈ {amount && parseFloat(amount) > 0 ? (
                  <span className="text-cyan-400">{outAmount || '0'}</span>
                ) : (
                  '0'
                )} {tokenName || 'tokens'}
              </div>
            </div>

            <div className="flex justify-center">
              <HoverButton
                onClick={handleConfirm}
                disabled={localIsSubmitting || isSubmitting || (parseFloat(amount || 0) > 0 && balanceCheck.checked && !balanceCheck.sufficient)}
                className="font-bold text-white min-w-[180px]"
              >
                {localIsSubmitting || isSubmitting ? (
                  <div className="flex items-center justify-center gap-3 w-full">
                    {/* Beautiful Luma Spin Component */}
                    <div className="flex items-center justify-center w-[32px] h-[32px] scale-75 flex-shrink-0">
                      <LumaSpin />
                    </div>
                    <span className="animate-pulse font-medium whitespace-nowrap">Creating Token...</span>
                  </div>
                ) : (
                  'Create Token'
                )}
              </HoverButton>
            </div>
          </div>
        </GlareHover>
      </div>
    </>
  );
} 