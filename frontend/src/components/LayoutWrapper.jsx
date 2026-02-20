"use client";

import React, { memo } from 'react';
import { GPUPerformanceMonitor } from './GPUAnimations';

// Main layout wrapper with 60fps optimizations
const LayoutWrapper = memo(({
  children,
  className = '',
  showPerformanceMonitor = false,
  ...props
}) => (
  <div className={`gpu-accelerated min-h-screen ${className}`} {...props}>
    {children}

    {/* Performance monitor (development only) */}
    {showPerformanceMonitor && process.env.NODE_ENV === 'development' && (
      <GPUPerformanceMonitor />
    )}
  </div>
));

LayoutWrapper.displayName = 'LayoutWrapper';

export default LayoutWrapper;
