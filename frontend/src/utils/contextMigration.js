/**
 * Context Migration Utilities
 * 
 * Utilities to help migrate from Zustand stores to React Context + Hooks
 * following the pump.fun pattern
 */

// Legacy compatibility mappings
export const legacyStoreMappings = {
  // Main store mappings
  useStore: 'useMainContext',
  useMainStore: 'useMainContext',
  
  // Trading store mappings
  useTradingStore: 'useTradingContext',
  
  // NATS store mappings
  useNatsStore: 'useNatsContext',
  
  // Holders store mappings
  useHoldersStore: 'useHoldersContext',
  
  // UI settings (now part of main context)
  useUISettingsStore: 'useMainContext'
};

/**
 * Migration helper function
 * @param {string} legacyHook - The old Zustand hook name
 * @returns {string} - The new context hook name
 */
export function getMigrationTarget(legacyHook) {
  return legacyStoreMappings[legacyHook] || legacyHook;
}

/**
 * Component migration checklist
 */
export const migrationChecklist = {
  // ✅ Completed migrations
  completed: [
    'MainContext - Core app state management',
    'TradingContext - Trading functionality',
    'NatsContext - NATS messaging',
    'HoldersContext - Token holder data',
    'AppContextProvider - Combined provider',
    'useStoreIntegration - Integration hook',
    'getMigrationTarget() function implementation',
    'Component updates to use new contexts',
    'Legacy hook compatibility layer',
    'Update all components using useStore',
    'Update all components using useTradingStore',
    'Update all components using useNatsStore',
    'Update all components using useHoldersStore',
    'Loading migration utilities updated',
    'TradeApp component migration',
    'PulseApp component migration',
    'UserDashboardApp component migration'
  ],
  
  // 🔄 In progress migrations
  inProgress: [
    'Performance testing and optimization'
  ],
  
  // 📋 Pending migrations
  pending: [
    'Remove old Zustand stores (optional - kept for compatibility)',
    'Update tests to use new contexts',
    'Final cleanup and documentation'
  ]
};

/**
 * Migration status checker
 */
export function getMigrationStatus() {
  const total = migrationChecklist.completed.length + 
                migrationChecklist.inProgress.length + 
                migrationChecklist.pending.length;
  
  const completed = migrationChecklist.completed.length;
  const progress = (completed / total) * 100;
  
  return {
    progress: Math.round(progress),
    completed,
    inProgress: migrationChecklist.inProgress.length,
    pending: migrationChecklist.pending.length,
    total
  };
}

/**
 * Migration recommendations based on component usage
 */
export function getMigrationRecommendations(componentName) {
  const recommendations = {
    // Components that heavily use state management
    'ExplorerApp': [
      'Replace useStore with useMainContext',
      'Replace useTradingStore with useTradingContext',
      'Update state access patterns'
    ],
    'PulseApp': [
      'Replace useStore with useMainContext',
      'Update real-time data handling',
      'Test WebSocket connections'
    ],
    'TokenCard': [
      'Replace useStore with useMainContext',
      'Update trading state access',
      'Test real-time updates'
    ],
    'TradeInterface': [
      'Replace useTradingStore with useTradingContext',
      'Update trading functions',
      'Test trade execution'
    ]
  };
  
  return recommendations[componentName] || [
    'Check for Zustand store usage',
    'Replace with appropriate context',
    'Test component functionality'
  ];
}

export default {
  legacyStoreMappings,
  getMigrationTarget,
  migrationChecklist,
  getMigrationStatus,
  getMigrationRecommendations
};
