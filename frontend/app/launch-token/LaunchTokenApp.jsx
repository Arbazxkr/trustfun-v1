"use client";

import React, { useState, useEffect, useRef, useCallback, useMemo, forwardRef, useImperativeHandle } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { motion } from 'framer-motion';
import { Info, ChevronDown } from 'lucide-react';
import * as THREE from 'three';
import { Connection, PublicKey, Keypair, Transaction } from '@solana/web3.js';
import { NATIVE_MINT, getAssociatedTokenAddress, getAccount } from '@solana/spl-token';
import { BN } from 'bn.js';
import Decimal from 'decimal.js';
import { Raydium, LaunchpadPoolInitParam, Curve, getPdaLaunchpadConfigId, LaunchpadConfig, LAUNCHPAD_PROGRAM, TxVersion, DEVNET_PROGRAM_ID } from '@raydium-io/raydium-sdk-v2';
import { useWallet } from '@solana/wallet-adapter-react';
import { useWalletModal } from '@solana/wallet-adapter-react-ui';
// Custom wallet hook to avoid React version conflicts
import TokenCard from '../../src/components/TokenCard';

import LoadingSpinner from '../../src/components/LoadingSpinner';
import { useMainContext } from '../../src/contexts/MainContext';
import { useSolPrice } from '../../src/contexts/solPriceContext';
// Raydium SDK handles metadata URI creation, no need for custom image service

// Address truncation utility (like Raydium)
const encodeStr = (str, showNum = 4, dotNum = 2) => {
  if (!str) return '';
  return [str.slice(0, showNum), '.'.repeat(dotNum), str.slice(-1 * showNum)].join('');
};

// Token info for SOL and USD1 (using local images)
const tokenInfo = {
  SOL: {
    symbol: 'SOL',
    logoURI: '/solana-sol-logo.svg',
    address: 'So11111111111111111111111111111112'
  },
  USD1: {
    symbol: 'USD1',
    logoURI: '/USD1ttGY1N17NEEHLmELoaybftRBUSErhqYiQzvEmuB.webp',
    address: 'USD1ttGY1N17NEEHLmELoaybftRBUSErhqYiQzvEmuB'
  }
};

// Use MainContext for proper wallet detection with event listeners

// Wallet integration for Raydium SDK - moved inside component

import { validateTokenForm, sanitizeText } from '../../src/utils/sanitize.jsx';
import {
  validateImageAccessibility,
  validateAndProcessImageFile,
  uploadImageWithMimeHandling,
  getFileInfoWithMimeDetails
} from '../../src/utils/imageUtils';
// Raydium handles API calls and storage internally
import { FaChevronUp, FaChevronDown, FaTrash, FaLock } from 'react-icons/fa';
import toast from 'react-hot-toast';

// Styled toast helpers for consistent theming
const toastStyles = {
  success: {
    style: {
      background: 'rgba(0, 0, 0, 0.9)',
      backdropFilter: 'blur(20px)',
      color: '#22c55e',
      border: '1px solid rgba(34, 197, 94, 0.2)',
      borderRadius: '12px',
      fontSize: '14px',
      fontWeight: '600',
      padding: '12px 16px',
      boxShadow: '0 4px 16px rgba(34, 197, 94, 0.15)',
    },
    iconTheme: {
      primary: '#22c55e',
      secondary: '#000',
    },
  },
  error: {
    style: {
      background: 'rgba(0, 0, 0, 0.9)',
      backdropFilter: 'blur(20px)',
      color: '#ef4444',
      border: '1px solid rgba(239, 68, 68, 0.2)',
      borderRadius: '12px',
      fontSize: '14px',
      fontWeight: '600',
      padding: '12px 16px',
      boxShadow: '0 4px 16px rgba(239, 68, 68, 0.15)',
    },
    iconTheme: {
      primary: '#ef4444',
      secondary: '#000',
    },
  },
  warning: {
    style: {
      background: 'rgba(0, 0, 0, 0.9)',
      backdropFilter: 'blur(20px)',
      color: '#eab308',
      border: '1px solid rgba(234, 179, 8, 0.2)',
      borderRadius: '12px',
      fontSize: '14px',
      fontWeight: '600',
      padding: '12px 16px',
      boxShadow: '0 4px 16px rgba(234, 179, 8, 0.15)',
    },
    iconTheme: {
      primary: '#eab308',
      secondary: '#000',
    },
  },
};

const showSuccessToast = (message) => toast.success(message, toastStyles.success);
const showErrorToast = (message) => toast.error(message, toastStyles.error);
const showWarningToast = (message) => toast(message, { ...toastStyles.warning, icon: '⚠️' });

// Inline Starfield Background Component
// Simple Dark Background (matching L3 page)
function LaunchTokenBackground() {
  return <div className="fixed inset-0 bg-[#0f0f0f] -z-10" />;
}

function FormSection({ title, children, className = "", onClear }) {
  return (
    <div className={`relative bg-black/60 backdrop-blur-xl border border-yellow-500/20 rounded-2xl p-8 mb-8 shadow-[0_0_0_1px_rgba(0,0,0,1),0_0_0_4px_rgba(234,179,8,0.15),0_20px_50px_-10px_rgba(0,0,0,0.8)] ${className}`}>
      {onClear && (
        <button
          onClick={onClear}
          className="absolute top-4 right-4 p-2 text-gray-500 hover:text-red-500 hover:bg-red-500/10 rounded-lg transition-all duration-200 z-10"
          title="Clear Form"
        >
          <FaTrash size={16} />
        </button>
      )}
      {title && (
        <h2 className="text-xl font-bold text-amber-400 mb-6 flex items-center gap-2 uppercase tracking-wide">
          <span className="w-1.5 h-6 bg-gradient-to-b from-yellow-300 to-yellow-600 rounded-full shadow-[0_0_15px_rgba(234,179,8,0.6)]"></span>
          {title}
        </h2>
      )}
      {children}
    </div>
  );
}

// IndexedDB utilities for image persistence
const initIndexedDB = () => {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('TrustfunLaunchDB', 1);

    request.onerror = () => reject(request.error);
    request.onsuccess = () => resolve(request.result);

    request.onupgradeneeded = (event) => {
      const db = event.target.result;
      if (!db.objectStoreNames.contains('images')) {
        db.createObjectStore('images');
      }
    };
  });
};

const storeImageInIndexedDB = async (file) => {
  try {
    const db = await initIndexedDB();
    const transaction = db.transaction(['images'], 'readwrite');
    const store = transaction.objectStore('images');
    await store.put(file, 'draft-token-image');
  } catch (error) {

  }
};

const getImageFromIndexedDB = async () => {
  return new Promise((resolve, reject) => {
    initIndexedDB().then(db => {
      const transaction = db.transaction(['images'], 'readonly');
      const store = transaction.objectStore('images');
      const request = store.get('draft-token-image');

      request.onsuccess = () => {
        resolve(request.result);
      };

      request.onerror = () => {

        resolve(null);
      };

      transaction.onerror = () => {

        resolve(null);
      };
    }).catch(error => {

      resolve(null);
    });
  });
};

const clearImageFromIndexedDB = async () => {
  return new Promise((resolve, reject) => {
    initIndexedDB().then(db => {
      const transaction = db.transaction(['images'], 'readwrite');
      const store = transaction.objectStore('images');
      const request = store.delete('draft-token-image');

      request.onsuccess = () => resolve(true);
      request.onerror = () => reject(request.error);
    }).catch(error => {
      console.warn('Failed to clear image DB:', error);
      resolve(false); // Resolve purely to avoid crashing flow
    });
  });
};

const UploadBox = forwardRef(({ onFileSelect, currentUrl, onUrlChange, disabled, isConnected, onConnect }, ref) => {
  const handleDrop = (e) => {
    e.preventDefault();
    const file = e.dataTransfer.files[0];
    if (file) handleFile(file);
  };

  const handleFile = async (file) => {
    try {
      // Use new MIME type handler for validation and processing
      const validation = await validateAndProcessImageFile(file);

      if (!validation.success) {
        showErrorToast(`File validation failed: ${validation.errors.join(', ')}`);
        return;
      }

      // Use original file directly
      const validatedFile = validation.file;

      // Convert to data URL for preview
      const reader = new FileReader();

      reader.onload = (e) => {
        try {
          const dataUrl = e.target.result;

          // Basic validation
          if (!dataUrl || typeof dataUrl !== 'string') {
            showErrorToast('Error: Invalid file data. Please try again.');
            return;
          }

          if (dataUrl.length < 100) {
            showErrorToast('Error: Invalid image data. Please try again.');
            return;
          }

          // Basic data URL format validation
          if (!dataUrl.startsWith('data:image/')) {
            showErrorToast('Error: Invalid image format. Please try a different image.');
            return;
          }

          // Upload directly
          onFileSelect(dataUrl, validatedFile);
        } catch (error) {
          showErrorToast('Error processing image. Please try again.');
        }
      };

      reader.onerror = (error) => {
        showErrorToast('Error reading file. Please try again.');
      };

      reader.readAsDataURL(validatedFile);

    } catch (error) {
      showErrorToast(`Error processing image: ${error.message}`);
    }
  };

  const handleRemove = (e) => {
    e.preventDefault();
    onUrlChange('');
  };

  // Expose openCropModal to parent via ref
  useImperativeHandle(ref, () => ({
    // No crop modal to expose
  }));

  return (
    <div>
      {currentUrl ? (
        <div className="flex justify-center">
          <div className="relative inline-block">
            <img
              src={currentUrl}
              alt="Token"
              className="w-full h-auto max-h-[400px] object-contain rounded-lg shadow-lg"
              style={{
                imageRendering: 'auto',
                willChange: 'auto' // Optimizes for animations
              }}
              onLoad={(e) => {
                // Force re-render for GIFs to ensure animation starts
                if (currentUrl.includes('data:image/gif')) {
                  e.target.style.animation = 'none';
                  e.target.offsetHeight; // Trigger reflow
                  e.target.style.animation = null;
                }
              }}
              onError={(e) => {
              }}
            />
            {currentUrl.includes('data:image/gif') && (
              <div className="absolute top-1 left-1 bg-black/70 text-white text-xs px-1 py-0.5 rounded">
                🎬 GIF
              </div>
            )}
            <button
              onClick={handleRemove}
              disabled={disabled}
              className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full w-6 h-6 flex items-center justify-center hover:bg-red-600 transition-colors disabled:opacity-50 shadow-md z-10"
            >
              ×
            </button>
          </div>
        </div>
      ) : (
        <div
          onClick={() => {
            document.getElementById('image-upload').click();
          }}
          onDrop={handleDrop}
          onDragOver={(e) => e.preventDefault()}
          className="group relative w-full aspect-video border-2 border-dashed border-yellow-500 hover:border-yellow-400 rounded-2xl flex flex-col items-center justify-center cursor-pointer transition-all duration-300 hover:bg-yellow-500/5 hover:shadow-[0_0_20px_rgba(234,179,8,0.15)]"
        >
          <div className="space-y-1 text-center">
            <svg className="w-12 h-12 text-amber-400 mx-auto transition-transform duration-300 group-hover:scale-110" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
            </svg>
            <p className="font-bold uppercase tracking-wide text-sm text-amber-400">
              Upload
            </p>
          </div>

          <input
            type="file"
            accept="image/*"
            onChange={(e) => {



              if (e.target.files[0]) {

                handleFile(e.target.files[0]);
              } else {

              }
            }}
            onClick={(e) => {

            }}
            className="hidden"
            id="image-upload"
            disabled={disabled}
          />

        </div>
      )}
    </div>
  );
});

UploadBox.displayName = 'UploadBox';

export default function LaunchToken() {



  const router = useRouter();
  const searchParams = useSearchParams();

  // Add error boundary state FIRST (before all other hooks)
  const [hasError, setHasError] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  // Use MainContext for proper wallet detection and signing
  const mainContext = useMainContext();
  const { wallet, isConnected, getConnectionStatus } = mainContext;

  // Referral tracking — resolve ?ref=username to wallet address
  const [referrerWallet, setReferrerWallet] = useState(null);

  useEffect(() => {
    // Check URL first, then localStorage (saved globally by GlobalReferrerTracker)
    const refParam = searchParams.get('ref');
    let refCode = refParam;
    if (!refCode) {
      try { refCode = localStorage.getItem('Trustfun_referrer'); } catch { }
    }
    if (!refCode) return;

    // Resolve username or wallet address
    fetch(`/api/creator-royalties/resolve/${encodeURIComponent(refCode)}`)
      .then(res => res.ok ? res.json() : null)
      .then(data => {
        if (data?.success && data.wallet) {
          setReferrerWallet(data.wallet);
        }
      })
      .catch(() => { }); // Silent fail — no referral if resolve fails
  }, [searchParams]);

  // Get SOL price for INR conversion
  const { price: solPriceUSD } = useSolPrice();
  const [usdToInr, setUsdToInr] = useState(null);

  // Fetch live USD to INR exchange rate
  useEffect(() => {
    const fetchExchangeRate = async () => {
      try {
        const response = await fetch('https://api.exchangerate-api.com/v4/latest/USD');
        const data = await response.json();
        setUsdToInr(data.rates.INR);
      } catch (error) {
        console.error('Failed to fetch exchange rate:', error);
        // No fallback - just don't show INR if API fails
      }
    };

    fetchExchangeRate();
    // Refresh every 30 minutes
    const interval = setInterval(fetchExchangeRate, 30 * 60 * 1000);
    return () => clearInterval(interval);
  }, []);

  // Calculate INR value (0.025 SOL)
  const launchFeeINR = useMemo(() => {
    if (!solPriceUSD || !usdToInr) return null;
    const solInUSD = 0.025 * solPriceUSD;
    const solInINR = solInUSD * usdToInr;
    return solInINR.toFixed(0); // Round to nearest rupee
  }, [solPriceUSD, usdToInr]);

  // Get wallet adapter directly for signing
  const walletAdapter = useWallet();

  // Get wallet modal control
  const { setVisible } = useWalletModal();

  // Convert wallet string to PublicKey for Raydium
  const publicKey = wallet ? new PublicKey(wallet) : null;

  // Use wallet adapter's signAllTransactions directly (stable reference)
  const signAllTransactionsWrapper = useCallback(async (transactions) => {
    if (!walletAdapter?.signAllTransactions) {
      throw new Error('Wallet does not support signing multiple transactions');
    }
    return await walletAdapter.signAllTransactions(transactions);
  }, [walletAdapter]);

  // Raydium SDK instance
  const [raydium, setRaydium] = useState(null)
  // Raydium's Helius proxy for mainnet
  const [connection] = useState(() => new Connection('https://mainnet.helius-rpc.com/?api-key=27c7be83-a1d6-4853-aea0-84780643f593', 'confirmed'))

  // Initialize Raydium SDK
  useEffect(() => {
    const initRaydium = async () => {
      if (!isConnected || !publicKey || raydium) return // Prevent multiple initializations

      try {
        const raydiumInstance = await Raydium.load({
          connection,
          owner: publicKey,
          signAllTransactions: signAllTransactionsWrapper,
          cluster: 'mainnet', // Mainnet cluster
        })

        setRaydium(raydiumInstance)
      } catch (error) {
        console.error('Failed to initialize Raydium SDK:', error)
      }
    }

    // Cleanup when wallet disconnects
    if (!isConnected || !publicKey) {
      setRaydium(null);
      return;
    }

    initRaydium()
  }, [isConnected, publicKey]) // Removed connection from dependencies

  // Pre-fetch state
  const [prefetchedConfig, setPrefetchedConfig] = useState(null);

  // Pre-fetch Raydium Launch Config
  useEffect(() => {
    const fetchConfig = async () => {
      if (!raydium || !connection) return;

      try {

        const launchConfigs = await raydium.api.fetchLaunchConfigs();
        const targetMint = NATIVE_MINT.toBase58();
        const config = launchConfigs.find(c => c.key.mintB === targetMint);

        if (!config) {
          console.warn('No launch config found for SOL');
          return;
        }

        const configId = new PublicKey(config.key.pubKey);
        const configData = await connection.getAccountInfo(configId);

        if (!configData) {
          console.warn('Config not found on blockchain');
          return;
        }

        const configInfo = LaunchpadConfig.decode(configData.data);

        setPrefetchedConfig({
          configId,
          configInfo,
          mintBDecimals: config.mintInfoB.decimals
        });

      } catch (error) {
        console.error('Failed to pre-fetch launch config:', error);
      }
    };

    fetchConfig();
  }, [raydium, connection]);

  // Background Vanity Mint Generation
  const [vanityMintKeypair, setVanityMintKeypair] = useState(null);

  useEffect(() => {
    if (vanityMintKeypair) return;

    let isCancelled = false;

    const generateVanity = async () => {

      while (!isCancelled) {
        // Generate in small batches to avoid blocking UI
        for (let i = 0; i < 50; i++) {
          const kp = Keypair.generate();
          const key = kp.publicKey.toBase58();
          if (key.endsWith('FUN') || key.endsWith('fun')) {
            if (!isCancelled) {
              setVanityMintKeypair(kp);
            }
            return;
          }
        }
        // Yield to main thread
        await new Promise(resolve => setTimeout(resolve, 10));
      }
    };

    generateVanity();

    return () => {
      isCancelled = true;
    };
  }, [vanityMintKeypair]);

  // Error boundary effect
  useEffect(() => {
    const handleError = (error) => {

      setHasError(true);
      setErrorMessage(error.message || 'An unexpected error occurred');
    };

    const handleUnhandledRejection = (event) => {

      setHasError(true);
      setErrorMessage(event.reason?.message || 'An unexpected error occurred');
    };

    window.addEventListener('error', handleError);
    window.addEventListener('unhandledrejection', handleUnhandledRejection);

    return () => {
      window.removeEventListener('error', handleError);
      window.removeEventListener('unhandledrejection', handleUnhandledRejection);
    };
  }, []);

  // Trustfun platform configuration - using our custom platform
  const TrustfunPlatformId = 'B9xPLpz61u7dX4q2ELuZWMb6bkodgv37aHcsfRGoLgo' // Mainnet platform

  // Raydium handles loading states internally

  // Local state - MOVED UP before conditional return
  const [formData, setFormData] = useState({
    name: '',
    symbol: '',
    image: '',
    description: '',
    twitterHandle: '',
    telegramHandle: '',
    website: '',
    creatorWallet: '',
    creatorName: '',
    quoteToken: 'SOL' // Add quote token selection
  });

  // Buy amount state for modal
  const [buyAmount, setBuyAmount] = useState('0.0'); // SOL amount for initial buy

  // Store File objects in refs to avoid React state corruption
  const imageFileRef = useRef(null);
  const uploadBoxRef = useRef(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [socialLinksOpen, setSocialLinksOpen] = useState(false);

  // Dropdown states
  const [isQuoteTokenDropdownOpen, setIsQuoteTokenDropdownOpen] = useState(false);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (isQuoteTokenDropdownOpen && !event.target.closest('.quote-token-dropdown')) {
        setIsQuoteTokenDropdownOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isQuoteTokenDropdownOpen]);

  // Validation state - immediate validation like Raydium
  const [validationErrors, setValidationErrors] = useState({});
  const [fieldTouched, setFieldTouched] = useState({});

  const [hasDraft, setHasDraft] = useState(false);
  const [isInitialLoad, setIsInitialLoad] = useState(true);
  const [isSocialLinksExpanded, setIsSocialLinksExpanded] = useState(false);
  const [rawFilePreviewUrl, setRawFilePreviewUrl] = useState(null);
  const [usd1Balance, setUsd1Balance] = useState(0);

  // Fetch USD1 Balance
  useEffect(() => {
    if (!connection || !publicKey) return;

    const fetchUsd1Balance = async () => {
      try {
        const usd1Mint = new PublicKey('USD1ttGY1N17NEEHLmELoaybftRBUSErhqYiQzvEmuB');
        const ata = await getAssociatedTokenAddress(usd1Mint, publicKey);
        const acc = await connection.getTokenAccountBalance(ata);
        setUsd1Balance(acc.value.uiAmount || 0);
      } catch (e) {
        setUsd1Balance(0);
      }
    };

    fetchUsd1Balance();
    const interval = setInterval(fetchUsd1Balance, 5000); // Update every 5s
    return () => clearInterval(interval);
  }, [connection, publicKey]);

  // Use MainContext for proper wallet context
  const connectionType = mainContext.getConnectionType() || null;
  const isAuthenticated = isConnected;
  const user = mainContext.user;

  // If there's an error, show error UI
  if (hasError) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#0f0f0f]">
        <div className="text-center p-8">
          <h1 className="text-2xl font-bold text-red-500 mb-4">Something went wrong</h1>
          <p className="text-gray-400 mb-4">{errorMessage}</p>
          <button
            onClick={() => {
              setHasError(false);
              setErrorMessage('');
              window.location.reload();
            }}
            className="bg-cyan-500 text-black px-6 py-2 rounded-lg hover:bg-cyan-600 transition-colors"
          >
            Reload Page
          </button>
        </div>
      </div>
    );
  }

  // Immediate validation function
  const validateField = (fieldName, value) => {
    const errors = {};

    switch (fieldName) {
      case 'name':
        if (!value || value.trim() === '') {
          errors.name = 'Enter token name';
        } else if (value.length > 32) {
          errors.name = 'Token name must be 32 characters or less';
        }
        break;

      case 'symbol':
        if (!value || value.trim() === '') {
          errors.symbol = 'Enter ticker';
        } else if (value.length > 10) {
          errors.symbol = 'Ticker must be 10 characters or less';
        }
        break;

      case 'description':
        if (value && value.length > 2000) {
          errors.description = 'max 2000 characters';
        }
        break;

      case 'twitterHandle':
        if (value && value.trim() !== '') {
          if (value.indexOf('x.com') === -1 && value.indexOf('twitter.com') === -1) {
            errors.twitterHandle = 'invalid twitter url';
          }
        }
        break;

      case 'telegramHandle':
        if (value && value.trim() !== '') {
          if (value.indexOf('t.me') === -1 && value.indexOf('telegram.org') === -1) {
            errors.telegramHandle = 'invalid telegram url';
          }
        }
        break;

      case 'website':
        // No validation - Raydium accepts any website URL
        break;
    }

    return errors;
  };

  // Update form data with immediate validation like Raydium
  const updateFormData = (field, value) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));

    // Handle initial buy amount reset when quote token changes
    if (field === 'quoteToken') {
      setBuyAmount(value === 'USD1' ? '0' : '0.0');
    }

    // Mark field as touched
    setFieldTouched(prev => ({
      ...prev,
      [field]: true
    }));

    // Immediate validation
    const errors = validateField(field, value);
    setValidationErrors(prev => ({
      ...prev,
      [field]: errors[field] || undefined
    }));
  };

  // Convert base64 data URL back to a File for uploads
  const dataUrlToFile = async (dataUrl, fallbackName = 'token-image.jpg') => {
    try {
      const res = await fetch(dataUrl);
      const blob = await res.blob();
      const mime = blob.type || 'image/jpeg';
      // Infer extension from MIME
      let ext = 'jpg';
      if (mime.includes('png')) ext = 'png';
      else if (mime.includes('webp')) ext = 'webp';
      else if (mime.includes('gif')) ext = 'gif';
      const filename = fallbackName.endsWith(`.${ext}`) ? fallbackName : `token-image.${ext}`;
      return new File([blob], filename, { type: mime });
    } catch (e) {
      console.warn('Failed to convert data URL to File, falling back to base64:', e);
      return null;
    }
  };

  // Use MainContext for proper wallet context

  const walletContextInfo = useMemo(
    () => ({
      wallet: wallet || null,
      connectionType,
      isAuthenticated,
      user
    }),
    [wallet, connectionType, isAuthenticated, user]
  );

  const resolveImageFile = useCallback(async () => {
    if (imageFileRef.current instanceof File) {
      return imageFileRef.current;
    }

    if (formData.image && typeof formData.image === 'string' && formData.image.startsWith('data:image/')) {
      try {
        const fallbackName = `${(formData.symbol || 'token').replace(/[^a-z0-9]/gi, '').slice(0, 24) || 'token-image'}.png`;
        const file = await dataUrlToFile(formData.image, fallbackName);
        if (file) {
          imageFileRef.current = file;
          return file;
        }
      } catch (error) {

      }
    }

    return null;
  }, [formData.image, formData.symbol]);

  const ensureMetadataUri = useCallback(async () => {
    // Raydium SDK expects a metadata URI, so we need to create and upload metadata JSON
    if (
      formData.image &&
      typeof formData.image === 'string' &&
      (formData.image.startsWith('http://') ||
        formData.image.startsWith('https://') ||
        formData.image.startsWith('ipfs://') ||
        formData.image.startsWith('data:')) &&
      formData.name &&
      formData.symbol
    ) {
      // Handle data URL images by uploading to IPFS first
      let imageUrl = formData.image;
      if (formData.image.startsWith('data:')) {
        try {
          // Convert data URL to File and upload to IPFS
          const file = await dataUrlToFile(formData.image, `${formData.symbol || 'token'}-image.png`);
          if (file) {
            const pinataJwt = process.env.NEXT_PUBLIC_PINATA_JWT || process.env.VITE_PINATA_JWT;
            if (pinataJwt) {
              const formDataUpload = new FormData();
              formDataUpload.append('file', file);

              const imageResponse = await fetch('https://api.pinata.cloud/pinning/pinFileToIPFS', {
                method: 'POST',
                headers: {
                  'Authorization': `Bearer ${pinataJwt}`
                },
                body: formDataUpload
              });

              if (imageResponse.ok) {
                const imageResult = await imageResponse.json();
                imageUrl = `https://gateway.pinata.cloud/ipfs/${imageResult.IpfsHash}`;

              }
            }
          }
        } catch (error) {

          // Fall back to original data URL
          imageUrl = formData.image;
        }
      }

      // Create metadata JSON
      const metadata = {
        name: formData.name,
        symbol: formData.symbol,
        description: formData.description || '',
        image: imageUrl,
        external_url: formData.website || '',
        // Include social links at root level for compatibility
        twitter: formData.twitterHandle || '',
        telegram: formData.telegramHandle || '',
        // Include properties/extensions where many explorers look
        properties: {
          files: [
            {
              uri: imageUrl,
              type: "image/png"
            }
          ],
          category: "image"
        },
        extensions: {
          twitter: formData.twitterHandle || '',
          telegram: formData.telegramHandle || '',
          website: formData.website || ''
        },
        attributes: []
      };

      try {
        // Upload metadata to IPFS
        const pinataJwt = process.env.NEXT_PUBLIC_PINATA_JWT || process.env.VITE_PINATA_JWT;
        if (!pinataJwt) {
          console.warn('⚠️ No Pinata JWT found, using image URL as fallback');
          return imageUrl;
        }

        const metadataResponse = await fetch('https://api.pinata.cloud/pinning/pinJSONToIPFS', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${pinataJwt}`
          },
          body: JSON.stringify({
            pinataMetadata: {
              name: `${formData.name} Metadata`,
              keyvalues: {
                platform: 'Trustfun',
                type: 'token-metadata'
              }
            },
            pinataContent: metadata
          })
        });

        if (!metadataResponse.ok) {
          throw new Error(`Failed to upload metadata: ${metadataResponse.status}`);
        }

        const metadataResult = await metadataResponse.json();
        const metadataUri = `https://gateway.pinata.cloud/ipfs/${metadataResult.IpfsHash}`;


        return metadataUri;
      } catch (error) {

        // Fallback: return the image URL directly
        console.warn('⚠️ Using image URL as metadata URI (fallback)');
        return imageUrl;
      }
    }

    throw new Error('Upload an image first');
  }, [formData.image, formData.name, formData.symbol, formData.description, formData.website]);

  const buildTokenPayload = useCallback(
    (metadataUri, overrides = {}) => ({
      name: sanitizeText(formData.name),
      symbol: sanitizeText(formData.symbol),
      description: sanitizeText(formData.description),
      image: metadataUri,
      metadataUri,
      creatorWallet: formData.creatorWallet || wallet,
      creatorName: sanitizeText(formData.creatorName || ''),
      totalSupply: 1_000_000_000,
      supply: 1_000_000_000,
      chain: 'solana',
      decimals: 6,
      twitterHandle: formData.twitterHandle || '', // Don't sanitize URLs
      telegramHandle: formData.telegramHandle || '', // Don't sanitize URLs
      website: formData.website || '', // Don't sanitize URLs
      status: 'draft',
      ...overrides
    }),
    [
      formData.name,
      formData.symbol,
      formData.description,
      formData.creatorWallet,
      formData.creatorName,
      formData.twitterHandle,
      formData.telegramHandle,
      formData.website,
      wallet
    ]
  );

  const handleClearForm = useCallback((showToast = true) => {
    setFormData({
      name: '',
      symbol: '',
      image: '',
      description: '',
      twitterHandle: '',
      telegramHandle: '',
      website: '',
      creatorWallet: wallet || '',
      creatorName: '',
      quoteToken: 'SOL'
    });

    imageFileRef.current = null;
    clearImageFromIndexedDB();

    if (rawFilePreviewUrl) {
      URL.revokeObjectURL(rawFilePreviewUrl);
      setRawFilePreviewUrl(null);
    }

    try { localStorage.removeItem('launchDraft'); } catch { }

    if (showToast) {
      showSuccessToast('Form cleared');
    }
  }, [wallet, rawFilePreviewUrl]);

  const finalizeLaunchSuccess = useCallback(
    (mintAddress, tokenData) => {
      // Toast with "View Token" button is shown in main launch flow

      try {
        handleClearForm(false);
      } catch { }

      setFormData({
        name: '',
        symbol: '',
        image: '',
        description: '',
        twitterHandle: '',
        telegramHandle: '',
        website: '',
        creatorWallet: '',
        creatorName: ''
      });
      // Explicitly clear file references to prevent stale images
      imageFileRef.current = null;
      setRawFilePreviewUrl(null);

      setHasDraft(false);
      setBuyAmount('0');
      setVanityMintKeypair(null); // Reset vanity keypair for next launch

      // Token added to Raydium launchpad - no need for real-time store

      // Navigation removed - user clicks "View Token" button in toast instead
    },
    [router, setFormData]
  );

  // Raydium handles wallet signing internally

  // Auto-populate wallet information when wallet connects
  useEffect(() => {
    if (wallet) {
      const walletAddress = wallet;

      setFormData(prev => ({
        ...prev,
        creatorWallet: walletAddress,
        creatorName: walletAddress.slice(0, 4) + '...' + walletAddress.slice(-4)
      }));
    } else {

      setFormData(prev => ({
        ...prev,
        creatorWallet: '',
        creatorName: ''
      }));
    }
  }, [wallet]);

  // Load saved form data on mount
  useEffect(() => {



    const loadSavedFormData = async () => {

      try {
        const saved = localStorage.getItem('launchDraft');


        if (saved) {
          const parsed = JSON.parse(saved);



          // Restore form details and attempt to restore image from IndexedDB
          const restoredData = {
            name: parsed.name || '',
            symbol: parsed.symbol || '',
            description: parsed.description || '',
            twitterHandle: parsed.twitterHandle || '',
            telegramHandle: parsed.telegramHandle || '',
            website: parsed.website || '',
            creatorWallet: parsed.creatorWallet || '',
            creatorName: parsed.creatorName || '',
            // Start with empty image, will be populated from IndexedDB
            image: '',
            imageFile: null,
            quoteToken: parsed.quoteToken || 'SOL' // Load saved quote token or default to SOL
          };

          // Try to restore image from IndexedDB
          try {
            const savedImage = await getImageFromIndexedDB();
            if (savedImage && savedImage instanceof File) {


              // Convert File back to data URL for display
              const reader = new FileReader();
              reader.onload = (e) => {
                const dataUrl = e.target.result;

                updateFormData('image', dataUrl);
                imageFileRef.current = savedImage;

                // Create blob URL for raw file preview
                const blobUrl = URL.createObjectURL(savedImage);
                setRawFilePreviewUrl(blobUrl);
              };
              reader.readAsDataURL(savedImage);
            }
          } catch (error) {
            console.warn('⚠️ Failed to restore image from IndexedDB:', error);
          }

          setFormData(restoredData);
          setHasDraft(true);

        } else {

        }
      } catch (error) {

        // Clear corrupted data if there's an error
        clearCorruptedData();
      }
    };

    loadSavedFormData().then(() => {
      setIsInitialLoad(false);
    }).catch((error) => {

      setIsInitialLoad(false);
    });
  }, []);

  // Save form data to localStorage whenever it changes
  useEffect(() => {
    // Only save after initial load is complete and we have form data changes
    if (!isInitialLoad && hasDraft !== undefined) {




      // Save form details to localStorage, exclude image data (must be re-selected)
      const dataToSave = {
        name: formData.name,
        symbol: formData.symbol,
        description: formData.description,
        twitterHandle: formData.twitterHandle,
        telegramHandle: formData.telegramHandle,
        website: formData.website,
        creatorWallet: formData.creatorWallet,
        creatorName: formData.creatorName,
        quoteToken: formData.quoteToken, // Save quote token preference
        // Never save image data to localStorage (prevents base64 issues)
        image: ''
      };



      try {
        localStorage.setItem('launchDraft', JSON.stringify(dataToSave));

      } catch (error) {

        // No retry needed since we don't save image data
      }
    }
  }, [formData, isInitialLoad, hasDraft]);

  // User data fetching - simplified for Raydium integration
  useEffect(() => {
    // User data fetching removed - not needed for Raydium token creation
    // Wallet connection is handled by MainContext
  }, [wallet]);

  // Creator wallet/name setting is handled by the wallet connection useEffect above

  // UNIQUE_HANDLE_LAUNCH_CLICK_FUNCTION_START
  // Handle launch - show buy modal for user to choose amount
  const handleLaunchClick = (e) => {
    e.preventDefault();



    if (!isConnected) {
      showErrorToast('Please connect your wallet to launch a token.');
      return;
    }

    if (!hasRequiredFields) {


      // Show specific error messages like Raydium
      if (!formData.name?.trim()) {
        showErrorToast('Enter token name');
      } else if (!formData.symbol?.trim()) {
        showErrorToast('Enter ticker');
      } else if (!formData.image?.trim()) {
        showErrorToast('Upload an image');
      }

      return;
    }

    // Show buy modal for user to enter amount
    setShowBuyModal(true);
  };


  // Handle buy modal confirm - SDK handles everything now
  const handleBuyModalConfirm = async (amount) => {
    setShowBuyModal(false);

    // Call handleDeployAndBuy with the amount to create token via Raydium
    await handleDeployAndBuy(amount);
  };

  const handleDeployAndBuy = async (amount) => {
    setIsSubmitting(true);
    const buyAmountNumber = parseFloat(amount);



    if (!raydium) {
      setIsSubmitting(false);
      showErrorToast('Raydium SDK not initialized. Please wait for wallet connection.');
      return;
    }

    if (!isConnected) {
      setIsSubmitting(false);
      showErrorToast('Wallet not connected. Please connect your wallet first.');
      return;
    }

    const validation = validateTokenForm(formData);
    if (!validation.isValid) {
      const firstError = Object.values(validation.errors)[0];
      setIsSubmitting(false);
      showErrorToast(firstError);
      return;
    }

    // Ensure metadata is uploaded
    const metadataUri = await ensureMetadataUri();

    if (buyAmountNumber > 0) {
      // BUY MODE: Create token AND buy initial amount
      try {
        // Guard: Check if Raydium SDK is properly initialized with owner
        if (!raydium) {
          throw new Error('Raydium SDK not properly initialized. Please refresh and try again.');
        }
        if (!raydium.ownerPubKey) {
          throw new Error('Wallet not connected to Raydium SDK. Please reconnect your wallet.');
        }

        // Use pre-generated vanity mint if available
        let mintKeypair = vanityMintKeypair;

        if (mintKeypair) {
        } else {
          mintKeypair = Keypair.generate();
        }

        const programId = LAUNCHPAD_PROGRAM; // Mainnet launchpad program
        // Select quote token based on user choice
        const isUSD1 = formData.quoteToken === 'USD1';
        const quoteTokenMint = isUSD1
          ? new PublicKey('USD1ttGY1N17NEEHLmELoaybftRBUSErhqYiQzvEmuB') // USD1 mint (correct address)
          : NATIVE_MINT; // SOL mint

        // Auto-Swap Logic for USD1 Launch
        if (isUSD1) {
          try {
            const userAta = await getAssociatedTokenAddress(quoteTokenMint, publicKey);
            let balance = 0;
            try {
              const acc = await getAccount(connection, userAta);
              balance = Number(acc.amount) / 1000000;
            } catch (e) { }

            if (balance < buyAmountNumber) {
              const deficit = buyAmountNumber - balance + 1; // +1 buffer
              showWarningToast(`Insufficient USD1. Auto-swapping SOL for ~${deficit.toFixed(2)} USD1...`);

              const { getSwapBuilder, getSolNeededForUsd1 } = await import('../../src/services/raydiumSwapBuilder.js');
              const solNeeded = await getSolNeededForUsd1({ raydium, usd1Amount: deficit });
              const swapAmountBN = new BN(new Decimal(solNeeded).mul(10 ** 9).toFixed(0));

              const swapBuilder = await getSwapBuilder({
                raydium,
                inputMint: NATIVE_MINT,
                outputMint: quoteTokenMint,
                amount: swapAmountBN,
                slippage: 0.01
              });

              const { txId: swapTxId } = await swapBuilder.execute({ sendAndConfirm: true });
              showSuccessToast('Auto-Swap Successful!');
              await new Promise(r => setTimeout(r, 3000));
            }
          } catch (swapError) {
            console.error('Auto-swap failed:', swapError);
            throw new Error(`Auto-swap failed: ${swapError.message}`);
          }
        }

        // Use pre-fetched config if available, otherwise fetch it (fallback)
        let configId, configInfo, mintBDecimals;

        if (prefetchedConfig && !isUSD1) {
          configId = prefetchedConfig.configId;
          configInfo = prefetchedConfig.configInfo;
          mintBDecimals = prefetchedConfig.mintBDecimals;
        } else {
          // Fetch available configs from Raydium API
          const launchConfigs = await raydium.api.fetchLaunchConfigs();

          // Find the config for our quote token (SOL or USD1)
          const targetMint = quoteTokenMint.toBase58();
          const config = launchConfigs.find(c => c.key.mintB === targetMint);

          if (!config) {
            console.error('Available configs:', launchConfigs.map(c => ({ name: c.key.name, mintB: c.key.mintB })));
            throw new Error(`No launch config found for ${isUSD1 ? 'USD1' : 'SOL'}. Please try again or contact support.`);
          }

          configId = new PublicKey(config.key.pubKey);

          // Fetch config info from blockchain
          const configData = await connection.getAccountInfo(configId);
          if (!configData) {
            throw new Error('Config not found on blockchain');
          }
          configInfo = LaunchpadConfig.decode(configData.data);

          // Get token info for quote token (from config or SDK)
          const mintBInfo = isUSD1 ? await raydium.token.getTokenInfo(quoteTokenMint) : config.mintInfoB;
          mintBDecimals = mintBInfo.decimals;
        }

        const { execute, extInfo, transactions } = await raydium.launchpad.createLaunchpad({
          programId,
          mintA: mintKeypair.publicKey,
          decimals: 6,
          name: formData.name,
          symbol: formData.symbol,
          uri: metadataUri,
          buyAmount: new BN(new Decimal(amount).mul(10 ** mintBDecimals).toString()),
          migrateType: 'cpmm',
          configId,
          configInfo, // Pass the fetched config info
          mintBDecimals: mintBDecimals,
          createOnly: false,
          extraSigners: [mintKeypair],
          txVersion: TxVersion.V0,
          slippage: new BN(500), // 5% slippage for initial buy
          platformId: new PublicKey(TrustfunPlatformId), // Use Trustfun platform
          // CRITICAL: Add compute budget to prevent Phantom warnings
          computeBudgetConfig: {
            units: 600000,        // Standard 600k
            microLamports: 666666, // BonkFun uses 666,666 (~0.000667 SOL)
          },
        });


        // Direct SDK execution (custom platform doesn't use Raydium's mint authority)
        let txId;
        try {
          const result = await execute({ sequentially: true });
          console.log('Execute result:', result);

          // Extract txId from various possible result formats
          if (result && typeof result === 'string' && result.length > 32) {
            // Result is directly a txId string
            txId = result;
          } else if (result?.txId && typeof result.txId === 'string') {
            // Result has a txId property
            txId = result.txId;
          } else if (result?.txIds && Array.isArray(result.txIds) && result.txIds[0]) {
            // Result has txIds array
            txId = result.txIds[0];
          } else if (Array.isArray(result) && result[0] && typeof result[0] === 'string') {
            // Result is an array of txIds
            txId = result[0];
          } else if (result?.signedTxs && result.signedTxs.length > 0) {
            // Fallback: If we have signedTxs, send manually
            console.log('No txId found, sending transaction manually...');
            const signedTx = result.signedTxs[0];
            const rawTx = signedTx.serialize();
            txId = await connection.sendRawTransaction(rawTx, {
              skipPreflight: false,
              maxRetries: 5,
              preflightCommitment: 'confirmed'
            });
          }

          // Validate txId is a proper string signature
          if (!txId || typeof txId !== 'string' || txId.length < 32) {
            console.error('Execute result did not contain valid txId:', result);
            throw new Error('Failed to get transaction signature from wallet');
          }
        } catch (walletError) {
          // Handle user rejection
          if (walletError.name === 'WalletSignTransactionError' ||
            walletError.message?.includes('User rejected') ||
            walletError.message?.includes('User cancelled')) {
            showErrorToast('Transaction Cancelled - You declined signing in your wallet');
            setIsSubmitting(false);
            return; // Exit gracefully
          }
          throw walletError; // Re-throw other errors
        }


        showSuccessToast('Transaction sent! Waiting for confirmation...');

        // Wait for confirmation to ensure token exists before redirecting
        const latestBlockhash = await connection.getLatestBlockhash();
        await connection.confirmTransaction({
          blockhash: latestBlockhash.blockhash,
          lastValidBlockHeight: latestBlockhash.lastValidBlockHeight,
          signature: txId,
        }, 'confirmed');

        // Extract token address
        const tokenAddress = extInfo.address?.toBase58
          ? extInfo.address.toBase58()
          : (typeof extInfo.address === 'string' ? extInfo.address : mintKeypair.publicKey.toBase58());

        finalizeLaunchSuccess(tokenAddress, {
          address: tokenAddress,
          name: formData.name,
          symbol: formData.symbol,
          image: formData.image,
          status: 'launched'
        });

        // Register referral if ref param was present
        if (referrerWallet && referrerWallet !== wallet) {
          fetch('/api/creator-royalties/register', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              signature: txId,
              creatorWallet: wallet,
              tokenMint: tokenAddress,
              tokenSymbol: formData.symbol,
              referrerWallet
            })
          }).catch(() => { }); // Silent — don't block success flow
        }

        // Show success toast with clickable link instead of auto-routing
        toast.success(
          (t) => (
            <div className="flex items-center gap-3 flex-wrap">
              <span>Token Launched Successfully!</span>
              <button
                onClick={() => {
                  toast.dismiss(t.id);
                  router.push(`/trade/${tokenAddress}?created=true`);
                }}
                className="px-3 py-1.5 rounded-lg bg-yellow-500 hover:bg-yellow-400 text-black text-xs font-bold transition-colors whitespace-nowrap"
              >
                View Token
              </button>
            </div>
          ),
          {
            ...toastStyles.success,
            duration: 8000,
          }
        );
      } catch (error) {
        // Handle user rejection gracefully
        if (error.message?.includes('User rejected') ||
          error.message?.includes('User denied') ||
          error.message?.includes('User cancelled') ||
          error.message?.includes('User declined') ||
          error.code === 4001) {
          showWarningToast('Transaction Cancelled - You declined the transaction in your wallet');
          setIsSubmitting(false);
          return; // Don't throw, just return
        }

        // Handle Address Lookup Table errors
        if (error.message?.includes('Solana error') ||
          error.message?.includes('expectedAddresses') ||
          error.message?.includes('unexpectedAddresses')) {
          showErrorToast('Transaction format error. Please refresh the page and try again.');
          setIsSubmitting(false);
          return;
        }

        // Handle insufficient lamports error
        if (error.message?.includes('insufficient lamports') || error.message?.includes('Transfer: insufficient')) {
          showErrorToast('Insufficient SOL for transaction fees. Please add more SOL to your wallet.');
          setIsSubmitting(false);
          return;
        }

        // Handle simulation failed errors
        if (error.message?.includes('Simulation failed') || error.message?.includes('Transaction simulation failed')) {
          const errorMsg = error.message.split('Message: ')[1]?.split('Logs:')[0]?.trim() || 'Transaction simulation failed';
          showErrorToast(errorMsg);
          setIsSubmitting(false);
          return;
        }

        // Generic error handling
        console.error('Token launch error:', error);
        showErrorToast(error.message || 'Failed to launch token. Please try again.');
        setIsSubmitting(false);
      }
    } else {
      // CREATE-ONLY MODE: Create token without buying initial amount
      try {
        // Guard: Check if Raydium SDK is properly initialized
        if (!raydium) {
          throw new Error('Raydium SDK not properly initialized. Please refresh and try again.');
        }

        // Use pre-generated vanity mint if available
        let mintKeypair = vanityMintKeypair;

        if (mintKeypair) {
        } else {
          mintKeypair = Keypair.generate();
        }

        const programId = LAUNCHPAD_PROGRAM; // Mainnet launchpad program
        // Select quote token based on user choice
        const isUSD1 = formData.quoteToken === 'USD1';
        const quoteTokenMint = isUSD1
          ? new PublicKey('USD1ttGY1N17NEEHLmELoaybftRBUSErhqYiQzvEmuB') // USD1 mint (correct address)
          : NATIVE_MINT; // SOL mint

        // Use pre-fetched config if available, otherwise fetch it (fallback)
        let configId, configInfo, mintBDecimals;

        if (prefetchedConfig && !isUSD1) {
          configId = prefetchedConfig.configId;
          configInfo = prefetchedConfig.configInfo;
          mintBDecimals = prefetchedConfig.mintBDecimals;
        } else {
          // Fetch available configs from Raydium API
          const launchConfigs = await raydium.api.fetchLaunchConfigs();

          // Find the config for our quote token (SOL or USD1)
          const targetMint = quoteTokenMint.toBase58();
          const config = launchConfigs.find(c => c.key.mintB === targetMint);

          if (!config) {
            console.error('Available configs:', launchConfigs.map(c => ({ name: c.key.name, mintB: c.key.mintB })));
            throw new Error(`No launch config found for ${isUSD1 ? 'USD1' : 'SOL'}. Please try again or contact support.`);
          }

          configId = new PublicKey(config.key.pubKey);

          // Fetch config info from blockchain
          const configData = await connection.getAccountInfo(configId);
          if (!configData) {
            throw new Error('Config not found on blockchain');
          }
          configInfo = LaunchpadConfig.decode(configData.data);

          // Get token info for quote token (from config or SDK)
          const mintBInfo = isUSD1 ? await raydium.token.getTokenInfo(quoteTokenMint) : config.mintInfoB;
          mintBDecimals = mintBInfo.decimals;
        }

        const { execute, extInfo, transactions } = await raydium.launchpad.createLaunchpad({
          programId,
          mintA: mintKeypair.publicKey,
          decimals: 6,
          name: formData.name,
          symbol: formData.symbol,
          uri: metadataUri,
          buyAmount: new BN(0),
          migrateType: 'cpmm',
          configId,
          configInfo, // Pass the fetched config info
          mintBDecimals: mintBDecimals,
          createOnly: true,
          extraSigners: [mintKeypair],
          txVersion: TxVersion.V0,
          slippage: new BN(100),
          platformId: new PublicKey(TrustfunPlatformId), // Use Trustfun platform

          // CRITICAL: Add compute budget to prevent Phantom warnings
          // This matches BonkFun's exact production values
          computeBudgetConfig: {
            units: 600000,        // Increased to 600k to prevent CU limit errors
            microLamports: 666666, // BonkFun uses 666,666 (~0.000667 SOL)
          },
        });


        // Direct SDK execution (custom platform doesn't use Raydium's mint authority)
        let txId;
        try {
          const result = await execute({ sequentially: true });
          console.log('Execute result:', result);

          // Extract txId from various possible result formats
          if (result && typeof result === 'string' && result.length > 32) {
            // Result is directly a txId string
            txId = result;
          } else if (result?.txId && typeof result.txId === 'string') {
            // Result has a txId property
            txId = result.txId;
          } else if (result?.txIds && Array.isArray(result.txIds) && result.txIds[0]) {
            // Result has txIds array
            txId = result.txIds[0];
          } else if (Array.isArray(result) && result[0] && typeof result[0] === 'string') {
            // Result is an array of txIds
            txId = result[0];
          } else if (result?.signedTxs && result.signedTxs.length > 0) {
            // Fallback: If we have signedTxs, send manually
            console.log('No txId found, sending transaction manually...');
            const signedTx = result.signedTxs[0];
            const rawTx = signedTx.serialize();
            txId = await connection.sendRawTransaction(rawTx, {
              skipPreflight: false,
              maxRetries: 5,
              preflightCommitment: 'confirmed'
            });
          }

          // Validate txId is a proper string signature
          if (!txId || typeof txId !== 'string' || txId.length < 32) {
            console.error('Execute result did not contain valid txId:', result);
            throw new Error('Failed to get transaction signature from wallet');
          }
        } catch (walletError) {
          // Handle user rejection
          if (walletError.name === 'WalletSignTransactionError' ||
            walletError.message?.includes('User rejected') ||
            walletError.message?.includes('User cancelled')) {
            showErrorToast('Transaction Cancelled - You declined signing in your wallet');
            setIsSubmitting(false);
            return; // Exit gracefully
          }
          throw walletError; // Re-throw other errors
        }


        showSuccessToast('Transaction sent! Waiting for confirmation...');

        // Wait for confirmation to ensure token exists before redirecting
        const latestBlockhash = await connection.getLatestBlockhash();
        await connection.confirmTransaction({
          blockhash: latestBlockhash.blockhash,
          lastValidBlockHeight: latestBlockhash.lastValidBlockHeight,
          signature: txId,
        }, 'confirmed');

        // Extract token address
        const tokenAddress = extInfo.address?.toBase58
          ? extInfo.address.toBase58()
          : (typeof extInfo.address === 'string' ? extInfo.address : mintKeypair.publicKey.toBase58());

        finalizeLaunchSuccess(tokenAddress, {
          address: tokenAddress,
          name: formData.name,
          symbol: formData.symbol,
          image: formData.image,
          status: 'created'
        });

        // Register referral if ref param was present
        if (referrerWallet && referrerWallet !== wallet) {
          fetch('/api/creator-royalties/register', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              signature: txId,
              creatorWallet: wallet,
              tokenMint: tokenAddress,
              tokenSymbol: formData.symbol,
              referrerWallet
            })
          }).catch(() => { }); // Silent — don't block success flow
        }

        // Show success toast with clickable link instead of auto-routing
        toast.success(
          (t) => (
            <div className="flex items-center gap-3 flex-wrap">
              <span>Token Created Successfully!</span>
              <button
                onClick={() => {
                  toast.dismiss(t.id);
                  router.push(`/trade/${tokenAddress}?created=true`);
                }}
                className="px-3 py-1.5 rounded-lg bg-yellow-500 hover:bg-yellow-400 text-black text-xs font-bold transition-colors whitespace-nowrap"
              >
                View Token
              </button>
            </div>
          ),
          {
            ...toastStyles.success,
            duration: 8000,
          }
        );
      } catch (error) {
        // Handle user rejection gracefully
        if (error.message?.includes('User rejected') ||
          error.message?.includes('User denied') ||
          error.message?.includes('User cancelled') ||
          error.message?.includes('User declined') ||
          error.code === 4001) {
          showWarningToast('Transaction Cancelled - You declined the transaction in your wallet');
          setIsSubmitting(false);
          return; // Don't throw, just return
        }

        // Handle Address Lookup Table errors
        if (error.message?.includes('Solana error') ||
          error.message?.includes('expectedAddresses') ||
          error.message?.includes('unexpectedAddresses')) {
          showErrorToast('Transaction format error. Please refresh the page and try again.');
          setIsSubmitting(false);
          return;
        }

        // Handle insufficient lamports error
        if (error.message?.includes('insufficient lamports') || error.message?.includes('Transfer: insufficient')) {
          showErrorToast('Insufficient SOL for transaction fees. Please add more SOL to your wallet.');
          setIsSubmitting(false);
          return;
        }

        // Handle simulation failed errors
        if (error.message?.includes('Simulation failed') || error.message?.includes('Transaction simulation failed')) {
          const errorMsg = error.message.split('Message: ')[1]?.split('Logs:')[0]?.trim() || 'Transaction simulation failed';
          showErrorToast(errorMsg);
          setIsSubmitting(false);
          return;
        }

        // Generic error handling
        console.error('Token launch error:', error);
        showErrorToast(error.message || 'Failed to launch token. Please try again.');
        setIsSubmitting(false);
      }
    }
  };

  // Raydium doesn't support drafts - direct creation only

  // Raydium doesn't need draft clearing

  // Raydium doesn't need corrupted data clearing

  // Cleanup blob URL when component unmounts or file changes
  useEffect(() => {
    return () => {
      if (rawFilePreviewUrl) {
        URL.revokeObjectURL(rawFilePreviewUrl);

      }
    };
  }, [rawFilePreviewUrl]);

  // Validation checks
  const hasRequiredFields = formData.name && formData.symbol && formData.image;
  const hasImage = formData.image.trim();
  const hasDescription = formData.description.trim();


  // Raydium handles loading states internally

  return (
    <>
      <div className="min-h-screen relative bg-[#0f0f0f]">
        <LaunchTokenBackground />
        <div className="container mx-auto px-4 py-8 relative z-10 bg-transparent">
          {/* Opening Animation */}
          <motion.header
            initial={{ opacity: 0, y: 50, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{
              duration: 0.8,
              ease: [0.25, 0.46, 0.45, 0.94],
              delay: 0.2
            }}
            className="mb-8 flex items-center justify-center gap-4 md:gap-8"
          >
            <motion.div
              initial={{ opacity: 0, width: 0 }}
              animate={{ opacity: 1, width: "auto" }}
              transition={{ duration: 0.8, delay: 0.6 }}
              className="h-[1px] w-12 md:w-32 bg-gradient-to-r from-transparent via-amber-500/40 to-amber-500/80"
            />

            <motion.h1
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.4 }}
              className="text-3xl md:text-5xl font-bold text-[#ffeebb] drop-shadow-[0_0_15px_rgba(251,191,36,0.25)] font-sans tracking-tight whitespace-nowrap"
            >
              Launch Your Token
            </motion.h1>

            <motion.div
              initial={{ opacity: 0, width: 0 }}
              animate={{ opacity: 1, width: "auto" }}
              transition={{ duration: 0.8, delay: 0.6 }}
              className="h-[1px] w-12 md:w-32 bg-gradient-to-l from-transparent via-amber-500/40 to-amber-500/80"
            />
          </motion.header>



          <motion.form
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.8 }}
            className="max-w-2xl mx-auto"
          >
            <FormSection onClear={(e) => {
              e.preventDefault();
              handleClearForm(true);
            }}>
              <div className="flex flex-col md:flex-row gap-8">
                {/* Left Side: Image Upload */}
                <div className="w-full md:w-auto flex-shrink-0 flex justify-center md:justify-start">
                  <div className="w-40">
                    <label className="block text-xs font-bold text-gray-400 mb-2 uppercase tracking-wider text-center md:text-left">Image *</label>
                    <UploadBox
                      ref={uploadBoxRef}
                      onFileSelect={(dataUrl, file) => {
                        updateFormData('image', dataUrl);
                        imageFileRef.current = file;
                        storeImageInIndexedDB(file);
                        if (file) {
                          if (rawFilePreviewUrl) URL.revokeObjectURL(rawFilePreviewUrl);
                          const blobUrl = URL.createObjectURL(file);
                          setRawFilePreviewUrl(blobUrl);
                        }
                      }}
                      currentUrl={formData.image}
                      onUrlChange={(url) => {
                        updateFormData('image', url);
                        if (!url) {
                          // Explicitly clear storage and refs when image is removed
                          imageFileRef.current = null;
                          clearImageFromIndexedDB();
                          if (rawFilePreviewUrl) {
                            URL.revokeObjectURL(rawFilePreviewUrl);
                            setRawFilePreviewUrl(null);
                          }
                        }
                      }}
                      disabled={isSubmitting}
                      isConnected={isConnected}
                      onConnect={() => {
                        showErrorToast("Please connect your wallet first");
                        setVisible(true);
                      }}
                    />
                    <div className="text-center mt-3 space-y-1">
                      <p className="text-[10px] text-gray-500 font-medium">PNG • JPEG • WEBP • GIF</p>
                      <p className="text-[10px] text-gray-500 font-medium">Max 5MB</p>
                    </div>
                  </div>
                </div>

                {/* Right Side: Inputs */}
                <div className="flex-grow space-y-5">
                  <div className="space-y-5">
                    <div>
                      <label className="block text-xs font-bold text-gray-400 mb-1.5 uppercase tracking-wider">Token Name *</label>
                      <input
                        type="text"
                        value={formData.name}
                        onChange={(e) => updateFormData('name', e.target.value)}
                        onBlur={() => setFieldTouched(prev => ({ ...prev, name: true }))}
                        className={`w-full bg-black/40 border rounded-xl px-4 py-3 text-white placeholder-gray-600 focus:outline-none focus:ring-2 transition-all duration-300 focus:shadow-[0_0_20px_rgba(251,191,36,0.15)] ${fieldTouched.name && validationErrors.name
                          ? 'border-red-500/50 focus:border-red-400 focus:ring-red-400/20'
                          : 'border-white/10 focus:border-amber-400/80 focus:ring-amber-400/20 hover:border-amber-400/30'
                          }`}
                        placeholder="e.g. Bitcoin"
                        maxLength={32}
                        disabled={isSubmitting}
                      />
                      {fieldTouched.name && validationErrors.name && (
                        <p className="text-red-400 text-xs mt-1 font-medium">{validationErrors.name}</p>
                      )}
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-gray-400 mb-1.5 uppercase tracking-wider">Ticker *</label>
                      <input
                        type="text"
                        value={formData.symbol}
                        onChange={(e) => updateFormData('symbol', e.target.value)}
                        onBlur={() => setFieldTouched(prev => ({ ...prev, symbol: true }))}
                        className={`w-full bg-black/40 border rounded-xl px-4 py-3 text-white placeholder-gray-600 focus:outline-none focus:ring-2 transition-all duration-300 focus:shadow-[0_0_20px_rgba(251,191,36,0.15)] ${fieldTouched.symbol && validationErrors.symbol
                          ? 'border-red-500/50 focus:border-red-400 focus:ring-red-400/20'
                          : 'border-white/10 focus:border-amber-400/80 focus:ring-amber-400/20 hover:border-amber-400/30'
                          }`}
                        placeholder="e.g. BTC"
                        maxLength={10}
                        disabled={isSubmitting}
                      />
                      {fieldTouched.symbol && validationErrors.symbol && (
                        <p className="text-red-400 text-xs mt-1 font-medium">{validationErrors.symbol}</p>
                      )}
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-gray-400 mb-1.5 uppercase tracking-wider">Quote Token</label>
                      <div className="bg-black/40 border border-white/10 rounded-xl p-1.5 flex gap-2">
                        {/* SOL Option */}
                        <button
                          type="button"
                          onClick={() => !isSubmitting && updateFormData('quoteToken', 'SOL')}
                          disabled={isSubmitting}
                          className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-lg transition-all duration-300 relative overflow-hidden group border border-transparent ${formData.quoteToken === 'SOL'
                            ? 'bg-gradient-to-r from-[#9945FF] to-[#14F195] text-black font-extrabold shadow-[0_0_20px_rgba(153,69,255,0.4)] scale-[1.02]'
                            : 'text-gray-400 hover:text-white hover:bg-white/5 hover:border-white/10'
                            }`}
                        >
                          <img src="/solana-sol-logo.svg" className={`w-5 h-5 object-contain ${formData.quoteToken !== 'SOL' ? 'grayscale opacity-60 group-hover:grayscale-0 group-hover:opacity-100 transition-all' : 'brightness-0'}`} alt="SOL" />
                          <span className="tracking-wide">SOL</span>
                        </button>

                        {/* USD1 Option */}
                        <button
                          type="button"
                          onClick={() => !isSubmitting && updateFormData('quoteToken', 'USD1')}
                          disabled={isSubmitting}
                          className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-lg transition-all duration-300 relative overflow-hidden group border border-transparent ${formData.quoteToken === 'USD1'
                            ? 'bg-gradient-to-r from-yellow-300 to-yellow-500 text-black font-extrabold shadow-[0_0_20px_rgba(234,179,8,0.4)] scale-[1.02]'
                            : 'text-gray-400 hover:text-white hover:bg-white/5 hover:border-white/10'
                            }`}
                        >
                          <img src="/USD1ttGY1N17NEEHLmELoaybftRBUSErhqYiQzvEmuB.webp" className={`w-5 h-5 object-contain ${formData.quoteToken !== 'USD1' ? 'grayscale opacity-60 group-hover:grayscale-0 group-hover:opacity-100 transition-all' : ''}`} alt="USD1" />
                          <span className="tracking-wide">USD1</span>
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Description - Full Width */}
              <div className="mt-6">
                <label className="block text-xs font-bold text-gray-400 mb-1.5 uppercase tracking-wider">Description (optional)</label>
                <textarea
                  value={formData.description}
                  onChange={(e) => updateFormData('description', e.target.value)}
                  onBlur={() => setFieldTouched(prev => ({ ...prev, description: true }))}
                  className={`w-full bg-black/50 border rounded-xl px-4 py-3 text-white placeholder-gray-600 focus:outline-none focus:ring-2 transition-colors duration-300 resize-y focus:shadow-[0_0_15px_rgba(251,191,36,0.1)] ${fieldTouched.description && validationErrors.description
                    ? 'border-red-500/50 focus:border-red-400 focus:ring-red-400/20'
                    : 'border-white/10 focus:border-amber-400/80 focus:ring-amber-400/20 hover:border-amber-400/30'
                    }`}
                  placeholder="Tell the world about your token..."
                  rows={4}
                  maxLength={2000}
                  disabled={isSubmitting}
                />
              </div>

              {/* Initial Buy Input & Socials */}


              {/* Social Links & Initial Buy Wrapper */}
              <div className="mt-8 space-y-8">

                {/* Social Links */}
                <div className="space-y-4">
                  <button
                    type="button"
                    onClick={() => setSocialLinksOpen(!socialLinksOpen)}
                    className="w-full flex items-center justify-between text-sm font-bold text-gray-400 uppercase tracking-wider hover:text-gray-300 transition-colors"
                  >
                    <span>Social Links (optional)</span>
                    <ChevronDown
                      className={`w-5 h-5 transition-transform duration-300 ${socialLinksOpen ? 'rotate-180' : ''}`}
                    />
                  </button>

                  {socialLinksOpen && (
                    <div className="space-y-4 animate-fadeIn">
                      <div>
                        <label className="block text-xs font-bold text-gray-500 mb-1">Twitter / X</label>
                        <input
                          type="url"
                          value={formData.twitterHandle}
                          onChange={(e) => updateFormData('twitterHandle', e.target.value)}
                          className="w-full bg-black/50 border border-white/10 rounded-xl px-4 py-3 text-white placeholder-gray-600 focus:outline-none focus:ring-2 focus:ring-amber-400/20 focus:border-amber-400/80 hover:border-amber-400/30 transition-all font-medium focus:shadow-[0_0_15px_rgba(251,191,36,0.1)]"
                          placeholder="https://twitter.com/username"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-gray-500 mb-1">Telegram</label>
                        <input
                          type="url"
                          value={formData.telegramHandle}
                          onChange={(e) => updateFormData('telegramHandle', e.target.value)}
                          className="w-full bg-black/50 border border-white/10 rounded-xl px-4 py-3 text-white placeholder-gray-600 focus:outline-none focus:ring-2 focus:ring-amber-400/20 focus:border-amber-400/80 hover:border-amber-400/30 transition-all font-medium focus:shadow-[0_0_15px_rgba(251,191,36,0.1)]"
                          placeholder="https://t.me/username"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-gray-500 mb-1">Website</label>
                        <input
                          type="url"
                          value={formData.website}
                          onChange={(e) => updateFormData('website', e.target.value)}
                          className="w-full bg-black/50 border border-white/10 rounded-xl px-4 py-3 text-white placeholder-gray-600 focus:outline-none focus:ring-2 focus:ring-amber-400/20 focus:border-amber-400/80 hover:border-amber-400/30 transition-all font-medium focus:shadow-[0_0_15px_rgba(251,191,36,0.1)]"
                          placeholder="https://yourwebsite.com"
                        />
                      </div>
                    </div>
                  )}
                </div>

                {/* Initial Buy Amount */}
                <div>
                  <label className="block text-sm font-bold text-gray-400 mb-2 uppercase tracking-wider">Initial Buy Amount (optional)</label>
                  <div className="relative">
                    <input
                      type="text"
                      inputMode="decimal"
                      value={buyAmount}
                      onChange={(e) => {
                        const val = e.target.value;
                        // Allow empty or valid decimal number regex
                        if (val === '' || /^\d*\.?\d*$/.test(val)) {
                          const num = parseFloat(val);
                          // Valid if empty, just a dot (intermediate), or a valid number <= 85
                          if (val === '' || val === '.' || (!isNaN(num) && num >= 0 && num <= (formData.quoteToken === 'USD1' ? 12500 : 85))) {
                            setBuyAmount(val);
                          }
                        }
                      }}
                      className="w-full bg-black/50 border border-white/10 rounded-xl pl-4 pr-16 py-3 text-white placeholder-gray-600 focus:outline-none focus:ring-2 focus:ring-amber-400/20 focus:border-amber-400/80 hover:border-amber-400/30 transition-all font-mono text-lg focus:shadow-[0_0_15px_rgba(251,191,36,0.1)]"
                      placeholder={formData.quoteToken === 'USD1' ? '0' : '0.0'}
                      disabled={isSubmitting}
                    />
                    <div className="absolute inset-y-0 right-0 flex items-center pr-4 pointer-events-none">
                      <span className="flex items-center gap-1 text-gray-400 font-bold">
                        <img src={tokenInfo[formData.quoteToken || 'SOL'].logoURI} className="w-4 h-4" alt={formData.quoteToken || 'SOL'} />
                        {formData.quoteToken || 'SOL'}
                      </span>
                    </div>
                  </div>
                  <p className="text-xs text-gray-500 mt-2">Buy tokens immediately after creation. Max {formData.quoteToken === 'USD1' ? '12,500 USD1' : '85 SOL'}.</p>

                  {formData.quoteToken === 'USD1' && parseFloat(buyAmount || '0') > usd1Balance && (
                    <div className="mt-2 p-3 bg-amber-500/10 border border-amber-500/20 rounded-lg flex items-start gap-2">
                      <span className="text-amber-400 text-sm">💡</span>
                      <p className="text-xs text-amber-200/90 font-medium leading-relaxed">
                        You don't have enough USD1. We will automatically create a swap transaction to make up the difference.
                      </p>
                    </div>
                  )}
                </div>
              </div>

              <div className="mt-8 pt-4 border-t border-white/5">
                {/* Immutability Warning */}
                {/* Immutability Warning & Cost */}
                <div className="mb-6 space-y-4">
                  <div className="flex items-start gap-2 px-1 opacity-80">
                    <Info className="w-4 h-4 text-gray-400 mt-0.5 min-w-4" />
                    <p className="text-xs text-gray-400/90 font-medium leading-relaxed">
                      Coin data (social links, images, etc) can only be added now, and can't be changed or edited after creation.
                    </p>
                  </div>

                  <div className="flex items-center justify-between px-1">
                    <span className="text-sm text-gray-500">Token creation cost:</span>
                    <div className="text-right">
                      <span className="text-sm font-bold text-white">0.025 SOL</span>
                      {launchFeeINR && (
                        <span className="text-sm font-medium text-white ml-2">~ ₹{launchFeeINR}</span>
                      )}
                    </div>
                  </div>
                </div>
                {!isConnected ? (
                  <button
                    type="button"
                    className="w-full bg-amber-500 hover:bg-amber-400 text-black font-extrabold text-lg py-4 rounded-xl shadow-lg hover:shadow-amber-500/20 transform hover:-translate-y-0.5 transition-all duration-200 flex items-center justify-center gap-2"
                    onClick={() => {
                      try {
                        setVisible(true);
                      } catch (error) {
                        console.error('Failed to open wallet modal:', error);
                        // Fallback to custom event
                        window.dispatchEvent(new CustomEvent('tf-open-login-modal'));
                      }
                    }}
                  >
                    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                    </svg>
                    <span>Connect Wallet</span>
                  </button>
                ) : (
                  <>
                    <button
                      type="button"
                      disabled={!hasRequiredFields || isSubmitting}
                      className="w-full bg-amber-500 hover:bg-amber-400 text-black font-extrabold text-lg py-4 rounded-xl shadow-lg hover:shadow-amber-500/20 transform hover:-translate-y-0.5 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none flex items-center justify-center gap-2"
                      onClick={() => handleDeployAndBuy(buyAmount)}
                    >
                      {isSubmitting ? (
                        <>
                          <svg className="animate-spin -ml-1 mr-2 h-6 w-6 text-black" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                          </svg>
                          <span>LAUNCHING...</span>
                        </>
                      ) : (
                        <>
                          <svg className="w-5 h-5 stroke-[3]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                            <line x1="12" y1="19" x2="12" y2="5"></line>
                            <polyline points="5 12 12 5 19 12"></polyline>
                          </svg>
                          <span>Launch Token</span>
                        </>
                      )}
                    </button>
                    {!hasRequiredFields && (
                      <p className="text-red-400/80 text-xs mt-3 text-center font-medium">
                        * Please fill in required fields to launch
                      </p>
                    )}
                  </>
                )}
              </div>
            </FormSection>
          </motion.form>

        </div>
      </div >

    </>
  );
}
