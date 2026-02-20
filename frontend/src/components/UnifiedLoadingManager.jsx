import React from 'react';

import BaseLoadingSpinner from './LoadingSpinner';

// Re-export the branded spinner to replace the generic CSS one
export const LoadingSpinner = (props) => <BaseLoadingSpinner {...props} />;

export const LoadingCard = ({ loading, error, children, className = "" }) => {
  if (loading) {
    return (
      <div className={`flex items-center justify-center p-4 ${className}`}>
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  if (error) {
    return (
      <div className={`bg-red-50 border border-red-200 rounded-lg p-4 ${className}`}>
        <p className="text-red-600">Error loading content</p>
      </div>
    );
  }

  return children;
};

export const LoadingButton = ({ loading, children, disabled, className = "", ...props }) => {
  return (
    <button
      disabled={disabled || loading}
      className={`${className} ${loading ? 'opacity-50 cursor-not-allowed' : ''}`}
      {...props}
    >
      {loading ? (
        <div className="flex items-center">
          <LoadingSpinner size="sm" className="mr-2" />
          Loading...
        </div>
      ) : (
        children
      )}
    </button>
  );
};
