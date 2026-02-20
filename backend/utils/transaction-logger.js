import { SendTransactionError } from '@solana/web3.js';

/**
 * Enhanced transaction error logger that captures detailed Solana program logs
 * from failed transactions, including both Anchor and web3.js errors.
 */
class TransactionLogger {
  /**
   * Log detailed transaction error information
   * @param {Error} error - The caught error
   * @param {Object} connection - Solana connection object
   * @param {Object} context - Additional context (optional)
   */
  static async logTransactionError(error, connection, context = {}) {
    console.error('\n🚨 === TRANSACTION ERROR DETAILS === 🚨');
    console.error(`📅 Timestamp: ${new Date().toISOString()}`);
    
    if (context.transactionType) {
      console.error(`🔄 Transaction Type: ${context.transactionType}`);
    }
    if (context.wallet) {
      console.error(`👛 Wallet: ${context.wallet}`);
    }
    if (context.tokenMint) {
      console.error(`🪙 Token Mint: ${context.tokenMint}`);
    }
    
    console.error(`\n❌ Error Type: ${error.constructor.name}`);
    console.error(`❌ Error Message: ${error.message}`);
    
    // Handle SendTransactionError (web3.js)
    if (error instanceof SendTransactionError) {
      console.error('\n🔍 === WEB3.JS TRANSACTION LOGS ===');
      try {
        const logs = await error.getLogs(connection);
        if (logs && logs.length > 0) {
          console.error('📋 Program Logs:');
          logs.forEach((log, index) => {
            console.error(`  ${index + 1}. ${log}`);
          });
        } else {
          console.error('⚠️  No program logs found');
        }
      } catch (logError) {
        console.error('❌ Failed to fetch logs:', logError.message);
      }
    }
    
    // Handle Anchor errors
    if (error.logs && Array.isArray(error.logs)) {
      console.error('\n🔍 === ANCHOR TRANSACTION LOGS ===');
      console.error('📋 Program Logs:');
      error.logs.forEach((log, index) => {
        console.error(`  ${index + 1}. ${log}`);
      });
    }
    
    // Handle custom program errors
    if (error.programErrorStack) {
      console.error('\n🔍 === PROGRAM ERROR STACK ===');
      console.error('📋 Error Stack:');
      if (error.programErrorStack.stack && error.programErrorStack.stack.length > 0) {
        error.programErrorStack.stack.forEach((item, index) => {
          console.error(`  ${index + 1}. ${JSON.stringify(item)}`);
        });
      } else {
        console.error('  ⚠️  Empty program error stack');
      }
    }
    
    // Handle transaction logs if available
    if (error.transactionLogs && Array.isArray(error.transactionLogs)) {
      console.error('\n🔍 === TRANSACTION LOGS ===');
      console.error('📋 Full Transaction Logs:');
      error.transactionLogs.forEach((log, index) => {
        console.error(`  ${index + 1}. ${log}`);
      });
    }
    
    // Handle simulation error details
    if (error.transactionMessage) {
      console.error('\n🔍 === SIMULATION ERROR ===');
      console.error(`📋 Message: ${error.transactionMessage}`);
    }
    
    // Log the full error object for debugging
    console.error('\n🔍 === FULL ERROR OBJECT ===');
    console.error(JSON.stringify(error, Object.getOwnPropertyNames(error), 2));
    
    console.error('\n🚨 === END TRANSACTION ERROR DETAILS === 🚨\n');
  }
  
  /**
   * Enhanced error handler for Anchor program calls
   * @param {Function} programCall - The Anchor program method call
   * @param {Object} connection - Solana connection object
   * @param {Object} context - Additional context
   */
  static async executeWithLogging(programCall, connection, context = {}) {
    try {
      return await programCall();
    } catch (error) {
      await this.logTransactionError(error, connection, context);
      throw error;
    }
  }
  
  /**
   * Enhanced error handler for web3.js transaction sending
   * @param {Function} sendFunction - The transaction sending function
   * @param {Object} connection - Solana connection object
   * @param {Object} context - Additional context
   */
  static async sendWithLogging(sendFunction, connection, context = {}) {
    try {
      return await sendFunction();
    } catch (error) {
      await this.logTransactionError(error, connection, context);
      throw error;
    }
  }
  
  /**
   * Parse and analyze transaction logs for common issues
   * @param {Array} logs - Transaction logs array
   * @returns {Object} Analysis results
   */
  static analyzeLogs(logs) {
    if (!logs || !Array.isArray(logs)) {
      return { error: 'No logs provided' };
    }
    
    const analysis = {
      programInvocations: [],
      errors: [],
      warnings: [],
      events: [],
      computeUnits: [],
      suggestions: []
    };
    
    logs.forEach((log, index) => {
      // Track program invocations
      if (log.includes('Program') && log.includes('invoke')) {
        analysis.programInvocations.push({
          index,
          log,
          programId: log.match(/Program ([A-Za-z0-9]+) invoke/)?.[1]
        });
      }
      
      // Track errors
      if (log.includes('failed') || log.includes('error') || log.includes('Error')) {
        analysis.errors.push({ index, log });
      }
      
      // Track warnings
      if (log.includes('WARN') || log.includes('warning')) {
        analysis.warnings.push({ index, log });
      }
      
      // Track events
      if (log.includes('EVENT:')) {
        analysis.events.push({ index, log });
      }
      
      // Track compute unit usage
      if (log.includes('consumed') && log.includes('compute units')) {
        analysis.computeUnits.push({ index, log });
      }
    });
    
    // Generate suggestions based on common patterns
    if (analysis.errors.some(e => e.log.includes('insufficient funds for rent'))) {
      analysis.suggestions.push('💡 Add more SOL for account rent exemption');
    }
    
    if (analysis.errors.some(e => e.log.includes('signer privilege escalated'))) {
      analysis.suggestions.push('💡 Check PDA derivation and signer constraints');
    }
    
    if (analysis.errors.some(e => e.log.includes('AccountNotInitialized'))) {
      analysis.suggestions.push('💡 Account not initialized - check if it exists');
    }
    
    if (analysis.errors.some(e => e.log.includes('InvalidAccountData'))) {
      analysis.suggestions.push('💡 Account data format mismatch - check struct definition');
    }
    
    return analysis;
  }
  
  /**
   * Log transaction analysis
   * @param {Array} logs - Transaction logs
   * @param {Object} context - Additional context
   */
  static logAnalysis(logs, context = {}) {
    console.error('\n🔍 === TRANSACTION ANALYSIS ===');
    
    const analysis = this.analyzeLogs(logs);
    
    if (analysis.programInvocations.length > 0) {
      console.error('\n📋 Program Invocations:');
      analysis.programInvocations.forEach(inv => {
        console.error(`  • ${inv.programId} (at log ${inv.index})`);
      });
    }
    
    if (analysis.errors.length > 0) {
      console.error('\n❌ Errors Found:');
      analysis.errors.forEach(err => {
        console.error(`  • Log ${err.index}: ${err.log}`);
      });
    }
    
    if (analysis.warnings.length > 0) {
      console.error('\n⚠️  Warnings:');
      analysis.warnings.forEach(warn => {
        console.error(`  • Log ${warn.index}: ${warn.log}`);
      });
    }
    
    if (analysis.events.length > 0) {
      console.error('\n📢 Events:');
      analysis.events.forEach(event => {
        console.error(`  • Log ${event.index}: ${event.log}`);
      });
    }
    
    if (analysis.computeUnits.length > 0) {
      console.error('\n⚡ Compute Units:');
      analysis.computeUnits.forEach(compute => {
        console.error(`  • Log ${compute.index}: ${compute.log}`);
      });
    }
    
    if (analysis.suggestions.length > 0) {
      console.error('\n💡 Suggestions:');
      analysis.suggestions.forEach(suggestion => {
        console.error(`  • ${suggestion}`);
      });
    }
    
    console.error('\n🔍 === END ANALYSIS ===\n');
  }
}

export default TransactionLogger;
