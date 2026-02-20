import React, { useState, useEffect } from 'react';
import { useAuth } from '../hooks/useAuth.js';
import apiClient from '../services/apiClient.js';

/**
 * Reputation Protection Dashboard
 * ADMIN-ONLY: Comprehensive reputation monitoring and incident management
 */
const ReputationProtectionDashboard = () => {
  const { user, isAuthenticated } = useAuth();
  const [reputationData, setReputationData] = useState(null);
  const [incidents, setIncidents] = useState([]);
  const [metrics, setMetrics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    // Check if user is admin
    if (isAuthenticated && user) {
      setIsAdmin(user.role === 'admin');
    } else {
      setIsAdmin(false);
    }
  }, [isAuthenticated, user]);

  useEffect(() => {
    if (isAdmin) {
      fetchReputationData();
    }
  }, [isAdmin]);

  const fetchReputationData = async () => {
    try {
      setLoading(true);
      
      // Fetch reputation status
      const statusResponse = await apiClient.get('/api/reputation/status');
      setReputationData(statusResponse.data);
      
      // Fetch recent incidents
      const incidentsResponse = await apiClient.get('/api/reputation/incidents?limit=20');
      setIncidents(incidentsResponse.data);
      
      // Fetch metrics
      const metricsResponse = await apiClient.get('/api/reputation/metrics');
      setMetrics(metricsResponse.data);
      
    } catch (error) {
      console.error('Error fetching reputation data:', error);
      setError('Failed to load reputation data');
    } finally {
      setLoading(false);
    }
  };

  const triggerReputationCheck = async () => {
    try {
      await apiClient.post('/api/reputation/check');
      await fetchReputationData(); // Refresh data
    } catch (error) {
      console.error('Error triggering reputation check:', error);
      setError('Failed to trigger reputation check');
    }
  };

  const updateReputationScore = async (incidentType, details) => {
    try {
      await apiClient.post('/api/reputation/update', {
        incidentType,
        details
      });
      await fetchReputationData(); // Refresh data
    } catch (error) {
      console.error('Error updating reputation score:', error);
      setError('Failed to update reputation score');
    }
  };

  // ADMIN ACCESS CONTROL - Show access denied if not admin
  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-gray-900 mb-4">Authentication Required</h2>
          <p className="text-gray-600">Please log in to access this page.</p>
        </div>
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-red-600 mb-4">Access Denied</h2>
          <p className="text-gray-600 mb-4">This page is restricted to administrators only.</p>
          <p className="text-sm text-gray-500">Your role: {user?.role || 'Unknown'}</p>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading reputation protection data...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-red-600 mb-4">Error</h2>
          <p className="text-gray-600 mb-4">{error}</p>
          <button 
            onClick={fetchReputationData}
            className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  const getReputationColor = (score) => {
    if (score <= 30) return 'text-red-600';
    if (score <= 50) return 'text-orange-600';
    if (score <= 70) return 'text-yellow-600';
    return 'text-green-600';
  };

  const getReputationLevel = (score) => {
    if (score <= 30) return 'CRITICAL';
    if (score <= 50) return 'HIGH';
    if (score <= 70) return 'MEDIUM';
    return 'LOW';
  };

  const getSeverityColor = (severity) => {
    switch (severity) {
      case 'CRITICAL': return 'bg-red-100 text-red-800';
      case 'HIGH': return 'bg-orange-100 text-orange-800';
      case 'MEDIUM': return 'bg-yellow-100 text-yellow-800';
      case 'LOW': return 'bg-green-100 text-green-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            🛡️ Reputation Protection Dashboard
          </h1>
          <p className="text-gray-600">
            ADMIN-ONLY: Monitor and manage platform reputation and security incidents
          </p>
          <div className="mt-4 flex items-center space-x-4">
            <span className="text-sm text-gray-500">
              Logged in as: <span className="font-semibold">{user?.wallet}</span>
            </span>
            <span className="text-sm text-gray-500">
              Role: <span className="font-semibold text-blue-600">{user?.role}</span>
            </span>
          </div>
        </div>

        {/* Reputation Status Card */}
        {reputationData && (
          <div className="bg-white rounded-lg shadow-md p-6 mb-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-semibold text-gray-900">Current Reputation Status</h2>
              <button
                onClick={triggerReputationCheck}
                className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700"
              >
                🔍 Manual Check
              </button>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div className="text-center">
                <div className={`text-3xl font-bold ${getReputationColor(reputationData.score)}`}>
                  {reputationData.score}
                </div>
                <div className="text-sm text-gray-600">Reputation Score</div>
              </div>
              
              <div className="text-center">
                <div className={`text-lg font-semibold ${getReputationColor(reputationData.score)}`}>
                  {getReputationLevel(reputationData.score)}
                </div>
                <div className="text-sm text-gray-600">Risk Level</div>
              </div>
              
              <div className="text-center">
                <div className="text-lg font-semibold text-gray-900">
                  {reputationData.recentIncidents?.length || 0}
                </div>
                <div className="text-sm text-gray-600">Recent Incidents</div>
              </div>
              
              <div className="text-center">
                <div className="text-lg font-semibold text-gray-900">
                  {reputationData.trend || 'STABLE'}
                </div>
                <div className="text-sm text-gray-600">Trend</div>
              </div>
            </div>
            
            <div className="mt-4 p-4 bg-gray-50 rounded">
              <div className="text-sm text-gray-600">
                <strong>Status:</strong> {reputationData.status}
              </div>
              <div className="text-sm text-gray-600">
                <strong>Last Updated:</strong> {new Date(reputationData.lastUpdated).toLocaleString()}
              </div>
            </div>
          </div>
        )}

        {/* Metrics Card */}
        {metrics && (
          <div className="bg-white rounded-lg shadow-md p-6 mb-6">
            <h2 className="text-xl font-semibold text-gray-900 mb-4">Reputation Metrics</h2>
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="text-center p-4 bg-red-50 rounded">
                <div className="text-2xl font-bold text-red-600">{metrics.criticalIncidents}</div>
                <div className="text-sm text-gray-600">Critical Incidents</div>
              </div>
              
              <div className="text-center p-4 bg-orange-50 rounded">
                <div className="text-2xl font-bold text-orange-600">{metrics.highIncidents}</div>
                <div className="text-sm text-gray-600">High Risk Incidents</div>
              </div>
              
              <div className="text-center p-4 bg-yellow-50 rounded">
                <div className="text-2xl font-bold text-yellow-600">{metrics.mediumIncidents}</div>
                <div className="text-sm text-gray-600">Medium Risk Incidents</div>
              </div>
            </div>
            
            <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="text-center p-4 bg-green-50 rounded">
                <div className="text-2xl font-bold text-green-600">{metrics.lowIncidents}</div>
                <div className="text-sm text-gray-600">Low Risk Incidents</div>
              </div>
              
              <div className="text-center p-4 bg-blue-50 rounded">
                <div className="text-2xl font-bold text-blue-600">
                  {metrics.averageImpact?.toFixed(1) || '0'}
                </div>
                <div className="text-sm text-gray-600">Average Impact</div>
              </div>
            </div>
          </div>
        )}

        {/* Recent Incidents */}
        <div className="bg-white rounded-lg shadow-md p-6">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">Recent Security Incidents</h2>
          
          {incidents.length === 0 ? (
            <div className="text-center py-8">
              <div className="text-green-600 text-4xl mb-4">✅</div>
              <p className="text-gray-600">No recent incidents detected</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Type
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Severity
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Impact
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Timestamp
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {incidents.map((incident, index) => (
                    <tr key={index}>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm font-medium text-gray-900">
                          {incident.type}
                        </div>
                        <div className="text-sm text-gray-500">
                          {incident.description}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getSeverityColor(incident.severity)}`}>
                          {incident.severity}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {incident.impact}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {new Date(incident.timestamp).toLocaleString()}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                        <button
                          onClick={() => updateReputationScore(incident.type, incident)}
                          className="text-blue-600 hover:text-blue-900"
                        >
                          Update Score
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Admin Controls */}
        <div className="mt-6 bg-white rounded-lg shadow-md p-6">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">Admin Controls</h2>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-4 border border-gray-200 rounded">
              <h3 className="font-medium text-gray-900 mb-2">Simulate Incident</h3>
              <p className="text-sm text-gray-600 mb-4">
                Test the reputation protection system by simulating different incident types.
              </p>
              <div className="space-y-2">
                {['SECURITY_BREACH', 'FUND_LOSS', 'SYSTEM_DOWNTIME', 'DATA_BREACH'].map((type) => (
                  <button
                    key={type}
                    onClick={() => updateReputationScore(type, { test: true })}
                    className="w-full text-left px-3 py-2 text-sm bg-red-50 text-red-700 rounded hover:bg-red-100"
                  >
                    Simulate {type.replace('_', ' ')}
                  </button>
                ))}
              </div>
            </div>
            
            <div className="p-4 border border-gray-200 rounded">
              <h3 className="font-medium text-gray-900 mb-2">Positive Actions</h3>
              <p className="text-sm text-gray-600 mb-4">
                Record positive actions that improve reputation.
              </p>
              <div className="space-y-2">
                {['POSITIVE_ACTIVITY', 'SUCCESSFUL_RECOVERY'].map((type) => (
                  <button
                    key={type}
                    onClick={() => updateReputationScore(type, { test: true })}
                    className="w-full text-left px-3 py-2 text-sm bg-green-50 text-green-700 rounded hover:bg-green-100"
                  >
                    Record {type.replace('_', ' ')}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Security Notice */}
        <div className="mt-6 bg-yellow-50 border border-yellow-200 rounded-lg p-4">
          <div className="flex">
            <div className="flex-shrink-0">
              <svg className="h-5 w-5 text-yellow-400" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
              </svg>
            </div>
            <div className="ml-3">
              <h3 className="text-sm font-medium text-yellow-800">
                Admin-Only Access
              </h3>
              <div className="mt-2 text-sm text-yellow-700">
                <p>
                  This dashboard contains sensitive security information and is restricted to administrators only. 
                  All actions are logged and monitored for security purposes.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ReputationProtectionDashboard; 