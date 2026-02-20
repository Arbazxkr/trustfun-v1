/**
 * Error Message Mapper for TrustFun
 * Maps numeric error codes from on-chain program to detailed human-readable messages
 */

class ErrorMessageMapper {
  constructor() {
    this.errorMessages = {
      // General errors (E000-E099)
      'E000': {
        title: 'Unknown Error',
        message: 'An unexpected error occurred. Please try again.',
        severity: 'ERROR',
        category: 'GENERAL'
      },
      'E001': {
        title: 'Invalid Input',
        message: 'The provided input is invalid or malformed.',
        severity: 'ERROR',
        category: 'VALIDATION'
      },
      'E002': {
        title: 'Insufficient Funds',
        message: 'Your wallet does not have enough SOL to complete this transaction.',
        severity: 'ERROR',
        category: 'BALANCE'
      },
      'E003': {
        title: 'Transaction Failed',
        message: 'The blockchain transaction failed. Please check your network connection and try again.',
        severity: 'ERROR',
        category: 'TRANSACTION'
      },

      // Authority errors (E100-E199)
      'E100': {
        title: 'Unauthorized Action',
        message: 'You are not authorized to perform this action.',
        severity: 'ERROR',
        category: 'AUTHORITY'
      },
      'E101': {
        title: 'Invalid Authority',
        message: 'The authority provided is not valid for this operation.',
        severity: 'ERROR',
        category: 'AUTHORITY'
      },
      'E102': {
        title: 'Authority Expired',
        message: 'The authority has expired and cannot be used.',
        severity: 'ERROR',
        category: 'AUTHORITY'
      },
      'E103': {
        title: 'Mint Authority Revoked',
        message: 'The mint authority has been revoked for security reasons.',
        severity: 'ERROR',
        category: 'AUTHORITY'
      },
      'E104': {
        title: 'Admin Authority Required',
        message: 'This action requires admin authority.',
        severity: 'ERROR',
        category: 'AUTHORITY'
      },
      'E105': {
        title: 'Creator Authority Required',
        message: 'This action requires creator authority.',
        severity: 'ERROR',
        category: 'AUTHORITY'
      },

      // Bonding curve errors (E200-E299)
      'E200': {
        title: 'Curve Not Initialized',
        message: 'The bonding curve has not been initialized yet.',
        severity: 'ERROR',
        category: 'CURVE'
      },
      'E201': {
        title: 'Curve Already Initialized',
        message: 'The bonding curve has already been initialized.',
        severity: 'ERROR',
        category: 'CURVE'
      },
      'E202': {
        title: 'Invalid Curve Parameters',
        message: 'The bonding curve parameters are invalid.',
        severity: 'ERROR',
        category: 'CURVE'
      },
      'E203': {
        title: 'Insufficient Liquidity',
        message: 'There is not enough liquidity in the curve for this transaction.',
        severity: 'ERROR',
        category: 'CURVE'
      },
      'E204': {
        title: 'Curve Paused',
        message: 'Trading on this curve is currently paused.',
        severity: 'ERROR',
        category: 'CURVE'
      },
      'E205': {
        title: 'Curve Graduated',
        message: 'This curve has graduated to Raydium and is no longer available for direct trading.',
        severity: 'INFO',
        category: 'CURVE'
      },
      'E206': {
        title: 'Curve Migrated',
        message: 'This curve has been migrated to a DEX.',
        severity: 'INFO',
        category: 'CURVE'
      },

      // Token errors (E300-E399)
      'E300': {
        title: 'Token Not Found',
        message: 'The specified token does not exist.',
        severity: 'ERROR',
        category: 'TOKEN'
      },
      'E301': {
        title: 'Token Already Exists',
        message: 'A token with this mint address already exists.',
        severity: 'ERROR',
        category: 'TOKEN'
      },
      'E302': {
        title: 'Invalid Token Mint',
        message: 'The token mint address is invalid.',
        severity: 'ERROR',
        category: 'TOKEN'
      },
      'E303': {
        title: 'Insufficient Token Balance',
        message: 'You do not have enough tokens to complete this transaction.',
        severity: 'ERROR',
        category: 'TOKEN'
      },
      'E304': {
        title: 'Token Account Not Found',
        message: 'The token account does not exist.',
        severity: 'ERROR',
        category: 'TOKEN'
      },
      'E305': {
        title: 'Token Transfer Failed',
        message: 'The token transfer failed. Please try again.',
        severity: 'ERROR',
        category: 'TOKEN'
      },

      // Fee errors (E400-E499)
      'E400': {
        title: 'Invalid Fee Structure',
        message: 'The fee structure is invalid.',
        severity: 'ERROR',
        category: 'FEES'
      },
      'E401': {
        title: 'Fee Calculation Error',
        message: 'There was an error calculating the fees.',
        severity: 'ERROR',
        category: 'FEES'
      },
      'E402': {
        title: 'Fee Distribution Failed',
        message: 'The fee distribution failed.',
        severity: 'ERROR',
        category: 'FEES'
      },
      'E403': {
        title: 'Invalid Referrer',
        message: 'The referrer address is invalid.',
        severity: 'ERROR',
        category: 'FEES'
      },

      // Security errors (E500-E599)
      'E500': {
        severity: 'WARNING',
        category: 'SECURITY'
      },
      'E501': {
        title: 'Suspicious Activity',
        message: 'Suspicious activity was detected. Please contact support if this is an error.',
        severity: 'WARNING',
        category: 'SECURITY'
      },
      'E502': {
        title: 'Rate Limit Exceeded',
        message: 'You have exceeded the rate limit. Please wait before trying again.',
        severity: 'WARNING',
        category: 'SECURITY'
      },
      'E503': {
        title: 'Invalid Signature',
        message: 'The transaction signature is invalid.',
        severity: 'ERROR',
        category: 'SECURITY'
      },
      'E504': {
        title: 'Transaction Replay Attack',
        message: 'A transaction replay attack was detected.',
        severity: 'ERROR',
        category: 'SECURITY'
      },

      // Validation errors (E600-E699)
      'E600': {
        title: 'Amount Too Small',
        message: 'The transaction amount is too small.',
        severity: 'ERROR',
        category: 'VALIDATION'
      },
      'E601': {
        title: 'Amount Too Large',
        message: 'The transaction amount exceeds the maximum allowed.',
        severity: 'ERROR',
        category: 'VALIDATION'
      },
      'E602': {
        title: 'Invalid Address',
        message: 'The provided address is invalid.',
        severity: 'ERROR',
        category: 'VALIDATION'
      },
      'E603': {
        title: 'Invalid Timestamp',
        message: 'The timestamp is invalid or expired.',
        severity: 'ERROR',
        category: 'VALIDATION'
      },
      'E604': {
        title: 'Invalid Nonce',
        message: 'The nonce is invalid or has already been used.',
        severity: 'ERROR',
        category: 'VALIDATION'
      },

      // Graduation errors (E700-E799)
      'E700': {
        title: 'Not Eligible for Graduation',
        message: 'This curve is not eligible for graduation yet.',
        severity: 'INFO',
        category: 'GRADUATION'
      },
      'E701': {
        title: 'Graduation in Progress',
        message: 'Graduation is already in progress for this curve.',
        severity: 'INFO',
        category: 'GRADUATION'
      },
      'E702': {
        title: 'Graduation Failed',
        message: 'The graduation process failed. Please try again.',
        severity: 'ERROR',
        category: 'GRADUATION'
      },
      'E703': {
        title: 'Raydium Pool Already Exists',
        message: 'A Raydium pool already exists for this token.',
        severity: 'ERROR',
        category: 'GRADUATION'
      },

      // Emergency errors (E800-E899)
      'E802': {
        title: 'System Maintenance',
        message: 'The system is currently under maintenance.',
        severity: 'INFO',
        category: 'EMERGENCY'
      },

      // Success messages (S000-S099)
      'S000': {
        title: 'Success',
        message: 'The operation completed successfully.',
        severity: 'SUCCESS',
        category: 'GENERAL'
      },
      'S001': {
        title: 'Transaction Confirmed',
        message: 'Your transaction has been confirmed on the blockchain.',
        severity: 'SUCCESS',
        category: 'TRANSACTION'
      },
      'S002': {
        title: 'Tokens Purchased',
        message: 'Tokens have been successfully purchased.',
        severity: 'SUCCESS',
        category: 'TRANSACTION'
      },
      'S003': {
        title: 'Tokens Sold',
        message: 'Tokens have been successfully sold.',
        severity: 'SUCCESS',
        category: 'TRANSACTION'
      },
      'S004': {
        title: 'Token Created',
        message: 'Your token has been successfully created.',
        severity: 'SUCCESS',
        category: 'TOKEN'
      },
      'S005': {
        title: 'Curve Initialized',
        message: 'The bonding curve has been successfully initialized.',
        severity: 'SUCCESS',
        category: 'CURVE'
      },
      'S006': {
        title: 'Graduation Successful',
        message: 'The curve has been successfully graduated to Raydium.',
        severity: 'SUCCESS',
        category: 'GRADUATION'
      }
    };

    // Error categories for grouping
    this.categories = {
      'GENERAL': 'General Errors',
      'AUTHORITY': 'Authority & Permission Errors',
      'CURVE': 'Bonding Curve Errors',
      'TOKEN': 'Token-Related Errors',
      'FEES': 'Fee & Payment Errors',
      'SECURITY': 'Security & Safety Errors',
      'VALIDATION': 'Input Validation Errors',
      'GRADUATION': 'Graduation Process Errors',
      'EMERGENCY': 'Emergency & Maintenance Errors',
      'TRANSACTION': 'Transaction Processing Errors',
      'BALANCE': 'Balance & Fund Errors'
    };

    // Severity levels
    this.severities = {
      'SUCCESS': { level: 0, color: 'green', icon: '✅' },
      'INFO': { level: 1, color: 'blue', icon: 'ℹ️' },
      'WARNING': { level: 2, color: 'yellow', icon: '⚠️' },
      'ERROR': { level: 3, color: 'red', icon: '❌' }
    };
  }

  /**
   * Get detailed error message by code
   */
  getErrorDetails(errorCode) {
    const code = errorCode.toString().toUpperCase();
    return this.errorMessages[code] || this.errorMessages['E000'];
  }

  /**
   * Get simple error message by code
   */
  getErrorMessage(errorCode) {
    const details = this.getErrorDetails(errorCode);
    return details.message;
  }

  /**
   * Get error title by code
   */
  getErrorTitle(errorCode) {
    const details = this.getErrorDetails(errorCode);
    return details.title;
  }

  /**
   * Get error severity by code
   */
  getErrorSeverity(errorCode) {
    const details = this.getErrorDetails(errorCode);
    return details.severity;
  }

  /**
   * Get error category by code
   */
  getErrorCategory(errorCode) {
    const details = this.getErrorDetails(errorCode);
    return details.category;
  }

  /**
   * Get formatted error object
   */
  getFormattedError(errorCode, additionalData = {}) {
    const details = this.getErrorDetails(errorCode);
    const severity = this.severities[details.severity];
    
    return {
      code: errorCode,
      title: details.title,
      message: details.message,
      severity: details.severity,
      category: details.category,
      icon: severity.icon,
      color: severity.color,
      level: severity.level,
      timestamp: new Date().toISOString(),
      ...additionalData
    };
  }

  /**
   * Get all errors by category
   */
  getErrorsByCategory(category) {
    return Object.entries(this.errorMessages)
      .filter(([, details]) => details.category === category)
      .map(([code, details]) => ({
        code,
        ...details
      }));
  }

  /**
   * Get all errors by severity
   */
  getErrorsBySeverity(severity) {
    return Object.entries(this.errorMessages)
      .filter(([code, details]) => details.severity === severity)
      .map(([code, details]) => ({
        code,
        ...details
      }));
  }

  /**
   * Get error statistics
   */
  getErrorStats() {
    const stats = {
      total: Object.keys(this.errorMessages).length,
      byCategory: {},
      bySeverity: {}
    };

    Object.values(this.errorMessages).forEach(error => {
      // Count by category
      stats.byCategory[error.category] = (stats.byCategory[error.category] || 0) + 1;
      
      // Count by severity
      stats.bySeverity[error.severity] = (stats.bySeverity[error.severity] || 0) + 1;
    });

    return stats;
  }

  /**
   * Validate error code format
   */
  isValidErrorCode(errorCode) {
    const code = errorCode.toString().toUpperCase();
    return this.errorMessages.hasOwnProperty(code);
  }

  /**
   * Get suggested error codes based on partial input
   */
  getSuggestedErrorCodes(partialCode) {
    const partial = partialCode.toString().toUpperCase();
    return Object.keys(this.errorMessages)
      .filter(code => code.includes(partial))
      .slice(0, 10); // Limit to 10 suggestions
  }

  /**
   * Get error codes by pattern
   */
  getErrorCodesByPattern(pattern) {
    const regex = new RegExp(pattern, 'i');
    return Object.keys(this.errorMessages)
      .filter(code => regex.test(code));
  }

  /**
   * Export error messages for external use
   */
  exportErrorMessages() {
    return {
      messages: this.errorMessages,
      categories: this.categories,
      severities: this.severities,
      stats: this.getErrorStats()
    };
  }
}

// Create singleton instance
const errorMessageMapper = new ErrorMessageMapper();

module.exports = errorMessageMapper; 