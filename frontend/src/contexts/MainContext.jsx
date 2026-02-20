import React, { createContext, useContext, useReducer, useCallback, useRef, useEffect, useState } from 'react';
import api from '../services/api';
import secureStorage from '../utils/secureStorage';
import { useMainPersistence } from '../hooks/usePersistence';
import { useMultipleRequests } from '../hooks/useBasicRequest';
// Import wallet adapter for centralized sync
import { useWallet } from '@solana/wallet-adapter-react';
import { useWalletStore } from '../store';
import toast from 'react-hot-toast';

// Basic request handling - simplified from complex RequestManager

// Simplified loading states - basic boolean flags
const LOADING_STATES = {
  IDLE: 'idle',
  LOADING: 'loading',
  SUCCESS: 'success',
  ERROR: 'error'
};

// Basic operation types - simplified from complex tracking
const OPERATION_TYPES = {
  CONNECT_WALLET: 'connect_wallet',
  DISCONNECT_WALLET: 'disconnect_wallet',
  BUY_TOKEN: 'buy_token',
  SELL_TOKEN: 'sell_token',
  CREATE_TOKEN: 'create_token'
};

// Default settings - inline in initial state to avoid hoisting issues
const defaultDisplaySettings = {
  paddingX: 16,
  paddingY: 16,
  syncPadding: true,
  cardBg: '#18191c',
  cardBorder: '#2a2d35',
  borderRadius: 12,
  spacing: 16,
  fontSize: 14,
  fontFamily: 'Inter, sans-serif'
};

const defaultAdvancedDisplaySettings = {
  showAdvancedMetrics: true,
  showVolumeChart: true,
  showMarketDepth: false,
  chartType: 'candlestick',
  timeFrame: '1h',
  showIndicators: true
};

// Helper functions
function safeWallet(val) {
  return typeof val === 'string' && val.length > 20 ? val : null;
}

function safeChain(val) {
  return typeof val === 'string' && val.length > 1 ? val : null;
}

// Wallet sync hook - centralized wallet adapter integration
function useWalletSync(connectWallet, disconnectWallet, state) {
  const walletAdapter = useWallet();

  // Defensive access to wallet adapter properties with safe fallbacks
  // During disconnect, these may briefly be undefined/null
  const connected = walletAdapter?.connected ?? false;
  const publicKey = walletAdapter?.publicKey ?? null;
  const wallet = walletAdapter?.wallet ?? null;
  const signMessage = walletAdapter?.signMessage ?? null;
  const signAllTransactions = walletAdapter?.signAllTransactions ?? null;
  const signTransaction = walletAdapter?.signTransaction ?? null;

  // Track whether we've already verified this wallet (to avoid re-prompting on re-renders)
  const verifiedWalletRef = useRef(null);

  useEffect(() => {
    // Skip if we're in the middle of disconnecting
    if (state.isDisconnecting) return;

    const verifyAndConnect = async () => {
      try {
        if (connected && publicKey && wallet && publicKey.toString) {
          const pubkeyStr = publicKey.toString();

          // Skip if already verified this exact wallet
          if (verifiedWalletRef.current === pubkeyStr && state.isConnected) {
            return;
          }

          // CRITICAL: Require sign message to prove wallet ownership (like pump.fun)
          // View-only wallets cannot sign and will be blocked here
          if (!signMessage) {
            console.error('❌ Wallet does not support signMessage - disconnecting');
            disconnectWallet();
            try {
              const event = new CustomEvent('tf-wallet-error', {
                detail: {
                  type: 'read-only-wallet',
                  message: 'This wallet cannot sign messages. Please use a wallet with full capabilities.'
                }
              });
              window.dispatchEvent(event);
            } catch (e) {
              console.warn('Failed to dispatch wallet error event:', e);
            }
            return;
          }

          // Only request signature if this is a new connection (not already verified)
          if (state.wallet !== pubkeyStr || !state.isConnected) {
            // Check persistence to avoid re-signing on refresh
            const storageKey = `tf_verified_${pubkeyStr}`;
            const storedAuth = localStorage.getItem(storageKey);
            let isPersisted = false;

            if (storedAuth) {
              try {
                const { timestamp } = JSON.parse(storedAuth);
                // Auth valid for 24 hours
                if (Date.now() - timestamp < 24 * 60 * 60 * 1000) {
                  isPersisted = true;
                }
              } catch (e) {
                localStorage.removeItem(storageKey);
              }
            }

            if (isPersisted) {
              // Restore session without re-signing
              verifiedWalletRef.current = pubkeyStr;
              connectWallet(pubkeyStr, 'solana', { connectionType: wallet.adapter?.name?.toLowerCase() || 'unknown' });

              // Still sync with backend
              const storedReferrer = localStorage.getItem('Trustfun_referrer');
              api.connectWallet(pubkeyStr, 'solana', storedReferrer ? { referralCode: storedReferrer } : {}).catch(error => {
                console.warn('Background wallet sync failed:', error);
              });
              return;
            }

            try {
              // Create sign-in message like pump.fun
              const timestamp = Date.now();
              const message = `Sign in to TrustFun: ${timestamp}`;
              const encodedMessage = new TextEncoder().encode(message);

              // This will show the Phantom "Sign Message" popup
              // View-only wallets will fail here, user can also reject
              await signMessage(encodedMessage);

              // Signature succeeded — wallet ownership proven
              verifiedWalletRef.current = pubkeyStr;
              // Persist verification
              localStorage.setItem(storageKey, JSON.stringify({ timestamp: Date.now() }));

              connectWallet(pubkeyStr, 'solana', { connectionType: wallet.adapter?.name?.toLowerCase() || 'unknown' });

              // Background API sync
              const storedReferrer = localStorage.getItem('Trustfun_referrer');
              api.connectWallet(pubkeyStr, 'solana', storedReferrer ? { referralCode: storedReferrer } : {}).catch(error => {
                console.warn('Background wallet sync failed:', error);
              });
            } catch (signError) {
              // User rejected the sign message or wallet can't sign
              console.warn('❌ Sign message failed — disconnecting wallet:', signError?.message);
              verifiedWalletRef.current = null;
              localStorage.removeItem(storageKey); // Clear any partial auth state

              // Disconnect the wallet adapter
              try {
                await walletAdapter.disconnect();
              } catch (e) {
                console.warn('Failed to disconnect wallet adapter:', e);
              }
              disconnectWallet();

              // Notify UI
              try {
                const event = new CustomEvent('tf-wallet-error', {
                  detail: {
                    type: 'sign-rejected',
                    message: 'You must sign the message to connect. Please try again.'
                  }
                });
                window.dispatchEvent(event);
              } catch (e) {
                console.warn('Failed to dispatch wallet error event:', e);
              }
            }
          }
        } else if (!connected && state.wallet) {
          // Handle wallet disconnection
          // Don't clear persistence here - prevents sign-in loop on refresh
          // if (state.wallet) {
          //   localStorage.removeItem(`tf_verified_${state.wallet}`);
          // }
          verifiedWalletRef.current = null;
          disconnectWallet();
        }
      } catch (error) {
        console.warn('Wallet sync error:', error);
      }
    };

    verifyAndConnect();
  }, [connected, publicKey, wallet, signMessage, signAllTransactions, signTransaction, connectWallet, disconnectWallet, state.wallet, state.isConnected, state.isDisconnecting]);

  return { connected, publicKey, wallet, signAllTransactions };
}

// Load saved data
function loadSavedData() {
  try {
    // Check both localStorage and secureStorage for wallet data
    let savedWallet = null;
    let savedChain = null;

    if (typeof window !== 'undefined') {
      // Try secureStorage first (preferred for sensitive data)
      try {
        savedWallet = secureStorage.getItem('wallet');
        savedChain = secureStorage.getItem('chain');
      } catch {
        // Fall back to localStorage if secureStorage fails
        savedWallet = localStorage.getItem('wallet');
        savedChain = localStorage.getItem('chain');
      }
    }
    const savedDisplaySettings = typeof window !== 'undefined' ? localStorage.getItem('displaySettings') : null;
    const savedAdvancedDisplaySettings = typeof window !== 'undefined' ? localStorage.getItem('advancedDisplaySettings') : null;

    return {
      wallet: safeWallet(savedWallet),
      chain: safeChain(savedChain),
      displaySettings: savedDisplaySettings ? JSON.parse(savedDisplaySettings) : {
        paddingX: 16,
        paddingY: 16,
        syncPadding: true,
        cardBg: '#18191c',
        cardBorder: '#2a2d35',
        borderRadius: 12,
        spacing: 16,
        fontSize: 14,
        fontFamily: 'Inter, sans-serif'
      },
      advancedDisplaySettings: savedAdvancedDisplaySettings ? JSON.parse(savedAdvancedDisplaySettings) : {
        showAdvancedMetrics: true,
        showVolumeChart: true,
        showMarketDepth: false,
        chartType: 'candlestick',
        timeFrame: '1h',
        showIndicators: true
      }
    };
  } catch (error) {
    console.error('Error loading saved data:', error);
    return {
      wallet: null,
      chain: null,
      displaySettings: {
        paddingX: 16,
        paddingY: 16,
        syncPadding: true,
        cardBg: '#18191c',
        cardBorder: '#2a2d35',
        borderRadius: 12,
        spacing: 16,
        fontSize: 14,
        fontFamily: 'Inter, sans-serif'
      },
      advancedDisplaySettings: {
        showAdvancedMetrics: true,
        showVolumeChart: true,
        showMarketDepth: false,
        chartType: 'candlestick',
        timeFrame: '1h',
        showIndicators: true
      }
    };
  }
}

// Initial state - Focus on global UI flags, theme, and auth session
const initialState = {
  // Global UI flags
  isMobile: false,
  isTablet: false,
  isDesktop: false,
  isLandscape: false,
  isPortrait: false,
  isOnline: true,
  isVisible: true,

  // Theme and display settings - inline to avoid hoisting
  theme: 'dark',
  displaySettings: {
    paddingX: 16,
    paddingY: 16,
    syncPadding: true,
    cardBg: '#18191c',
    cardBorder: '#2a2d35',
    borderRadius: 12,
    spacing: 16,
    fontSize: 14,
    fontFamily: 'Inter, sans-serif'
  },
  advancedDisplaySettings: {
    showAdvancedMetrics: true,
    showVolumeChart: true,
    showMarketDepth: false,
    chartType: 'candlestick',
    timeFrame: '1h',
    showIndicators: true
  },


  // Global UI state
  flagModal: { open: false, token: null },
  loadingModal: { open: false, message: '' },
  errorModal: { open: false, error: null },

  // Navigation state
  currentPage: '/',
  previousPage: null,
  navigationHistory: [],

  // Global loading states
  isLoading: false,
  loadingStates: {},

  // Error handling
  errors: {},

  // User feedback states
  feedback: {
    toasts: [],
    modals: {
      error: null,
      confirmation: null,
      info: null
    }
  },

  // UI state
  sidebar: {
    isOpen: false,
    activeTab: 'tokens'
  },

  // Layout preferences
  layout: {
    gridColumns: 3,
    cardSize: 'medium', // 'small' | 'medium' | 'large'
    showSidebar: true,
    showHeader: true,
    showFooter: false
  },

  // Animation preferences
  animations: {
    enabled: true,
    duration: 300,
    easing: 'ease-in-out'
  },

  // Accessibility settings
  accessibility: {
    highContrast: false,
    reducedMotion: false,
    fontSize: 'normal', // 'small' | 'normal' | 'large'
    screenReader: false
  },

  // UI Settings
  language: 'en',
  currency: 'USD',
  timezone: 'UTC',
  dateFormat: 'MM/DD/YYYY',

  // Hydration state
  hasHydrated: false,

  // Wallet and token state
  wallet: null,
  chain: null,
  tokens: [],
  selectedToken: null,

  // User profile state
  user: null, // { username, displayName, avatar, wallet }
  userProfile: null, // Extended user profile data
  isConnected: false,
  isConnecting: false,
  connectionError: null,
  connectionType: null,
  connectionHistory: [],
  walletInfo: null,
  shouldAutoReconnect: true,
  isDisconnecting: false,

  // Token creation state
  isCreatingToken: false,
  isDeployingToken: false,
  isUploadingMetadata: false,

  // Chart and analytics state
  chartType: 'candlestick',
  timeframe: '1h',
  metric: 'price',
  overlays: [],
  volumeVisible: true,
  logScale: false,
  autoUpdate: true,
  trackedWallets: [],
  walletEmojis: {},

  // UI modals
  showConnectModal: false,

  // Retry state
  retryStates: {
    attempts: {},
    maxAttempts: 3
  }
};

// Action types - Focus on global UI, theme, and auth session
const ActionTypes = {
  // Global UI flags
  SET_IS_MOBILE: 'SET_IS_MOBILE',
  SET_IS_TABLET: 'SET_IS_TABLET',
  SET_IS_DESKTOP: 'SET_IS_DESKTOP',
  SET_IS_LANDSCAPE: 'SET_IS_LANDSCAPE',
  SET_IS_PORTRAIT: 'SET_IS_PORTRAIT',
  SET_IS_ONLINE: 'SET_IS_ONLINE',
  SET_IS_VISIBLE: 'SET_IS_VISIBLE',

  // Theme and display settings
  SET_THEME: 'SET_THEME',
  SET_DISPLAY_SETTINGS: 'SET_DISPLAY_SETTINGS',
  SET_ADVANCED_DISPLAY_SETTINGS: 'SET_ADVANCED_DISPLAY_SETTINGS',


  // Global UI state
  SET_FLAG_MODAL: 'SET_FLAG_MODAL',
  SET_LOADING_MODAL: 'SET_LOADING_MODAL',
  SET_ERROR_MODAL: 'SET_ERROR_MODAL',

  // Navigation state
  SET_CURRENT_PAGE: 'SET_CURRENT_PAGE',
  SET_PREVIOUS_PAGE: 'SET_PREVIOUS_PAGE',
  ADD_NAVIGATION_HISTORY: 'ADD_NAVIGATION_HISTORY',

  // Global loading states
  SET_LOADING: 'SET_LOADING',
  SET_LOADING_STATE: 'SET_LOADING_STATE',

  // Error handling
  SET_ERROR: 'SET_ERROR',
  CLEAR_ERROR: 'CLEAR_ERROR',

  // User feedback
  SET_FEEDBACK: 'SET_FEEDBACK',
  SHOW_MODAL: 'SHOW_MODAL',
  HIDE_MODAL: 'HIDE_MODAL',
  ADD_TOAST: 'ADD_TOAST',
  REMOVE_TOAST: 'REMOVE_TOAST',

  // UI state
  SET_SIDEBAR: 'SET_SIDEBAR',
  SET_LAYOUT: 'SET_LAYOUT',
  SET_ANIMATIONS: 'SET_ANIMATIONS',
  SET_ACCESSIBILITY: 'SET_ACCESSIBILITY',

  // UI Settings
  SET_LANGUAGE: 'SET_LANGUAGE',
  SET_CURRENCY: 'SET_CURRENCY',
  SET_TIMEZONE: 'SET_TIMEZONE',
  SET_DATE_FORMAT: 'SET_DATE_FORMAT',

  // Hydration
  SET_HYDRATED: 'SET_HYDRATED',

  // Wallet and token management
  SET_WALLET: 'SET_WALLET',
  SET_CHAIN: 'SET_CHAIN',
  SET_TOKENS: 'SET_TOKENS',
  SET_SELECTED_TOKEN: 'SET_SELECTED_TOKEN',
  SET_TOKEN_CREATION: 'SET_TOKEN_CREATION',
  SET_IS_CONNECTED: 'SET_IS_CONNECTED',
  SET_WALLET_INFO: 'SET_WALLET_INFO',
  SET_CONNECTION_ERROR: 'SET_CONNECTION_ERROR',
  SET_USER: 'SET_USER',
  SET_USER_PROFILE: 'SET_USER_PROFILE',

  // Chart and analytics
  SET_CHART_TYPE: 'SET_CHART_TYPE',
  SET_TIMEFRAME: 'SET_TIMEFRAME',
  SET_METRIC: 'SET_METRIC',
  SET_OVERLAYS: 'SET_OVERLAYS',
  SET_VOLUME_VISIBLE: 'SET_VOLUME_VISIBLE',
  SET_LOG_SCALE: 'SET_LOG_SCALE',
  SET_AUTO_UPDATE: 'SET_AUTO_UPDATE',
  ADD_TRACKED_WALLET: 'ADD_TRACKED_WALLET',
  REMOVE_TRACKED_WALLET: 'REMOVE_TRACKED_WALLET',
  SET_WALLET_EMOJI: 'SET_WALLET_EMOJI',
  SELECT_TOKEN: 'SELECT_TOKEN',

  // UI modals and connections
  SET_SHOW_CONNECT_MODAL: 'SET_SHOW_CONNECT_MODAL',

  // Retry and error management
  INCREMENT_RETRY_ATTEMPT: 'INCREMENT_RETRY_ATTEMPT',
  RESET_RETRY_ATTEMPTS: 'RESET_RETRY_ATTEMPTS',
  CLEAR_ALL_ERRORS: 'CLEAR_ALL_ERRORS',

  // Filter and sort
  SET_FILTERS: 'SET_FILTERS',
  SET_SORT: 'SET_SORT',

  // State management
  SET_STATE: 'SET_STATE'
};

// Reducer - Focus on global UI, theme, and auth session
function mainReducer(state, action) {
  switch (action.type) {
    // Global UI flags
    case ActionTypes.SET_IS_MOBILE:
      return { ...state, isMobile: action.payload };

    case ActionTypes.SET_IS_TABLET:
      return { ...state, isTablet: action.payload };

    case ActionTypes.SET_IS_DESKTOP:
      return { ...state, isDesktop: action.payload };

    case ActionTypes.SET_IS_LANDSCAPE:
      return { ...state, isLandscape: action.payload };

    case ActionTypes.SET_IS_PORTRAIT:
      return { ...state, isPortrait: action.payload };

    case ActionTypes.SET_IS_ONLINE:
      return { ...state, isOnline: action.payload };

    case ActionTypes.SET_IS_VISIBLE:
      return { ...state, isVisible: action.payload };

    // Theme and display settings
    case ActionTypes.SET_THEME:
      return { ...state, theme: action.payload };

    case ActionTypes.SET_DISPLAY_SETTINGS:
      return { ...state, displaySettings: { ...state.displaySettings, ...action.payload } };

    case ActionTypes.SET_ADVANCED_DISPLAY_SETTINGS:
      return { ...state, advancedDisplaySettings: { ...state.advancedDisplaySettings, ...action.payload } };


    // Global UI state
    case ActionTypes.SET_FLAG_MODAL:
      return { ...state, flagModal: action.payload };

    case ActionTypes.SET_LOADING_MODAL:
      return { ...state, loadingModal: action.payload };

    case ActionTypes.SET_ERROR_MODAL:
      return { ...state, errorModal: action.payload };

    // Navigation state
    case ActionTypes.SET_CURRENT_PAGE:
      return { ...state, currentPage: action.payload };

    case ActionTypes.SET_PREVIOUS_PAGE:
      return { ...state, previousPage: action.payload };

    case ActionTypes.ADD_NAVIGATION_HISTORY:
      return { ...state, navigationHistory: [...state.navigationHistory, action.payload] };

    // Global loading states
    case ActionTypes.SET_LOADING:
      return { ...state, isLoading: action.payload };

    case ActionTypes.SET_LOADING_STATE:
      return { ...state, loadingStates: { ...state.loadingStates, ...action.payload } };

    // Error handling
    case ActionTypes.SET_ERROR:
      return { ...state, errors: { ...state.errors, [action.payload.key]: action.payload.error } };

    case ActionTypes.CLEAR_ERROR:
      const newErrors = { ...state.errors };
      delete newErrors[action.payload];
      return { ...state, errors: newErrors };

    // User feedback
    case ActionTypes.SET_FEEDBACK:
      return { ...state, feedback: action.payload };

    case ActionTypes.SHOW_MODAL:
      return {
        ...state,
        feedback: {
          ...state.feedback,
          modals: {
            ...state.feedback.modals,
            [action.payload.type]: action.payload.content
          }
        }
      };

    case ActionTypes.HIDE_MODAL:
      return {
        ...state,
        feedback: {
          ...state.feedback,
          modals: {
            ...state.feedback.modals,
            [action.payload]: null
          }
        }
      };

    case ActionTypes.ADD_TOAST:
      return {
        ...state,
        feedback: {
          ...state.feedback,
          toasts: [...state.feedback.toasts, action.payload]
        }
      };

    case ActionTypes.REMOVE_TOAST:
      return {
        ...state,
        feedback: {
          ...state.feedback,
          toasts: state.feedback.toasts.filter(toast => toast.id !== action.payload)
        }
      };

    // UI state
    case ActionTypes.SET_SIDEBAR:
      return { ...state, sidebar: { ...state.sidebar, ...action.payload } };

    case ActionTypes.SET_LAYOUT:
      return { ...state, layout: { ...state.layout, ...action.payload } };

    case ActionTypes.SET_ANIMATIONS:
      return { ...state, animations: { ...state.animations, ...action.payload } };

    case ActionTypes.SET_ACCESSIBILITY:
      return { ...state, accessibility: { ...state.accessibility, ...action.payload } };

    // UI Settings
    case ActionTypes.SET_LANGUAGE:
      return { ...state, language: action.payload };

    case ActionTypes.SET_CURRENCY:
      return { ...state, currency: action.payload };

    case ActionTypes.SET_TIMEZONE:
      return { ...state, timezone: action.payload };

    case ActionTypes.SET_DATE_FORMAT:
      return { ...state, dateFormat: action.payload };

    // Hydration
    case ActionTypes.SET_HYDRATED:
      return { ...state, hasHydrated: action.payload };

    // Wallet and token management
    case ActionTypes.SET_WALLET:
      return { ...state, wallet: action.payload };

    case ActionTypes.SET_CHAIN:
      return { ...state, chain: action.payload };

    case ActionTypes.SET_TOKENS:
      return { ...state, tokens: action.payload };

    case ActionTypes.SET_SELECTED_TOKEN:
      return { ...state, selectedToken: action.payload };

    case ActionTypes.SET_TOKEN_CREATION:
      return { ...state, ...action.payload };

    case ActionTypes.SET_IS_CONNECTED:
      return { ...state, isConnected: action.payload };

    case ActionTypes.SET_WALLET_INFO:
      return { ...state, walletInfo: action.payload };

    case ActionTypes.SET_CONNECTION_ERROR:
      return { ...state, connectionError: action.payload };

    case ActionTypes.SET_USER:
      return { ...state, user: action.payload };

    case ActionTypes.SET_USER_PROFILE:
      return { ...state, userProfile: action.payload };

    // Chart and analytics
    case ActionTypes.SET_CHART_TYPE:
      return { ...state, chartType: action.payload };

    case ActionTypes.SET_TIMEFRAME:
      return { ...state, timeframe: action.payload };

    case ActionTypes.SET_METRIC:
      return { ...state, metric: action.payload };

    case ActionTypes.SET_OVERLAYS:
      return { ...state, overlays: action.payload };

    case ActionTypes.SET_VOLUME_VISIBLE:
      return { ...state, volumeVisible: action.payload };

    case ActionTypes.SET_LOG_SCALE:
      return { ...state, logScale: action.payload };

    case ActionTypes.SET_AUTO_UPDATE:
      return { ...state, autoUpdate: action.payload };

    case ActionTypes.ADD_TRACKED_WALLET:
      return { ...state, trackedWallets: [...state.trackedWallets, action.payload] };

    case ActionTypes.REMOVE_TRACKED_WALLET:
      return { ...state, trackedWallets: state.trackedWallets.filter(w => w !== action.payload) };

    case ActionTypes.SET_WALLET_EMOJI:
      return { ...state, walletEmojis: { ...state.walletEmojis, [action.payload.wallet]: action.payload.emoji } };

    case ActionTypes.SELECT_TOKEN:
      return { ...state, selectedToken: action.payload };

    // UI modals
    case ActionTypes.SET_SHOW_CONNECT_MODAL:
      return { ...state, showConnectModal: action.payload };

    // Retry and error management
    case ActionTypes.INCREMENT_RETRY_ATTEMPT:
      return {
        ...state,
        retryStates: {
          ...state.retryStates,
          attempts: {
            ...state.retryStates.attempts,
            [action.payload]: (state.retryStates.attempts[action.payload] || 0) + 1
          }
        }
      };

    case ActionTypes.RESET_RETRY_ATTEMPTS:
      return {
        ...state,
        retryStates: {
          ...state.retryStates,
          attempts: {
            ...state.retryStates.attempts,
            [action.payload]: 0
          }
        }
      };

    case ActionTypes.CLEAR_ALL_ERRORS:
      return { ...state, errors: {} };

    // Filter and sort
    case ActionTypes.SET_FILTERS:
      return { ...state, filters: action.payload };

    case ActionTypes.SET_SORT:
      return { ...state, sortBy: action.payload };

    // State management
    case ActionTypes.SET_STATE:
      return { ...state, ...action.payload };

    default:
      return state;
  }
}

// Context
const MainContext = createContext();

// Provider component
export function MainProvider({ children }) {
  const [state, dispatch] = useReducer(mainReducer, initialState);

  // Live INR Rate State
  const [usdToInr, setUsdToInr] = useState(null);

  // Fetch INR Rate
  useEffect(() => {
    const fetchInrRate = async () => {
      try {
        // Primary API
        const res = await fetch('https://api.exchangerate-api.com/v4/latest/USD');
        const data = await res.json();
        if (data?.rates?.INR) {
          setUsdToInr(data.rates.INR);
          return;
        }
        throw new Error('Primary API invalid response');
      } catch (err) {
        // Fallback API (Frankfurter)
        try {
          const res2 = await fetch('https://api.frankfurter.app/latest?from=USD&to=INR');
          const data2 = await res2.json();
          if (data2?.rates?.INR) {
            setUsdToInr(data2.rates.INR);
          }
        } catch (err2) {
          // Silent fail - both APIs down
        }
      }
    };
    fetchInrRate();
    // Refresh every 60 seconds
    const interval = setInterval(fetchInrRate, 60000);
    return () => clearInterval(interval);
  }, []);
  const { executeRequest, abortAllRequests } = useMultipleRequests();

  // Persistence integration
  const { saveState, loadState, clearState } = useMainPersistence(state, (newState) => {
    dispatch({ type: ActionTypes.SET_STATE, payload: newState });
  });

  // Action creators
  const setWallet = useCallback((wallet) => {
    dispatch({ type: ActionTypes.SET_WALLET, payload: wallet });
    if (wallet) {
      secureStorage.setItem('wallet', wallet);
    } else {
      secureStorage.removeItem('wallet');
    }
  }, []);

  const setChain = useCallback((chain) => {
    dispatch({ type: ActionTypes.SET_CHAIN, payload: chain });
    if (chain) {
      secureStorage.setItem('chain', chain);
    } else {
      secureStorage.removeItem('chain');
    }
  }, []);

  const setTokens = useCallback((tokens) => {
    dispatch({ type: ActionTypes.SET_TOKENS, payload: tokens });
  }, []);

  const setSelectedToken = useCallback((token) => {
    dispatch({ type: ActionTypes.SET_SELECTED_TOKEN, payload: token });
  }, []);

  const setFlagModal = useCallback((modal) => {
    dispatch({ type: ActionTypes.SET_FLAG_MODAL, payload: modal });
  }, []);


  const setDisplaySettings = useCallback((settings) => {
    dispatch({ type: ActionTypes.SET_DISPLAY_SETTINGS, payload: settings });
    secureStorage.setItem('displaySettings', JSON.stringify({ ...state.displaySettings, ...settings }));
  }, [state.displaySettings]);

  const setAdvancedDisplaySettings = useCallback((settings) => {
    dispatch({ type: ActionTypes.SET_ADVANCED_DISPLAY_SETTINGS, payload: settings });
    secureStorage.setItem('advancedDisplaySettings', JSON.stringify({ ...state.advancedDisplaySettings, ...settings }));
  }, [state.advancedDisplaySettings]);

  const setHydrated = useCallback((hydrated) => {
    dispatch({ type: ActionTypes.SET_HYDRATED, payload: hydrated });
  }, []);

  // User data management
  const setUser = useCallback((user) => {
    dispatch({ type: ActionTypes.SET_USER, payload: user });
  }, []);

  const setUserProfile = useCallback((profile) => {
    dispatch({ type: ActionTypes.SET_USER_PROFILE, payload: profile });
  }, []);

  const clearUser = useCallback(() => {
    dispatch({ type: ActionTypes.SET_USER, payload: null });
    dispatch({ type: ActionTypes.SET_USER_PROFILE, payload: null });
  }, []);

  const fetchUserData = useCallback(async (walletAddress) => {
    if (!walletAddress) {
      console.warn('fetchUserData: No wallet address provided');
      return null;
    }

    try {

      // Fetch user data from backend
      const response = await api.getUser(walletAddress);

      // Handle nested response structure: {success: true, data: {user: {...}}}
      const userData = response?.data?.user || response?.user || response?.data || response;

      if (userData && userData.wallet) {

        // Set user state with username and avatar
        const user = {
          wallet: userData.wallet || walletAddress,
          username: userData.username || userData.displayName || null,
          displayName: userData.displayName || userData.username || null,
          avatar: userData.avatar || null,
        };

        setUser(user);
        setUserProfile(response?.data || response);

        return user;
      } else {
        return null;
      }
    } catch (error) {
      console.error('❌ Error fetching user data:', error);
      return null;
    }
  }, [setUser, setUserProfile]);

  const setLoading = useCallback((loadingKey, isLoading) => {
    dispatch({
      type: ActionTypes.SET_LOADING_STATE,
      payload: { [loadingKey]: isLoading }
    });
  }, []);

  const setError = useCallback((key, error) => {
    dispatch({ type: ActionTypes.SET_ERROR, payload: { key, error } });
  }, []);

  const clearError = useCallback((key) => {
    dispatch({ type: ActionTypes.CLEAR_ERROR, payload: key });
  }, []);

  // Basic request handling - simplified from complex tracking

  // API functions - simplified with basic request handling
  const fetchTokens = useCallback(async () => {
    try {
      setLoading('tokens', true);
      const tokens = await executeRequest(OPERATION_TYPES.FETCH_TOKENS, async (signal) => {
        const response = await fetch('/api/tokens', { signal });
        if (!response.ok) throw new Error(`HTTP ${response.status}: ${response.statusText}`);
        return await response.json();
      });
      setTokens(tokens);
      setLoading('tokens', false);
      return tokens;
    } catch (error) {
      setError('fetchTokens', error);
      setLoading('tokens', false);
      throw error;
    }
  }, [executeRequest, setTokens, setLoading, setError]);

  const getFilteredTokens = useCallback(() => {
    try {
      const tokens = state.tokens || [];
      const searchTerm = (state.filters?.search || '').toLowerCase();
      const sortField = state.sortBy?.field || 'trending';

      // Filter tokens based on search term
      let filtered = tokens;
      if (searchTerm) {
        filtered = tokens.filter(token =>
          token.name?.toLowerCase().includes(searchTerm) ||
          token.symbol?.toLowerCase().includes(searchTerm) ||
          token.address?.toLowerCase().includes(searchTerm)
        );
      }

      // Sort tokens based on sort field
      filtered.sort((a, b) => {
        switch (sortField) {
          case 'trending':
            // For trending: sort by newest created first (simple fallback)
            return new Date(b.createdAt) - new Date(a.createdAt);
          case 'volume':
            return (b.volume24h || 0) - (a.volume24h || 0);
          case 'marketCap':
            return (b.marketCap || 0) - (a.marketCap || 0);
          case 'price':
            return (b.price || 0) - (a.price || 0);
          case 'holders':
            return (b.holders || 0) - (a.holders || 0);
          default:
            return 0;
        }
      });

      return filtered;
    } catch (error) {
      console.error('Error filtering tokens:', error);
      return [];
    }
  }, [state.tokens, state.filters, state.sortBy]);


  // Basic connect wallet with simple request handling
  const connectWallet = useCallback(async (address, chain, options = {}) => {
    try {
      // Prevent duplicate parallel connects
      if (state.isConnecting) {
        return { connected: state.isConnected, address: state.wallet, chain: state.chain, connectionType: state.connectionType };
      }
      dispatch({ type: ActionTypes.SET_STATE, payload: { isConnecting: true } });
      setLoading('wallet', true);

      // Immediately update state for instant UI feedback
      setWallet(address);
      setChain(chain);
      // Mark connection state
      dispatch({ type: ActionTypes.SET_IS_CONNECTED, payload: true });
      const nextConnectionType = 'phantom';
      dispatch({ type: ActionTypes.SET_STATE, payload: { connectionType: nextConnectionType, connectionError: null, shouldAutoReconnect: true } });

      // Track connection history (keep last 10)
      try {
        const record = { address, chain, timestamp: Date.now(), success: true };
        const nextHistory = [record, ...(state.connectionHistory || []).slice(0, 9)];
        dispatch({ type: ActionTypes.SET_STATE, payload: { connectionHistory: nextHistory } });
      } catch { }

      // BACKEND SYNC (non-blocking): connect wallet and persist auth token
      try {
        // Referral from localStorage (optional) — send both username and resolved wallet
        let referralCode = null;
        let referrerWallet = null;
        try {
          referralCode = typeof window !== 'undefined' ? localStorage.getItem('Trustfun_referrer') : null;
          referrerWallet = typeof window !== 'undefined' ? localStorage.getItem('Trustfun_referrer_wallet') : null;
        } catch { }
        const referralOpts = {};
        if (referralCode) referralOpts.referralCode = referralCode;
        if (referrerWallet) referralOpts.referrerWallet = referrerWallet;
        const res = await api.connectWallet(address, chain, Object.keys(referralOpts).length ? referralOpts : {});
        if (res && res.token) {
          try {
            if (typeof window !== 'undefined') {
              localStorage.setItem('authToken', res.token);
            }
            await secureStorage.setItem('authToken', res.token);
          } catch { }
        }

        // Fetch user profile data (username, avatar) immediately after connecting
        fetchUserData(address).catch(err => {
          console.warn('[MainContext] Failed to fetch user data after wallet connect:', err);
        });

        // Clean ?ref= from URL after wallet connect (referral is now stored)
        try {
          const url = new URL(window.location.href);
          if (url.searchParams.has('ref')) {
            url.searchParams.delete('ref');
            const cleanUrl = url.pathname + (url.search || '') + (url.hash || '');
            window.history.replaceState({}, '', cleanUrl);
          }
        } catch { }
      } catch (e) {
        // Do not fail UI on backend sync error
        console.warn('[MainContext] Wallet backend sync failed:', e);
      }

      const result = { connected: true, address: address, chain: chain, connectionType: nextConnectionType };
      setLoading('wallet', false);
      dispatch({ type: ActionTypes.SET_STATE, payload: { isConnecting: false } });
      return result;
    } catch (error) {
      setError('user', error);
      setLoading('wallet', false);
      dispatch({ type: ActionTypes.SET_STATE, payload: { isConnecting: false } });
      throw error;
    }
  }, [setLoading, setWallet, setChain, setError, state.isConnecting, state.isConnected, state.wallet, state.chain, state.connectionType, state.connectionHistory]);

  // Basic disconnect wallet
  const disconnectWallet = useCallback(() => {
    try {
      setLoading('wallet', true);

      // Set disconnecting flag to prevent sync interference
      dispatch({ type: ActionTypes.SET_STATE, payload: { isDisconnecting: true } });

      // Disconnect from actual Phantom wallet
      const provider = window.phantom?.solana || window.solana;
      if (typeof window !== 'undefined' && provider) {
        try {
          provider.disconnect();
        } catch (error) {
          console.warn('[MainContext] Failed to disconnect from Phantom:', error);
        }
      }

      // Small delay to allow disconnect to take effect
      setTimeout(() => {
        setWallet(null);
        setChain(null);
        dispatch({ type: ActionTypes.SET_IS_CONNECTED, payload: false });
        dispatch({
          type: ActionTypes.SET_STATE, payload: {
            connectionType: null,
            walletInfo: null,
            shouldAutoReconnect: false,
            isDisconnecting: false
          }
        });
        clearUser();

        setLoading('wallet', false);
      }, 500); // 500ms delay for disconnect to propagate

      // Clear persisted auth token and wallet data
      try {
        if (typeof window !== 'undefined') {
          localStorage.removeItem('authToken');
          localStorage.removeItem('wallet'); // Clear saved wallet to prevent auto-connect
          localStorage.removeItem('chain');  // Clear saved chain to prevent auto-connect
        }
        // Use try-catch for secureStorage to prevent crashes
        try {
          secureStorage.removeItem('authToken');
        } catch (storageError) {
          console.warn('Failed to clear secure storage auth token:', storageError);
        }
      } catch { }

      setLoading('wallet', false);
    } catch (error) {
      console.error('[MainContext] Disconnect wallet error:', error);
      setError('user', error);
      setLoading('wallet', false);
    }
  }, [setLoading, setWallet, setChain, setError, clearUser]);

  // Token creation functions
  const setIsCreatingToken = useCallback((value) => {
    dispatch({ type: ActionTypes.SET_TOKEN_CREATION, payload: { isCreatingToken: value } });
  }, []);

  const setIsDeployingToken = useCallback((value) => {
    dispatch({ type: ActionTypes.SET_TOKEN_CREATION, payload: { isDeployingToken: value } });
  }, []);

  const setIsUploadingMetadata = useCallback((value) => {
    dispatch({ type: ActionTypes.SET_TOKEN_CREATION, payload: { isUploadingMetadata: value } });
  }, []);

  // Utility functions - simplified
  const isAnyLoading = useCallback(() => {
    return Object.values(state.loadingStates).some(isLoading => isLoading);
  }, [state.loadingStates]);

  const getLoadingState = useCallback((key) => {
    return state.loadingStates[key] || false;
  }, [state.loadingStates]);

  const clearAllLoading = useCallback(() => {
    // Reset all loading states to false
    Object.keys(state.loadingStates).forEach(key => {
      dispatch({
        type: ActionTypes.SET_LOADING_STATE,
        payload: { [key]: false }
      });
    });
  }, [state.loadingStates]);

  // Additional loading functions for compatibility
  const startOperation = useCallback((key) => {
    setLoading(key, true);
  }, [setLoading]);

  const completeOperation = useCallback((key) => {
    setLoading(key, false);
  }, [setLoading]);

  const setLoadingState = useCallback((key, loading) => {
    setLoading(key, loading);
  }, [setLoading]);

  const clearLoading = useCallback((key) => {
    setLoading(key, false);
  }, [setLoading]);

  // Creator dashboard cache functions
  const setCreatorDashboardCache = useCallback((wallet, data) => {
    try {
      const cacheKey = `creatorDashboard_${wallet}`;
      secureStorage.setItem(cacheKey, JSON.stringify({
        data,
        timestamp: Date.now()
      }));
    } catch (error) {
      console.error('Error caching creator dashboard data:', error);
    }
  }, []);

  const getCreatorDashboardCache = useCallback(async (wallet) => {
    try {
      const cacheKey = `creatorDashboard_${wallet}`;
      const cached = await secureStorage.getItem(cacheKey);
      if (cached) {
        const parsed = JSON.parse(cached);
        // Check if cache is still valid (24 hours)
        const isExpired = Date.now() - parsed.timestamp > 24 * 60 * 60 * 1000;
        if (!isExpired) {
          return parsed;
        }
      }
      return null;
    } catch (error) {
      console.error('Error reading creator dashboard cache:', error);
      return null;
    }
  }, []);

  const clearAllErrors = useCallback(() => {
    dispatch({ type: ActionTypes.CLEAR_ALL_ERRORS });
  }, []);

  // Chart functions
  const setChartType = useCallback((chartType) => {
    dispatch({ type: ActionTypes.SET_CHART_TYPE, payload: chartType });
  }, []);

  const setTimeframe = useCallback((timeframe) => {
    dispatch({ type: ActionTypes.SET_TIMEFRAME, payload: timeframe });
  }, []);

  const setMetric = useCallback((metric) => {
    dispatch({ type: ActionTypes.SET_METRIC, payload: metric });
  }, []);

  const setOverlays = useCallback((overlays) => {
    dispatch({ type: ActionTypes.SET_OVERLAYS, payload: overlays });
  }, []);

  const setVolumeVisible = useCallback((volumeVisible) => {
    dispatch({ type: ActionTypes.SET_VOLUME_VISIBLE, payload: volumeVisible });
  }, []);

  const setLogScale = useCallback((logScale) => {
    dispatch({ type: ActionTypes.SET_LOG_SCALE, payload: logScale });
  }, []);

  const setAutoUpdate = useCallback((autoUpdate) => {
    dispatch({ type: ActionTypes.SET_AUTO_UPDATE, payload: autoUpdate });
  }, []);

  const addTrackedWallet = useCallback((wallet) => {
    dispatch({ type: ActionTypes.ADD_TRACKED_WALLET, payload: wallet });
  }, []);

  const removeTrackedWallet = useCallback((wallet) => {
    dispatch({ type: ActionTypes.REMOVE_TRACKED_WALLET, payload: wallet });
  }, []);

  const setWalletEmoji = useCallback((wallet, emoji) => {
    dispatch({ type: ActionTypes.SET_WALLET_EMOJI, payload: { wallet, emoji } });
  }, []);

  const selectToken = useCallback((token) => {
    dispatch({ type: ActionTypes.SELECT_TOKEN, payload: token });
  }, []);

  // Token management methods (from tokenStore)
  const addTokenRealTime = useCallback((token) => {
    // Add token to the tokens array
    const currentTokens = state.tokens || [];
    const existingIndex = currentTokens.findIndex(t => t.address === token.address);

    if (existingIndex >= 0) {
      // Update existing token
      const updatedTokens = [...currentTokens];
      updatedTokens[existingIndex] = { ...updatedTokens[existingIndex], ...token };
      setTokens(updatedTokens);
    } else {
      // Add new token
      setTokens([token, ...currentTokens]);
    }
  }, [state.tokens, setTokens]);

  const addToken = useCallback((token) => {
    // Alias for addTokenRealTime for compatibility
    return addTokenRealTime(token);
  }, [addTokenRealTime]);

  const updateToken = useCallback((tokenAddress, updates) => {
    const currentTokens = state.tokens || [];
    const updatedTokens = currentTokens.map(token =>
      token.address === tokenAddress ? { ...token, ...updates } : token
    );
    setTokens(updatedTokens);
  }, [state.tokens, setTokens]);

  const getTokenById = useCallback((id) => {
    return state.tokens?.find(token => token.id === id || token.address === id) || null;
  }, [state.tokens]);

  const isFreshByAddress = useCallback((address) => {
    const token = state.tokens?.find(t => t.address === address);
    if (!token) return false;

    const now = Date.now();
    const tokenTime = new Date(token.createdAt || token.updatedAt).getTime();
    const fiveMinutes = 5 * 60 * 1000;

    return (now - tokenTime) < fiveMinutes;
  }, [state.tokens]);

  const markContentLoaded = useCallback((contentType = 'general') => {
    dispatch({
      type: ActionTypes.SET_LOADING_STATE,
      payload: { [contentType]: false }
    });
  }, []);

  // UI Settings functions
  const setLanguage = useCallback((language) => {
    dispatch({ type: ActionTypes.SET_LANGUAGE, payload: language });
  }, []);

  const setCurrency = useCallback((currency) => {
    dispatch({ type: ActionTypes.SET_CURRENCY, payload: currency });
  }, []);

  const setTimezone = useCallback((timezone) => {
    dispatch({ type: ActionTypes.SET_TIMEZONE, payload: timezone });
  }, []);

  const setDateFormat = useCallback((dateFormat) => {
    dispatch({ type: ActionTypes.SET_DATE_FORMAT, payload: dateFormat });
  }, []);

  const setShowConnectModal = useCallback((show) => {
    dispatch({ type: ActionTypes.SET_SHOW_CONNECT_MODAL, payload: show });
  }, []);

  // Wallet functions (from walletStore)
  const initializeConnection = useCallback(async () => {
    try {

      // Load saved data from localStorage
      let currentSavedData;
      try {
        const savedWallet = typeof window !== 'undefined' ? localStorage.getItem('wallet') : null;
        const savedChain = typeof window !== 'undefined' ? localStorage.getItem('chain') : null;
        const savedDisplaySettings = typeof window !== 'undefined' ? localStorage.getItem('displaySettings') : null;
        const savedAdvancedDisplaySettings = typeof window !== 'undefined' ? localStorage.getItem('advancedDisplaySettings') : null;

        currentSavedData = {
          wallet: safeWallet(savedWallet),
          chain: safeChain(savedChain),
          displaySettings: savedDisplaySettings ? JSON.parse(savedDisplaySettings) : defaultDisplaySettings,
          advancedDisplaySettings: savedAdvancedDisplaySettings ? JSON.parse(savedAdvancedDisplaySettings) : defaultAdvancedDisplaySettings
        };
      } catch (error) {
        console.error('Error loading saved data:', error);
        currentSavedData = {
          wallet: null,
          chain: null,
          displaySettings: defaultDisplaySettings,
          advancedDisplaySettings: defaultAdvancedDisplaySettings
        };
      }

      // Set state based on loaded data only if allowed
      if (state.shouldAutoReconnect && currentSavedData.wallet && currentSavedData.chain) {
        setWallet(currentSavedData.wallet);
        setChain(currentSavedData.chain);
        dispatch({ type: ActionTypes.SET_IS_CONNECTED, payload: true });
        // Don't auto-select phantom - let user choose wallet type
        dispatch({ type: ActionTypes.SET_STATE, payload: { connectionError: null } });
      } else {
      }
    } catch (error) {
      console.error('❌ Wallet store: Failed to initialize connection:', error);
    }
  }, [state.shouldAutoReconnect, setWallet, setChain]);


  const updateWalletInfo = useCallback((info) => {
    dispatch({ type: ActionTypes.SET_WALLET_INFO, payload: info });
  }, []);

  const clearConnectionError = useCallback(() => {
    dispatch({ type: ActionTypes.SET_CONNECTION_ERROR, payload: null });
  }, []);

  const isWalletConnected = useCallback(() => {
    return state.isConnected && state.wallet !== null;
  }, [state.isConnected, state.wallet]);

  const getWalletAddress = useCallback(() => {
    return state.wallet;
  }, [state.wallet]);

  const getCurrentChain = useCallback(() => {
    return state.chain;
  }, [state.chain]);

  const getConnectionType = useCallback(() => {
    return state.connectionType;
  }, [state.connectionType]);

  const getConnectionStatus = useCallback(() => {
    return {
      isConnected: state.isConnected,
      isConnecting: state.isConnecting,
      hasError: state.connectionError !== null,
      error: state.connectionError
    };
  }, [state.isConnected, state.isConnecting, state.connectionError]);

  const getConnectionHistory = useCallback((limit = 5) => {
    return state.connectionHistory.slice(0, limit);
  }, [state.connectionHistory]);

  const validateWallet = useCallback((address) => {
    return safeWallet(address) !== null;
  }, []);

  const validateChain = useCallback((chain) => {
    return safeChain(chain) !== null;
  }, []);

  // Retry functions
  const incrementRetryAttempt = useCallback((key) => {
    dispatch({ type: ActionTypes.INCREMENT_RETRY_ATTEMPT, payload: key });
  }, []);

  const resetRetryAttempts = useCallback((key) => {
    dispatch({ type: ActionTypes.RESET_RETRY_ATTEMPTS, payload: key });
  }, []);

  const canRetry = useCallback((key) => {
    const attempts = state.retryStates.attempts[key] || 0;
    return attempts < state.retryStates.maxAttempts;
  }, [state.retryStates]);

  // Modal functions
  const showModal = useCallback((type, content) => {
    dispatch({ type: ActionTypes.SHOW_MODAL, payload: { type, content } });
  }, []);

  const hideModal = useCallback((type) => {
    dispatch({ type: ActionTypes.HIDE_MODAL, payload: type });
  }, []);

  const addToast = useCallback((toast) => {
    dispatch({ type: ActionTypes.ADD_TOAST, payload: toast });
  }, []);

  const removeToast = useCallback((toastId) => {
    dispatch({ type: ActionTypes.REMOVE_TOAST, payload: toastId });
  }, []);

  // Auth methods (clearUser already defined above)

  // Filter and sort methods
  const setFilters = useCallback((filters) => {
    dispatch({ type: ActionTypes.SET_FILTERS, payload: filters });
  }, []);

  const setSort = useCallback((sortBy) => {
    dispatch({ type: ActionTypes.SET_SORT, payload: sortBy });
  }, []);

  // Hydration effect - load saved data after component mounts
  useEffect(() => {
    // Load saved data from localStorage after hydration
    try {
      const savedWallet = typeof window !== 'undefined' ? localStorage.getItem('wallet') : null;
      const savedChain = typeof window !== 'undefined' ? localStorage.getItem('chain') : null;
      const savedDisplaySettings = typeof window !== 'undefined' ? localStorage.getItem('displaySettings') : null;
      const savedAdvancedDisplaySettings = typeof window !== 'undefined' ? localStorage.getItem('advancedDisplaySettings') : null;

      const savedData = {
        wallet: safeWallet(savedWallet),
        chain: safeChain(savedChain),
        displaySettings: savedDisplaySettings ? JSON.parse(savedDisplaySettings) : defaultDisplaySettings,
        advancedDisplaySettings: savedAdvancedDisplaySettings ? JSON.parse(savedAdvancedDisplaySettings) : defaultAdvancedDisplaySettings
      };

      // Update state with saved data
      if (savedData.wallet) {
        setWallet(savedData.wallet);
      }
      if (savedData.chain) {
        setChain(savedData.chain);
      }
      if (savedData.displaySettings) {
        dispatch({ type: ActionTypes.SET_DISPLAY_SETTINGS, payload: savedData.displaySettings });
      }
      if (savedData.advancedDisplaySettings) {
        dispatch({ type: ActionTypes.SET_ADVANCED_DISPLAY_SETTINGS, payload: savedData.advancedDisplaySettings });
      }
    } catch (error) {
      console.error('Error loading saved data:', error);
    }

    setHydrated(true);
  }, [setHydrated, setWallet, setChain]);

  // Sync state TO legacy useWalletStore for backward compatibility (updates ApiService, TokenService, etc.)
  useEffect(() => {
    // We update the legacy store directly so services using getState() work
    useWalletStore.setState({
      wallet: state.wallet,
      chain: state.chain,
      isConnected: state.isConnected
    });
  }, [state.wallet, state.chain, state.isConnected]);

  // Helper functions for user data
  const getUserUsername = useCallback(() => {
    return state.user?.username || state.user?.displayName || null;
  }, [state.user]);

  const getUserAvatar = useCallback(() => {
    return state.user?.avatar || null;
  }, [state.user]);

  // Centralized wallet sync with wallet adapter - MainContext handles all wallet connections
  const walletAdapterData = useWalletSync(connectWallet, disconnectWallet, state);

  // Wallet connection status tracking (toasts removed)
  const previousConnectionRef = useRef(state.isConnected);
  useEffect(() => {
    previousConnectionRef.current = state.isConnected;
  }, [state.isConnected]);

  const contextValue = {
    // State
    ...state,

    // Actions
    setWallet,
    setChain,
    setTokens,
    setSelectedToken,
    setFlagModal,
    setDisplaySettings,
    setAdvancedDisplaySettings,
    setHydrated,
    setLoading,
    setError,
    clearError,
    dispatch, // Export dispatch for advanced state management

    // Basic request handling
    executeRequest,
    abortAllRequests,

    // API functions
    fetchTokens,
    getFilteredTokens,
    fetchUserData,

    // User functions
    setUser,
    setUserProfile,
    clearUser,
    getUserUsername,
    getUserAvatar,

    // Wallet functions
    connectWallet,
    disconnectWallet,
    signAllTransactions: walletAdapterData.signAllTransactions,

    // Token creation functions
    setIsCreatingToken,
    setIsDeployingToken,
    setIsUploadingMetadata,

    // Utility functions
    isAnyLoading,
    getLoadingState,
    clearAllLoading,
    clearAllErrors,

    // Additional loading functions for compatibility
    startOperation,
    completeOperation,
    setLoadingState,
    clearLoading,

    // Creator dashboard cache functions
    setCreatorDashboardCache,
    getCreatorDashboardCache,

    // Chart functions
    setChartType,
    setTimeframe,
    setMetric,
    setOverlays,
    setVolumeVisible,
    setLogScale,
    setAutoUpdate,
    addTrackedWallet,
    removeTrackedWallet,
    setWalletEmoji,
    selectToken,

    // Token management methods
    addTokenRealTime,
    addToken,
    updateToken,
    getTokenById,
    isFreshByAddress,
    markContentLoaded,

    // Auth methods
    clearUser,

    // Filter and sort methods
    setFilters,
    setSort,

    // UI Settings functions
    setLanguage,
    setCurrency,
    setTimezone,
    setDateFormat,
    setShowConnectModal,

    // Wallet functions
    initializeConnection,
    updateWalletInfo,
    clearConnectionError,
    isWalletConnected,
    getWalletAddress,
    getCurrentChain,
    getConnectionType,
    getConnectionStatus,
    getConnectionHistory,
    validateWallet,
    validateChain,

    // Retry functions
    incrementRetryAttempt,
    resetRetryAttempts,
    canRetry,

    // Modal and toast functions
    showModal,
    hideModal,
    addToast,
    removeToast,
    usdToInr
  };

  return (
    <MainContext.Provider value={contextValue}>
      {children}
    </MainContext.Provider>
  );
}

// Hook to use the context
export function useMainContext() {
  const context = useContext(MainContext);
  if (!context) {
    throw new Error('useMainContext must be used within a MainProvider');
  }
  return context;
}

// Legacy compatibility hook
export function useStore() {
  return useMainContext();
}

// Export constants for external use (maintaining compatibility with original store)
export { OPERATION_TYPES, LOADING_STATES };