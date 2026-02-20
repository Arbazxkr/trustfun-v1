import React, { useState, useEffect } from 'react';
import natsClient from '../services/natsClient.js';

// Spinner removal styles for number inputs
const inputNoSpinner = {
  MozAppearance: 'textfield',
  appearance: 'textfield',
};

export default function LaunchTokenBuyModal({ open, onClose, onConfirm, tokenName, tokenId, isSubmitting }) {
  const [amount, setAmount] = useState('');
  const [realTimePrice, setRealTimePrice] = useState(null);
  const [connectionStatus, setConnectionStatus] = useState('disconnected');

  useEffect(() => {
    if (open && tokenId) {
      // Connect to NATS when modal opens
      connectToNATS();

      // Subscribe to real-time price updates
      subscribeToPriceUpdates();

      // Subscribe to token updates
      subscribeToTokenUpdates();
    }

    return () => {
      // Cleanup subscriptions when modal closes
      if (tokenId) {
        natsClient.unsubscribe(`Trustfun.token.${tokenId}.price`);
        natsClient.unsubscribe(`Trustfun.token.${tokenId}.update`);
      }
    };
  }, [open, tokenId]);

  const connectToNATS = async () => {
    try {
      const connected = await natsClient.connect();
      setConnectionStatus(connected ? 'connected' : 'failed');

      if (connected) {
        console.log('✅ NATS connected for real-time updates');
      }
    } catch (error) {
      console.error('❌ NATS connection failed:', error);
      setConnectionStatus('failed');
    }
  };

  const subscribeToPriceUpdates = async () => {
    try {
      await natsClient.subscribeToPriceUpdates(tokenId, (data) => {
        console.log('💰 Real-time price update:', data);
        setRealTimePrice(data.price);
      });
    } catch (error) {
      console.error('❌ Failed to subscribe to price updates:', error);
    }
  };

  const subscribeToTokenUpdates = async () => {
    try {
      await natsClient.subscribeToTokenUpdates(tokenId, (data) => {
        console.log('📈 Token update received:', data);
        // Update any relevant token information
      });
    } catch (error) {
      console.error('❌ Failed to subscribe to token updates:', error);
    }
  };

  const handleConfirm = async () => {
    const buyAmount = Number(amount) || 0;

    // Publish user action to NATS
    try {
      await natsClient.publish('Trustfun.user.action', {
        userId: 'current-user', // Replace with actual user ID
        action: 'buy',
        tokenId: tokenId,
        amount: buyAmount,
        timestamp: Date.now()
      });

      console.log('📤 Buy action published to NATS');
    } catch (error) {
      console.error('❌ Failed to publish buy action:', error);
    }

    // Call the original onConfirm
    onConfirm(buyAmount);
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm">
      <div className="glass rounded-2xl p-8 w-full max-w-md mx-auto border-2 border-cyan-400/30 shadow-glow relative">
        <button
          className="absolute top-3 right-3 text-cyan-400 text-2xl font-bold hover:text-white transition-colors"
          onClick={onClose}
          disabled={isSubmitting}
          aria-label="Close"
        >
          ×
        </button>



        <h2 className="text-2xl font-bold text-cyan-400 text-center mb-2 font-orbitron">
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
          <input
            type="number"
            min="0"
            step="any"
            className="flex-1 bg-black/30 border border-cyan-400 rounded-lg px-4 py-3 text-lg text-white focus:border-cyan-400 focus:outline-none focus:ring-1 focus:ring-cyan-400/50 placeholder:text-gray-500"
            placeholder="0.0 (optional)"
            value={amount}
            onChange={e => setAmount(e.target.value)}
            disabled={isSubmitting}
            style={inputNoSpinner}
          />
          <span className="text-cyan-400 font-bold text-lg">SOL</span>
        </div>

        {/* Token Amount Display */}
        <div className="text-left mb-6">
          <div className="text-gray-400 text-sm flex items-center gap-1">
            ≈ {amount && parseFloat(amount) > 0 ? (
              <span className="text-cyan-400">∞</span>
            ) : (
              '0'
            )} {tokenName || 'tokens'}
          </div>
        </div>

        <div className="flex gap-4 justify-center">
          <button
            className="px-6 py-2 rounded-lg bg-gray-700 text-white font-semibold hover:bg-gray-600 transition disabled:opacity-60"
            onClick={onClose}
            disabled={isSubmitting}
          >
            Cancel
          </button>
          <button
            className="px-6 py-2 rounded-lg bg-cyan-400 text-black font-bold hover:bg-cyan-400/80 transition disabled:opacity-60"
            onClick={handleConfirm}
            disabled={isSubmitting}
          >
            Continue
          </button>
        </div>
      </div>
    </div>
  );
} 