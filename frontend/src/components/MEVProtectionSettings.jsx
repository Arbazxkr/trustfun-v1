import React, { useState, useEffect } from 'react';
import { Shield, Clock, AlertTriangle, CheckCircle, Info } from 'lucide-react';

// Spinner removal styles for number inputs
const inputNoSpinner = {
  MozAppearance: 'textfield',
  appearance: 'textfield',
};

/**
 * MEV Protection Settings Component
 * Allows users to configure slippage tolerance and transaction deadlines
 * to protect against front-running attacks
 */
const MEVProtectionSettings = ({ 
  slippage, 
  deadline, 
  onSlippageChange, 
  onDeadlineChange, 
  isProtected = true,
  showAdvanced = false 
}) => {
  const [localSlippage, setLocalSlippage] = useState(slippage || 5);
  const [localDeadline, setLocalDeadline] = useState(deadline || 300);
  const [showAdvancedSettings, setShowAdvancedSettings] = useState(showAdvanced);
  const [customSlippage, setCustomSlippage] = useState('');
  const [customDeadline, setCustomDeadline] = useState('');

  // Predefined slippage options
  const slippageOptions = [
    { value: 0.1, label: '0.1%', description: 'Very low slippage' },
    { value: 0.5, label: '0.5%', description: 'Low slippage' },
    { value: 1, label: '1%', description: 'Standard slippage' },
    { value: 5, label: '5%', description: 'High slippage' },
    { value: 10, label: '10%', description: 'High slippage tolerance' },
  { value: 20, label: '20%', description: 'Very high slippage tolerance' },
      { value: 100, label: '100%', description: 'Maximum allowed slippage' }
  ];

  // Predefined deadline options
  const deadlineOptions = [
    { value: 60, label: '1 minute', description: 'Quick execution' },
    { value: 300, label: '5 minutes', description: 'Standard deadline' },
    { value: 900, label: '15 minutes', description: 'Extended deadline' },
    { value: 1800, label: '30 minutes', description: 'Long deadline' }
  ];

  // Update parent component when values change
  useEffect(() => {
    if (onSlippageChange) {
      onSlippageChange(localSlippage);
    }
  }, [localSlippage, onSlippageChange]);

  useEffect(() => {
    if (onDeadlineChange) {
      onDeadlineChange(localDeadline);
    }
  }, [localDeadline, onDeadlineChange]);

  // Handle custom slippage input
  const handleCustomSlippageChange = (value) => {
    const numValue = parseFloat(value);
    if (!isNaN(numValue) && numValue >= 0.1 && numValue <= 30) { // Updated: Match new 30% limit
      setLocalSlippage(numValue);
      setCustomSlippage('');
    } else {
      setCustomSlippage(value);
    }
  };

  // Handle custom deadline input
  const handleCustomDeadlineChange = (value) => {
    const numValue = parseInt(value);
    if (!isNaN(numValue) && numValue >= 60 && numValue <= 3600) {
      setLocalDeadline(numValue);
      setCustomDeadline('');
    } else {
      setCustomDeadline(value);
    }
  };

  // Get slippage risk level
  const getSlippageRiskLevel = (slippage) => {
    if (slippage <= 1) return { level: 'low', color: 'text-green-500', bg: 'bg-green-100' };
    if (slippage <= 5) return { level: 'medium', color: 'text-yellow-500', bg: 'bg-yellow-100' };
    return { level: 'high', color: 'text-red-500', bg: 'bg-red-100' };
  };

  // Get deadline risk level
  const getDeadlineRiskLevel = (deadline) => {
    if (deadline <= 300) return { level: 'low', color: 'text-green-500', bg: 'bg-green-100' };
    if (deadline <= 900) return { level: 'medium', color: 'text-yellow-500', bg: 'bg-yellow-100' };
    return { level: 'high', color: 'text-red-500', bg: 'bg-red-100' };
  };

  const slippageRisk = getSlippageRiskLevel(localSlippage);
  const deadlineRisk = getDeadlineRiskLevel(localDeadline);

  return (
    <div className="bg-gray-900 border border-gray-700 rounded-lg p-4">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center space-x-2">
          <Shield className="w-5 h-5 text-blue-500" />
          <h3 className="text-lg font-semibold text-white">MEV Protection</h3>
          {isProtected && (
            <CheckCircle className="w-4 h-4 text-green-500" />
          )}
        </div>
        <button
          onClick={() => setShowAdvancedSettings(!showAdvancedSettings)}
          className="text-sm text-gray-400 hover:text-white transition-colors"
        >
          {showAdvancedSettings ? 'Hide' : 'Advanced'}
        </button>
      </div>

      {/* Protection Status */}
      <div className="mb-4 p-3 bg-blue-900/20 border border-blue-700/30 rounded-lg">
        <div className="flex items-center space-x-2">
          <Info className="w-4 h-4 text-blue-400" />
          <span className="text-sm text-blue-300">
            MEV protection is {isProtected ? 'enabled' : 'disabled'}. 
            This helps prevent front-running attacks and ensures fair trading.
          </span>
        </div>
      </div>

      {/* Slippage Protection */}
      <div className="mb-4">
        <div className="flex items-center justify-between mb-2">
          <label className="text-sm font-medium text-gray-300">Slippage Tolerance</label>
          <div className={`px-2 py-1 rounded text-xs font-medium ${slippageRisk.bg} ${slippageRisk.color}`}>
            {slippageRisk.level.toUpperCase()} RISK
          </div>
        </div>
        
        <div className="grid grid-cols-5 gap-2 mb-2">
          {slippageOptions.map((option) => (
            <button
              key={option.value}
              onClick={() => setLocalSlippage(option.value)}
              className={`px-3 py-2 text-xs rounded-lg border transition-colors ${
                localSlippage === option.value
                  ? 'bg-blue-600 border-blue-500 text-white'
                  : 'bg-gray-800 border-gray-600 text-gray-300 hover:border-gray-500'
              }`}
              title={option.description}
            >
              {option.label}
            </button>
          ))}
        </div>

        {/* Custom Slippage */}
        <div className="flex items-center space-x-2">
          <input
            type="number"
            placeholder="Custom %"
            value={customSlippage}
            onChange={(e) => setCustomSlippage(e.target.value)}
            onBlur={(e) => handleCustomSlippageChange(e.target.value)}
            className="flex-1 px-3 py-2 bg-gray-800 border border-gray-600 rounded-lg text-white text-sm placeholder-gray-400 focus:border-blue-500 focus:outline-none"
            min="0.1"
                          max="30"
            step="0.1"
            style={inputNoSpinner}
          />
          <span className="text-sm text-gray-400">%</span>
        </div>

        <p className="text-xs text-gray-500 mt-1">
          Current: {localSlippage}% - {localSlippage <= 1 ? 'Low risk' : localSlippage <= 5 ? 'Medium risk' : 'High risk'}
        </p>
      </div>

      {/* Deadline Protection */}
      <div className="mb-4">
        <div className="flex items-center justify-between mb-2">
          <label className="text-sm font-medium text-gray-300">Transaction Deadline</label>
          <div className={`px-2 py-1 rounded text-xs font-medium ${deadlineRisk.bg} ${deadlineRisk.color}`}>
            {deadlineRisk.level.toUpperCase()} RISK
          </div>
        </div>
        
        <div className="grid grid-cols-4 gap-2 mb-2">
          {deadlineOptions.map((option) => (
            <button
              key={option.value}
              onClick={() => setLocalDeadline(option.value)}
              className={`px-3 py-2 text-xs rounded-lg border transition-colors ${
                localDeadline === option.value
                  ? 'bg-blue-600 border-blue-500 text-white'
                  : 'bg-gray-800 border-gray-600 text-gray-300 hover:border-gray-500'
              }`}
              title={option.description}
            >
              {option.label}
            </button>
          ))}
        </div>

        {/* Custom Deadline */}
        <div className="flex items-center space-x-2">
          <input
            type="number"
            placeholder="Custom seconds"
            value={customDeadline}
            onChange={(e) => setCustomDeadline(e.target.value)}
            onBlur={(e) => handleCustomDeadlineChange(e.target.value)}
            className="flex-1 px-3 py-2 bg-gray-800 border border-gray-600 rounded-lg text-white text-sm placeholder-gray-400 focus:border-blue-500 focus:outline-none"
            min="60"
            max="3600"
            step="60"
            style={inputNoSpinner}
          />
          <span className="text-sm text-gray-400">seconds</span>
        </div>

        <p className="text-xs text-gray-500 mt-1">
          Current: {Math.floor(localDeadline / 60)}m {localDeadline % 60}s - 
          {localDeadline <= 300 ? ' Quick execution' : localDeadline <= 900 ? ' Standard deadline' : ' Extended deadline'}
        </p>
      </div>

      {/* Advanced Settings */}
      {showAdvancedSettings && (
        <div className="border-t border-gray-700 pt-4">
          <h4 className="text-sm font-medium text-gray-300 mb-3">Advanced Protection</h4>
          
          {/* Transaction Batching */}
          <div className="mb-3">
            <div className="flex items-center space-x-2 mb-2">
              <CheckCircle className="w-4 h-4 text-green-500" />
              <span className="text-sm text-gray-300">Transaction Batching</span>
            </div>
            <p className="text-xs text-gray-500">
              Transactions are batched to reduce mempool exposure and prevent front-running.
            </p>
          </div>

          {/* Priority Fee Protection */}
          <div className="mb-3">
            <div className="flex items-center space-x-2 mb-2">
              <CheckCircle className="w-4 h-4 text-green-500" />
              <span className="text-sm text-gray-300">Priority Fee Protection</span>
            </div>
            <p className="text-xs text-gray-500">
              Automatic priority fees are added to ensure transaction execution and prevent MEV attacks.
            </p>
          </div>

          {/* Rate Limiting */}
          <div className="mb-3">
            <div className="flex items-center space-x-2 mb-2">
              <CheckCircle className="w-4 h-4 text-green-500" />
              <span className="text-sm text-gray-300">Rate Limiting</span>
            </div>
            <p className="text-xs text-gray-500">
              Transaction rate limiting prevents spam and protects against automated attacks.
            </p>
          </div>

          {/* Anti-Front-Running */}
          <div className="mb-3">
            <div className="flex items-center space-x-2 mb-2">
              <CheckCircle className="w-4 h-4 text-green-500" />
              <span className="text-sm text-gray-300">Anti-Front-Running</span>
            </div>
            <p className="text-xs text-gray-500">
              Advanced algorithms detect and prevent sandwich attacks and other MEV strategies.
            </p>
          </div>
        </div>
      )}

      {/* Warning for High Risk Settings */}
              {(localSlippage > 30 || localDeadline > 1800) && (
        <div className="mt-4 p-3 bg-yellow-900/20 border border-yellow-700/30 rounded-lg">
          <div className="flex items-center space-x-2">
            <AlertTriangle className="w-4 h-4 text-yellow-400" />
            <span className="text-sm text-yellow-300">
              High risk settings detected. Consider using more conservative values for better protection.
            </span>
          </div>
        </div>
      )}
    </div>
  );
};

export default MEVProtectionSettings; 