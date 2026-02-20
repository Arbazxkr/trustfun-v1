/**
 * Console override utility to prevent circular reference errors
 */

// Store original console methods
const originalConsole = {
  log: console.log,
  error: console.error,
  warn: console.warn,
  info: console.info,
  debug: console.debug
};

// Safe stringify function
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

// Override console methods
export function overrideConsole() {
  // Override console.log
  console.log = function(...args) {
    const safeArgs = args.map(arg => {
      try {
        if (typeof arg === 'object' && arg !== null) {
          return safeStringify(arg);
        }
        return arg;
      } catch (e) {
        return '[Circular Reference - Data not logged]';
      }
    });
    originalConsole.log.apply(console, safeArgs);
  };

  // Override console.error
  console.error = function(...args) {
    const safeArgs = args.map(arg => {
      try {
        if (arg instanceof Error) {
          return {
            name: arg.name,
            message: arg.message,
            stack: arg.stack
          };
        } else if (typeof arg === 'object' && arg !== null) {
          return safeStringify(arg);
        }
        return arg;
      } catch (e) {
        return '[Circular Reference - Error not logged]';
      }
    });
    originalConsole.error.apply(console, safeArgs);
  };

  // Override console.warn
  console.warn = function(...args) {
    const safeArgs = args.map(arg => {
      try {
        if (typeof arg === 'object' && arg !== null) {
          return safeStringify(arg);
        }
        return arg;
      } catch (e) {
        return '[Circular Reference - Data not logged]';
      }
    });
    originalConsole.warn.apply(console, safeArgs);
  };

  // Override console.info
  console.info = function(...args) {
    const safeArgs = args.map(arg => {
      try {
        if (typeof arg === 'object' && arg !== null) {
          return safeStringify(arg);
        }
        return arg;
      } catch (e) {
        return '[Circular Reference - Data not logged]';
      }
    });
    originalConsole.info.apply(console, safeArgs);
  };

  // Override console.debug
  console.debug = function(...args) {
    const safeArgs = args.map(arg => {
      try {
        if (typeof arg === 'object' && arg !== null) {
          return safeStringify(arg);
        }
        return arg;
      } catch (e) {
        return '[Circular Reference - Data not logged]';
      }
    });
    originalConsole.debug.apply(console, safeArgs);
  };
}

// Restore original console methods
export function restoreConsole() {
  console.log = originalConsole.log;
  console.error = originalConsole.error;
  console.warn = originalConsole.warn;
  console.info = originalConsole.info;
  console.debug = originalConsole.debug;
}

// Auto-override on import
if (typeof window !== 'undefined') {
  overrideConsole();
} 