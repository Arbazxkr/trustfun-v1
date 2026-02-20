"use client";

import React from 'react';
import { displayErrorSafely } from '../utils/safeErrorDisplay';
import toast from 'react-hot-toast';

class GlobalErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null, errorInfo: null };
    this.hydrationErrorHandler = null;
  }

  componentDidMount() {
    // Catch hydration errors which Error Boundaries don't handle by default
    this.hydrationErrorHandler = (event) => {
      const error = event.error || event.reason;
      if (error && (
        error.message?.includes('Hydration') ||
        error.message?.includes('hydration') ||
        error.message?.includes('did not match') ||
        error.message?.includes('Text content does not match')
      )) {
        console.error('Hydration error caught:', error);

        // Show toast for hydration errors
        toast.error('Page loading issue detected. Refreshing...', {
          duration: 3000,
          style: {
            background: 'rgba(0, 0, 0, 0.9)',
            backdropFilter: 'blur(20px)',
            color: '#eab308',
            border: '1px solid rgba(234, 179, 8, 0.2)',
            borderRadius: '12px',
            fontSize: '14px',
            fontWeight: '600',
            padding: '12px 16px',
          },
          iconTheme: {
            primary: '#eab308',
            secondary: '#000',
          },
        });

        // Auto-reload on hydration errors
        setTimeout(() => {
          window.location.reload();
        }, 3000);
      }
    };

    window.addEventListener('error', this.hydrationErrorHandler);
    window.addEventListener('unhandledrejection', this.hydrationErrorHandler);
  }

  componentWillUnmount() {
    if (this.hydrationErrorHandler) {
      window.removeEventListener('error', this.hydrationErrorHandler);
      window.removeEventListener('unhandledrejection', this.hydrationErrorHandler);
    }
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    // Log the error safely
    console.error('Global Error Boundary caught error:', {
      name: error.name,
      message: error.message,
      stack: error.stack
    });

    // Display error safely
    displayErrorSafely(error, 'Global Error Boundary');

    // Show toast notification for better UX
    const errorMessage = this.getErrorMessage(error);
    toast.error(errorMessage, {
      duration: 5000,
      style: {
        background: 'rgba(0, 0, 0, 0.9)',
        backdropFilter: 'blur(20px)',
        color: '#ef4444',
        border: '1px solid rgba(239, 68, 68, 0.2)',
        borderRadius: '12px',
        fontSize: '14px',
        fontWeight: '600',
        padding: '12px 16px',
        boxShadow: '0 4px 16px rgba(239, 68, 68, 0.15)',
      },
      iconTheme: {
        primary: '#ef4444',
        secondary: '#000',
      },
    });

    this.setState({
      error,
      errorInfo
    });
  }

  getErrorMessage(error) {
    // Handle specific error types with user-friendly messages
    if (error.message?.includes('Hydration') ||
      error.message?.includes('hydration') ||
      error.message?.includes('did not match') ||
      error.message?.includes('Text content does not match')) {
      return 'Page loading issue detected. The page will refresh automatically.';
    }

    if (error.message?.includes('insufficient lamports') || error.message?.includes('Transfer: insufficient')) {
      return 'Insufficient SOL for transaction fees. Please add more SOL to your wallet.';
    }

    if (error.message?.includes('User rejected') || error.message?.includes('User cancelled')) {
      return 'Transaction cancelled by user.';
    }

    if (error.message?.includes('Simulation failed')) {
      return 'Transaction simulation failed. Please try again.';
    }

    if (error.message?.includes('Network Error') || error.message?.includes('Failed to fetch')) {
      return 'Network error. Please check your connection and try again.';
    }

    if (error.message?.includes('ChunkLoadError') || error.message?.includes('Loading chunk')) {
      return 'Failed to load page resources. Please refresh the page.';
    }

    // Return generic message for unknown errors
    return error.message || 'An unexpected error occurred. Please try again.';
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex items-center justify-center min-h-screen bg-black">
          <div className="text-center">
            <div className="text-red-400 text-6xl mb-4">⚠️</div>
            <div className="text-white text-xl mb-2">Something went wrong</div>
            <div className="text-gray-400 text-sm mb-4">We're sorry, but something unexpected happened.</div>
            <button
              onClick={() => window.location.reload()}
              className="bg-accent text-black px-4 py-2 rounded-lg hover:bg-accent/80 transition-colors"
            >
              Reload Page
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export default GlobalErrorBoundary; 