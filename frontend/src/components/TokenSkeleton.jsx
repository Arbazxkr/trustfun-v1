import React from 'react';

// Skeleton loading component for token cards
const TokenSkeleton = ({ index = 0 }) => {
  // Vary opacity slightly for visual interest
  const opacity = Math.max(0.3, 1 - index * 0.1);

  return (
    <div
      className="w-full h-[140px] md:h-[140px] max-w-[490px] border border-orange-300 rounded-[20px] bg-black/70 backdrop-blur-sm select-none relative overflow-hidden"
      style={{
        opacity,
        boxShadow: '0 4px 8px rgba(0, 0, 0, 0.3), 0 8px 16px rgba(0, 0, 0, 0.2)'
      }}
    >
      <div className="flex flex-row h-full p-[1px]">
        {/* Left side - Image skeleton */}
        <div className="flex-shrink-0 mr-3 md:mr-3 flex items-start pt-2 pl-2">
          <div className="relative">
            <div className="w-[120px] h-[120px] md:w-[120px] md:h-[120px] rounded-xl bg-gray-700 animate-pulse" />
          </div>
        </div>

        {/* Right side - Content skeleton */}
        <div className="p-4 sm:p-4 2xl:p-6 w-full h-full flex items-start justify-center">
          <div className="card-content flex flex-col h-full w-full justify-between">
            <div className="flex flex-col gap-1 flex-1 min-w-0">
              {/* Token Symbol skeleton */}
              <div className="min-w-0">
                <div className="h-5 bg-gray-700 rounded w-20 animate-pulse" />
              </div>

              {/* Token Name and Age skeleton */}
              <div className="min-w-0 flex items-baseline gap-2">
                <div className="h-4 bg-gray-700 rounded w-24 animate-pulse" />
                <div className="h-3 bg-gray-700 rounded w-12 animate-pulse" />
              </div>

              {/* MC and Progress Bar skeleton */}
              <div className="flex-shrink-0 mt-auto">
                {/* MC skeleton */}
                <div className="h-4 bg-gray-700 rounded w-16 animate-pulse mb-1" />

                {/* Bonding Curve Progress Bar skeleton */}
                <div className="w-full bg-gray-600/60 rounded-lg h-2 relative overflow-hidden">
                  <div className="h-full bg-gray-500 rounded-lg animate-pulse" style={{ width: '60%' }} />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Shimmer effect overlay */}
      <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/5 to-transparent -translate-x-full animate-[shimmer_1.5s_infinite]" />
    </div>
  );
};

export default TokenSkeleton;
