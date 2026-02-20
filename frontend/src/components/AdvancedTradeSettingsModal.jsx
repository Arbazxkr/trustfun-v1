import React, { useState } from 'react';
import { X, Settings, Zap, Shield, DollarSign, TrendingUp, TrendingDown } from 'lucide-react';

// Custom Toggle Switch Component
function ToggleSwitch({ enabled, onChange, label }) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-white text-sm">{label}</span>
      <button
        onClick={() => onChange(!enabled)}
        className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-[#00FF88] focus:ring-offset-2 focus:ring-offset-[#0D0D0D] ${
          enabled ? 'bg-[#00FF88]' : 'bg-[#1F1F1F]'
        }`}
      >
        <span
          className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${
            enabled ? 'translate-x-6' : 'translate-x-1'
          }`}
        />
      </button>
    </div>
  );
}

export default function AdvancedTradeSettingsModal({ isOpen, onClose, onSave }) {
  const [tradeType, setTradeType] = useState('buy'); // 'buy' or 'sell'
  const [settings, setSettings] = useState({
    slippage: '0.5',
    mevProtection: true,
  });

  const handleInputChange = (field, value) => {
    setSettings(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleSave = () => {
    onSave({
      tradeType,
      ...settings
    });
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 flex justify-center items-center z-50 backdrop-blur-sm">
      {/* Backdrop */}
      <div 
        className="absolute inset-0 bg-black/50"
        onClick={onClose}
      />
      
      {/* Modal */}
      <div className="relative bg-[#0D0D0D] rounded-xl border border-[#1A1A1A] p-6 shadow-[0_0_20px_rgba(102,255,153,0.3)] w-[360px] max-w-[90vw]">
        {/* Header */}
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-white text-xl font-semibold flex items-center gap-2">
              <Settings className="w-5 h-5 text-[#00FF88]" />
              Advanced Trade Settings
            </h2>
            <p className="text-gray-400 text-sm leading-tight mt-2">
              Configure your trading parameters for optimal execution
            </p>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Buy/Sell Toggle */}
        <div className="flex gap-2 mb-4">
          <button
            onClick={() => setTradeType('buy')}
            className={`w-full text-center py-2 rounded-md transition-all duration-200 font-bold ${
              tradeType === 'buy'
                ? 'bg-[#00FF88] text-black'
                : 'bg-[#1F1F1F] text-gray-400 hover:text-white'
            }`}
          >
            <TrendingUp className="w-4 h-4 inline mr-2" />
            Buy
          </button>
          <button
            onClick={() => setTradeType('sell')}
            className={`w-full text-center py-2 rounded-md transition-all duration-200 font-bold ${
              tradeType === 'sell'
                ? 'bg-[#00FF88] text-black'
                : 'bg-[#1F1F1F] text-gray-400 hover:text-white'
            }`}
          >
            <TrendingDown className="w-4 h-4 inline mr-2" />
            Sell
          </button>
        </div>

        {/* Input Grid */}
        <div className="grid grid-cols-3 gap-3 mb-4">
          <div className="bg-black rounded-md border border-[#333] px-3 py-2">
            <input
              type="text"
              value={settings.slippage}
              onChange={(e) => handleInputChange('slippage', e.target.value)}
              className="text-white text-sm w-full bg-transparent outline-none"
              placeholder="0.5"
            />
            <div className="text-gray-400 text-xs flex items-center gap-1 mt-1">
              <span>🛠️</span>
              <span>Slippage</span>
            </div>
          </div>

          <div className="bg-black rounded-md border border-[#333] px-3 py-2">
            <input
              type="text"
              value={settings.gasLimit}
              onChange={(e) => handleInputChange('gasLimit', e.target.value)}
              className="text-white text-sm w-full bg-transparent outline-none"
              placeholder="300000"
            />
            <div className="text-gray-400 text-xs flex items-center gap-1 mt-1">
              <span>⛽</span>
              <span>Gas Limit</span>
            </div>
          </div>

          <div className="bg-black rounded-md border border-[#333] px-3 py-2">
            <input
              type="text"
              value={settings.deadline}
              onChange={(e) => handleInputChange('deadline', e.target.value)}
              className="text-white text-sm w-full bg-transparent outline-none"
              placeholder="20"
            />
            <div className="text-gray-400 text-xs flex items-center gap-1 mt-1">
              <span>⏰</span>
              <span>Deadline</span>
            </div>
          </div>

          <div className="bg-black rounded-md border border-[#333] px-3 py-2">
            <input
              type="text"
              value={settings.maxBribe}
              onChange={(e) => handleInputChange('maxBribe', e.target.value)}
              className="text-white text-sm w-full bg-transparent outline-none"
              placeholder="0.5"
            />
            <div className="text-gray-400 text-xs flex items-center gap-1 mt-1">
              <span>💰</span>
              <span>Max Bribe</span>
            </div>
          </div>
        </div>

        {/* Toggle Sections */}
        <div className="space-y-4">
          {/* Auto Bribe Row */}
          <div className="flex justify-between items-center">
            <div className="flex items-center gap-2">
              <span className="text-white text-sm">Auto Bribe</span>
              <input
                type="text"
                value={settings.maxBribe}
                onChange={(e) => handleInputChange('maxBribe', e.target.value)}
                className="bg-[#1F1F1F] text-white text-sm px-2 py-1 rounded-md w-16 outline-none"
                placeholder="0.5"
              />
            </div>
            <ToggleSwitch
              enabled={settings.autoBribe}
              onChange={(enabled) => handleInputChange('autoBribe', enabled)}
            />
          </div>

          {/* MEV Protection Row */}
          <div className="flex justify-between items-center">
            <div className="flex items-center gap-2">
              <Shield className="w-4 h-4 text-[#00FF88]" />
              <span className="text-white text-sm">MEV Protection</span>
            </div>
            <ToggleSwitch
              enabled={settings.mevProtection}
              onChange={(enabled) => handleInputChange('mevProtection', enabled)}
            />
          </div>
        </div>

        {/* Done Button */}
        <button
          onClick={handleSave}
          className="w-full bg-[#00FF88] text-black py-3 rounded-lg font-semibold mt-6 hover:bg-[#00FF66] transition-all duration-200 flex items-center justify-center gap-2"
        >
          <Zap className="w-4 h-4" />
          Apply Settings
        </button>

        {/* Quick Actions */}
        <div className="mt-4 flex gap-2">
          <button
            onClick={() => {
              setSettings({
                slippage: '0.5',
                mevProtection: true,
                gasLimit: '300000',
                deadline: '20'
              });
            }}
            className="flex-1 bg-[#1F1F1F] text-gray-300 py-2 rounded-md text-sm hover:text-white transition-colors"
          >
            Reset
          </button>
          <button
            onClick={() => {
              // Save current settings as a new preset
              console.log('Save as preset:', settings);
            }}
            className="flex-1 bg-[#1F1F1F] text-gray-300 py-2 rounded-md text-sm hover:text-white transition-colors"
          >
            Save Preset
          </button>
        </div>
      </div>
    </div>
  );
} 