/**
 * Admin Configuration
 * Defines admin wallet addresses and their permissions
 */

// Admin wallet addresses
export const ADMIN_WALLETS = [
  '8iG7Ca7ogX2xU6rCtrrEn77RsDEATK6xm1SZ92cviWQi', // Primary admin
  'HtdTbU2tAthtrorhhkEPfAR3zVCEbBEfQx3SMWakAi9D', // Platform wallet (added)
  // Add your wallet address here to enable admin access
  // Example: 'YOUR_WALLET_ADDRESS_HERE',
  // Add more admin wallets here as needed
];

// Admin permissions
export const ADMIN_PERMISSIONS = {
  // Sybil Protection
  SYBIL_PROTECTION: {
    VIEW_STATS: true,
    CHECK_WALLETS: true,
    FLAG_ACCOUNTS: true,
    UNFLAG_ACCOUNTS: true,
    RUN_DETECTION: true,
    UPDATE_CONFIG: true,
    VIEW_CLUSTERS: true
  },
  

  
  // User Management
  USER_MANAGEMENT: {
    VIEW_USERS: true,
    SUSPEND_USERS: true,
    BAN_USERS: true,
    RESTORE_ACCESS: true,
    MANUAL_VERIFICATION: true
  },
  
  // Token Management
  TOKEN_MANAGEMENT: {
    VIEW_TOKENS: true,
    FLAG_TOKENS: true,
    REMOVE_TOKENS: true,
    APPROVE_LAUNCHES: true
  },
  
  // System Administration
  SYSTEM_ADMIN: {
    VIEW_LOGS: true,
    MONITOR_PERFORMANCE: true,
    EMERGENCY_CONTROLS: true,
    EXPORT_DATA: true
  }
};

/**
 * Check if a wallet is an admin
 */
export function isAdmin(wallet) {
  return ADMIN_WALLETS.includes(wallet);
}

/**
 * Get admin permissions for a wallet
 */
export function getAdminPermissions(wallet) {
  if (!isAdmin(wallet)) {
    return null;
  }
  
  return ADMIN_PERMISSIONS;
}

/**
 * Check if admin has specific permission
 */
export function hasAdminPermission(wallet, category, permission) {
  if (!isAdmin(wallet)) {
    return false;
  }
  
  const permissions = ADMIN_PERMISSIONS[category];
  return permissions && permissions[permission] === true;
}

/**
 * Get admin info for a wallet
 */
export function getAdminInfo(wallet) {
  if (!isAdmin(wallet)) {
    return null;
  }
  
  return {
    wallet,
    isAdmin: true,
    permissions: ADMIN_PERMISSIONS,
    role: 'Administrator',
    accessLevel: 'Full'
  };
} 