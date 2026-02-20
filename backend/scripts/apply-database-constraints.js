/**
 * Apply Database Constraints Script
 * Safely applies all database constraints for data integrity
 * 
 * Usage: node scripts/apply-database-constraints.js
 */

import mongoose from 'mongoose';
import { 
  createAllConstraints, 
  validateDataIntegrity, 
  getConstraintStatus 
} from '../models/database-constraints.js';
// import logger from '../utils/logger.js'; // Removed unused import

// Configuration
const CONFIG = {
  VALIDATION_TIMEOUT: 30000, // 30 seconds
  CONSTRAINT_TIMEOUT: 60000, // 60 seconds
  DRY_RUN: process.env.DRY_RUN === 'true'
};

/**
 * Pre-validation checks
 */
async function performPreValidation() {
  
  try {
    const User = mongoose.model('User');
    const Token = mongoose.model('Token');
    const UserEarnings = mongoose.model('UserEarnings');
    
    const checks = [];
    
    // Check 1: Database connection
    if (mongoose.connection.readyState !== 1) {
      throw new Error('Database not connected');
    }
    checks.push('✅ Database connection verified');
    
    // Check 2: Collection existence
    const collections = await mongoose.connection.db.listCollections().toArray();
    const requiredCollections = ['users', 'tokens', 'userearnings', 'referralsessions', 'flags', 'referrals', 'tradeevents', 'ratings', 'subscriptions'];
    
    for (const collection of requiredCollections) {
      if (!collections.find(c => c.name === collection)) {
        throw new Error(`Required collection '${collection}' not found`);
      }
    }
    checks.push('✅ All required collections exist');
    
    // Check 3: Basic data integrity
    const userCount = await User.countDocuments();
    const tokenCount = await Token.countDocuments();
    const earningsCount = await UserEarnings.countDocuments();
    
    if (userCount === 0) {
      console.warn('⚠️  No users found in database');
    }
    if (tokenCount === 0) {
      console.warn('⚠️  No tokens found in database');
    }
    
    checks.push(`✅ Data counts: ${userCount} users, ${tokenCount} tokens, ${earningsCount} earnings`);
    
    // Check 4: Existing indexes
    const userIndexes = await User.collection.getIndexes();
    const tokenIndexes = await Token.collection.getIndexes();
    
    
    return {
      success: true,
      checks,
      stats: {
        users: userCount,
        tokens: tokenCount,
        earnings: earningsCount,
        userIndexes: Object.keys(userIndexes).length,
        tokenIndexes: Object.keys(tokenIndexes).length
      }
    };
    
  } catch (error) {
    console.error('❌ Pre-validation failed:', error);
    return {
      success: false,
      error: error.message
    };
  }
}

/**
 * Apply constraints with validation
 */
async function applyConstraints() {
  
  try {
    const startTime = Date.now();
    
    if (CONFIG.DRY_RUN) {
      
      const status = await getConstraintStatus();
      
      return {
        success: true,
        dryRun: true,
        status
      };
    }
    
    // Apply all constraints
    const result = await createAllConstraints();
    
    if (!result.success) {
      throw new Error(result.error);
    }
    
    const endTime = Date.now();
    const duration = endTime - startTime;
    
    
    return {
      success: true,
      duration,
      integrityResult: result.integrityResult
    };
    
  } catch (error) {
    console.error('❌ Error applying constraints:', error);
    return {
      success: false,
      error: error.message
    };
  }
}

/**
 * Post-validation checks
 */
async function performPostValidation() {
  
  try {
    const User = mongoose.model('User');
    const Token = mongoose.model('Token');
    
    const validations = [];
    
    // Validation 1: Data integrity
    const integrityResult = await validateDataIntegrity();
    validations.push(`✅ Data integrity: ${integrityResult.valid ? 'PASSED' : 'FAILED'}`);
    
    if (!integrityResult.valid) {
    }
    
    // Validation 2: Index verification
    const userIndexes = await User.collection.getIndexes();
    const tokenIndexes = await Token.collection.getIndexes();
    
    validations.push(`✅ Indexes verified: ${Object.keys(userIndexes).length} user indexes, ${Object.keys(tokenIndexes).length} token indexes`);
    
    // Validation 3: Constraint status
    const status = await getConstraintStatus();
    validations.push(`✅ Constraint status: ${status.foreignKeys} foreign keys, ${status.uniqueConstraints} unique constraints`);
    
    // Validation 4: Sample queries
    const sampleUser = await User.findOne().limit(1);
    const sampleToken = await Token.findOne().limit(1);
    
    if (sampleUser) {
      validations.push('✅ User queries working');
    }
    if (sampleToken) {
      validations.push('✅ Token queries working');
    }
    
    return {
      success: true,
      validations,
      integrityResult,
      status
    };
    
  } catch (error) {
    console.error('❌ Post-validation failed:', error);
    return {
      success: false,
      error: error.message
    };
  }
}

/**
 * Generate constraint report
 */
async function generateConstraintReport() {
  
  try {
    const User = mongoose.model('User');
    const Token = mongoose.model('Token');
    const UserEarnings = mongoose.model('UserEarnings');
    const ReferralSession = mongoose.model('ReferralSession');
    const Flag = mongoose.model('Flag');
    
    const report = {
      timestamp: new Date().toISOString(),
      database: mongoose.connection.db.databaseName,
      collections: {},
      constraints: {},
      recommendations: []
    };
    
    // Collection statistics
    report.collections.users = await User.countDocuments();
    report.collections.tokens = await Token.countDocuments();
    report.collections.userearnings = await UserEarnings.countDocuments();
    report.collections.referralsessions = await ReferralSession.countDocuments();
    report.collections.flags = await Flag.countDocuments();
    
    // Index statistics
    const userIndexes = await User.collection.getIndexes();
    const tokenIndexes = await Token.collection.getIndexes();
    const earningsIndexes = await UserEarnings.collection.getIndexes();
    
    report.constraints.indexes = {
      users: Object.keys(userIndexes).length,
      tokens: Object.keys(tokenIndexes).length,
      userearnings: Object.keys(earningsIndexes).length
    };
    
    // Constraint status
    const status = await getConstraintStatus();
    report.constraints.status = status;
    
    // Data integrity check
    const integrityResult = await validateDataIntegrity();
    report.constraints.integrity = integrityResult;
    
    // Recommendations
    if (!integrityResult.valid) {
      report.recommendations.push('Fix data integrity issues before applying constraints');
    }
    
    if (report.collections.users === 0) {
      report.recommendations.push('Consider adding sample data for testing');
    }
    
    if (report.constraints.indexes.users < 10) {
      report.recommendations.push('Consider adding more indexes for better performance');
    }
    
    return report;
    
  } catch (error) {
    console.error('❌ Error generating report:', error);
    return {
      error: error.message
    };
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
    
    
    // Step 1: Pre-validation
    const preValidation = await performPreValidation();
    
    if (!preValidation.success) {
      console.error('❌ Pre-validation failed. Exiting.');
      process.exit(1);
    }
    
    
    // Step 2: Generate report
    const report = await generateConstraintReport();
    
    if (report.error) {
      console.error('❌ Report generation failed:', report.error);
    } else {
      
      if (report.recommendations.length > 0) {
      }
    }
    
    // Step 3: Apply constraints
    const constraintResult = await applyConstraints();
    
    if (!constraintResult.success) {
      console.error('❌ Constraint application failed. Exiting.');
      process.exit(1);
    }
    
    if (constraintResult.dryRun) {
    } else {
    }
    
    // Step 4: Post-validation
    const postValidation = await performPostValidation();
    
    if (!postValidation.success) {
      console.error('❌ Post-validation failed:', postValidation.error);
    } else {
    }
    
    // Summary
    
    if (constraintResult.dryRun) {
    } else {
    }
    
    if (postValidation.integrityResult && !postValidation.integrityResult.valid) {
      process.exit(1);
    }
    
    process.exit(0);
    
  } catch (error) {
    console.error('❌ Script failed:', error);
    process.exit(1);
  }
}

// Run the script
if (import.meta.url === `file://${process.argv[1]}`) {
  main();
}

export { 
  performPreValidation, 
  applyConstraints, 
  performPostValidation, 
  generateConstraintReport 
}; 