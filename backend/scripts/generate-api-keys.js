#!/usr/bin/env node

/**
 * Generate API Keys Script
 * 
 * This script generates secure API keys for mobile apps and API tools
 * that need to bypass CORS restrictions while maintaining security.
 * 
 * Usage:
 *   node scripts/generate-api-keys.js [type] [count]
 * 
 * Examples:
 *   node scripts/generate-api-keys.js mobile 2
 *   node scripts/generate-api-keys.js api 1
 *   node scripts/generate-api-keys.js
 */

import { setupApiKeys } from '../middleware/apiKeyAuth.js';

const type = process.argv[2] || 'api';
const count = parseInt(process.argv[3]) || 1;

// Validate input
if (!['mobile', 'api'].includes(type)) {
  console.error('❌ Invalid type. Use "mobile" or "api"');
  process.exit(1);
}

if (count < 1 || count > 10) {
  console.error('❌ Invalid count. Use 1-10');
  process.exit(1);
}


try {
  // Generate API keys
  const keys = setupApiKeys(type, count);
  
  
  if (type === 'mobile') {
  } else {
  }
  
  
  
  
} catch (error) {
  console.error('❌ Error generating API keys:', error.message);
  process.exit(1);
} 