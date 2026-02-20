/**
 * Migration Script: Standardize Error Handling Across All Routes
 * Updates all existing routes to use the new standardized error handling system
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// ===== CONFIGURATION =====

const ROUTES_DIR = path.join(__dirname, '..', 'routes');
const CONTROLLERS_DIR = path.join(__dirname, '..', 'controllers');
const MIDDLEWARE_DIR = path.join(__dirname, '..', 'middleware');

// Error pattern mappings for migration
const ERROR_PATTERN_MAPPINGS = {
  // Simple error responses
  "res.status(400).json({ error: '": "sendErrorResponse(new Error('",
  "res.status(401).json({ error: '": "sendErrorResponse(new Error('",
  "res.status(403).json({ error: '": "sendErrorResponse(new Error('",
  "res.status(404).json({ error: '": "sendErrorResponse(new Error('",
  "res.status(409).json({ error: '": "sendErrorResponse(new Error('",
  "res.status(429).json({ error: '": "sendErrorResponse(new Error('",
  "res.status(500).json({ error: '": "sendErrorResponse(new Error('",
  "res.status(503).json({ error: '": "sendErrorResponse(new Error('",
  
  // Success false responses
  "res.status(400).json({ success: false, error: '": "sendErrorResponse(new Error('",
  "res.status(401).json({ success: false, error: '": "sendErrorResponse(new Error('",
  "res.status(403).json({ success: false, error: '": "sendErrorResponse(new Error('",
  "res.status(404).json({ success: false, error: '": "sendErrorResponse(new Error('",
  "res.status(409).json({ success: false, error: '": "sendErrorResponse(new Error('",
  "res.status(429).json({ success: false, error: '": "sendErrorResponse(new Error('",
  "res.status(500).json({ success: false, error: '": "sendErrorResponse(new Error('",
  "res.status(503).json({ success: false, error: '": "sendErrorResponse(new Error('",
  
  // Removed duplicate "Error with code responses" section
};

// Specific error message mappings
const ERROR_MESSAGE_MAPPINGS = {
  // Authentication errors
  'Access denied. No token provided.': 'AUTH_NO_TOKEN',
  'Invalid token. User not found.': 'AUTH_USER_NOT_FOUND',
  'Account is deactivated.': 'AUTH_ACCOUNT_DEACTIVATED',
  'Invalid token.': 'AUTH_INVALID_TOKEN',
  'Token expired.': 'AUTH_EXPIRED',
  'Authentication failed.': 'AUTHENTICATION',
  
  // Validation errors
  'Wallet required': 'VALIDATION_REQUIRED_FIELD',
  'Wallet and code required': 'VALIDATION_REQUIRED_FIELD',
  'Missing address': 'VALIDATION_REQUIRED_FIELD',
  'Missing fields': 'VALIDATION_REQUIRED_FIELD',
  'Name, symbol, and owner address are required': 'VALIDATION_REQUIRED_FIELD',
  'Invalid owner wallet address': 'VALIDATION_INVALID_WALLET',
  'Invalid buyer wallet address': 'VALIDATION_INVALID_WALLET',
  'Invalid wallet address': 'VALIDATION_INVALID_WALLET',
  'Token ID is required': 'VALIDATION_REQUIRED_FIELD',
  'Creator wallet required': 'VALIDATION_REQUIRED_FIELD',
  'Wallet address required': 'VALIDATION_REQUIRED_FIELD',
  'token required': 'VALIDATION_REQUIRED_FIELD',
  'Vanity must be a string of max 4 characters.': 'VALIDATION_INVALID_FORMAT',
  
  // Business logic errors
  'Only token creator can update security parameters': 'BUSINESS_OPERATION_NOT_ALLOWED',
  'Only token creator can toggle whitelist': 'BUSINESS_OPERATION_NOT_ALLOWED',
  'Only token creator can manage whitelist': 'BUSINESS_OPERATION_NOT_ALLOWED',
  'Token is not in draft status': 'TOKEN_NOT_IN_DRAFT',
  'Referrer already locked': 'REFERRAL_ALREADY_LOCKED',
  'Invalid code': 'REFERRAL_INVALID_CODE',
  
  // Resource errors
  'Token not found': 'TOKEN_NOT_FOUND',
  'User not found': 'BUSINESS_RESOURCE_NOT_FOUND',
  'Milestone not found': 'BUSINESS_RESOURCE_NOT_FOUND',
  
  // Rate limit errors
  'Too many referrals from this IP': 'REFERRAL_RATE_LIMIT',
  'Too many trades in short time': 'BUSINESS_RATE_LIMIT',
  
  // System errors
  'Failed to calculate price': 'SYSTEM',
  'Failed to create token': 'TOKEN_CREATION_FAILED',
  'Failed to fetch tokens': 'DATABASE_QUERY',
  'Failed to fetch token': 'DATABASE_QUERY',
  'Failed to fetch token price': 'DATABASE_QUERY',
  'Failed to fetch token volume': 'DATABASE_QUERY',
  'Failed to check graduation status': 'TOKEN_GRADUATION_FAILED',
  'Failed to get ready tokens': 'DATABASE_QUERY',
  'Failed to run graduation job': 'TOKEN_GRADUATION_FAILED',
  'Failed to get graduation stats': 'DATABASE_QUERY',
  'Failed to get graduation details': 'DATABASE_QUERY',
  'Failed to fetch token analytics': 'DATABASE_QUERY',
  'Failed to update token settings': 'TOKEN_UPDATE_FAILED',
  'Failed to fetch earnings history': 'DATABASE_QUERY',
  'Solscan proxy error': 'SYSTEM_EXTERNAL_SERVICE',
  'Support chat error': 'SYSTEM_EXTERNAL_SERVICE',
  'CORS policy violation': 'NETWORK_CORS',
  'Internal server error': 'SYSTEM',
  'Something went wrong': 'SYSTEM'
};

// ===== UTILITY FUNCTIONS =====

/**
 * Get all JavaScript files in a directory recursively
 */
function getJSFiles(dir) {
  const files = [];
  
  if (!fs.existsSync(dir)) {
    return files;
  }
  
  const items = fs.readdirSync(dir);
  
  for (const item of items) {
    const fullPath = path.join(dir, item);
    const stat = fs.statSync(fullPath);
    
    if (stat.isDirectory()) {
      files.push(...getJSFiles(fullPath));
    } else if (item.endsWith('.js')) {
      files.push(fullPath);
    }
  }
  
  return files;
}

/**
 * Add import statement for standardized error handler
 */
function addErrorHandlerImport(content) {
  const importStatement = "import { sendErrorResponse, ERROR_TYPES } from '../utils/standardizedErrorHandler.js';\n";
  
  // Check if import already exists
  if (content.includes('standardizedErrorHandler')) {
    return content;
  }
  
  // Find the last import statement
  const lines = content.split('\n');
  let lastImportIndex = -1;
  
  for (let i = 0; i < lines.length; i++) {
    if (lines[i].trim().startsWith('import ')) {
      lastImportIndex = i;
    }
  }
  
  // Insert import after the last import statement
  if (lastImportIndex >= 0) {
    lines.splice(lastImportIndex + 1, 0, importStatement);
  } else {
    // If no imports found, add at the beginning
    lines.unshift(importStatement);
  }
  
  return lines.join('\n');
}

/**
 * Replace error response patterns
 */
function replaceErrorPatterns(content) {
  let updatedContent = content;
  
  // Replace simple error patterns
  for (const [pattern, replacement] of Object.entries(ERROR_PATTERN_MAPPINGS)) {
    const regex = new RegExp(pattern.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g');
    updatedContent = updatedContent.replace(regex, replacement);
  }
  
  // Replace specific error messages with proper error types
  for (const [message, errorType] of Object.entries(ERROR_MESSAGE_MAPPINGS)) {
    const pattern = `sendErrorResponse(new Error('${message}')`;
    const replacement = `sendErrorResponse(new Error('${message}'), req, res, { type: ERROR_TYPES.${errorType} })`;
    updatedContent = updatedContent.replace(new RegExp(pattern.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g'), replacement);
  }
  
  // Fix common patterns that need req, res parameters
  updatedContent = updatedContent.replace(
    /sendErrorResponse\(new Error\(([^)]+)\)\)/g,
    'sendErrorResponse(new Error($1), req, res)'
  );
  
  return updatedContent;
}

/**
 * Update error handling middleware
 */
function updateErrorMiddleware(content) {
  // Replace old error handling middleware
  content = content.replace(
    /router\.use\(\(err, req, res, next\) => \{[\s\S]*?res\.status\(500\)\.json\(\{[\s\S]*?\}\)[\s\S]*?\}\);/g,
    'router.use(standardizedErrorHandler);'
  );
  
  // Add import for standardized error handler
  if (content.includes('standardizedErrorHandler')) {
    content = addErrorHandlerImport(content);
  }
  
  return content;
}

/**
 * Process a single file
 */
function processFile(filePath) {
  try {
    
    let content = fs.readFileSync(filePath, 'utf8');
    const originalContent = content;
    
    // Add import statement
    content = addErrorHandlerImport(content);
    
    // Replace error patterns
    content = replaceErrorPatterns(content);
    
    // Update error middleware
    content = updateErrorMiddleware(content);
    
    // Only write if content changed
    if (content !== originalContent) {
      fs.writeFileSync(filePath, content, 'utf8');
      return true;
    } else {
      return false;
    }
    
  } catch (error) {
    console.error(`❌ Error processing ${filePath}:`, error.message);
    return false;
  }
}

/**
 * Create backup of original files
 */
function createBackup(filePath) {
  const backupPath = filePath + '.backup';
  if (!fs.existsSync(backupPath)) {
    fs.copyFileSync(filePath, backupPath);
  }
}

/**
 * Main migration function
 */
function migrateErrorHandling() {
  
  const allFiles = [
    ...getJSFiles(ROUTES_DIR),
    ...getJSFiles(CONTROLLERS_DIR),
    ...getJSFiles(MIDDLEWARE_DIR)
  ];
  
  
  let processedCount = 0;
  let updatedCount = 0;
  
  for (const filePath of allFiles) {
    // Skip backup files and the error handler itself
    if (filePath.includes('.backup') || filePath.includes('standardizedErrorHandler.js')) {
      continue;
    }
    
    // Create backup
    createBackup(filePath);
    
    // Process file
    const wasUpdated = processFile(filePath);
    processedCount++;
    
    if (wasUpdated) {
      updatedCount++;
    }
  }
  
  
  if (updatedCount > 0) {
  } else {
  }
}

/**
 * Dry run mode - show what would be changed without making changes
 */
function dryRun() {
  
  const allFiles = [
    ...getJSFiles(ROUTES_DIR),
    ...getJSFiles(CONTROLLERS_DIR),
    ...getJSFiles(MIDDLEWARE_DIR)
  ];
  
  let wouldUpdateCount = 0;
  
  for (const filePath of allFiles) {
    if (filePath.includes('.backup') || filePath.includes('standardizedErrorHandler.js')) {
      continue;
    }
    
    try {
      const content = fs.readFileSync(filePath, 'utf8');
      
      // Check if file would be updated
      let wouldUpdate = false;
      
      // Check for error response patterns
      for (const pattern of Object.keys(ERROR_PATTERN_MAPPINGS)) {
        if (content.includes(pattern)) {
          wouldUpdate = true;
          break;
        }
      }
      
      // Check for error middleware
      if (content.includes('router.use((err, req, res, next) => {')) {
        wouldUpdate = true;
      }
      
      if (wouldUpdate) {
        wouldUpdateCount++;
      }
      
    } catch (error) {
      console.error(`❌ Error reading ${filePath}:`, error.message);
    }
  }
  
}

// ===== CLI INTERFACE =====

const args = process.argv.slice(2);

if (args.includes('--dry-run') || args.includes('-d')) {
  dryRun();
} else if (args.includes('--help') || args.includes('-h')) {
🔧 Error Handling Migration Script

Usage:
  node migrate-error-handling.js [options]

Options:
  --dry-run, -d    Show what would be changed without making changes
  --help, -h       Show this help message

Examples:
  node migrate-error-handling.js --dry-run
  node migrate-error-handling.js
  `);
} else {
  migrateErrorHandling();
} 