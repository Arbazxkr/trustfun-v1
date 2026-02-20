"use client";

import React, { useRef } from 'react';
import { Flame, Clock4, DollarSign, GraduationCap, Zap } from 'lucide-react';
import { useTradingContext } from '../contexts/TradingContext';
import { formatCompactNumber } from '../utils/formatters';
import DualRangeSlider from './DualRangeSlider';

// Helper for compact numbers
const formatCompact = (num) => {
  return new Intl.NumberFormat('en-US', {
    notation: "compact",
    maximumFractionDigits: 1
  }).format(num);
};

export default function FilterChips() {
  const tradingContext = useTradingContext();
  const active = tradingContext?.sortBy?.field || 'trending';
  const filters = tradingContext?.filters || {};
  const { setFilters } = tradingContext;

  const lastClickTimeRef = useRef(0);
  const [showFilterPanel, setShowFilterPanel] = React.useState(false);

  // Helper to handle input changes (prevent negatives)
  const handleInputChange = (field, value) => {
    if (value === '') {
      setLocalFilters(prev => ({ ...prev, [field]: value }));
      return;
    }
    if (Number(value) < 0) return;
    setLocalFilters(prev => ({ ...prev, [field]: value }));
  };

  // Constants
  const MCAP_MAX = 50000000; // 50M
  const VOL_MAX = 500000; // 500k

  // Local filter state
  const [localFilters, setLocalFilters] = React.useState({
    mcapMin: '',
    mcapMax: '',
    volMin: '',
    volMax: ''
  });

  // Derived slider values (fallback to defaults if empty)
  const sliderMcap = [
    localFilters.mcapMin ? Number(localFilters.mcapMin) : 1000,
    localFilters.mcapMax ? Number(localFilters.mcapMax) : MCAP_MAX
  ];

  const sliderVol = [
    localFilters.volMin ? Number(localFilters.volMin) : 0,
    localFilters.volMax ? Number(localFilters.volMax) : VOL_MAX
  ];

  // Sync local state when panel opens
  React.useEffect(() => {
    if (showFilterPanel) {
      setLocalFilters({
        mcapMin: filters.mcapMin || '',
        mcapMax: filters.mcapMax || '',
        volMin: filters.volMin || '',
        volMax: filters.volMax || ''
      });
    }
  }, [showFilterPanel, filters]);

  const handleSortChange = (field) => {
    const now = Date.now();
    if (now - lastClickTimeRef.current < 100) return;
    lastClickTimeRef.current = now;
    try {
      tradingContext.setSort(field);
    } catch (error) {
      console.error('Error updating sort:', error);
    }
  };

  const applyFilters = () => {
    setFilters({ ...localFilters });
    setShowFilterPanel(false);
  };

  const clearFilters = () => {
    const cleared = { mcapMin: '', mcapMax: '', volMin: '', volMax: '' };
    setLocalFilters(cleared);
    setFilters(cleared);
    setShowFilterPanel(false);
  };

  const onSliderChange = (type, values) => {
    const [min, max] = values;
    if (type === 'mcap') {
      setLocalFilters(prev => ({ ...prev, mcapMin: min, mcapMax: max }));
    } else {
      setLocalFilters(prev => ({ ...prev, volMin: min, volMax: max }));
    }
  };

  const getSortLabel = (field) => {
    switch (field) {
      case 'trending': return 'Hot';
      case 'new': return 'New';
      case 'marketCap': return 'Mcap';
      case 'lastTrade': return 'Last Trade';
      case 'graduated': return 'Graduated';
      case 'usd1': return 'USD1';
      default: return 'Hot';
    }
  };

  const getSortIcon = (field) => {
    switch (field) {
      case 'trending': return <Flame size={16} />;
      case 'new': return <Clock4 size={16} />;
      case 'marketCap': return <DollarSign size={16} />;
      case 'lastTrade': return <Zap size={16} />;
      case 'graduated': return <GraduationCap size={16} />;
      case 'usd1': return <img src="/USD1ttGY1N17NEEHLmELoaybftRBUSErhqYiQzvEmuB.webp" className="w-4 h-4 object-contain" alt="USD1" />;
      default: return <Flame size={16} />;
    }
  };

  return (
    <div className="hidden md:flex justify-center items-center gap-2 px-2 md:px-0 mb-6 relative z-[1000]">
      {/* Sort Filter Buttons - Google Material Design Style */}
      <div className="flex flex-wrap justify-center gap-2">
        {['trending', 'new', 'marketCap', 'lastTrade', 'graduated', 'usd1'].map((field) => (
          <button
            key={field}
            onClick={() => handleSortChange(field)}
            className={`flex items-center gap-2 px-4 py-2 rounded-full border transition-all duration-300 font-medium tracking-wide ${active === field
              ? 'bg-yellow-400 text-black border-yellow-400 shadow-md transform scale-105'
              : 'bg-[#1a1a1a]/50 text-gray-400 border-white/10 hover:border-white/30 hover:bg-white/5 hover:text-white'
              }`}
          >
            {getSortIcon(field)}
            <span className="text-sm">{getSortLabel(field)}</span>
          </button>
        ))}
      </div>

      {/* Separator - Hidden on mobile, subtle on desktop */}
      <div className="hidden md:block w-px h-6 bg-white/10 mx-4" />

      {/* Filter Button */}
      <div className="relative">
        <button
          onClick={() => setShowFilterPanel(!showFilterPanel)}
          className={`flex items-center gap-2 px-3 py-2 rounded-lg border transition-all duration-200 ${showFilterPanel
            ? 'text-yellow-500 bg-yellow-500/10 border-yellow-500/50'
            : 'text-gray-400 border-white/10 hover:border-yellow-500/30 hover:text-yellow-500'
            }`}
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3" />
          </svg>
          <span className="text-sm font-medium">Filter</span>
        </button>

        {/* Filter Panel Dropdown */}
        {showFilterPanel && (
          <div className="absolute top-full right-0 mt-2 w-[300px] max-h-[80vh] overflow-y-auto custom-scrollbar bg-[#0a0a0a] border border-white/10 rounded-xl shadow-2xl p-4 z-[2000] animate-in fade-in zoom-in-95 duration-200">
            <div className="absolute -top-1.5 right-6 w-3 h-3 bg-[#0a0a0a] border-t border-l border-white/10 rotate-45" />

            {/* Mcap Section */}
            <div className="mb-4">
              <div className="flex justify-between items-center mb-1">
                <label className="text-xs font-bold text-gray-400 uppercase tracking-wider">Mcap</label>
                <span className="text-xs text-yellow-500 font-mono">${formatCompact(sliderMcap[0])} - ${formatCompact(sliderMcap[1])}{sliderMcap[1] >= MCAP_MAX ? '+' : ''}</span>
              </div>

              <div className="px-1 mb-3">
                <DualRangeSlider
                  min={1000}
                  max={MCAP_MAX}
                  value={sliderMcap}
                  onChange={(val) => onSliderChange('mcap', val)}
                  step={1000}
                  color="yellow"
                  formatLabel={(v) => `$${formatCompact(v)}`}
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-[10px] text-gray-500 mb-1 block">Minimum</label>
                  <input
                    type="number"
                    min="0"
                    className="w-full bg-white/5 border border-white/10 rounded-md px-2 py-1.5 text-xs text-white placeholder:text-gray-700 focus:outline-none focus:ring-0 focus:border-yellow-500/50 focus:bg-white/10 transition-colors font-mono [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                    placeholder="Min"
                    value={localFilters.mcapMin}
                    onChange={(e) => handleInputChange('mcapMin', e.target.value)}
                  />
                </div>
                <div>
                  <label className="text-[10px] text-gray-500 mb-1 block">Maximum</label>
                  <input
                    type="number"
                    min="0"
                    className="w-full bg-white/5 border border-white/10 rounded-md px-2 py-1.5 text-xs text-white placeholder:text-gray-700 focus:outline-none focus:ring-0 focus:border-yellow-500/50 focus:bg-white/10 transition-colors font-mono [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                    placeholder="Max"
                    value={localFilters.mcapMax}
                    onChange={(e) => handleInputChange('mcapMax', e.target.value)}
                  />
                </div>
              </div>
            </div>

            {/* Volume Section */}
            <div className="mb-4">
              <div className="flex justify-between items-center mb-1">
                <label className="text-xs font-bold text-gray-400 uppercase tracking-wider">24h Vol</label>
                <span className="text-xs text-yellow-500 font-mono">${formatCompact(sliderVol[0])} - ${formatCompact(sliderVol[1])}{sliderVol[1] >= VOL_MAX ? '+' : ''}</span>
              </div>

              <div className="px-1 mb-3">
                <DualRangeSlider
                  min={0}
                  max={VOL_MAX}
                  value={sliderVol}
                  onChange={(val) => onSliderChange('vol', val)}
                  step={100}
                  color="yellow"
                  formatLabel={(v) => `$${formatCompact(v)}`}
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-[10px] text-gray-500 mb-1 block">Minimum</label>
                  <input
                    type="number"
                    min="0"
                    className="w-full bg-white/5 border border-white/10 rounded-md px-2 py-1.5 text-xs text-white placeholder:text-gray-700 focus:outline-none focus:ring-0 focus:border-yellow-500/50 focus:bg-white/10 transition-colors font-mono [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                    placeholder="Min"
                    value={localFilters.volMin}
                    onChange={(e) => handleInputChange('volMin', e.target.value)}
                  />
                </div>
                <div>
                  <label className="text-[10px] text-gray-500 mb-1 block">Maximum</label>
                  <input
                    type="number"
                    min="0"
                    className="w-full bg-white/5 border border-white/10 rounded-md px-2 py-1.5 text-xs text-white placeholder:text-gray-700 focus:outline-none focus:ring-0 focus:border-yellow-500/50 focus:bg-white/10 transition-colors font-mono [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                    placeholder="Max"
                    value={localFilters.volMax}
                    onChange={(e) => handleInputChange('volMax', e.target.value)}
                  />
                </div>
              </div>
            </div>

            {/* Actions */}
            <div className="flex gap-2 pt-2 border-t border-white/10">
              <button
                onClick={clearFilters}
                className="flex-1 py-1.5 rounded-md border border-white/10 text-gray-400 text-xs font-medium hover:bg-white/5 hover:text-white transition-colors"
              >
                Clear
              </button>
              <button
                onClick={applyFilters}
                className="flex-1 py-1.5 rounded-md bg-yellow-500 hover:bg-yellow-400 text-black text-xs font-bold shadow-[0_0_10px_-2px_rgba(234,179,8,0.4)] transition-all transform active:scale-95"
              >
                Apply
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
