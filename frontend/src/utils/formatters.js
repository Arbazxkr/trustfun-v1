/**
 * Price and Number Formatting Utilities
 * Handles conversion from lamports to SOL and proper display formatting
 */

// Constants
const LAMPORTS_PER_SOL = 1_000_000_000; // 1 SOL = 1B lamports
const SOL_SYMBOL = '◎'; // Solana symbol

/**
 * Convert lamports to SOL
 * @param {number|string} lamports - Amount in lamports
 * @returns {number} - Amount in SOL
 */
export function lamportsToSol(lamports) {
  if (!lamports || isNaN(lamports)) return 0;
  return Number(lamports) / LAMPORTS_PER_SOL;
}

/**
 * Convert SOL to lamports
 * @param {number|string} sol - Amount in SOL
 * @returns {number} - Amount in lamports
 */
export function solToLamports(sol) {
  if (!sol || isNaN(sol)) return 0;
  return Number(sol) * LAMPORTS_PER_SOL;
}

/**
 * Smart price formatting that automatically chooses the best display format
 * @param {number|string} lamports - Price in lamports
 * @param {Object} options - Formatting options
 * @param {boolean} options.showSymbol - Whether to show SOL symbol (default: true)
 * @param {boolean} options.showUSD - Whether to show USD equivalent (default: false)
 * @param {number} options.solUsdPrice - SOL/USD price for USD conversion (default: 150)
 * @param {boolean} options.compact - Whether to use compact format for very small values (default: true)
 * @returns {string} - Formatted price string
 */
export function formatPriceSmart(lamports, options = {}) {
  const {
    showSymbol = true,
    showUSD = false,
    solUsdPrice = null,
    compact = true
  } = options;

  if (!lamports || isNaN(lamports) || lamports <= 0) {
    return showSymbol ? `0 ${SOL_SYMBOL}` : '0';
  }

  const sol = lamportsToSol(lamports);

  let result;

  if (compact) {
    // Smart compact formatting for very small values
    if (sol >= 1) {
      // 1+ SOL: Show as SOL with 2-3 decimals
      result = sol >= 100 ? sol.toFixed(1) : sol.toFixed(2);
    } else if (sol >= 0.001) {
      // 0.001-0.999 SOL: Show as SOL with appropriate decimals
      if (sol >= 0.1) {
        result = sol.toFixed(3);
      } else if (sol >= 0.01) {
        result = sol.toFixed(4);
      } else {
        result = sol.toFixed(5);
      }
    } else if (sol >= 0.000001) {
      // 0.000001-0.000999 SOL: Show as SOL with 6-8 decimals
      if (sol >= 0.0001) {
        result = sol.toFixed(6);
      } else if (sol >= 0.00001) {
        result = sol.toFixed(7);
      } else {
        result = sol.toFixed(8);
      }
    } else {
      // Below 0.000001 SOL: Show with more decimals instead of scientific notation
      if (sol >= 0.0000001) {
        result = sol.toFixed(9);
      } else if (sol >= 0.00000001) {
        result = sol.toFixed(10);
      } else if (sol >= 0.000000001) {
        result = sol.toFixed(11);
      } else {
        // For extremely small values, show as many decimals as needed
        result = sol.toFixed(12);
      }
    }
  } else {
    // Non-compact: Always show full precision up to 9 decimals
    result = sol.toFixed(9).replace(/\.?0+$/, ''); // Remove trailing zeros
  }

  // Add SOL symbol if requested
  if (showSymbol && !result.includes('e')) { // Don't add symbol to scientific notation
    result += ` ${SOL_SYMBOL}`;
  }

  // Add USD equivalent if requested
  if (showUSD && !result.includes('e')) {
    if (!solUsdPrice) {
      throw new Error('SOL/USD price is required for USD conversion');
    }
    const usdValue = sol * solUsdPrice;
    if (usdValue >= 0.01) {
      result += ` ($${usdValue.toFixed(2)})`;
    } else if (usdValue >= 0.001) {
      result += ` ($${usdValue.toFixed(3)})`;
    } else {
      result += ` ($${usdValue.toExponential(2)})`;
    }
  }

  return result;
}

/**
 * Format price in SOL with appropriate decimal places (enhanced version)
 * @param {number|string} lamports - Price in lamports
 * @param {Object} options - Formatting options
 * @param {boolean} options.showSymbol - Whether to show SOL symbol (default: true)
 * @param {boolean} options.showUSD - Whether to show USD equivalent (default: false)
 * @param {number} options.solUsdPrice - SOL/USD price for USD conversion (default: 150)
 * @param {number} options.maxDecimals - Maximum decimal places (default: auto)
 * @param {boolean} options.useSmartFormat - Whether to use smart formatting (default: true)
 * @returns {string} - Formatted price string
 */
export function formatPrice(lamports, options = {}) {
  const {
    showSymbol = true,
    showUSD = false,
    solUsdPrice = null,
    maxDecimals = null,
    useSmartFormat = true
  } = options;

  // Use smart formatting by default for better handling of very small values
  if (useSmartFormat) {
    return formatPriceSmart(lamports, { showSymbol, showUSD, solUsdPrice });
  }

  if (!lamports || isNaN(lamports) || lamports <= 0) {
    return showSymbol ? `0 ${SOL_SYMBOL}` : '0';
  }

  const sol = lamportsToSol(lamports);

  // Determine appropriate decimal places based on price
  let decimals;
  if (maxDecimals !== null) {
    decimals = maxDecimals;
  } else if (sol >= 1) {
    decimals = 2; // 1.23 SOL
  } else if (sol >= 0.01) {
    decimals = 4; // 0.0123 SOL
  } else if (sol >= 0.0001) {
    decimals = 6; // 0.000123 SOL
  } else if (sol >= 0.000001) {
    decimals = 8; // 0.00000123 SOL
  } else {
    decimals = 9; // 0.000000001 SOL
  }

  const formattedSol = sol.toFixed(decimals).replace(/\.?0+$/, ''); // Remove trailing zeros
  let result = formattedSol;

  if (showSymbol) {
    result += ` ${SOL_SYMBOL}`;
  }

  if (showUSD) {
    const usdValue = sol * solUsdPrice;
    result += ` ($${usdValue.toFixed(2)})`;
  }

  return result;
}

/**
 * Format large numbers with K, M, B suffixes
 * @param {number|string} value - Number to format
 * @param {Object} options - Formatting options
 * @param {boolean} options.showCurrency - Whether to show $ prefix (default: false)
 * @param {number} options.decimals - Decimal places (default: 1)
 * @returns {string} - Formatted number string
 */
// Format Large Number for INR (Lakhs/Crores)
export function formatLargeNumberINR(value, options = {}) {
  const { showCurrency = true, decimals = 2 } = options;
  if (!value || isNaN(value)) return showCurrency ? '₹0' : '0';

  const num = Number(value);
  const prefix = showCurrency ? '₹' : '';

  if (num >= 1e7) {
    return `${prefix}${(num / 1e7).toFixed(decimals)}Cr`;
  } else if (num >= 1e5) {
    return `${prefix}${(num / 1e5).toFixed(decimals)}L`;
  } else if (num >= 1e3) {
    return `${prefix}${(num / 1e3).toFixed(decimals)}k`;
  } else {
    return `${prefix}${num.toFixed(decimals)}`;
  }
}

/**
 * Format large numbers with K, M, B suffixes (International)
 */
export function formatLargeNumber(value, options = {}) {
  const { showCurrency = false, decimals = 1 } = options;

  if (!value || isNaN(value)) return showCurrency ? '$0' : '0';

  const num = Number(value);
  const prefix = showCurrency ? '$' : '';

  if (num >= 1e9) {
    return `${prefix}${(num / 1e9).toFixed(decimals)}B`;
  } else if (num >= 1e6) {
    return `${prefix}${(num / 1e6).toFixed(decimals)}M`;
  } else if (num >= 1e3) {
    return `${prefix}${(num / 1e3).toFixed(decimals)}K`;
  } else {
    return `${prefix}${num.toFixed(decimals)}`;
  }
}

/**
 * Format percentage with appropriate decimal places
 * @param {number|string} value - Percentage value (0-100)
 * @param {number} decimals - Decimal places (default: 1)
 * @returns {string} - Formatted percentage string
 */
export function formatPercentage(value, decimals = 1) {
  if (!value || isNaN(value)) return '0%';

  const num = Number(value);
  return `${num.toFixed(decimals)}%`;
}

/**
 * Format USD amount
 * @param {number|string} value - USD amount
 * @param {Object} options - Formatting options
 * @param {boolean} options.showCents - Whether to show cents (default: true)
 * @param {boolean} options.compact - Whether to use compact format (default: false)
 * @returns {string} - Formatted USD string
 */
export function formatUSD(value, options = {}) {
  const { showCents = true, compact = false } = options;

  if (!value || isNaN(value)) return '$0';

  const num = Number(value);

  if (compact) {
    return formatLargeNumber(num, { showCurrency: true });
  }

  if (showCents) {
    return `$${num.toFixed(2)}`;
  } else {
    return `$${Math.round(num)}`;
  }
}

/**
 * Format token amount with appropriate decimal places
 * @param {number|string} amount - Token amount
 * @param {string} symbol - Token symbol (optional)
 * @param {number} decimals - Decimal places (default: auto)
 * @returns {string} - Formatted token amount
 */
export function formatTokenAmount(amount, symbol = '', decimals = null) {
  if (!amount || isNaN(amount)) return symbol ? `0 ${symbol}` : '0';

  const num = Number(amount);

  // Auto-determine decimals if not specified
  let decimalPlaces = decimals;
  if (decimalPlaces === null) {
    if (num >= 1000) {
      decimalPlaces = 0;
    } else if (num >= 1) {
      decimalPlaces = 2;
    } else if (num >= 0.01) {
      decimalPlaces = 4;
    } else {
      decimalPlaces = 6;
    }
  }

  const formatted = num.toFixed(decimalPlaces).replace(/\.?0+$/, '');
  return symbol ? `${formatted} ${symbol}` : formatted;
}

/**
 * Format wallet address for display (truncate middle)
 * @param {string} address - Wallet address
 * @param {number} startLength - Characters to show at start (default: 6)
 * @param {number} endLength - Characters to show at end (default: 4)
 * @returns {string} - Truncated address
 */
export function formatWalletAddress(address, startLength = 6, endLength = 4) {
  if (!address || typeof address !== 'string') return '';

  if (address.length <= startLength + endLength + 3) {
    return address;
  }

  return `${address.slice(0, startLength)}...${address.slice(-endLength)}`;
}

/**
 * Format date for display
 * @param {Date|string|number} date - Date to format
 * @param {Object} options - Formatting options
 * @param {boolean} options.relative - Whether to show relative time (default: false)
 * @param {boolean} options.showTime - Whether to show time (default: true)
 * @returns {string} - Formatted date string
 */
export function formatDate(date, options = {}) {
  const { relative = false, showTime = true } = options;

  if (!date) return '';

  const dateObj = new Date(date);

  if (isNaN(dateObj.getTime())) return '';

  if (relative) {
    const now = new Date();
    const diff = now - dateObj;
    const seconds = Math.floor(diff / 1000);
    const minutes = Math.floor(seconds / 60);
    const hours = Math.floor(minutes / 60);
    const days = Math.floor(hours / 24);

    if (days > 0) return `${days}d ago`;
    if (hours > 0) return `${hours}h ago`;
    if (minutes > 0) return `${minutes}m ago`;
    return `${seconds}s ago`;
  }

  const dateStr = dateObj.toLocaleDateString();
  const timeStr = showTime ? dateObj.toLocaleTimeString() : '';

  return showTime ? `${dateStr} ${timeStr}` : dateStr;
}

/**
 * Format price with decimal places (used for TradingView chart)
 * @param {number|string} price - Price value
 * @param {Object} options - Formatting options
 * @param {number} options.decimalPlaces - Number of decimal places to show (default: auto)
 * @param {number} options.maximumDecimalTrailingZeroes - Maximum trailing zeros to keep (default: 5)
 * @returns {string} - Formatted price string
 */
export function formatPriceDecimal(price, options = {}) {
  const { decimalPlaces = null, maximumDecimalTrailingZeroes = 5 } = options;

  if (!price || isNaN(price)) return '0';

  const num = Number(price);

  if (num === 0) return '0';

  // Auto-determine decimal places if not specified
  let decimals = decimalPlaces;
  if (decimals === null) {
    if (num >= 1000) {
      decimals = 2;
    } else if (num >= 1) {
      decimals = 6;
    } else if (num >= 0.000001) {
      decimals = 9;
    } else {
      decimals = 12;
    }
  }

  // Format the number with specified decimals
  let formatted = num.toFixed(decimals);

  // Remove excess trailing zeros, keeping at most maximumDecimalTrailingZeroes
  if (formatted.includes('.')) {
    const parts = formatted.split('.');
    const integerPart = parts[0];
    let decimalPart = parts[1];

    // Count trailing zeros
    let trailingZeros = 0;
    for (let i = decimalPart.length - 1; i >= 0; i--) {
      if (decimalPart[i] === '0') {
        trailingZeros++;
      } else {
        break;
      }
    }

    // Remove excess trailing zeros
    if (trailingZeros > maximumDecimalTrailingZeroes) {
      decimalPart = decimalPart.slice(0, decimalPart.length - trailingZeros + maximumDecimalTrailingZeroes);
    }

    // Remove decimal point if no decimal part left
    if (decimalPart.length === 0 || parseInt(decimalPart) === 0) {
      formatted = integerPart;
    } else {
      formatted = `${integerPart}.${decimalPart}`;
    }
  }

  return formatted;
}

/**
 * Format price with subscript notation for very small numbers (used for TradingView chart)
 * This matches Raydium's formatCurrency behavior
 * @param {number|string} price - Price value
 * @param {Object} options - Formatting options
 * @param {number} options.decimalPlaces - Number of decimal places to show (default: auto)
 * @param {number} options.maximumDecimalTrailingZeroes - Maximum trailing zeros to keep (default: 5)
 * @returns {string} - Formatted price string
 */
export function formatPriceWithSubscript(price, options = {}) {
  const { decimalPlaces = null, maximumDecimalTrailingZeroes = 5 } = options;

  if (!price || isNaN(price)) return '0';

  const num = Number(price);

  if (num === 0) return '0';

  // For very small numbers, use subscript notation
  // Example: 0.00000123 becomes 0.0₅123
  if (num < 0.0001 && num > 0) {
    const str = num.toFixed(20);
    const match = str.match(/^0\.(0+)([1-9]\d*)/);

    if (match && match[1] && match[1].length >= 3) {
      const zeroCount = match[1].length;
      const significantDigits = match[2];

      // Keep up to 4 significant digits
      const digits = significantDigits.slice(0, 4);

      // Create subscript notation: 0.0₅123 (where ₅ means 5 zeros)
      const subscriptNumbers = ['₀', '₁', '₂', '₃', '₄', '₅', '₆', '₇', '₈', '₉'];
      const subscript = String(zeroCount).split('').map(d => subscriptNumbers[parseInt(d)]).join('');

      return `0.0${subscript}${digits}`;
    }
  }

  // For normal numbers, use formatPriceDecimal
  return formatPriceDecimal(price, { decimalPlaces, maximumDecimalTrailingZeroes });
}
