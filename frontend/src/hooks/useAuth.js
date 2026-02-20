import { useUserStore } from '../store';

export const useAuth = () => {
  try {
    // Check if store is available
    if (typeof useUserStore === 'undefined' || !useUserStore.getState) {
      console.warn('useAuth: Store not available');
      return {
        user: null,
        loading: false,
        isAuthenticated: false,
      };
    }

    const { user, isAuthenticated, isAuthenticating } = useUserStore();
    
    return {
      user,
      loading: isAuthenticating,
      isAuthenticated,
    };
  } catch (error) {
    // Fallback if store is not initialized
    console.warn('useAuth: Store not initialized, using fallback values', error);
    return {
      user: null,
      loading: false,
      isAuthenticated: false,
    };
  }
};
