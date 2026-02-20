import React, { useState } from 'react';

export default function AdvancedTradeSettings() {
  const [side, setSide] = useState('buy');
  const [preset, setPreset] = useState(1);
  const [slippage, setSlippage] = useState(0);
  const [priorityFee, setPriorityFee] = useState(0.001);
  const [bribe, setBribe] = useState(0.0010133);
  const [maxBribe, setMaxBribe] = useState(0.001);
  const [gasLimit, setGasLimit] = useState(200000);
  const [deadline, setDeadline] = useState(30);
  const [autoBribe, setAutoBribe] = useState(true);
  const [mevProtection, setMevProtection] = useState(true);

  const handleApplySettings = () => {
    // Apply settings logic here
    console.log('Applying advanced trade settings:', {
      side,
      preset,
      slippage,
      priorityFee,
      bribe,
      maxBribe,
      gasLimit,
      deadline,
      autoBribe,
      mevProtection
    });
  };

  const handleResetToDefault = () => {
    setSide('buy');
    setPreset(1);
    setSlippage(0);
    setPriorityFee(0.001);
    setBribe(0.0010133);
    setMaxBribe(0.001);
    setGasLimit(200000);
    setDeadline(30);
    setAutoBribe(true);
    setMevProtection(true);
  };

  return (
    <div className="bg-[#0D0D0D] border border-[#1F1F1F] rounded-xl p-6 shadow-lg shadow-[#00FF88]/10 max-w-md">
      {/* Top Section */}
      <div className="mb-6">
        <h2 className="text-xl font-bold text-white mb-2">Advanced Trade Settings</h2>
        <p className="text-gray-400 text-sm">Customize trade execution parameters for maximum control</p>
      </div>

      {/* Buy/Sell Toggle */}
      <div className="flex gap-2 mb-6">
        <button
          onClick={() => setSide('buy')}
          className={`flex-1 py-3 rounded-lg font-bold transition-all duration-200 ${
            side === 'buy' 
              ? 'bg-[#00FF88] text-black shadow-lg' 
              : 'bg-[#1F1F1F] text-white hover:bg-[#2A2A2A] border border-[#2A2A2A]'
          }`}
        >
          Buy
        </button>
        <button
          onClick={() => setSide('sell')}
          className={`flex-1 py-3 rounded-lg font-bold transition-all duration-200 ${
            side === 'sell' 
              ? 'bg-[#00FF88] text-black shadow-lg' 
              : 'bg-[#1F1F1F] text-white hover:bg-[#2A2A2A] border border-[#2A2A2A]'
          }`}
        >
          Sell
        </button>
      </div>

      {/* Presets Row */}
      <div className="flex gap-2 mb-6">
        {[1, 2, 3].map(p => (
          <button
            key={p}
            onClick={() => setPreset(p)}
            className={`flex-1 py-3 rounded-lg font-medium transition-all duration-200 ${
              preset === p 
                ? 'bg-[#00FF88] text-black shadow-lg' 
                : 'bg-[#1F1F1F] text-white hover:bg-[#2A2A2A] border border-[#2A2A2A]'
            }`}
          >
            Preset {p}
          </button>
        ))}
      </div>

      {/* Parameter Grid */}
      <div className="grid grid-cols-3 gap-3 mb-6">
        {/* Row 1 */}
        <div className="flex flex-col">
          <label className="text-gray-400 text-xs mb-2">Slippage (%)</label>
          <input 
            type="number" 
            value={slippage} 
            onChange={e => setSlippage(e.target.value)} 
            className="bg-[#1F1F1F] border border-[#2A2A2A] rounded-lg px-3 py-2 text-white text-center outline-none focus:border-[#00FF88] transition-colors" 
            placeholder="0"
          />
        </div>
        <div className="flex flex-col">
          <label className="text-gray-400 text-xs mb-2">Priority Fee</label>
          <input 
            type="number" 
            value={priorityFee} 
            onChange={e => setPriorityFee(e.target.value)} 
            className="bg-[#1F1F1F] border border-[#2A2A2A] rounded-lg px-3 py-2 text-white text-center outline-none focus:border-[#00FF88] transition-colors" 
            placeholder="0.001"
          />
        </div>
        <div className="flex flex-col">
          <label className="text-gray-400 text-xs mb-2">Bribe</label>
          <input 
            type="number" 
            value={bribe} 
            onChange={e => setBribe(e.target.value)} 
            className="bg-[#1F1F1F] border border-[#2A2A2A] rounded-lg px-3 py-2 text-white text-center outline-none focus:border-[#00FF88] transition-colors" 
            placeholder="0.001"
          />
        </div>
        {/* Row 2 */}
        <div className="flex flex-col">
          <label className="text-gray-400 text-xs mb-2">Max Bribe</label>
          <input 
            type="number" 
            value={maxBribe} 
            onChange={e => setMaxBribe(e.target.value)} 
            className="bg-[#1F1F1F] border border-[#2A2A2A] rounded-lg px-3 py-2 text-white text-center outline-none focus:border-[#00FF88] transition-colors" 
            placeholder="0.001"
          />
        </div>
        <div className="flex flex-col">
          <label className="text-gray-400 text-xs mb-2">Gas Limit</label>
          <input 
            type="number" 
            value={gasLimit} 
            onChange={e => setGasLimit(e.target.value)} 
            className="bg-[#1F1F1F] border border-[#2A2A2A] rounded-lg px-3 py-2 text-white text-center outline-none focus:border-[#00FF88] transition-colors" 
            placeholder="200000"
          />
        </div>
        <div className="flex flex-col">
          <label className="text-gray-400 text-xs mb-2">Deadline (s)</label>
          <input 
            type="number" 
            value={deadline} 
            onChange={e => setDeadline(e.target.value)} 
            className="bg-[#1F1F1F] border border-[#2A2A2A] rounded-lg px-3 py-2 text-white text-center outline-none focus:border-[#00FF88] transition-colors" 
            placeholder="30"
          />
        </div>
      </div>

      {/* Toggles */}
      <div className="space-y-4 mb-6">
        <div className="flex justify-between items-center">
          <span className="text-white font-medium">Auto Bribe</span>
          <div className="flex items-center gap-3">
            <input 
              type="number" 
              value={maxBribe} 
              onChange={e => setMaxBribe(e.target.value)} 
              className="bg-[#1F1F1F] border border-[#2A2A2A] rounded-lg px-3 py-2 w-24 text-center text-white outline-none focus:border-[#00FF88] transition-colors" 
            />
            {/* Toggle Switch for Auto Bribe */}
            <button
              onClick={() => setAutoBribe(!autoBribe)}
              className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors duration-200 ${
                autoBribe ? 'bg-[#00FF88]' : 'bg-[#2A2A2A]'
              }`}
            >
              <span
                className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform duration-200 ${
                  autoBribe ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          </div>
        </div>
        
        <div className="flex justify-between items-center">
          <span className="text-white font-medium">MEV Protection</span>
          {/* Toggle Switch for MEV Protection */}
          <button
            onClick={() => setMevProtection(!mevProtection)}
            className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors duration-200 ${
              mevProtection ? 'bg-[#00FF88]' : 'bg-[#2A2A2A]'
            }`}
          >
            <span
              className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform duration-200 ${
                mevProtection ? 'translate-x-6' : 'translate-x-1'
              }`}
            />
          </button>
        </div>
      </div>

      {/* Bottom Buttons */}
      <div className="space-y-3">
        <button
          onClick={handleApplySettings}
          className="w-full bg-[#00FF88] text-black font-bold py-3 rounded-lg hover:bg-[#00CC6A] transition-colors shadow-lg"
        >
          Apply Settings
        </button>
        <button
          onClick={handleResetToDefault}
          className="w-full bg-[#1F1F1F] text-gray-400 py-2 rounded-lg hover:bg-[#2A2A2A] transition-colors border border-[#2A2A2A]"
        >
          Reset to Default
        </button>
      </div>
    </div>
  );
} 