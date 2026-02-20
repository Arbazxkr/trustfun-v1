import React from 'react';

/**
 * Sniper Icon Component
 * Displays a sniper icon with tooltip indicating sniper detection
 */
const SniperIcon = ({ 
  className = "w-4 h-4", 
  size = 16, 
  showTooltip = true,
  sniperPercentage = null,
  riskScore = null 
}) => {
  const getTooltipText = () => {
    if (sniperPercentage !== null) {
      return `Sniper Detection: ${sniperPercentage.toFixed(1)}% of holders are snipers`;
    }
    if (riskScore !== null) {
      return `Sniper Risk Score: ${riskScore}/100`;
    }
    return 'Sniper Detection Active';
  };

  return (
    <span 
      className={`inline-flex items-center justify-center relative group ${className}`} 
      title={showTooltip ? getTooltipText() : ''}
    >
      <svg 
        width={size} 
        height={size} 
        viewBox="0 0 24 24" 
        fill="currentColor"
        className="text-red-400 hover:text-red-300 transition-colors"
      >
        {/* Crosshair */}
        <circle cx="12" cy="12" r="8" fill="none" stroke="currentColor" strokeWidth="1.5"/>
        <circle cx="12" cy="12" r="2" fill="currentColor"/>
        
        {/* Crosshair lines */}
        <line x1="12" y1="4" x2="12" y2="8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
        <line x1="12" y1="16" x2="12" y2="20" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
        <line x1="4" y1="12" x2="8" y2="12" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
        <line x1="16" y1="12" x2="20" y2="12" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
        
        {/* Warning indicator */}
        <circle cx="12" cy="12" r="10" fill="none" stroke="currentColor" strokeWidth="0.5" opacity="0.6"/>
      </svg>
      
      {showTooltip && (
        <span className="absolute left-1/2 -translate-x-1/2 top-full mt-2 px-2 py-1 rounded bg-black text-xs text-red-200 opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity z-20 whitespace-nowrap shadow-lg border border-red-400">
          {getTooltipText()}
        </span>
      )}
    </span>
  );
};

export default SniperIcon;
