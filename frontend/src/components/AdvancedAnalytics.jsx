import React, { useState, useEffect } from 'react';
import { getHistoricalPatterns, getSecurityAudit, setupMonitoring, getMonitoringStatus } from '../services/api';

export default function AdvancedAnalytics({ tokenAddress }) {
  const [historicalData, setHistoricalData] = useState(null);
  const [securityAudit, setSecurityAudit] = useState(null);
  const [monitoring, setMonitoring] = useState(null);
  const [loading, setLoading] = useState({ historical: false, audit: false, monitoring: false });
  const [error, setError] = useState({ historical: null, audit: null, monitoring: null });

  useEffect(() => {
    if (tokenAddress) {
      loadHistoricalPatterns();
      loadSecurityAudit();
      loadMonitoringStatus();
    }
  }, [tokenAddress]);

  const loadHistoricalPatterns = async () => {
    setLoading(prev => ({ ...prev, historical: true }));
    setError(prev => ({ ...prev, historical: null }));
    try {
      const data = await getHistoricalPatterns(tokenAddress, '30d');
      setHistoricalData(data);
    } catch (err) {
      setError(prev => ({ ...prev, historical: err.message }));
    } finally {
      setLoading(prev => ({ ...prev, historical: false }));
    }
  };

  const loadSecurityAudit = async () => {
    setLoading(prev => ({ ...prev, audit: true }));
    setError(prev => ({ ...prev, audit: null }));
    try {
      const data = await getSecurityAudit(tokenAddress);
      setSecurityAudit(data);
    } catch (err) {
      setError(prev => ({ ...prev, audit: err.message }));
    } finally {
      setLoading(prev => ({ ...prev, audit: false }));
    }
  };

  const loadMonitoringStatus = async () => {
    setLoading(prev => ({ ...prev, monitoring: true }));
    setError(prev => ({ ...prev, monitoring: null }));
    try {
      const data = await getMonitoringStatus(tokenAddress);
      setMonitoring(data);
    } catch (err) {
      setError(prev => ({ ...prev, monitoring: err.message }));
    } finally {
      setLoading(prev => ({ ...prev, monitoring: false }));
    }
  };

  const setupTokenMonitoring = async () => {
    try {
      const result = await setupMonitoring(tokenAddress, {
        priceChange: { threshold: 0.1, enabled: true },
        volumeSpike: { threshold: 5, enabled: true },
        liquidityChange: { threshold: 0.2, enabled: true },
        socialMention: { threshold: 100, enabled: true },
        whaleMovement: { threshold: 10000, enabled: true }
      });
      setMonitoring(result);
    } catch (err) {
      setError(prev => ({ ...prev, monitoring: err.message }));
    }
  };

  const getRiskColor = (score) => {
    if (score > 0.7) return 'text-red-400';
    if (score > 0.4) return 'text-yellow-400';
    return 'text-green-400';
  };

  const getSecurityColor = (score) => {
    if (score < 0.3) return 'text-red-400';
    if (score < 0.6) return 'text-yellow-400';
    return 'text-green-400';
  };

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold text-white mb-6">Advanced Analytics</h2>

      {/* Historical Pattern Recognition */}
      <div className="bg-black/80 border border-accent rounded-lg p-6">
        <h3 className="text-xl font-semibold text-accent mb-4">Historical Pattern Recognition</h3>
        {loading.historical ? (
          <div className="text-gray-400">Analyzing historical patterns...</div>
        ) : error.historical ? (
          <div className="text-red-400">Error: {error.historical}</div>
        ) : historicalData ? (
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="bg-gray-900/50 rounded-lg p-4">
                <h4 className="text-white font-medium mb-2">Rug Pull Risk</h4>
                <div className={`text-2xl font-bold ${getRiskColor(historicalData.patterns?.rugPullRisk?.score || 0)}`}>
                  {Math.round((historicalData.patterns?.rugPullRisk?.score || 0) * 100)}%
                </div>
                <div className="text-sm text-gray-400">
                  {historicalData.patterns?.rugPullRisk?.riskLevel || 'Unknown'} Risk
                </div>
              </div>

              <div className="bg-gray-900/50 rounded-lg p-4">
                <h4 className="text-white font-medium mb-2">Trustfun & Dump Risk</h4>
                <div className={`text-2xl font-bold ${getRiskColor(historicalData.patterns?.pumpAndDumpRisk?.score || 0)}`}>
                  {Math.round((historicalData.patterns?.pumpAndDumpRisk?.score || 0) * 100)}%
                </div>
                <div className="text-sm text-gray-400">
                  {historicalData.patterns?.pumpAndDumpRisk?.riskLevel || 'Unknown'} Risk
                </div>
              </div>
            </div>

            <div className="bg-gray-900/50 rounded-lg p-4">
              <h4 className="text-white font-medium mb-2">Overall Risk Assessment</h4>
              <div className={`text-3xl font-bold ${getRiskColor(historicalData.patterns?.overallRisk || 0)}`}>
                {Math.round((historicalData.patterns?.overallRisk || 0) * 100)}%
              </div>
              <div className="text-sm text-gray-400 mt-2">
                Confidence: {Math.round((historicalData.confidence || 0) * 100)}%
              </div>
            </div>

            {historicalData.recommendations && historicalData.recommendations.length > 0 && (
              <div className="bg-gray-900/50 rounded-lg p-4">
                <h4 className="text-white font-medium mb-2">Recommendations</h4>
                <ul className="text-sm text-gray-300 space-y-1">
                  {historicalData.recommendations.map((rec, index) => (
                    <li key={index} className="flex items-start">
                      <span className="text-accent mr-2">•</span>
                      {rec}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        ) : (
          <div className="text-gray-400">No historical data available</div>
        )}
      </div>

      {/* Enterprise Security Audit */}
      <div className="bg-black/80 border border-accent rounded-lg p-6">
        <h3 className="text-xl font-semibold text-accent mb-4">Enterprise Security Audit</h3>
        {loading.audit ? (
          <div className="text-gray-400">Performing security audit...</div>
        ) : error.audit ? (
          <div className="text-red-400">Error: {error.audit}</div>
        ) : securityAudit ? (
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-gray-900/50 rounded-lg p-4">
                <h4 className="text-white font-medium mb-2">Contract Security</h4>
                <div className={`text-2xl font-bold ${getSecurityColor(securityAudit.audit?.contractSecurity?.score || 0)}`}>
                  {Math.round((securityAudit.audit?.contractSecurity?.score || 0) * 100)}%
                </div>
                <div className="text-sm text-gray-400">
                  {securityAudit.audit?.contractSecurity?.passed || 0}/{securityAudit.audit?.contractSecurity?.total || 0} Checks Passed
                </div>
              </div>

              <div className="bg-gray-900/50 rounded-lg p-4">
                <h4 className="text-white font-medium mb-2">Liquidity Security</h4>
                <div className={`text-2xl font-bold ${getSecurityColor(securityAudit.audit?.liquiditySecurity?.score || 0)}`}>
                  {Math.round((securityAudit.audit?.liquiditySecurity?.score || 0) * 100)}%
                </div>
                <div className="text-sm text-gray-400">
                  {securityAudit.audit?.liquiditySecurity?.passed || 0}/{securityAudit.audit?.liquiditySecurity?.total || 0} Checks Passed
                </div>
              </div>

              <div className="bg-gray-900/50 rounded-lg p-4">
                <h4 className="text-white font-medium mb-2">Trading Security</h4>
                <div className={`text-2xl font-bold ${getSecurityColor(securityAudit.audit?.tradingSecurity?.score || 0)}`}>
                  {Math.round((securityAudit.audit?.tradingSecurity?.score || 0) * 100)}%
                </div>
                <div className="text-sm text-gray-400">
                  {securityAudit.audit?.tradingSecurity?.passed || 0}/{securityAudit.audit?.tradingSecurity?.total || 0} Checks Passed
                </div>
              </div>

              <div className="bg-gray-900/50 rounded-lg p-4">
                <h4 className="text-white font-medium mb-2">Social Security</h4>
                <div className={`text-2xl font-bold ${getSecurityColor(securityAudit.audit?.socialSecurity?.score || 0)}`}>
                  {Math.round((securityAudit.audit?.socialSecurity?.score || 0) * 100)}%
                </div>
                <div className="text-sm text-gray-400">
                  {securityAudit.audit?.socialSecurity?.passed || 0}/{securityAudit.audit?.socialSecurity?.total || 0} Checks Passed
                </div>
              </div>
            </div>

            <div className="bg-gray-900/50 rounded-lg p-4">
              <h4 className="text-white font-medium mb-2">Overall Security Score</h4>
              <div className={`text-3xl font-bold ${getSecurityColor(securityAudit.audit?.overallScore || 0)}`}>
                {Math.round((securityAudit.audit?.overallScore || 0) * 100)}%
              </div>
              <div className="text-sm text-gray-400 mt-2">
                Auditor: {securityAudit.audit?.auditor || 'Trustfun Enterprise Security Engine'}
              </div>
            </div>

            {securityAudit.audit?.criticalIssues && securityAudit.audit.criticalIssues.length > 0 && (
              <div className="bg-red-900/20 border border-red-500/30 rounded-lg p-4">
                <h4 className="text-red-400 font-medium mb-2">Critical Issues</h4>
                <ul className="text-sm text-red-300 space-y-1">
                  {securityAudit.audit.criticalIssues.map((issue, index) => (
                    <li key={index} className="flex items-start">
                      <span className="text-red-400 mr-2">⚠️</span>
                      {issue}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {securityAudit.audit?.recommendations && securityAudit.audit.recommendations.length > 0 && (
              <div className="bg-gray-900/50 rounded-lg p-4">
                <h4 className="text-white font-medium mb-2">Security Recommendations</h4>
                <ul className="text-sm text-gray-300 space-y-1">
                  {securityAudit.audit.recommendations.map((rec, index) => (
                    <li key={index} className="flex items-start">
                      <span className="text-accent mr-2">•</span>
                      {rec}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        ) : (
          <div className="text-gray-400">No security audit data available</div>
        )}
      </div>

      {/* Cross-Platform Monitoring */}
      <div className="bg-black/80 border border-accent rounded-lg p-6">
        <h3 className="text-xl font-semibold text-accent mb-4">Cross-Platform Monitoring</h3>
        {loading.monitoring ? (
          <div className="text-gray-400">Loading monitoring status...</div>
        ) : error.monitoring ? (
          <div className="text-red-400">Error: {error.monitoring}</div>
        ) : monitoring ? (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h4 className="text-white font-medium">Monitoring Status</h4>
                <div className="text-sm text-gray-400">
                  Last Update: {new Date(monitoring.monitoring?.lastUpdate || Date.now()).toLocaleString()}
                </div>
              </div>
              <div className={`px-3 py-1 rounded-full text-sm font-medium ${monitoring.monitoring?.status === 'active'
                  ? 'bg-green-500/20 text-green-400 border border-green-500/30'
                  : 'bg-red-500/20 text-red-400 border border-red-500/30'
                }`}>
                {monitoring.monitoring?.status?.toUpperCase() || 'UNKNOWN'}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="bg-gray-900/50 rounded-lg p-4">
                <h4 className="text-white font-medium mb-2">Monitored Platforms</h4>
                <div className="space-y-2">
                  {monitoring.monitoring?.platforms?.map((platform, index) => (
                    <div key={index} className="flex items-center justify-between">
                      <span className="text-gray-300 capitalize">{platform}</span>
                      <div className="w-2 h-2 bg-green-400 rounded-full"></div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="bg-gray-900/50 rounded-lg p-4">
                <h4 className="text-white font-medium mb-2">Active Alerts</h4>
                <div className="text-sm text-gray-400">
                  {monitoring.monitoring?.activeAlerts?.length || 0} active alerts
                </div>
                {monitoring.monitoring?.activeAlerts?.length > 0 && (
                  <ul className="text-sm text-gray-300 mt-2 space-y-1">
                    {monitoring.monitoring.activeAlerts.map((alert, index) => (
                      <li key={index} className="flex items-start">
                        <span className="text-yellow-400 mr-2">⚠️</span>
                        {alert}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>

            <button
              onClick={setupTokenMonitoring}
              className="bg-accent hover:bg-accent/80 text-white px-4 py-2 rounded-lg transition-colors"
            >
              Setup Monitoring
            </button>
          </div>
        ) : (
          <div className="text-gray-400">No monitoring data available</div>
        )}
      </div>
    </div>
  );
} 