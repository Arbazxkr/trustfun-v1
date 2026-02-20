import { useState, useEffect, useMemo } from 'react';
import { useParams } from 'next/navigation';
import { getTokenBalance } from '../../services/blockchain/solana.js';

export function useTradeUI(wallet = null, tokenInfo = null, isUSD1Pair = false) {
  const { address } = useParams();
  const [isMobile, setIsMobile] = useState(false);
  const [activeTab, setActiveTab] = useState('tradebox'); // For mobile tab navigation

  // Trade4 Buy/Sell Box state variables
  const [buyAmount, setBuyAmount] = useState('');
  const [sellAmount, setSellAmount] = useState('');
  const [slippage, setSlippage] = useState(5.0);
  const [tradeMode, setTradeMode] = useState('buy'); // 'buy' or 'sell'

  // Preset controls - different defaults for USD1 vs SOL pairs
  const defaultBuyPresets = isUSD1Pair ? [10, 50, 100, 200] : [0.01, 0.1, 1, 10];
  const [buyPresets, setBuyPresets] = useState(defaultBuyPresets);
  const [sellPresets, setSellPresets] = useState([25, 50, 75, 100]);
  const [isEditingBuyPresets, setIsEditingBuyPresets] = useState(false);
  const [isEditingSellPresets, setIsEditingSellPresets] = useState(false);
  const [userTokenBalance, setUserTokenBalance] = useState(0);

  // Custom slippage state
  const [isEditingSlippage, setIsEditingSlippage] = useState(false);
  const [customSlippageValues, setCustomSlippageValues] = useState([0.5, 1.0, 5.0, 10.0]);
  const [editingSlippageIndex, setEditingSlippageIndex] = useState(null);
  const [editingSlippageValue, setEditingSlippageValue] = useState('');

  // MEV Protection state
  const [mevProtection, setMevProtection] = useState(false);

  // PnL modal
  const [showPnlModal, setShowPnlModal] = useState(false);
  const [isHoloAnimating, setIsHoloAnimating] = useState(false);
  const [pnlPreviewUrl, setPnlPreviewUrl] = useState('');
  const [pnlShareUrl, setPnlShareUrl] = useState('');

  // Desktop bottom-panels layout - static order
  const DEFAULT_PANEL_ORDER = ['trades', 'holders', 'comments', 'info'];

  // Ensure exactly four slippage options at render time for both desktop and mobile
  const slippageOptions = useMemo(() => {
    const defaults = [0.5, 1.0, 5.0, 10.0];
    if (!Array.isArray(customSlippageValues)) return defaults;
    const sanitized = customSlippageValues
      .map((v) => typeof v === 'number' ? v : parseFloat(v))
      .filter((n) => !Number.isNaN(n));
    const fixed = sanitized.slice(0, 4);
    while (fixed.length < 4) fixed.push(defaults[fixed.length]);
    return fixed;
  }, [customSlippageValues]);

  // Load saved presets based on token type
  useEffect(() => {
    // Defensive check for localStorage availability
    if (typeof window === 'undefined' || typeof localStorage === 'undefined') {
      console.warn('⚠️ localStorage not available, using default presets');
      return;
    }

    // Use different localStorage keys for USD1 vs SOL pairs
    const buyPresetsKey = isUSD1Pair ? 'buyPresetsUSD1' : 'buyPresets';
    const sellPresetsKey = isUSD1Pair ? 'sellPresetsUSD1' : 'sellPresets';

    try {
      const bp = localStorage.getItem(buyPresetsKey);
      if (bp) {
        setBuyPresets(JSON.parse(bp));
      } else {
        // If no saved presets, use defaults
        setBuyPresets(defaultBuyPresets);
      }
    } catch (error) {
      console.error('❌ Failed to load buy presets:', error);
      setBuyPresets(defaultBuyPresets);
    }
    try {
      const sp = localStorage.getItem(sellPresetsKey);
      if (sp) setSellPresets(JSON.parse(sp));
    } catch (error) {
      console.error('❌ Failed to load sell presets:', error);
    }
  }, [isUSD1Pair]); // Re-run when token type changes

  // Panel order is now static - no drag functionality

  // Mobile detection
  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 768);
    };

    checkMobile();
    window.addEventListener('resize', checkMobile);

    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  // Fetch user's token balance for this mint when wallet or token changes
  useEffect(() => {
    const fetchBalance = async () => {
      try {
        if (!wallet || !tokenInfo) {
          setUserTokenBalance(0);
          return;
        }
        const mint = tokenInfo?.address;
        if (!mint || tokenInfo?.status === 'draft') {
          setUserTokenBalance(0);
          return;
        }
        const bal = await getTokenBalance(wallet, mint);
        setUserTokenBalance(Number(bal) || 0);
      } catch (e) {
        console.error('❌ Error fetching token balance:', e);
        setUserTokenBalance(0);
      }
    };
    fetchBalance();
  }, [wallet, tokenInfo?.address, tokenInfo?.status]);

  // Drag functionality removed

  return {
    // Mobile and navigation
    isMobile,
    activeTab,
    setActiveTab,

    // Trade box state
    buyAmount,
    setBuyAmount,
    sellAmount,
    setSellAmount,
    slippage,
    setSlippage,
    tradeMode,
    setTradeMode,

    // Presets
    buyPresets,
    setBuyPresets,
    sellPresets,
    setSellPresets,
    isEditingBuyPresets,
    setIsEditingBuyPresets,
    isEditingSellPresets,
    setIsEditingSellPresets,
    userTokenBalance,
    setUserTokenBalance,

    // Slippage
    isEditingSlippage,
    setIsEditingSlippage,
    customSlippageValues,
    setCustomSlippageValues,
    editingSlippageIndex,
    setEditingSlippageIndex,
    editingSlippageValue,
    setEditingSlippageValue,
    slippageOptions,

    // MEV Protection
    mevProtection,
    setMevProtection,

    // PnL modal
    showPnlModal,
    setShowPnlModal,
    isHoloAnimating,
    setIsHoloAnimating,
    pnlPreviewUrl,
    setPnlPreviewUrl,
    pnlShareUrl,
    setPnlShareUrl,

    // Panel management
    DEFAULT_PANEL_ORDER
  };
}
