import React from 'react';

const LoadingSpinner = ({ size = 'xl', fullScreen = false }) => {
  const sizeClasses = {
    sm: 'w-6 h-6',
    md: 'w-12 h-12',
    lg: 'w-16 h-16',
    xl: 'w-20 h-20'
  };

  const maxSizes = {
    sm: '24px',
    md: '48px',
    lg: '64px',
    xl: '80px'
  };

  const logoElement = (
    <div className="flex items-center justify-center">
      {/* Animated Logo Spinner - Bouncing */}
      <div className="relative">
        <img
          src="/Trustfunxyz.PNG"
          alt="Loading..."
          className={`${sizeClasses[size]} animate-bounce object-contain`}
          style={{
            transformBox: 'view-box',
            opacity: 1,
            transformOrigin: '50px 80px',
            transform: 'matrix3d(1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1)',
            maxWidth: maxSizes[size],
            maxHeight: maxSizes[size]
          }}
        />
      </div>
    </div>
  );

  // Full screen overlay for global loading states
  if (fullScreen) {
    return (
      <div className="fixed inset-0 flex items-center justify-center z-[9999999]">
        {logoElement}
      </div>
    );
  }

  // Inline loading for component-specific loading states
  return (
    <div className="flex items-center justify-center">
      {logoElement}
    </div>
  );
};

export default LoadingSpinner; 