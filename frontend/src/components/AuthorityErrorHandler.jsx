import React, { useState, useEffect } from 'react';
import toast from 'react-hot-toast';

const AuthorityErrorHandler = ({ error, onRetry, onClose }) => {
  const [showDetails, setShowDetails] = useState(false);
  const [errorType, setErrorType] = useState('unknown');

  useEffect(() => {
    // Determine error type based on error message
    if (error?.message?.includes('AuthorityExpired')) {
      setErrorType('authority_expired');
    } else if (error?.message?.includes('Unauthorized')) {
      setErrorType('unauthorized');
    } else if (error?.message?.includes('InsufficientFunds')) {
      setErrorType('insufficient_funds');
    } else if (error?.message?.includes('TokenNotFound')) {
      setErrorType('token_not_found');
    } else if (error?.message?.includes('GraduationFailed')) {
      setErrorType('graduation_failed');
    } else {
      setErrorType('unknown');
    }
  }, [error]);

  const getErrorTitle = () => {
    switch (errorType) {
      case 'authority_expired':
        return '🔒 Authority Expired - Security Protection Active';
      case 'unauthorized':
        return '🚫 Unauthorized Access';
      case 'insufficient_funds':
        return '💰 Insufficient Funds';
      case 'token_not_found':
        return '🪙 Token Not Found';
      case 'graduation_failed':
        return '🎓 Graduation Failed';
      default:
        return '❌ Transaction Error';
    }
  };

  const getErrorDescription = () => {
    switch (errorType) {
      case 'authority_expired':
        return 'This token has reached maximum security protection. All authorities have been automatically expired to prevent exploitation. This is a security feature, not a bug.';
      case 'unauthorized':
        return 'You do not have permission to perform this action. Please check your wallet connection and permissions.';
      case 'insufficient_funds':
        return 'Your wallet does not have enough SOL to complete this transaction. Please add more SOL to your wallet.';
      case 'token_not_found':
        return 'The requested token could not be found. It may have been removed or the address is incorrect.';
      case 'graduation_failed':
        return 'Token graduation to Raydium failed. This could be due to insufficient market cap or other requirements not being met.';
      default:
        return 'An unexpected error occurred. Please try again or contact support if the problem persists.';
    }
  };

  const getErrorIcon = () => {
    switch (errorType) {
      case 'authority_expired':
        return '🔒';
      case 'unauthorized':
        return '🚫';
      case 'insufficient_funds':
        return '💰';
      case 'token_not_found':
        return '🪙';
      case 'graduation_failed':
        return '🎓';
      default:
        return '❌';
    }
  };

  const getActionButton = () => {
    switch (errorType) {
      case 'authority_expired':
        return {
          text: 'View Security Details',
          action: () => setShowDetails(!showDetails),
          className: 'bg-blue-600 hover:bg-blue-700'
        };
      case 'unauthorized':
        return {
          text: 'Reconnect Wallet',
          action: onRetry,
          className: 'bg-orange-600 hover:bg-orange-700'
        };
      case 'insufficient_funds':
        return {
          text: 'Get SOL',
          action: () => window.open('https://solfaucet.com', '_blank'),
          className: 'bg-green-600 hover:bg-green-700'
        };
      case 'token_not_found':
        return {
          text: 'Browse Tokens',
          action: () => window.location.href = '/explorer',
          className: 'bg-purple-600 hover:bg-purple-700'
        };
      case 'graduation_failed':
        return {
          text: 'Check Requirements',
          action: () => setShowDetails(!showDetails),
          className: 'bg-yellow-600 hover:bg-yellow-700'
        };
      default:
        return {
          text: 'Try Again',
          action: onRetry,
          className: 'bg-gray-600 hover:bg-gray-700'
        };
    }
  };

  const getSecurityDetails = () => {
    if (errorType === 'authority_expired') {
      return (
        <div className="mt-4 p-4 bg-blue-50 border border-blue-200 rounded-lg">
          <h4 className="font-semibold text-blue-800 mb-2">🔒 Security Protection Details</h4>
          <ul className="text-sm text-blue-700 space-y-1">
            <li>• All authorities automatically expired after token creation</li>
            <li>• Zero attack window achieved - no post-creation exploitation possible</li>
            <li>• 200M tokens reserved for Raydium graduation</li>
            <li>• Remaining tokens will be burned during graduation</li>
            <li>• Complete audit trail maintained for all operations</li>
          </ul>
          <div className="mt-3 p-2 bg-blue-100 rounded text-xs text-blue-800">
            <strong>Why this happens:</strong> This is a security feature that prevents any authority misuse after token creation. The token is now in a fully protected state.
          </div>
        </div>
      );
    }

    if (errorType === 'graduation_failed') {
      return (
        <div className="mt-4 p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
          <h4 className="font-semibold text-yellow-800 mb-2">🎓 Graduation Requirements</h4>
          <ul className="text-sm text-yellow-700 space-y-1">
            <li>• Token must have sufficient liquidity and trading activity</li>
            <li>• No active flags or security issues</li>
            <li>• Creator wallet must be active</li>
            <li>• Sufficient SOL for graduation fees</li>
          </ul>
          <div className="mt-3 p-2 bg-yellow-100 rounded text-xs text-yellow-800">
            <strong>Next steps:</strong> Continue trading to increase market cap, or check if there are any flags on the token.
          </div>
        </div>
      );
    }

    return null;
  };

  const actionButton = getActionButton();

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg max-w-md w-full p-6 shadow-xl">
        {/* Header */}
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center space-x-3">
            <span className="text-2xl">{getErrorIcon()}</span>
            <h3 className="text-lg font-semibold text-gray-900">{getErrorTitle()}</h3>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 transition-colors"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Error Description */}
        <p className="text-gray-600 mb-4">{getErrorDescription()}</p>

        {/* Security Details (if applicable) */}
        {showDetails && getSecurityDetails()}

        {/* Error Details (for debugging) */}
        {process.env.NODE_ENV === 'development' && (
          <details className="mt-4">
            <summary className="text-sm text-gray-500 cursor-pointer hover:text-gray-700">
              Debug Information
            </summary>
            <pre className="mt-2 text-xs bg-gray-100 p-2 rounded overflow-auto max-h-32">
              {JSON.stringify(error, null, 2)}
            </pre>
          </details>
        )}

        {/* Action Buttons */}
        <div className="flex space-x-3 mt-6">
          <button
            onClick={actionButton.action}
            className={`flex-1 px-4 py-2 text-white rounded-lg transition-colors ${actionButton.className}`}
          >
            {actionButton.text}
          </button>
          {onRetry && actionButton.text !== 'Try Again' && (
            <button
              onClick={onRetry}
              className="px-4 py-2 text-gray-600 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
            >
              Try Again
            </button>
          )}
        </div>

        {/* Footer */}
        <div className="mt-4 text-center">
          <p className="text-xs text-gray-500">
            Need help? Contact{' '}
            <a
              href="mailto:support@Trustfun.xyz"
              className="text-blue-600 hover:text-blue-800 underline"
            >
              support@Trustfun.xyz
            </a>
          </p>
        </div>
      </div>
    </div>
  );
};

// Hook for handling authority errors globally
export const useAuthorityErrorHandler = () => {
  const [error, setError] = useState(null);

  const handleError = (err) => {
    console.error('Authority error caught:', err);
    setError(err);

    // Removed automatic toast notification - users can see error details in the modal
  };

  const clearError = () => {
    setError(null);
  };

  const retryAction = () => {
    clearError();
    // Additional retry logic can be added here
  };

  return {
    error,
    handleError,
    clearError,
    retryAction,
    ErrorModal: error ? (
      <AuthorityErrorHandler
        error={error}
        onRetry={retryAction}
        onClose={clearError}
      />
    ) : null
  };
};

// Utility function to check if an error is authority-related
export const isAuthorityError = (error) => {
  const authorityErrorKeywords = [
    'AuthorityExpired',
    'Unauthorized',
    'InsufficientFunds',
    'TokenNotFound',
    'GraduationFailed',
    'authority',
    'permission',
    'access'
  ];

  const errorMessage = error?.message?.toLowerCase() || '';
  return authorityErrorKeywords.some(keyword =>
    errorMessage.includes(keyword.toLowerCase())
  );
};

// Utility function to get user-friendly error message
export const getFriendlyErrorMessage = (error) => {
  if (!error) return 'An unknown error occurred';

  const message = error.message || error.toString();

  if (message.includes('AuthorityExpired')) {
    return 'This token is protected by automatic security measures. All authorities have been expired to prevent exploitation.';
  }

  if (message.includes('Unauthorized')) {
    return 'You do not have permission to perform this action. Please check your wallet connection.';
  }

  if (message.includes('InsufficientFunds')) {
    return 'Your wallet does not have enough SOL to complete this transaction.';
  }

  if (message.includes('TokenNotFound')) {
    return 'The requested token could not be found. Please check the token address.';
  }

  if (message.includes('GraduationFailed')) {
    return 'Token graduation failed. The token may not meet the required criteria.';
  }

  return message;
};

export default AuthorityErrorHandler; 