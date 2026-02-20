import React from 'react';

export default function HealthMeter({ risk = 0 }) {
  const radius = 36;
  const stroke = 8;
  const normalizedRadius = radius - stroke / 2;
  const circumference = normalizedRadius * 2 * Math.PI;
  const percent = Math.max(0, Math.min(100, 100 - risk)); // Lower risk = more filled
  const strokeDashoffset = circumference - (percent / 100) * circumference;

  let color = '#B4FF00';
  let label = 'Low';
  if (risk >= 60) {
    color = '#ef4444';
    label = 'High';
  } else if (risk >= 30) {
    color = '#facc15';
    label = 'Medium';
  } else {
    color = '#B4FF00';
    label = 'Low';
  }

  return (
    <div className="rounded-full p-2 bg-container border border-border flex flex-col items-center justify-center relative font-inter" title={`Rug Risk: ${label}`}>
      <svg height={radius * 2} width={radius * 2}>
        <circle
          stroke="#353945"
          fill="transparent"
          strokeWidth={stroke}
          r={normalizedRadius}
          cx={radius}
          cy={radius}
        />
        <circle
          stroke={color}
          fill="transparent"
          strokeWidth={stroke}
          strokeDasharray={circumference + ' ' + circumference}
          style={{ strokeDashoffset, transition: 'stroke-dashoffset 0.6s cubic-bezier(.4,2,.6,1)' }}
          r={normalizedRadius}
          cx={radius}
          cy={radius}
        />
      </svg>
      <span className="absolute text-accent font-bold text-lg font-inter mt-10">{label}</span>
    </div>
  );
} 