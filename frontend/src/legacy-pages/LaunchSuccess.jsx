import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import confetti from 'canvas-confetti';
import toast from 'react-hot-toast';
import { CheckCircle, Copy, ExternalLink, ArrowLeft } from 'lucide-react';
import { SafeText } from '../utils/sanitize.jsx'; // 🔒 CRITICAL: Import safe component
import LoadingSpinner from '../components/LoadingSpinner';

import useWalletStore from '../store/stores/walletStore';
import { handleImageError, getBestImageSource } from '../utils/imageUtils';

export default function LaunchSuccess() {
  const router = useRouter();
  const [token, setToken] = useState(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    // Try to get token data from localStorage (fallback for Next.js)
    const tokenData = localStorage.getItem('launchSuccessToken');
    if (tokenData) {
      try {
        const parsedToken = JSON.parse(tokenData);
        setToken(parsedToken);
        // Trigger confetti animation
        confetti({
          particleCount: 150,
          spread: 70,
          origin: { y: 0.6 },
          colors: ['#66FF99', '#00FFC6', '#4ECDC4', '#FFD93D']
        });
        // Clear the data after using it
        localStorage.removeItem('launchSuccessToken');
      } catch (error) {
        console.error('Error parsing token data:', error);
        router.replace('/launch-token');
      }
    } else {
      // Redirect if no token data
      router.replace('/launch-token');
    }
  }, [router]);

  const handleShareOnX = () => {
    const text = `🚀 Just launched ${token?.symbol} on Trustfun! Check it out:`;
    const url = `https://Trustfun.io/trade/${token?.address || 'demo'}`;
    const shareUrl = `https://x.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(url)}`;
    window.open(shareUrl, '_blank');
  };

  const handleShareOnTelegram = () => {
    const text = `🚀 Just launched ${token?.symbol} on Trustfun! Check it out:`;
    const url = `https://Trustfun.io/trade/${token?.address || 'demo'}`;
    const shareUrl = `https://t.me/share/url?url=${encodeURIComponent(url)}&text=${encodeURIComponent(text)}`;
    window.open(shareUrl, '_blank');
  };

  const handleCopyLink = async () => {
    const link = `https://Trustfun.io/trade/${token?.address || 'demo'}`;
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('Failed to copy link');
    }
  };

  const handleViewOnExplorer = () => {
    router.replace('/explorer');
  };

  const handleLaunchAnother = () => {
    router.replace('/launch-token');
  };

  if (!token) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <LoadingSpinner />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-black bg-[radial-gradient(#1f1f1f_1px,transparent_1px)] [background-size:20px_20px] py-16 px-4 font-inter">
      <div className="max-w-2xl mx-auto text-center">
        {/* Success Header */}
        <div className="mb-12">
          <div className="text-8xl mb-6">🎉</div>
          <h1 className="text-4xl md:text-5xl font-extrabold text-primary drop-shadow-glow mb-4">
            Token Launched Successfully!
          </h1>
          <p className="text-xl text-accent mb-2">
            <SafeText>{token.name}</SafeText> (<SafeText>{token.symbol}</SafeText>) is now live on Trustfun
          </p>
          <p className="text-gray-400">
            Spread the word and watch your community grow
          </p>
        </div>

        {/* Token Info Card */}
        <div className="glass rounded-xl p-8 mb-8">
          <div className="flex items-center justify-center gap-4 mb-6">
            <img
              src={getBestImageSource(token)}
              alt={token.symbol}
              className="w-16 h-16 rounded border border-[#66FF99] shadow-[0_0_10px_#66FF99] object-cover"
              onError={(e) => handleImageError(e, token)}
              onLoad={(e) => {
                // Ensure image is visible and properly sized
                e.target.style.display = 'block';
              }}
              style={{
                minWidth: '64px',
                minHeight: '64px',
                maxWidth: '64px',
                maxHeight: '64px'
              }}
            />
            <div className="text-left">
              <h2 className="text-2xl font-bold text-white"><SafeText>{token.name}</SafeText></h2>
              <p className="text-lg text-accent font-mono"><SafeText>{token.symbol}</SafeText></p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4 mb-6">
            <div className="bg-black/20 p-4 rounded-lg">
              <div className="text-sm text-gray-400">Total Supply</div>
              <div className="text-lg font-bold text-white">{parseInt(token.supply).toLocaleString()}</div>
            </div>
            <div className="bg-black/20 p-4 rounded-lg">
              <div className="text-sm text-gray-400">Trading Fee</div>
              <div className="text-lg font-bold text-white">{token.fee}%</div>
            </div>
          </div>

          {token.description && (
            <div className="text-gray-300 text-sm mb-6">
              "<SafeText>{token.description}</SafeText>"
            </div>
          )}

          <div className="flex flex-wrap gap-2 justify-center">
            {token.lockLiquidity && (
              <span className="bg-green-600 text-xs text-white px-3 py-1 rounded-full">
                🔒 Liquidity Locked
              </span>
            )}
            <span className="bg-blue-600 text-xs text-white px-3 py-1 rounded-full">
              ⚡ Bonding Curve
            </span>
          </div>
        </div>

        {/* Share Section */}
        <div className="glass rounded-xl p-8 mb-8">
          <h3 className="text-xl font-bold text-accent mb-6">Share Your Token</h3>

          <div className="flex flex-col sm:flex-row gap-4 justify-center mb-6">
            <button
              onClick={handleShareOnX}
              className="flex items-center justify-center gap-2 bg-[#1DA1F2] text-white px-6 py-3 rounded-xl font-semibold hover:bg-[#1a8cd8] transition-colors"
            >
              <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
              </svg>
              Share on X
            </button>

            <button
              onClick={handleShareOnTelegram}
              className="flex items-center justify-center gap-2 bg-[#0088cc] text-white px-6 py-3 rounded-xl font-semibold hover:bg-[#0077b3] transition-colors"
            >
              <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                <path d="M11.944 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0a12 12 0 0 0-.056 0zm4.962 7.224c.1-.002.321.023.465.14a.506.506 0 0 1 .171.325c.016.093.036.306.02.472-.18 1.898-.962 6.502-1.36 8.627-.168.9-.499 1.201-.82 1.23-.696.065-1.225-.46-1.9-.902-1.056-.693-1.653-1.124-2.678-1.8-1.185-.78-.417-1.21.258-1.91.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.14-5.061 3.345-.48.33-.913.49-1.302.48-.428-.008-1.252-.241-1.865-.44-.752-.245-1.349-.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.83-2.529 6.998-3.014 3.332-1.386 4.025-1.627 4.476-1.635z" />
              </svg>
              Share on Telegram
            </button>
          </div>

          <div className="flex items-center justify-center gap-2">
            <input
              type="text"
              value={`https://Trustfun.io/trade/${token.address || 'demo'}`}
              readOnly
              className="flex-1 bg-black/20 border border-gray-600 rounded-lg px-4 py-2 text-white text-sm"
            />
            <button
              onClick={handleCopyLink}
              className={`px-4 py-2 rounded-lg font-semibold transition-colors ${copied
                ? 'bg-green-600 text-white'
                : 'bg-surface border border-accent text-accent hover:bg-accent hover:text-black'
                }`}
            >
              {copied ? 'Copied!' : 'Copy'}
            </button>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-col sm:flex-row gap-4 justify-center">
          <button
            onClick={handleViewOnExplorer}
            className="bg-primary text-black px-8 py-3 rounded-xl font-bold hover:shadow-glow transition"
          >
            View on Explorer
          </button>

          <button
            onClick={handleLaunchAnother}
            className="bg-surface border border-accent text-accent px-8 py-3 rounded-xl font-bold hover:bg-accent hover:text-black transition"
          >
            Launch Another Token
          </button>
        </div>

        {/* Tips Section */}
        <div className="mt-12 glass rounded-xl p-6">
          <h3 className="text-lg font-bold text-accent mb-4">💡 Pro Tips</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm text-gray-300">
            <div>
              <div className="font-semibold text-white mb-1">📱 Social Media</div>
              <p>Share on X and Telegram to build your community</p>
            </div>
            <div>
              <div className="font-semibold text-white mb-1">🎯 Marketing</div>
              <p>Create engaging content about your token's utility</p>
            </div>
            <div>
              <div className="font-semibold text-white mb-1">🔗 Community</div>
              <p>Set up a Telegram group for your community</p>
            </div>
            <div>
              <div className="font-semibold text-white mb-1">📊 Analytics</div>
              <p>Monitor your token's performance in the dashboard</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
} 