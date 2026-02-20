/**
 * Safe error display utility to prevent circular reference errors
 */

// Helper function to safely stringify objects
function safeStringify(obj, maxDepth = 3, currentDepth = 0) {
  if (currentDepth >= maxDepth) {
    return '[Max Depth Reached]';
  }

  if (obj === null) return 'null';
  if (obj === undefined) return 'undefined';
  if (typeof obj === 'string') return obj;
  if (typeof obj === 'number') return obj.toString();
  if (typeof obj === 'boolean') return obj.toString();
  if (typeof obj === 'function') return '[Function]';

  // Handle DOM elements
  if (obj instanceof Element) {
    return `[DOM Element: ${obj.tagName}]`;
  }

  // Handle Event objects
  if (obj instanceof Event) {
    return `[Event: ${obj.type}]`;
  }

  // Handle Error objects
  if (obj instanceof Error) {
    return {
      name: obj.name,
      message: obj.message,
      stack: obj.stack
    };
  }

  // Handle arrays
  if (Array.isArray(obj)) {
    return obj.map(item => safeStringify(item, maxDepth, currentDepth + 1));
  }

  // Handle objects
  if (typeof obj === 'object') {
    const result = {};
    const keys = Object.keys(obj).slice(0, 10); // Limit to first 10 keys

    for (const key of keys) {
      try {
        result[key] = safeStringify(obj[key], maxDepth, currentDepth + 1);
      } catch (e) {
        result[key] = '[Circular Reference]';
      }
    }

    if (Object.keys(obj).length > 10) {
      result['...'] = `[${Object.keys(obj).length - 10} more properties]`;
    }

    return result;
  }

  return '[Unknown Type]';
}

// Safe error display function
export function displayErrorSafely(error, title = 'Error') {
  try {
    // Create error display element
    const errorDiv = document.createElement('div');
    errorDiv.style.cssText = `
      position: fixed;
      top: 0;
      left: 0;
      right: 0;
      bottom: 0;
      background: #1a0000;
      color: #ff6b6b;
      padding: 24px;
      font-family: monospace;
      font-size: 14px;
      z-index: 999999;
      overflow: auto;
    `;

    // Safely format error information
    let errorInfo = 'Unknown error';
    let stackInfo = '';

    try {
      if (error instanceof Error) {
        errorInfo = `${error.name}: ${error.message}`;
        stackInfo = error.stack || '';
      } else if (typeof error === 'string') {
        errorInfo = error;
      } else {
        errorInfo = safeStringify(error);
      }
    } catch (stringifyError) {
      errorInfo = 'Error occurred while formatting error message';
      console.error('Error formatting error:', stringifyError);
    }

    // Create safe HTML content
    errorDiv.innerHTML = `
      <h2 style="color: #ff6b6b; font-weight: bold; font-size: 24px;">${title}</h2>
      <pre style="white-space: pre-wrap; word-break: break-all; background: #000; padding: 16px; border-radius: 8px; margin: 16px 0;">
${errorInfo}
${stackInfo ? '\n\nStack:\n' + stackInfo : ''}
      </pre>
      <p style="color: #fff; margin-top: 16px;">Take a screenshot and share it with the dev team.</p>
      <button onclick="window.location.reload()" style="background: #ff6b6b; color: #000; padding: 8px 16px; border: none; border-radius: 4px; margin-top: 16px; cursor: pointer;">
        Reload Page
      </button>
    `;

    // Add to document
    document.body.appendChild(errorDiv);

  } catch (displayError) {
    // Fallback: simple alert if even the error display fails
    console.error('Failed to display error:', displayError);
    alert(`Error: ${error instanceof Error ? error.message : String(error)}`);
  }
}

// Safe console logging
export function safeConsoleLog(message, data) {
  try {
    if (data !== undefined) {
      console.log(message, safeStringify(data));
    } else {
      console.log(message);
    }
  } catch (e) {
    console.log(message, '[Circular Reference - Data not logged]');
  }
}

// Safe error logging
export function safeConsoleError(...args) {
  args.forEach(arg => {
    if (arg instanceof Error) {
      console.error('Error message:', arg.message);
      console.error('Error stack:', arg.stack);
      console.error('Full error object:', arg);
    } else if (typeof arg === 'object' && arg !== null) {
      console.error('Error object:', JSON.stringify(arg, null, 2));
      if (arg.message) console.error('Error message:', arg.message);
      if (arg.stack) console.error('Error stack:', arg.stack);
    } else {
      console.error(arg);
    }
  });
} 