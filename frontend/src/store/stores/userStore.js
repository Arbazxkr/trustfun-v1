/**
 * User Store - Domain-specific store for user management
 * Handles user data, authentication, and user preferences
 */

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import api from '../../services/api';

const useUserStore = create(
  persist(
    (set, get) => ({
      // === STATE ===

      // User data
      user: null,
      userProfile: null,

      // Authentication state
      isAuthenticated: false,
      isAuthenticating: false,
      authError: null,

      // User preferences
      userPreferences: {
        notifications: {
          email: true,
          push: true,
          sms: false
        },
        privacy: {
          profileVisible: true,
          showWallet: false,
          showHoldings: false
        },
        trading: {
          confirmTrades: true,
          autoApprove: false,
          riskLevel: 'medium' // 'low' | 'medium' | 'high'
        }
      },

      // User statistics
      userStats: {
        totalTrades: 0,
        successfulTrades: 0,
        totalVolume: 0,
        joinDate: null,
        lastActive: null
      },

      // User activity
      userActivity: [],

      // User tokens (owned/created)
      userTokens: {
        owned: [],
        created: [],
        favorited: []
      },

      // User earnings
      userEarnings: {
        total: 0,
        thisMonth: 0,
        thisWeek: 0,
        history: []
      },

      // Creator dashboard cache per wallet (stale-while-revalidate)
      creatorDashboardCache: {}, // { [wallet: string]: { data: any, timestamp: number } }

      // === ACTIONS ===

      // Set user data
      setUser: (user) => {
        set({
          user,
          isAuthenticated: !!user,
          isAuthenticating: false,
          authError: null
        });
      },

      // Set user profile
      setUserProfile: (profile) => {
        set({ userProfile: profile });
      },

      // Fetch user data
      fetchUser: async (wallet) => {
        try {
          set({ isAuthenticating: true, authError: null });

          const userData = await api.getUser(wallet);

          set({
            user: userData,
            userProfile: userData.profile,
            isAuthenticated: true,
            isAuthenticating: false
          });

          return userData;
        } catch (error) {
          set({
            isAuthenticating: false,
            authError: error.message
          });
          throw error;
        }
      },

      // Update user
      updateUser: async (updates) => {
        try {
          const updatedUser = await api.updateUser(updates);

          set(state => ({
            user: { ...state.user, ...updatedUser },
            userProfile: updatedUser.profile || state.userProfile
          }));

          return updatedUser;
        } catch (error) {
          console.error('❌ Failed to update user:', error);
          throw error;
        }
      },

      // Cache: set creator dashboard for a wallet
      setCreatorDashboardCache: (wallet, data) => {
        if (!wallet) return;
        set(state => ({
          creatorDashboardCache: {
            ...(state.creatorDashboardCache || {}),
            [wallet]: { data, timestamp: Date.now() }
          }
        }));
      },

      // Cache: get creator dashboard cache entry
      getCreatorDashboardCache: (wallet) => {
        const cache = get().creatorDashboardCache || {};
        return wallet ? cache[wallet] || null : null;
      },

      // Cache: clear for wallet or all
      clearCreatorDashboardCache: (wallet) => {
        if (!wallet) {
          set({ creatorDashboardCache: {} });
          return;
        }
        set(state => {
          const next = { ...(state.creatorDashboardCache || {}) };
          delete next[wallet];
          return { creatorDashboardCache: next };
        });
      },

      // Clear user
      clearUser: () => {
        set({
          user: null,
          userProfile: null,
          isAuthenticated: false,
          isAuthenticating: false,
          authError: null,
          userTokens: {
            owned: [],
            created: [],
            favorited: []
          },
          userEarnings: {
            total: 0,
            thisMonth: 0,
            thisWeek: 0,
            history: []
          }
        });
      },

      // Set user preferences
      setUserPreferences: (preferences) => {
        set(state => ({
          userPreferences: {
            ...state.userPreferences,
            ...preferences
          }
        }));
      },

      // Update notification preferences
      setNotificationPreferences: (notifications) => {
        set(state => ({
          userPreferences: {
            ...state.userPreferences,
            notifications: {
              ...state.userPreferences.notifications,
              ...notifications
            }
          }
        }));
      },

      // Update privacy preferences
      setPrivacyPreferences: (privacy) => {
        set(state => ({
          userPreferences: {
            ...state.userPreferences,
            privacy: {
              ...state.userPreferences.privacy,
              ...privacy
            }
          }
        }));
      },

      // Update trading preferences
      setTradingPreferences: (trading) => {
        set(state => ({
          userPreferences: {
            ...state.userPreferences,
            trading: {
              ...state.userPreferences.trading,
              ...trading
            }
          }
        }));
      },

      // Set user statistics
      setUserStats: (stats) => {
        set({ userStats: { ...get().userStats, ...stats } });
      },

      // Add user activity
      addUserActivity: (activity) => {
        const activityRecord = {
          ...activity,
          timestamp: Date.now(),
          id: Date.now().toString()
        };

        set(state => ({
          userActivity: [activityRecord, ...(state.userActivity || []).slice(0, 99)] // Keep last 100 activities
        }));
      },

      // Set user tokens
      setUserTokens: (tokens) => {
        set({ userTokens: { ...get().userTokens, ...tokens } });
      },

      // Add owned token
      addOwnedToken: (token) => {
        set(state => ({
          userTokens: {
            ...state.userTokens,
            owned: [...state.userTokens.owned, token]
          }
        }));
      },

      // Remove owned token
      removeOwnedToken: (tokenId) => {
        set(state => ({
          userTokens: {
            ...state.userTokens,
            owned: state.userTokens.owned.filter(token => token.id !== tokenId)
          }
        }));
      },

      // Add created token
      addCreatedToken: (token) => {
        set(state => ({
          userTokens: {
            ...state.userTokens,
            created: [...state.userTokens.created, token]
          }
        }));
      },

      // Add favorited token
      addFavoritedToken: (token) => {
        set(state => ({
          userTokens: {
            ...state.userTokens,
            favorited: [...state.userTokens.favorited, token]
          }
        }));
      },

      // Remove favorited token
      removeFavoritedToken: (tokenId) => {
        set(state => ({
          userTokens: {
            ...state.userTokens,
            favorited: state.userTokens.favorited.filter(token => token.id !== tokenId)
          }
        }));
      },

      // Set user earnings
      setUserEarnings: (earnings) => {
        set({ userEarnings: { ...get().userEarnings, ...earnings } });
      },

      // Add earnings record
      addEarningsRecord: (record) => {
        const earningsRecord = {
          ...record,
          timestamp: Date.now(),
          id: Date.now().toString()
        };

        set(state => ({
          userEarnings: {
            ...state.userEarnings,
            history: [earningsRecord, ...(state.userEarnings.history || []).slice(0, 99)]
          }
        }));
      },

      // Clear authentication error
      clearAuthError: () => {
        set({ authError: null });
      },

      // === COMPUTED SELECTORS ===

      // Get user ID
      getUserId: () => {
        return get().user?.id || get().user?.wallet;
      },

      // Get user wallet
      getUserWallet: () => {
        return get().user?.wallet;
      },

      // Get user email
      getUserEmail: () => {
        return get().user?.email || get().userProfile?.email;
      },

      // Get user display name
      getUserDisplayName: () => {
        return get().user?.displayName || get().userProfile?.displayName || get().user?.wallet?.slice(0, 8) + '...';
      },

      // Get user avatar
      getUserAvatar: () => {
        return get().user?.avatar || get().userProfile?.avatar;
      },

      // Check if user has profile
      hasUserProfile: () => {
        return !!get().userProfile;
      },

      // Get user role
      getUserRole: () => {
        return get().user?.role || 'user';
      },

      // Check if user is admin (local check only, no API calls)
      isUserAdmin: () => {
        return get().getUserRole() === 'admin';
      },

      // Check if user is moderator
      isUserModerator: () => {
        return get().getUserRole() === 'moderator';
      },

      // Get user permissions
      getUserPermissions: () => {
        return get().user?.permissions || [];
      },

      // Check if user has permission (local check only, no API calls)
      hasPermission: (permission) => {
        const permissions = get().getUserPermissions();
        return permissions.includes(permission) || get().isUserAdmin();
      },

      // Get user statistics summary
      getUserStatsSummary: () => {
        const state = get();
        return {
          ...state.userStats,
          successRate: state.userStats.totalTrades > 0
            ? (state.userStats.successfulTrades / state.userStats.totalTrades * 100).toFixed(2)
            : 0,
          averageVolume: state.userStats.totalTrades > 0
            ? state.userStats.totalVolume / state.userStats.totalTrades
            : 0
        };
      },

      // Get recent user activity
      getRecentActivity: (limit = 10) => {
        return get().userActivity.slice(0, limit);
      },

      // Get user activity by type
      getActivityByType: (type) => {
        return get().userActivity.filter(activity => activity.type === type);
      },

      // Get owned tokens count
      getOwnedTokensCount: () => {
        return get().userTokens.owned.length;
      },

      // Get created tokens count
      getCreatedTokensCount: () => {
        return get().userTokens.created.length;
      },

      // Get favorited tokens count
      getFavoritedTokensCount: () => {
        return get().userTokens.favorited.length;
      },

      // Check if token is owned
      isTokenOwned: (tokenId) => {
        return get().userTokens.owned.some(token => token.id === tokenId);
      },

      // Check if token is created by user
      isTokenCreated: (tokenId) => {
        return get().userTokens.created.some(token => token.id === tokenId);
      },

      // Check if token is favorited
      isTokenFavorited: (tokenId) => {
        return get().userTokens.favorited.some(token => token.id === tokenId);
      },

      // Get user earnings summary
      getUserEarningsSummary: () => {
        const state = get();
        return {
          ...state.userEarnings,
          averagePerDay: state.userEarnings.history.length > 0
            ? state.userEarnings.total / Math.max(1, Math.ceil((Date.now() - (state.userStats.joinDate || Date.now())) / (1000 * 60 * 60 * 24)))
            : 0
        };
      },

      // Get user preferences summary
      getUserPreferencesSummary: () => {
        const state = get();
        return {
          notifications: Object.values(state.userPreferences.notifications).filter(Boolean).length,
          privacy: Object.values(state.userPreferences.privacy).filter(Boolean).length,
          trading: state.userPreferences.trading
        };
      }
    }),
    {
      name: 'Trustfun-user-store',
      partialize: (state) => ({
        user: state.user,
        userProfile: state.userProfile,
        userPreferences: state.userPreferences,
        userStats: state.userStats
      })
    }
  )
);

export default useUserStore; 