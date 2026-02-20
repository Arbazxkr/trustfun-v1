/**
 * Sniper Detection Service
 * API service for sniper detection and analysis
 */

import apiClient from './apiClient.js';

class SniperDetectionService {
  /**
   * Analyze a specific wallet for sniper behavior
   * @param {string} wallet - Wallet address
   * @param {string} tokenAddress - Optional token address for token-specific analysis
   * @returns {Promise<Object>} Sniper analysis result
   */
  async analyzeWallet(wallet, tokenAddress = null) {
    try {
      const params = tokenAddress ? { tokenAddress } : {};
      const response = await apiClient.get(`/sniper-detection/analyze/${wallet}`, { params });
      return response.data;
    } catch (error) {
      console.error('Error analyzing wallet for sniper behavior:', error);
      throw error;
    }
  }

  /**
   * Get all sniper wallets for a specific token
   * @param {string} tokenAddress - Token address
   * @returns {Promise<Object>} Token sniper analysis
   */
  async getTokenSnipers(tokenAddress) {
    try {
      const response = await apiClient.get(`/sniper-detection/token/${tokenAddress}`);
      return response.data;
    } catch (error) {
      console.error('Error getting token snipers:', error);
      throw error;
    }
  }

  /**
   * Get sniper detection statistics
   * @returns {Promise<Object>} Statistics data
   */
  async getStats() {
    try {
      const response = await apiClient.get('/sniper-detection/stats');
      return response.data;
    } catch (error) {
      console.error('Error getting sniper detection stats:', error);
      throw error;
    }
  }

  /**
   * Clear sniper detection cache
   * @param {string} wallet - Optional wallet address to clear specific cache
   * @returns {Promise<Object>} Clear cache result
   */
  async clearCache(wallet = null) {
    try {
      const data = wallet ? { wallet } : {};
      const response = await apiClient.post('/sniper-detection/clear-cache', data);
      return response.data;
    } catch (error) {
      console.error('Error clearing sniper detection cache:', error);
      throw error;
    }
  }

  /**
   * Update sniper detection configuration
   * @param {Object} config - Configuration object
   * @returns {Promise<Object>} Update result
   */
  async updateConfig(config) {
    try {
      const response = await apiClient.post('/sniper-detection/update-config', { config });
      return response.data;
    } catch (error) {
      console.error('Error updating sniper detection config:', error);
      throw error;
    }
  }

  /**
   * Health check for sniper detection system
   * @returns {Promise<Object>} Health status
   */
  async healthCheck() {
    try {
      const response = await apiClient.get('/sniper-detection/health');
      return response.data;
    } catch (error) {
      console.error('Error checking sniper detection health:', error);
      throw error;
    }
  }

  /**
   * Get sniper risk level based on risk score
   * @param {number} riskScore - Risk score (0-100)
   * @returns {string} Risk level ('low', 'medium', 'high')
   */
  getRiskLevel(riskScore) {
    if (riskScore >= 80) return 'high';
    if (riskScore >= 60) return 'medium';
    return 'low';
  }

  /**
   * Get risk level color
   * @param {string} riskLevel - Risk level
   * @returns {string} Color class
   */
  getRiskLevelColor(riskLevel) {
    switch (riskLevel) {
      case 'high':
        return 'text-red-500';
      case 'medium':
        return 'text-yellow-500';
      case 'low':
        return 'text-green-500';
      default:
        return 'text-gray-500';
    }
  }

  /**
   * Format sniper percentage for display
   * @param {number} percentage - Sniper percentage
   * @returns {string} Formatted percentage
   */
  formatSniperPercentage(percentage) {
    if (percentage === null || percentage === undefined) return 'N/A';
    return `${percentage.toFixed(1)}%`;
  }

  /**
   * Get sniper warning message based on percentage
   * @param {number} percentage - Sniper percentage
   * @returns {string} Warning message
   */
  getSniperWarning(percentage) {
    if (percentage >= 20) {
      return 'High sniper activity detected!';
    } else if (percentage >= 10) {
      return 'Moderate sniper activity detected.';
    } else if (percentage >= 5) {
      return 'Low sniper activity detected.';
    } else {
      return 'No significant sniper activity.';
    }
  }
}

// Create singleton instance
const sniperDetectionService = new SniperDetectionService();

export default sniperDetectionService;
