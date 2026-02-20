import apiClient from './apiClient.js';

/**
 * Frontend service for Pulse page metrics
 * Fetches real-time metrics from backend
 */

export async function fetchPulseMetrics() {
  try {
    const response = await apiClient.get('/tokens/pulse-metrics');
    return response.data;
  } catch (error) {
  if (process.env.NODE_ENV === 'development') console.error('Error fetching pulse metrics:', error);
    return {};
  }
}

export async function fetchTokenPulseMetrics(tokenId) {
  try {
    const response = await apiClient.get(`/tokens/pulse-metrics/${tokenId}`);
    return response.data;
  } catch (error) {
    console.error('Error fetching token pulse metrics:', error);
    return null;
  }
} 