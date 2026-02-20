/**
 * UI Store - Domain-specific store for UI state management
 * Handles display settings, modals, toasts, and UI preferences
 */

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import secureStorage from '../../utils/secureStorage';

// Default display settings
const defaultDisplaySettings = {
  paddingX: 16,
  paddingY: 16,
  syncPadding: true,
  cardBg: '#18191c',
  gridBg: '#111',
  border: '#66FF99',
};

const defaultAdvancedDisplaySettings = {
  hideSearchBar: false,
  showHiddenTokens: false,
  circleImages: false,
  progressRing: false,
  compactTables: false,
  metrics: {
    mcap: true,
    volume: true,
    fees: false,
    tx: true
  },
  fontSize: 'small',
  rowOptions: {
    marketCap: true,
    volume: true,
    fees: false,
    tx: true,
    socials: true,
    holders: true,
    proTraders: false,
    devMigrations: false,
    top10: true,
    devHolding: true,


    bundlers: false,
    dexPaid: false
  },
};

// Validation functions
const safeDisplaySettings = (raw) => {
  if (!raw || typeof raw !== 'object') return null;
  const { paddingX, paddingY, syncPadding, cardBg, gridBg, border } = raw;
  return {
    paddingX: typeof paddingX === 'number' ? paddingX : 16,
    paddingY: typeof paddingY === 'number' ? paddingY : 16,
    syncPadding: typeof syncPadding === 'boolean' ? syncPadding : true,
    cardBg: cardBg || '#18191c',
    gridBg: gridBg || '#111',
    border: border || '#66FF99',
  };
};

const safeAdvancedSettings = (raw) => {
  if (!raw || typeof raw !== 'object') return null;
  return raw;
};

// Initialize secure storage data
let savedDisplaySettings = null;
let savedAdvancedDisplaySettings = null;

// Load saved data asynchronously
const loadSavedData = async () => {
  try {
    if (typeof window === 'undefined') return;
    await secureStorage.initialize();
    const [displaySettings, advancedDisplaySettings] = await Promise.all([
      secureStorage.getItem('displaySettings'),
      secureStorage.getItem('advancedDisplaySettings')
    ]);

    savedDisplaySettings = safeDisplaySettings(displaySettings);
    savedAdvancedDisplaySettings = safeAdvancedSettings(advancedDisplaySettings);

    // UI store: Secure storage data loaded
  } catch (error) {
    console.error('❌ UI store: Failed to load secure storage data:', error);
  }
};

// Load data on module initialization
if (typeof window !== 'undefined') {
  loadSavedData();
}

const useUIStore = create(
  persist(
    (set, get) => ({
      // === STATE ===

      // Display settings
      displaySettings: savedDisplaySettings || defaultDisplaySettings,
      advancedDisplaySettings: savedAdvancedDisplaySettings || defaultAdvancedDisplaySettings,

      // Modal states
      modals: {
        flag: { open: false, token: null },
        error: { open: false, content: null },
        confirmation: { open: false, content: null },
        info: { open: false, content: null },
        settings: { open: false },
        help: { open: false }
      },

      // Toast notifications
      toasts: [],

      // Toast timeout IDs for cleanup
      toastTimeouts: {},

      // UI state
      sidebar: {
        isOpen: false,
        activeTab: 'tokens'
      },

      // Theme and appearance
      theme: {
        mode: 'dark', // 'light' | 'dark' | 'auto'
        primaryColor: '#66FF99',
        accentColor: '#FF6B6B',
        borderRadius: 'medium' // 'small' | 'medium' | 'large'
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

      // === ACTIONS ===

      // Display settings actions
      setDisplaySettings: async (settings) => {
        const validatedSettings = safeDisplaySettings(settings);
        if (!validatedSettings) {
          throw new Error('Invalid display settings');
        }

        set({ displaySettings: validatedSettings });

        try {
          await secureStorage.setItem('displaySettings', JSON.stringify(validatedSettings));
        } catch (error) {
          console.error('❌ Failed to save display settings to secure storage:', error);
        }
      },

      setAdvancedDisplaySettings: async (settings) => {
        const validatedSettings = safeAdvancedSettings(settings);
        if (!validatedSettings) {
          throw new Error('Invalid advanced display settings');
        }

        set({ advancedDisplaySettings: validatedSettings });

        try {
          await secureStorage.setItem('advancedDisplaySettings', JSON.stringify(validatedSettings));
        } catch (error) {
          console.error('❌ Failed to save advanced display settings to secure storage:', error);
        }
      },

      resetDisplaySettings: async () => {
        set({
          displaySettings: defaultDisplaySettings,
          advancedDisplaySettings: defaultAdvancedDisplaySettings
        });

        try {
          await Promise.all([
            secureStorage.setItem('displaySettings', JSON.stringify(defaultDisplaySettings)),
            secureStorage.setItem('advancedDisplaySettings', JSON.stringify(defaultAdvancedDisplaySettings))
          ]);
        } catch (error) {
          console.error('❌ Failed to reset display settings:', error);
        }
      },

      // Modal actions
      openModal: (modalType, content = null) => {
        set(state => ({
          modals: {
            ...state.modals,
            [modalType]: { open: true, content }
          }
        }));
      },

      closeModal: (modalType) => {
        set(state => ({
          modals: {
            ...state.modals,
            [modalType]: { open: false, content: null }
          }
        }));
      },



      // Toast actions
      addToast: (toast) => {
        const id = Date.now().toString();
        const newToast = {
          id,
          timestamp: Date.now(),
          ...toast
        };

        set(state => ({
          toasts: [...state.toasts, newToast]
        }));

        // Auto-remove toast after 5 seconds (unless persistent)
        if (!toast.persistent) {
          const timeoutId = setTimeout(() => {
            get().removeToast(id);
          }, 5000);

          // Store timeout ID for cleanup
          set(state => ({
            toastTimeouts: {
              ...state.toastTimeouts,
              [id]: timeoutId
            }
          }));
        }

        return id;
      },

      removeToast: (toastId) => {
        // Clear timeout for this toast
        const state = get();
        const timeoutId = state.toastTimeouts[toastId];
        if (timeoutId) {
          clearTimeout(timeoutId);
        }

        set(state => ({
          toasts: state.toasts.filter(toast => toast.id !== toastId),
          toastTimeouts: {
            ...state.toastTimeouts,
            [toastId]: undefined
          }
        }));
      },

      clearToasts: () => {
        // Clear all toast timeouts
        const state = get();
        Object.values(state.toastTimeouts).forEach(timeoutId => {
          if (timeoutId) {
            clearTimeout(timeoutId);
          }
        });

        set({
          toasts: [],
          toastTimeouts: {}
        });
      },

      // Sidebar actions
      toggleSidebar: () => {
        set(state => ({
          sidebar: {
            ...state.sidebar,
            isOpen: !state.sidebar.isOpen
          }
        }));
      },

      setSidebarTab: (tab) => {
        set(state => ({
          sidebar: {
            ...state.sidebar,
            activeTab: tab
          }
        }));
      },

      // Theme actions
      setTheme: (theme) => {
        set(state => ({
          theme: { ...state.theme, ...theme }
        }));
      },

      toggleTheme: () => {
        set(state => ({
          theme: {
            ...state.theme,
            mode: state.theme.mode === 'dark' ? 'light' : 'dark'
          }
        }));
      },

      // Layout actions
      setLayout: (layout) => {
        set(state => ({
          layout: { ...state.layout, ...layout }
        }));
      },

      // Animation actions
      setAnimations: (animations) => {
        set(state => ({
          animations: { ...state.animations, ...animations }
        }));
      },

      // Accessibility actions
      setAccessibility: (accessibility) => {
        set(state => ({
          accessibility: { ...state.accessibility, ...accessibility }
        }));
      },

      // === COMPUTED SELECTORS ===



      // Check if any modal is open
      isAnyModalOpen: () => {
        const state = get();
        return Object.values(state.modals).some(modal => modal.open);
      },

      // Get active modals
      getActiveModals: () => {
        const state = get();
        return Object.entries(state.modals)
          .filter(([_, modal]) => modal.open)
          .map(([type, modal]) => ({ type, ...modal }));
      },

      // Get toast count
      getToastCount: () => {
        return get().toasts.length;
      },

      // Get unread toast count
      getUnreadToastCount: () => {
        return get().toasts.filter(toast => !toast.read).length;
      },

      // Mark toast as read
      markToastAsRead: (toastId) => {
        set(state => ({
          toasts: state.toasts.map(toast =>
            toast.id === toastId ? { ...toast, read: true } : toast
          )
        }));
      },

      // Mark all toasts as read
      markAllToastsAsRead: () => {
        set(state => ({
          toasts: state.toasts.map(toast => ({ ...toast, read: true }))
        }));
      },

      // Get current theme mode
      getCurrentThemeMode: () => {
        const state = get();
        if (state.theme.mode === 'auto') {
          // Check system preference
          if (typeof window !== 'undefined') {
            return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
          }
          return 'dark';
        }
        return state.theme.mode;
      },

      // Check if animations are enabled
      areAnimationsEnabled: () => {
        const state = get();
        return state.animations.enabled && !state.accessibility.reducedMotion;
      }
    }),
    {
      name: 'Trustfun-ui-store',
      partialize: (state) => ({
        displaySettings: state.displaySettings,
        advancedDisplaySettings: state.advancedDisplaySettings,
        theme: state.theme,
        layout: state.layout,
        animations: state.animations,
        accessibility: state.accessibility
      })
    }
  )
);

export default useUIStore; 