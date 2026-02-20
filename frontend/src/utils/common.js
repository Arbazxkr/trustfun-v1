// Common utility functions
export const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms))

export const formatNumber = (num, options = {}) => {
  const { decimals = 2, currency = false } = options
  if (currency) {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals
    }).format(num)
  }
  return new Intl.NumberFormat('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals
  }).format(num)
}

export const debounce = (func, wait) => {
  let timeout
  return function executedFunction(...args) {
    const later = () => {
      clearTimeout(timeout)
      func(...args)
    }
    clearTimeout(timeout)
    timeout = setTimeout(later, wait)
  }
}

export const throttle = (func, limit) => {
  let inThrottle
  return function () {
    const args = arguments
    const context = this
    if (!inThrottle) {
      func.apply(context, args)
      inThrottle = true
      setTimeout(() => inThrottle = false, limit)
    }
  }
}

// Raydium compatibility: Aliases for localStorage functions
export const setStorageItem = (key, value) => {
  try {
    localStorage.setItem(key, value)
  } catch (error) {
    console.error('Error setting storage:', error)
  }
}

export const getStorageItem = (key) => {
  try {
    return localStorage.getItem(key)
  } catch (error) {
    console.error('Error getting storage:', error)
    return null
  }
}

// Raydium compatibility: Retry function for async operations
export const retry = async (fn, options = {}) => {
  const { retryCount = 3, onError } = options
  let lastError

  for (let i = 0; i < retryCount; i++) {
    try {
      return await fn()
    } catch (error) {
      lastError = error
      if (onError) onError()
      if (i < retryCount - 1) {
        await sleep(1000 * (i + 1)) // Exponential backoff
      }
    }
  }

  throw lastError
}

// Raydium compatibility: Check if production environment
export const isProdEnv = () => {
  return process.env.NODE_ENV === 'production' || process.env.NEXT_PUBLIC_ENV === 'production'
}

// Check if running in local environment
export const isLocal = () => {
  return process.env.NODE_ENV === 'development' || window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1'
}

// Raydium compatibility: URL validation
export const isValidUrl = (url) => {
  try {
    new URL(url)
    return true
  } catch {
    return false
  }
}
