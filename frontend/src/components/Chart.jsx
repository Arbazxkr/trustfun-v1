import React from 'react';

// Placeholder icons (replace with real icons or icon library)
const ToolIcon = ({ label }) => (
  <div className="w-8 h-8 flex items-center justify-center rounded bg-[#18191c] border border-[#232323] mb-2 hover:bg-[#232323] cursor-pointer transition-all">
    <span className="text-xs text-accent font-bold">{label}</span>
  </div>
);

export default function ChartContainer() {
  return (
    <div
      className="relative w-full max-w-3xl h-[420px] mx-auto rounded-lg overflow-hidden border border-[#232323] bg-black"
      style={{
        backgroundImage:
          'repeating-linear-gradient(0deg, rgba(255,255,255,0.05) 0 1px, transparent 1px 20px), repeating-linear-gradient(90deg, rgba(255,255,255,0.05) 0 1px, transparent 1px 20px)',
      }}
    >
      {/* Toolbar (left) */}
      <div className="absolute left-4 top-1/2 -translate-y-1/2 flex flex-col items-center z-10">
        <ToolIcon label="✏️" />
        <ToolIcon label="😊" />
        <ToolIcon label="🧹" />
        <ToolIcon label="🔍" />
        <ToolIcon label="🔒" />
        <ToolIcon label="👁️" />
        <ToolIcon label="🗑️" />
      </div>
      {/* Top Bar */}
      <div className="absolute top-0 left-0 w-full flex items-center justify-between px-6 py-3 bg-black/80 backdrop-blur-sm z-10 border-b border-[#232323]">
        <div className="flex gap-2">
          <button className="px-2 py-1 rounded text-xs font-semibold text-black bg-accent">1m</button>
          <button className="px-2 py-1 rounded text-xs text-accent hover:bg-[#232323]">5m</button>
          <button className="px-2 py-1 rounded text-xs text-accent hover:bg-[#232323]">1h</button>
          <button className="px-2 py-1 rounded text-xs text-accent hover:bg-[#232323]">1D</button>
        </div>
        <div className="flex gap-3 text-xs text-accent">
          <span>Indicators</span>
          <span>Trades</span>
          <span>Bubbles</span>
          <span>Price/MCap</span>
          <span>USD/SOL</span>
          <span>O: 0.0096</span>
          <span>H: 0.0097</span>
          <span>L: 0.0094</span>
          <span>C: 0.0095</span>
          <span className="text-green-400">+1.63%</span>
        </div>
      </div>
      {/* Chart Area (placeholder) */}
      <div className="absolute inset-0 flex flex-col justify-end items-stretch">
        <div className="flex-1 flex items-center justify-center">
          <span className="text-accent text-2xl font-thin opacity-30">[Candlestick Chart Here]</span>
        </div>
        {/* Volume Bars Placeholder */}
        <div className="h-16 w-full flex items-end gap-1 px-8 pb-4">
          {[...Array(20)].map((_, i) => (
            <div key={i} className="flex-1 bg-accent/30 rounded-t" style={{ height: `${Math.random() * 60 + 10}px` }} />
          ))}
        </div>
      </div>
      {/* Bottom Right Controls */}
      <div className="absolute bottom-4 right-6 flex items-center gap-4 z-10">
        <button className="px-3 py-1 rounded text-xs text-accent border border-accent bg-black/70">Log</button>
        <span className="text-xs text-white/70">12:34:56</span>
      </div>
      {/* Example Marker (DB/DS/Emoji) */}
      <div className="absolute left-1/2 top-1/3 -translate-x-1/2 -translate-y-1/2 z-20">
        <div className="flex flex-col items-center">
          <div className="w-8 h-8 rounded-full bg-accent flex items-center justify-center text-black font-bold shadow-lg border-2 border-white">DB</div>
          <div className="w-8 h-8 rounded-full bg-red-500 flex items-center justify-center text-white font-bold shadow-lg border-2 border-white mt-2">DS</div>
          <div className="w-8 h-8 rounded-full bg-yellow-400 flex items-center justify-center text-black font-bold shadow-lg border-2 border-white mt-2">😎</div>
        </div>
      </div>
    </div>
  );
}