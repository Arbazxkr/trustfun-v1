/**
 * Create User Model Indexes Script
 * Safely creates all compound indexes for optimal query performance
 * 
 * Usage: node scripts/create-user-indexes.js
 */

import mongoose from 'mongoose';
import User from '../models/User.js';
// import logger from '../utils/logger.js'; // Removed unused import

// Index definitions with background creation options
const INDEXES = [
  // 1. Referral System Indexes
  { 
    name: 'referredBy_createdAt_desc',
    keys: { referredBy: 1, createdAt: -1 },
    options: { background: true }
  },
  { 
    name: 'referredBy_isActive',
    keys: { referredBy: 1, isActive: 1 },
    options: { background: true }
  },
  { 
    name: 'referredBy_joinedAt_desc',
    keys: { referredBy: 1, joinedAt: -1 },
    options: { background: true }
  },

  // 2. Authentication & Security Indexes
  { 
    name: 'email_isActive',
    keys: { email: 1, isActive: 1 },
    options: { background: true }
  },
  { 
    name: 'wallet_isActive',
    keys: { wallet: 1, isActive: 1 },
    options: { background: true }
  },
  { 
    name: 'username_isActive',
    keys: { username: 1, isActive: 1 },
    options: { background: true }
  },
  { 
    name: 'email_emailVerified',
    keys: { email: 1, emailVerified: 1 },
    options: { background: true }
  },
  { 
    name: 'isActive_isVerified',
    keys: { isActive: 1, isVerified: 1 },
    options: { background: true }
  },

  // 3. Admin & Role-Based Indexes
  { 
    name: 'roles_isActive',
    keys: { roles: 1, isActive: 1 },
    options: { background: true }
  },
  { 
    name: 'roles_createdAt_desc',
    keys: { roles: 1, createdAt: -1 },
    options: { background: true }
  },
  { 
    name: 'permissions_isActive',
    keys: { permissions: 1, isActive: 1 },
    options: { background: true }
  },
  { 
    name: 'roles_permissions',
    keys: { roles: 1, permissions: 1 },
    options: { background: true }
  },

  // 4. User Statistics & Analytics Indexes
  { 
    name: 'totalVolume_desc_isActive',
    keys: { totalVolume: -1, isActive: 1 },
    options: { background: true }
  },
  { 
    name: 'tokensCreated_desc_isActive',
    keys: { tokensCreated: -1, isActive: 1 },
    options: { background: true }
  },

  { 
    name: 'referralEarnings_desc_isActive',
    keys: { referralEarnings: -1, isActive: 1 },
    options: { background: true }
  },

  // 5. Time-Based Indexes
  { 
    name: 'createdAt_desc_isActive',
    keys: { createdAt: -1, isActive: 1 },
    options: { background: true }
  },
  { 
    name: 'updatedAt_desc_isActive',
    keys: { updatedAt: -1, isActive: 1 },
    options: { background: true }
  },
  { 
    name: 'lastLogin_desc_isActive',
    keys: { lastLogin: -1, isActive: 1 },
    options: { background: true }
  },
  { 
    name: 'joinedAt_desc_isActive',
    keys: { joinedAt: -1, isActive: 1 },
    options: { background: true }
  },

  // 6. Referral Analytics Indexes
  { 
    name: 'referredBy_referralEarnings_desc',
    keys: { referredBy: 1, referralEarnings: -1 },
    options: { background: true }
  },
  { 
    name: 'referredBy_totalVolume_desc',
    keys: { referredBy: 1, totalVolume: -1 },
    options: { background: true }
  },
  { 
    name: 'referralCode_isActive',
    keys: { referralCode: 1, isActive: 1 },
    options: { background: true }
  },

  // 7. Security & Abuse Prevention Indexes
  { 
    name: 'loginAttempts_desc_isActive',
    keys: { loginAttempts: -1, isActive: 1 },
    options: { background: true }
  },
  { 
    name: 'lockUntil_isActive',
    keys: { lockUntil: 1, isActive: 1 },
    options: { background: true }
  },
  { 
    name: 'ip_createdAt_desc',
    keys: { ip: 1, createdAt: -1 },
    options: { background: true }
  },
  { 
    name: 'userAgent_createdAt_desc',
    keys: { userAgent: 1, createdAt: -1 },
    options: { background: true }
  },

  // 8. Performance Optimization Indexes
  { 
    name: 'wallet_referredBy',
    keys: { wallet: 1, referredBy: 1 },
    options: { background: true }
  },
  { 
    name: 'username_referralCode',
    keys: { username: 1, referralCode: 1 },
    options: { background: true }
  },
  { 
    name: 'email_wallet',
    keys: { email: 1, wallet: 1 },
    options: { background: true }
  },

  // 9. Aggregation Support Indexes
  { 
    name: 'isActive_roles_createdAt_desc',
    keys: { isActive: 1, roles: 1, createdAt: -1 },
    options: { background: true }
  },
  { 
    name: 'referredBy_isActive_createdAt_desc',
    keys: { referredBy: 1, isActive: 1, createdAt: -1 },
    options: { background: true }
  },
  { 
    name: 'roles_isActive_totalVolume_desc',
    keys: { roles: 1, isActive: 1, totalVolume: -1 },
    options: { background: true }
  }
];

/**
 * Create indexes with proper error handling and logging
 */
async function createIndexes() {
  try {
    
    const results = {
      created: 0,
      alreadyExists: 0,
      failed: 0,
      errors: []
    };

    // Get existing indexes
    const existingIndexes = await User.collection.getIndexes();
    const existingIndexNames = Object.keys(existingIndexes);


    // Create each index
    for (const indexDef of INDEXES) {
      try {
        
        // Check if index already exists
        if (existingIndexNames.includes(indexDef.name)) {
          results.alreadyExists++;
          continue;
        }

        // Create index
        await User.collection.createIndex(indexDef.keys, {
          ...indexDef.options,
          name: indexDef.name
        });

        results.created++;

        // Small delay to prevent overwhelming the database
        await new Promise(resolve => setTimeout(resolve, 100));

      } catch (error) {
        console.error(`   ❌ Failed to create index ${indexDef.name}:`, error.message);
        results.failed++;
        results.errors.push({
          index: indexDef.name,
          error: error.message
        });
      }
    }

    // Summary
    
    if (results.errors.length > 0) {
      results.errors.forEach(error => {
      });
    }

    // Verify indexes
    const finalIndexes = await User.collection.getIndexes();
    
    // Show new indexes
    const newIndexes = Object.keys(finalIndexes).filter(name => 
      !existingIndexNames.includes(name)
    );
    
    if (newIndexes.length > 0) {
    }

    return results;

  } catch (error) {
    console.error('❌ Fatal error during index creation:', error);
    throw error;
  }
}

/**
 * Check index performance and usage
 */
async function analyzeIndexes() {
  try {
    
    // Get index stats
    const stats = await User.collection.stats();

    // Get index details
    const indexes = await User.collection.getIndexes();
    
    for (const [name, index] of Object.entries(indexes)) {
    }

  } catch (error) {
    console.error('❌ Error analyzing indexes:', error);
  }
}

/**
 * Main execution function
 */
async function main() {
  try {
    // Check if MongoDB is connected
    if (mongoose.connection.readyState !== 1) {
      await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/trustfun');
    }


    // Create indexes
    const results = await createIndexes();
    
    // Analyze performance
    await analyzeIndexes();

    // Exit with appropriate code
    if (results.failed > 0) {
      process.exit(1);
    } else {
      process.exit(0);
    }

  } catch (error) {
    console.error('❌ Script failed:', error);
    process.exit(1);
  }
}

// Run the script
if (import.meta.url === `file://${process.argv[1]}`) {
  main();
}

export { createIndexes, analyzeIndexes }; 