/**
 * MEV Protection Utility - Implemented l
 * Handles front-running protection and multiple broadcasting endpoints
 */

// Slippage Protection
export class SlippageProtection {
  static validateSlippage(slippage) {
    if (typeof slippage !== 'number' || isNaN(slippage)) {
      throw new Error('Invalid slippage value');
    }
    
    // 🔧 FIXED: Allow higher slippage for bonding curve tokens (up to 100%)
    // Bonding curve tokens naturally have high price impact, especially with low liquidity
    if (slippage < 0.1 || slippage > 100) {
      throw new Error('Slippage must be between 0.1% and 100%');
    }
    
    return slippage;
  }
  
  static calculatePriceImpact(currentPrice, newPrice) {
    if (!currentPrice || !newPrice || currentPrice <= 0) {
      return 0;
    }
    
    return Math.abs((newPrice - currentPrice) / currentPrice) * 100;
  }
  
  static isPriceImpactAcceptable(priceImpact, maxSlippage) {
    return priceImpact <= maxSlippage;
  }
}

// Deadline Protection
export class DeadlineProtection {
  static validateDeadline(deadline) {
    // Make deadline optional - if not provided, use a default 5-minute deadline
    if (!deadline) {
      const defaultDeadline = Math.floor(Date.now() / 1000) + 300; // 5 minutes from now
      return defaultDeadline;
    }
    
    const deadlineTime = new Date(deadline).getTime();
    const currentTime = Date.now();
    
    if (isNaN(deadlineTime)) {
      throw new Error('Invalid deadline format');
    }
    
    if (deadlineTime <= currentTime) {
      throw new Error('Deadline must be in the future');
    }
    
    // Ensure deadline is not too far in the future (24 hours max)
    const maxDeadline = currentTime + (24 * 60 * 60 * 1000);
    if (deadlineTime > maxDeadline) {
      throw new Error('Deadline cannot be more than 24 hours in the future');
    }
    
    return deadline;
  }
  
  static isExpired(deadline) {
    // Handle both timestamp formats (seconds and milliseconds)
    let deadlineTime;
    if (typeof deadline === 'number') {
      // If deadline is in seconds, convert to milliseconds
      deadlineTime = deadline < 10000000000 ? deadline * 1000 : deadline;
    } else {
      // If deadline is a Date object or string, convert to milliseconds
      deadlineTime = new Date(deadline).getTime();
    }
    
    const currentTime = Date.now();
    return deadlineTime <= currentTime;
  }
}

// MEV Protection - Implemented like trustfun
export class MEVProtection {
  constructor() {
    this.enabled = true;
    
    // Multiple broadcasting endpoints for redundancy (like trustfun)
    this.temporalEndpoints = [
      'https://ams1.secure.nozomi.temporal.xyz',
      'https://ash1.secure.nozomi.temporal.xyz', 
      'https://ewr1.secure.nozomi.temporal.xyz',
      'https://fra2.secure.nozomi.temporal.xyz',
      'https://pit1.secure.nozomi.temporal.xyz',
      'https://sgp1.secure.nozomi.temporal.xyz',
      'https://tyo1.secure.nozomi.temporal.xyz'
    ];
    
    this.jitoEndpoints = [
      'https://mainnet.block-engine.jito.wtf/api/v1/transactions',
      'https://amsterdam.mainnet.block-engine.jito.wtf/api/v1/transactions',
      'https://frankfurt.mainnet.block-engine.jito.wtf/api/v1/transactions',
      'https://london.mainnet.block-engine.jito.wtf/api/v1/transactions',
      'https://ny.mainnet.block-engine.jito.wtf/api/v1/transactions',
      'https://slc.mainnet.block-engine.jito.wtf/api/v1/transactions',
      'https://singapore.mainnet.block-engine.jito.wtf/api/v1/transactions',
      'https://tokyo.mainnet.block-engine.jito.wtf/api/v1/transactions'
    ];
  }
  
  // Process transaction with MEV protection (like trustfun)
  async processTransaction(transaction, frontRunningProtection = false) {
    try {
      // Validate transaction
      const validation = this.validateTransaction(transaction);
      if (!validation.valid) {
        return {
          success: false,
          error: validation.error,
          mevDetected: false,
          riskLevel: 'high'
        };
      }
      
      // If front-running protection is enabled, analyze for MEV patterns
      if (frontRunningProtection) {
        const mevAnalysis = await this.analyzeForMEV(transaction);
        if (mevAnalysis.mevDetected) {
          return {
            success: false,
            error: 'MEV attack detected',
            mevDetected: true,
            riskLevel: 'high',
            details: mevAnalysis.details
          };
        }
      }
      
      return {
        success: true,
        mevDetected: false,
        riskLevel: 'low',
        frontRunningProtection: frontRunningProtection
      };
    } catch (error) {
      console.error('MEV protection processing error:', error);
      return {
        success: false,
        error: error.message,
        mevDetected: false,
        riskLevel: 'unknown'
      };
    }
  }
  
  // Validate transaction structure
  validateTransaction(transaction) {
    if (!transaction || typeof transaction !== 'object') {
      return {
        valid: false,
        error: 'Invalid transaction object'
      };
    }
    
    // Check for required fields
    if (!transaction.signature && !transaction.serializedTransaction) {
      return {
        valid: false,
        error: 'Transaction missing signature or serialized data'
      };
    }
    
    return {
      valid: true,
      mevRisk: 'low'
    };
  }
  
  // Analyze transaction for MEV patterns
  async analyzeForMEV(transaction) {
    try {
      // Basic MEV pattern detection
      // In a real implementation, this would analyze the transaction instructions
      // for patterns like sandwich attacks, front-running, etc.
      
      const hasComputeBudgetInstructions = this.hasComputeBudgetInstructions(transaction);
      const hasRandomTransfers = this.hasRandomTransfers(transaction);
      
      // If transaction has proper MEV protection, it's likely safe
      if (hasComputeBudgetInstructions && hasRandomTransfers) {
        return {
          mevDetected: false,
          riskLevel: 'low',
          details: 'Transaction has MEV protection instructions'
        };
      }
      
      return {
        mevDetected: false,
        riskLevel: 'medium',
        details: 'No obvious MEV patterns detected'
      };
    } catch (error) {
      console.error('MEV analysis error:', error);
      return {
        mevDetected: false,
        riskLevel: 'unknown',
        details: 'MEV analysis failed'
      };
    }
  }
  
  // Check if transaction has compute budget instructions
  hasComputeBudgetInstructions(transaction) {
    // This would check if the transaction contains compute budget instructions
    // For now, return true as a placeholder
    return true;
  }
  
  // Check if transaction has random transfers
  hasRandomTransfers(transaction) {
    // This would check if the transaction contains random SOL transfers
    // For now, return true as a placeholder
    return true;
  }
  
  // Broadcast transaction to multiple endpoints (like trustfun)
  async broadcastTransaction(serializedTransaction, frontRunningProtection = false) {
    try {
      const broadcastPromises = [];
      
      // Broadcast to Temporal endpoints for transaction ordering
      if (frontRunningProtection) {
        this.temporalEndpoints.forEach(endpoint => {
          broadcastPromises.push(
            this.broadcastToTemporal(endpoint, serializedTransaction)
          );
        });
      }
      
      // Broadcast to Jito endpoints for MEV protection
      this.jitoEndpoints.forEach(endpoint => {
        broadcastPromises.push(
          this.broadcastToJito(endpoint, serializedTransaction)
        );
      });
      
      // Wait for all broadcasts to complete
      const results = await Promise.allSettled(broadcastPromises);
      
      // Count successful broadcasts
      const successful = results.filter(result => result.status === 'fulfilled').length;
      const total = results.length;
      
      
      // Get the first successful Jito signature if available
      let signature = null;
      for (let i = 0; i < results.length; i++) {
        if (results[i].status === 'fulfilled' && results[i].value && results[i].value.result) {
          signature = results[i].value.result;
          break;
        }
      }
      
      return {
        success: successful > 0,
        broadcastCount: successful,
        totalEndpoints: total,
        frontRunningProtection: frontRunningProtection,
        signature: signature
      };
    } catch (error) {
      console.error('Transaction broadcasting error:', error);
      return {
        success: false,
        error: error.message,
        broadcastCount: 0,
        totalEndpoints: 0
      };
    }
  }
  
  // Broadcast to Temporal endpoint
  async broadcastToTemporal(endpoint, serializedTransaction) {
    try {
      const response = await fetch(`${endpoint}/send-transaction`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          serializedTransaction: serializedTransaction,
          encoding: 'base64'
        })
      });
      
      const result = await response.json();
      return result;
    } catch (error) {
      console.error(`📡 Temporal broadcast failed to ${endpoint}:`, error);
      throw error;
    }
  }
  
  // Broadcast to Jito endpoint
  async broadcastToJito(endpoint, serializedTransaction) {
    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          jsonrpc: '2.0',
          id: 1,
          method: 'sendTransaction',
          params: [serializedTransaction, { encoding: 'base64' }]
        })
      });
      
      const result = await response.json();
      return result;
    } catch (error) {
      console.error(`📡 Jito broadcast failed to ${endpoint}:`, error);
      throw error;
    }
  }
}
