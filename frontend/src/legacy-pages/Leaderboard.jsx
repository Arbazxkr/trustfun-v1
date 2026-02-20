"use client";
import React, { useState, useEffect } from 'react';
import * as api from '../services/api';
import { useTokenData } from '../hooks/useTokenData';

function formatCompact(n) {
  if (n === null || n === undefined || isNaN(n)) return 'N/A';
  if (n >= 1e9) return `$${(n / 1e9).toFixed(1)}B`;
  if (n >= 1e6) return `$${(n / 1e6).toFixed(1)}M`;
  if (n >= 1e3) return `$${(n / 1e3).toFixed(1)}K`;
  return `$${Number(n).toFixed(2)}`;
}

function TokenRow({ t }) {
  const mint = t.address || t.mint || t.contract || t.placeholderTokenAddress;
  const { data: unified } = useTokenData(mint);

  const price = unified?.priceUSD;
  const mcap = unified?.marketCapUSD ?? t.marketCap;

  return (
    <tr className="border-t border-border">
      <td className="py-3 font-semibold text-white">{t.name}</td>
      <td className="py-3 text-accent">{t.volume}</td>
      <td className="py-3">
        <span className={`px-2 py-1 rounded text-xs ${t.score >= 90 ? 'bg-white/10 text-white border border-white/20' :
            t.score >= 70 ? 'bg-[#0a0a0a] text-[#fef08a] border border-[#fef08a]/30' :
              'bg-[#0a0a0a] text-gray-400 border border-white/10'
          }`}>
          {t.score}
        </span>
      </td>
      <td className="py-3 text-gray-400">{t.launch}</td>
      <td className="py-3">
        <span className={`px-2 py-1 rounded text-xs ${t.category === 'trusted' ? 'bg-white/10 text-white border border-white/20' :
            t.category === 'trending' ? 'bg-[#0a0a0a] text-[#fef08a] border border-[#fef08a]/30' :
              'bg-[#0a0a0a] text-gray-400 border border-white/10'
          }`}>
          {t.category}
        </span>
      </td>
      <td className="py-3 text-gray-300">{price ? formatCompact(price) : 'N/A'}</td>
      <td className="py-3 text-gray-300">{mcap ? formatCompact(mcap) : 'N/A'}</td>
    </tr>
  );
}

export default function Leaderboard() {
  const [tokens, setTokens] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchLeaderboard();
  }, []);

  const fetchLeaderboard = async () => {
    setLoading(true);
    try {
      const response = await api.getLeaderboard();
      setTokens(response.tokens || []);
    } catch (error) {
      console.error('Failed to fetch leaderboard:', error);
      setTokens([]);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen w-full bg-background py-12 px-2 sm:px-4 font-inter">
        <h1 className="text-3xl font-extrabold text-accent mb-10 text-center">Leaderboard</h1>
        <div className="max-w-3xl mx-auto bg-container border border-border rounded-xl p-4 sm:p-8">
          <div className="text-center text-accent">Loading leaderboard...</div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen w-full bg-background py-12 px-2 sm:px-4 font-inter">
      <h1 className="text-3xl font-extrabold text-accent mb-10 text-center">Leaderboard</h1>
      <div className="max-w-5xl mx-auto bg-container border border-border rounded-xl p-4 sm:p-8 overflow-x-auto">
        <table className="w-full min-w-[700px] text-left text-xs sm:text-base">
          <thead>
            <tr className="text-accent text-lg">
              <th className="pb-4">Token</th>
              <th className="pb-4">Volume</th>
              <th className="pb-4">Score</th>
              <th className="pb-4">Launch</th>
              <th className="pb-4">Category</th>
              <th className="pb-4">Price</th>
              <th className="pb-4">Market Cap</th>
            </tr>
          </thead>
          <tbody>
            {tokens.map((t, i) => (
              <TokenRow key={i} t={t} />
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
} 