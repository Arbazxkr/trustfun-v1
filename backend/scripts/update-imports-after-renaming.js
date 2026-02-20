#!/usr/bin/env node

/**
 * Script to Update Import Statements After File Renaming
 * This script updates import statements to match the new kebab-case file names
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Configuration
const CONFIG = {
  // Directories to process
  directories: [
    '../backend'
  ],
  
  // File extensions to process
  extensions: ['.js', '.jsx', '.ts', '.tsx'],
  
  // Directories to ignore
  ignoreDirs: [
    'node_modules',
    '.git',
    'dist',
    'build',
    'coverage',
    '.next',
    'target',
    'test',
    '__tests__'
  ]
};

// File name mappings (old → new)
const FILE_MAPPINGS = {
  // Controllers
  'adminAuthController': 'admin-auth-controller',
  'adminController': 'admin-controller',
  'creatorDashboard': 'creator-dashboard',
  'earningsController': 'earnings-controller',

  'graduationController': 'graduation-controller',

  'referralController': 'referral-controller',
  'reputationProtectionController': 'reputation-protection-controller',
  'riskScoreController': 'risk-score-controller',

  'tokenController': 'token-controller',

  // 'walletController': 'wallet-controller', // Removed - simplified API
  
  // Models
  'EscrowMilestone': 'escrow-milestone',
  'FailedReferral': 'failed-referral',
  'IPFClaim': 'ipf-claim',

  'ReferralSession': 'referral-session',
  'TradeEvent': 'trade-event',
  'TransactionHistory': 'transaction-history',
  'UserEarnings': 'user-earnings',
  'WithdrawQueue': 'withdraw-queue',
  
  // Services
  'advancedAnalytics': 'advanced-analytics',

  'authorityMonitor': 'authority-monitor',

  'cacheService': 'cache-service',
  'chartAnalysis': 'chart-analysis',
  'creatorDashboard': 'creator-dashboard',
  'feeDistributionMonitor': 'fee-distribution-monitor',
  'feeDistributionService': 'fee-distribution-service',
  'graduationService': 'graduation-service',
  'pulseMetrics': 'pulse-metrics',
  'realTimeTokenService': 'real-time-token-service',
  'referralService': 'referral-service',
  'referralTrackingService': 'referral-tracking-service',
  'reputationProtectionService': 'reputation-protection-service',
  'smartContractPoolService': 'smart-contract-pool-service',
  'socialAnalysis': 'social-analysis',
  'solPrice': 'sol-price',

  'transactionService': 'transaction-service',
  'trendingMetrics': 'trending-metrics',
  'trendingTokensService': 'trending-tokens-service',

  'twentyFourHourMetrics': 'twenty-four-hour-metrics',

  'websocketEvents': 'websocket-events',
  
  // Utils
  'balanceValidator': 'balance-validator',
  'bondingCurve': 'bonding-curve',
  'cacheManager': 'cache-manager',
  'cachedBondingCurve': 'cached-bonding-curve',
  'cachedUserData': 'cached-user-data',
  'errorHandler': 'error-handler',
  'incidentResponseSystem': 'incident-response-system',
  'mevProtection': 'mev-protection',
  'performanceMonitor': 'performance-monitor',
  'redisRateLimiter': 'redis-rate-limiter',
  'referralValidation': 'referral-validation',
  'safeFinancialCalculations': 'safe-financial-calculations',
  'standardizedErrorHandler': 'standardized-error-handler',

  'transactionTimeoutHandler': 'transaction-timeout-handler',
  
  // Routes
  'adminRoutes': 'admin-routes',
  'advancedReferralRoutes': 'advanced-referral-routes',
  'apiKeyRoutes': 'api-key-routes',
  
  'flagRoutes': 'flag-routes',
  'graduationRoutes': 'graduation-routes',
  'milestoneRoutes': 'milestone-routes',
  'offChainServices': 'off-chain-services',
  'priceCalculationRoutes': 'price-calculation-routes',
  'referralRoutes': 'referral-routes',
  'reputationProtectionRoutes': 'reputation-protection-routes',
  'tokenRoutes': 'token-routes',
  'transactionTimeoutRoutes': 'transaction-timeout-routes',
  'trustRoutes': 'trust-routes',
  'walletRoutes': 'wallet-routes',
  
  // Middleware
  'adminAuth': 'admin-auth',
  'apiKeyAuth': 'api-key-auth',
  'authorityValidation': 'authority-validation',
  
  'enhancedRateLimiting': 'enhanced-rate-limiting',
  'inputSanitization': 'input-sanitization',
  'rateLimiting': 'rate-limiting',
  'transactionTimeoutMiddleware': 'transaction-timeout-middleware'
};

// Results tracking
const results = {
  filesProcessed: 0,
  filesModified: 0,
  importsUpdated: 0,
  errors: []
};

/**
 * Convert camelCase/PascalCase to kebab-case
 */
function toKebabCase(str) {
  return str
    .replace(/([a-z])([A-Z])/g, '$1-$2')
    .replace(/([A-Z])([A-Z])(?=[a-z])/g, '$1-$2')
    .toLowerCase();
}

/**
 * Check if a directory should be ignored
 */
function shouldIgnoreDirectory(dirName) {
  return CONFIG.ignoreDirs.includes(dirName);
}

/**
 * Update import statements in a file
 */
function updateImportsInFile(filePath) {
  try {
    let content = fs.readFileSync(filePath, 'utf8');
    let originalContent = content;
    let fileModified = false;
    
    // Update import statements
    for (const [oldName, newName] of Object.entries(FILE_MAPPINGS)) {
      // Match import statements
      const importPatterns = [
        // ES6 imports
        new RegExp(`from\\s+['"]([^'"]*\\/)?${oldName}(['"]|\\/index['"])`, 'g'),
        new RegExp(`import\\s+[^'"]*\\s+from\\s+['"]([^'"]*\\/)?${oldName}(['"]|\\/index['"])`, 'g'),
        // Dynamic imports
        new RegExp(`import\\s*\\(\\s*['"]([^'"]*\\/)?${oldName}(['"]|\\/index['"])`, 'g'),
        // Require statements (if any)
        new RegExp(`require\\s*\\(\\s*['"]([^'"]*\\/)?${oldName}(['"]|\\/index['"])`, 'g')
      ];
      
      importPatterns.forEach(pattern => {
        if (pattern.test(content)) {
          content = content.replace(pattern, (match, prefix, suffix) => {
            const newPath = prefix ? `${prefix}${newName}${suffix}` : `${newName}${suffix}`;
            return match.replace(`${prefix || ''}${oldName}${suffix}`, newPath);
          });
          fileModified = true;
          results.importsUpdated++;
        }
      });
    }
    
    // Write file if modified
    if (fileModified && content !== originalContent) {
      fs.writeFileSync(filePath, content, 'utf8');
      results.filesModified++;
    }
    
  } catch (error) {
    results.errors.push({ file: filePath, error: error.message });
    console.error(`❌ Error updating ${filePath}:`, error.message);
  }
}

/**
 * Recursively process directories
 */
function processDirectory(dirPath) {
  try {
    const items = fs.readdirSync(dirPath);
    
    for (const item of items) {
      const fullPath = path.join(dirPath, item);
      const stat = fs.statSync(fullPath);
      
      if (stat.isDirectory()) {
        if (!shouldIgnoreDirectory(item)) {
          processDirectory(fullPath);
        }
      } else if (stat.isFile()) {
        const ext = path.extname(item);
        if (CONFIG.extensions.includes(ext)) {
          results.filesProcessed++;
          updateImportsInFile(fullPath);
        }
      }
    }
  } catch (error) {
    console.error(`❌ Error processing directory ${dirPath}:`, error.message);
  }
}

/**
 * Main execution function
 */
function main() {
  
  // Process each directory
  CONFIG.directories.forEach(dir => {
    const fullPath = path.resolve(__dirname, dir);
    if (fs.existsSync(fullPath)) {
      processDirectory(fullPath);
    } else {
    }
  });
  
  // Print results
  
  if (results.errors.length > 0) {
    results.errors.forEach(error => {
    });
  }
  
  
}

// Run the script
main(); 