import React, { Suspense } from 'react';
import LoadingSpinner from './LoadingSpinner';

// Lazy load heavy components for better performance
export const LazyTradingViewChart = React.lazy(() => import('./EnhancedTradingViewChart'));
export const LazyTokenCard = React.lazy(() => import('./TokenCard'));
export const LazyBuySellBox = React.lazy(() => import('./BuySellBox'));
export const LazyAdvancedTradeSettings = React.lazy(() => import('./AdvancedTradeSettings'));

// Lazy load pages for instant navigation
export const LazyExplorer = React.lazy(() => import('../legacy-pages/Explorer'));
export const LazyPulse = React.lazy(() => import('../legacy-pages/PulseNew'));
export const LazyTrade = React.lazy(() => import('../legacy-pages/Trade'));
export const LazyLaunchToken = React.lazy(() => import('../legacy-pages/LaunchToken'));

// Loading fallback component
export const LazyFallback = ({ size = "md" }) => (
  <div className="flex items-center justify-center p-4">
    <LoadingSpinner size={size} />
  </div>
);

// Higher-order component for lazy loading
export const withLazyLoading = (Component, fallback = <LazyFallback />) => {
  return (props) => (
    <Suspense fallback={fallback}>
      <Component {...props} />
    </Suspense>
  );
};

// Preload components for instant access
export const preloadComponent = (componentLoader) => {
  return () => {
    componentLoader();
    return null;
  };
};

// Preload critical components
export const PreloadCriticalComponents = () => {
  React.useEffect(() => {
    // Preload components that are likely to be used
    const preloadComponents = async () => {
      await Promise.all([
        import('./EnhancedTradingViewChart'),
        import('./TokenCard'),
        import('./BuySellBox'),
      ]);
    };
    
    // Preload after initial render
    const timer = setTimeout(preloadComponents, 1000);
    return () => clearTimeout(timer);
  }, []);
  
  return null;
};
