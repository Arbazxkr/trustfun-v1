/**
 * Store Index - Centralized store exports
 * Provides access to all domain-specific stores
 */

// Core stores
export { default as useWalletStore } from './stores/walletStore';
export { default as useTokenStore } from './stores/tokenStore';
export { default as useUserStore } from './stores/userStore';
export { default as useUIStore } from './stores/uiStore';
export { default as useLoadingStore } from './stores/loadingStore';
export { default as useErrorStore } from './stores/errorStore';
export { default as useChartStore } from './stores/chartStore';
// SOL price now provided via contexts/solPriceContext (React Query)

export { default as useAnalyticsStore } from './stores/analyticsStore';

// Store utilities
export { default as useStore } from './useStore'; // Legacy compatibility
export { requestManager, OPERATION_TYPES, LOADING_STATES, ERROR_SEVERITY } from './useStore';

// Store middleware and utilities
export { createStoreMiddleware } from './utils/storeMiddleware';
export { createStoreSelector } from './utils/storeSelector';
export { createValidator as createStoreValidator } from './utils/storeValidator';
export * from './utils/analyticsMiddleware';

// Store types and constants
// Do not re-export VALIDATION_SCHEMAS from types to avoid conflicts
export * from './types';
export * from './constants'; 