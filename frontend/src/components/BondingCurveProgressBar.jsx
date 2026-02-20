import React, { useState, useRef } from 'react';

// Add sparkle animation CSS
const sparkleStyle = `
@keyframes sparkle-move {
  0% { left: 0%; opacity: 0; }
  10% { opacity: 1; }
  90% { opacity: 1; }
  100% { left: 100%; opacity: 0; }
}
.sparkle-dot {
  position: absolute;
  top: 50%;
  width: 7px;
  height: 7px;
  background: white;
  border-radius: 50%;
  opacity: 0.7;
  transform: translateY(-50%);
  pointer-events: none;
  box-shadow: 0 0 8px 2px #fff8;
}
`;

export default function BondingCurveProgressBar({ percent = 0, label = 'Bonding Curve', className = '', currentMarketCap = 0 }) {
  const bondingCurvePercent = typeof percent === 'number' ? percent : 0;
  const [showTooltip, setShowTooltip] = useState(false);
  const barRef = useRef();
  const dotRef = useRef();
  // Render 4 sparkles with staggered animation delays
  const sparkles = Array.from({ length: 4 }).map((_, i) => (
    <div
      key={i}
      className="sparkle-dot"
      style={{
        animation: `sparkle-move 2.5s linear infinite`,
        animationDelay: `${i * 0.6}s`,
      }}
    />
  ));

  // Tooltip content (align with our curve: graduation at 100% completion)
  const formattedMcap = typeof currentMarketCap === 'number'
    ? currentMarketCap.toLocaleString('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 })
    : null;

  const tooltipContent = bondingCurvePercent >= 100
    ? <div className="font-bold text-accent">Graduation completed</div>
    : <div>
        <div className="font-bold text-accent mb-1">Graduation progress</div>
        <div className="text-white/80 text-xs">
          {formattedMcap ? `Mcap: ${formattedMcap}` : 'Mcap: N/A'} • Progress: {Math.round(Math.min(bondingCurvePercent, 100))}% (Target: 100%)
        </div>
      </div>;

  return (
    <div className={`w-full px-2 md:px-0 ${className}`}>
      {/* Inject sparkle CSS only once */}
      <style>{sparkleStyle}</style>
      {/* Label and percent above the bar */}
      <div className="flex justify-between items-center mb-0">
        <span className="text-accent text-xs"> {label} </span>
        <span className="text-white text-xs"> {Math.round(Math.min(bondingCurvePercent, 100))}% </span>
      </div>
      <div
        className="relative h-3 rounded-lg bg-black/40 overflow-visible"
        ref={barRef}
      >
        <div
          className="absolute top-0 left-0 h-full rounded-lg transition-all duration-700"
          style={{
            width: `${Math.min(bondingCurvePercent, 100)}%`,
            background: 'linear-gradient(90deg, #9945FF 0%, #14F195 100%)',
            boxShadow: '0 0 8px #9945FF66, 0 0 16px #14F19544',
          }}
        >
          {/* Sparkles overlay */}
          <div className="absolute inset-0 pointer-events-none">
            {sparkles}
          </div>
        </div>
        {/* Progress Dot */}
        <div
          ref={dotRef}
          className="absolute top-1/2 z-20 w-5 h-5 bg-black border-2 border-accent rounded-full flex items-center justify-center cursor-pointer shadow-lg"
          style={{ left: `calc(${Math.min(bondingCurvePercent, 100)}% - 10px)`, transform: 'translateY(-50%)' }}
          onMouseEnter={() => setShowTooltip(true)}
          onMouseLeave={() => setShowTooltip(false)}
          onClick={() => setShowTooltip(v => !v)}
        >
          <div className="w-3 h-3 bg-white rounded-full shadow-[0_0_8px_2px_#fff8]" />
          {/* Tooltip above the dot */}
          {showTooltip && (
            <div className="absolute bottom-full right-0 mb-2 min-w-[180px] bg-[#18191c] border border-accent/60 rounded-lg shadow-lg px-4 py-3 text-xs text-white font-mono animate-fade-in"
              style={{ pointerEvents: 'none' }}
            >
              {tooltipContent}
            </div>
          )}
        </div>
      </div>
    </div>
  );
} 