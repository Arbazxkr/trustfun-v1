# Loading State Management Guide

## Overview

The Trustfun frontend now has a comprehensive loading state management system that provides:

- **Centralized loading states** for both global and component-specific operations
- **Consistent error handling** with severity levels and automatic retry logic
- **User-friendly feedback** with notifications, toasts, and modals
- **Automatic error boundaries** to catch and handle unexpected errors

## Quick Start

### 1Wrap Your App

The `LoadingStateManager` is already integrated into your main App component:

```jsx
import LoadingStateManager from ./components/LoadingStateManager;
const App = () => {
  return (
    <LoadingStateManager>
      {/* Your app content */}
    </LoadingStateManager>
  );
};
```

### 2 the Loading State Hook

For component-specific loading states:

```jsx
import[object Object] useLoadingState } from ./components/LoadingStateManager';

const MyComponent = () => {
  const { 
    loadingState, 
    withLoading, 
    isLoading, 
    hasError, 
    isSuccess 
  } = useLoadingState(myComponent');

  const handleAsyncOperation = async () =>[object Object] try {
      const result = await withLoading(
        async () => {
          // Your async operation here
          return await api.fetchData();
        },
    [object Object] operation: 'fetchData', context: 'user requested data' }
      );
      
      // Handle success
    } catch (error) {
      // Error is automatically handled by withLoading
      console.error('Operation failed:, error);
    }
  };

  return (
    <div>
      [object Object]isLoading && <div>Loading...</div>}
      {hasError && <div>Error occurred</div>}
      [object Object]isSuccess && <div>Success!</div>}
      <button onClick={handleAsyncOperation} disabled={isLoading}>
        Load Data
      </button>
    </div>
  );
};
```

### 3. Use Global Loading States

For app-wide operations:

```jsx
import useStore from ../store/useStore';

const MyComponent = () => {
  const [object Object] setGlobalLoading, setError, addNotification } = useStore();

  const handleGlobalOperation = async () =>[object Object]   try[object Object]  setGlobalLoading('userData', 'loading', { operation: 'syncUserData });
      
      // Your global operation
      await syncUserData();
      
      setGlobalLoading('userData',success');
      addNotification({
        type: success',
        title: 'Success!,
        message: 'User data synchronized'
      });
    } catch (error)[object Object]  setGlobalLoading(userData, error);
      setError(global', error, 'medium', { operation: 'syncUserData' });
    }
  };
};
```

## Loading State Types

### Component Loading States
- `tokenList` - Token list loading
- `tokenDetails` - Individual token details
- `buySell` - Buy/sell operations
- `dashboard` - Dashboard data loading
- `explorer` - Explorer page loading
- `pulse` - Pulse page loading
- `trustScore` - Trust score calculations
- `referrals` - Referral operations

### Global Loading States
- `app` - Application initialization
- `wallet` - Wallet connection
- `tokens` - Token operations
- `trades` - Trading operations
- `userData` - User data operations
- `blockchain` - Blockchain operations

## Error Severity Levels

- **LOW** - Informational warnings (auto-clear after 5econds)
- **MEDIUM** - Standard errors (shown as toast)
- **HIGH** - Important errors (persistent notification)
- **CRITICAL** - Critical errors (modal with reload option)

## Available Components

### LoadingSpinner
```jsx
import { LoadingSpinner } from ./components/LoadingStateManager';

<LoadingSpinner size=md" color="accent" text="Loading.../>
```

Sizes: `sm`, `md`, `lg`, `xl`
Colors: `accent`, `primary`, `white`, `gray`

### ErrorDisplay
```jsx
import { ErrorDisplay } from ./components/LoadingStateManager';

<ErrorDisplay 
  error={errorData}
  onRetry={() => retryOperation()}
  onDismiss={() => clearError()}
/>
```

## Store Actions

### Loading State Actions
- `setGlobalLoading(key, state, context)` - Set global loading state
- `setComponentLoading(component, state, context)` - Set component loading state
- `clearLoading(type, key)` - Clear specific loading state
- `clearAllLoading()` - Clear all loading states

### Error Actions
- `setError(type, error, severity, context)` - Set error with severity
- `clearError(type)` - Clear specific error
- `clearAllErrors()` - Clear all errors

### Feedback Actions
- `addNotification(notification)` - Add user notification
- `removeNotification(id)` - Remove notification
- `showModal(type, content)` - Show modal
- `hideModal(type)` - Hide modal

### Utility Actions
- `isAnyLoading()` - Check if any loading is happening
- `getLoadingState(type, key)` - Get specific loading state
- `canRetry(key)` - Check if operation can be retried

## Best Practices

### 1escriptive Context
```jsx
// Good
withLoading(fetchData, { operation: fetchUserTokens, userId: user.id })

// Bad
withLoading(fetchData, {})
```

### 2. Handle Errors Appropriately
```jsx
try {
  await withLoading(riskyOperation);
} catch (error) {
  // Log for debugging
  console.error('Operation failed:, error);
  
  // Don't show duplicate error - withLoading already handles it
  // Additional error handling if needed
}
```

### 3 Appropriate Severity Levels
```jsx
// Low - Minor issues
setError('components,Cache miss', low');

// Medium - Standard errors
setError('network', 'API timeout', 'medium');

// High - Important issues
setError('blockchain', 'Transaction failed', 'high);
// Critical - App-breaking issues
setError('global', Wallet connection lost', critical');
```

### 4. Provide User Feedback
```jsx
// Success feedback
addNotification([object Object] type: success',
  title: 'Transaction Complete',
  message:Your tokens have been purchased successfully'
});

// Error feedback (automatic with setError)
// Additional user guidance
showModal(info', {
  title: Network Issue',
  message: Please check your internet connection and try again'
});
```

## Migration Guide

### From Old Loading States
```jsx
// Old way
const [isLoading, setIsLoading] = useState(false);

const handleOperation = async () => {
  setIsLoading(true);
  try {
    await operation();
  } catch (error) {
    console.error(error);
  } finally [object Object]setIsLoading(false);
  }
};

// New way
const { withLoading, isLoading } = useLoadingState('myComponent');

const handleOperation = async () => {
  try {
    await withLoading(operation);
  } catch (error) {
    // Error handled automatically
  }
};
```

### From Old Error Handling
```jsx
// Old way
consterror, setError] = useState(null);

// New way
const { setError } = useStore();
setError('components', error, 'medium', { component: myComponent' });
```

## Troubleshooting

### Loading States Not Updating
- Ensure you're using the correct component key
- Check that the loading state is being set before the async operation
- Verify the loading state is being cleared in the finally block

### Errors Not Showing
- Check that the error severity is not low' (auto-clears)
- Ensure the error is being set with the correct type
- Verify the LoadingStateManager is wrapping your component

### Performance Issues
- Use component-specific loading states for granular control
- Avoid setting global loading states for component-specific operations
- Clear loading states promptly after operations complete 