"use client";

import React, { useState, useEffect, useRef, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { useRouter, useParams, useSearchParams } from 'next/navigation';
import confetti from 'canvas-confetti';
import { useToast } from '../../../src/components/ui/toast-1';
import Link from 'next/link';
import * as THREE from 'three';

// Raydium integration
import { Raydium, LaunchpadPoolInitParam, ToLaunchPadConfig, ApiV3Token, TxVersion, txToBase64 } from '@raydium-io/raydium-sdk-v2';
import { useWallet } from '@solana/wallet-adapter-react';
import { Transaction, VersionedTransaction } from '@solana/web3.js';
import { useAppStore } from '@/store/useAppStore';
import { useLaunchpadStore } from '@/store/useLaunchpadStore';
import { useConfigs } from '@/hooks/launchpad/useConfigs';
import usePoolRpcInfo from '@/hooks/launchpad/usePoolRpcInfo';
import useMintInfo from '@/hooks/launchpad/useMintInfo';
import useTradeHistory from '@/hooks/launchpad/useTradeHistory';
import useSwap from '@/features/Swap/useSwap';
import { ArrowLeft, Info, Users, Calendar, Shield, AlertTriangle, CheckCircle, Plus, Minus, BarChart3, Heart, MessageCircle, Trash2, Edit, ChefHat, Crown, Droplet } from 'lucide-react';
import EnhancedTradingViewChart from '../../../src/components/EnhancedTradingViewChart';

import ScoreBadge from '../../../src/components/ScoreBadge';
import ElasticSlider from '../../../src/components/ElasticSlider';

// Helper functions for trades display
function getTimeAgo(timestamp) {
  if (!timestamp) return 'now';

  const now = Date.now();
  const tradeTime = new Date(timestamp).getTime();

  // Check if timestamp is valid
  if (isNaN(tradeTime)) return 'now';

  const diff = now - tradeTime;
  const seconds = Math.floor(diff / 1000);
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);
  const days = Math.floor(hours / 24);

  if (days > 0) return `${days}d`;
  if (hours > 0) return `${hours}h`;
  if (minutes > 0) return `${minutes}m`;
  if (seconds > 0) return `${seconds}s`;
  return 'now';
}

// Helper functions for trades display
function formatNumber(num) {
  if (!num || num === 0) return '0';
  return formatLargeNumber(num, { showCurrency: false, decimals: 1 });
}

// Constants
const telegramIcon = '/icons8-telegram-logo.svg';
const xIcon = '/x-social-media-white-icon.svg';
const globeIcon = '/globe.svg';

// Only Raydium functionality - no legacy token support

import { useRecentTokens } from '../../../src/hooks/useRecentTokens';
import { useSolanaConnection } from '../../../src/contexts/SolanaConnectionContext';
import { PublicKey, LAMPORTS_PER_SOL } from '@solana/web3.js';
import { Buffer } from 'buffer';

// Additional imports
import { FaAtom, FaRocket, FaMicrochip, FaBrain, FaSatellite, FaRobot, FaUsers, FaCoins, FaComments, FaUser, FaClock, FaCopy, FaExternalLinkAlt, FaRegCopy } from 'react-icons/fa';
import { useMainContext } from '../../../src/contexts/MainContext';
import { useHoldersContext } from '../../../src/contexts/HoldersContext';
import { useTradingContext } from '../../../src/contexts/TradingContext';
import { useNatsContext } from '../../../src/contexts/NatsContext';
import { useHolders } from '../../../src/hooks/useHolders';
import { deriveSpecialAddresses } from '../../../src/utils/addressDerivation';
import * as api from '../../../src/services/api';
import { TokenService } from '../../../src/services/apiService';
import apiClient from '../../../src/services/apiClient';
import natsManager from '../../../src/services/natsManager';
import LoadingSpinner from '../../../src/components/LoadingSpinner';
import { Trustfun_PROGRAM_ID } from '../../../src/services/blockchain/solana.js';
import { decodeBondingCurveAccount } from '../../../src/utils/solana/decodeBondingCurveAccount.js';
import { connectSolanaWallet, getTokenBalance } from '../../../src/services/blockchain/solana.js';
import { handleImageError, getBestImageSource } from '../../../src/utils/imageUtils';
import HologramShare from '../../../src/components/HologramShare';
import { fetchPulseMetrics, fetchTokenPulseMetrics } from '../../../src/services/pulseMetrics.js';
import { safeConsoleLog, safeConsoleError } from '../../../src/utils/safeErrorDisplay';
import { formatPrice, formatLargeNumber, formatPriceDecimal } from '../../../src/utils/formatters.js';
import { calculateTokensForSol, calculateSolForTokens, calculatePrice, calculateBondingCurveProgressFromTokens } from '../../../src/utils/bondingCurve.js';

// Custom Tooltip Component for instant appearance (same as TokenCard)
const InstantTooltip = ({ children, content }) => {
  const [isVisible, setIsVisible] = useState(false);
  const [position, setPosition] = useState({ top: 0, left: 0 });
  const triggerRef = useRef(null);

  const updatePosition = () => {
    if (triggerRef.current) {
      const rect = triggerRef.current.getBoundingClientRect();
      setPosition({
        top: rect.top - 35, // Position above the input field with more space
        left: rect.left + rect.width / 2
      });
    }
  };

  useEffect(() => {
    if (isVisible) {
      updatePosition();
      // Update position on scroll/resize
      const handleUpdate = () => updatePosition();
      window.addEventListener('scroll', handleUpdate);
      window.addEventListener('resize', handleUpdate);
      return () => {
        window.removeEventListener('scroll', handleUpdate);
        window.removeEventListener('resize', handleUpdate);
      };
    }
  }, [isVisible]);

  return (
    <>
      <div
        ref={triggerRef}
        className="inline-block cursor-help"
        onMouseEnter={() => setIsVisible(true)}
        onMouseLeave={() => setIsVisible(false)}
      >
        {children}
      </div>
      {isVisible && typeof window !== 'undefined' && createPortal(
        <div
          className="fixed px-3 py-2 bg-black/90 backdrop-blur-md text-orange-300 text-xs rounded-lg border border-orange-300/60 whitespace-nowrap z-[2147483647] pointer-events-none shadow-lg"
          style={{
            top: position.top,
            left: position.left,
            transform: 'translateX(-50%)'
          }}
        >
          {content}
          <div className="absolute top-full left-1/2 transform -translate-x-1/2 w-0 h-0 border-l-[6px] border-r-[6px] border-t-[6px] border-transparent border-t-black/90"></div>
        </div>,
        document.body
      )}
    </>
  );
};

const INFO_TOOLTIPS = {
