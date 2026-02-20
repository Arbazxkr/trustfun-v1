import '@testing-library/jest-dom';

// Use Vitest's vi.fn if available; fallback to Jest's jest.fn; final fallback is a no-op mock
const fn = (typeof vi !== 'undefined' && typeof vi.fn === 'function')
  ? vi.fn
  : (typeof jest !== 'undefined' && typeof jest.fn === 'function')
    ? jest.fn
    : (() => {
        const f = () => {};
        f.mockImplementation = () => f;
        return f;
      });

// Mock window.matchMedia
Object.defineProperty(window, 'matchMedia', {
  writable: true,
  value: fn().mockImplementation(query => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: fn(), // deprecated
    removeListener: fn(), // deprecated
    addEventListener: fn(),
    removeEventListener: fn(),
    dispatchEvent: fn(),
  })),
});

// Mock ResizeObserver
global.ResizeObserver = fn().mockImplementation(() => ({
  observe: fn(),
  unobserve: fn(),
  disconnect: fn(),
}));

// Mock IntersectionObserver
global.IntersectionObserver = fn().mockImplementation(() => ({
  observe: fn(),
  unobserve: fn(),
  disconnect: fn(),
}));

// Mock crypto for secure storage tests
Object.defineProperty(window, 'crypto', {
  value: {
    getRandomValues: fn(),
    subtle: {
      generateKey: fn(),
      encrypt: fn(),
      decrypt: fn(),
    },
  },
}); 