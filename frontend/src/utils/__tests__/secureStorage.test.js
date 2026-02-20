/**
 * Secure Storage Test Suite
 * Tests encryption, decryption, and storage functionality
 */

import secureStorage from '../secureStorage';

// Mock crypto-js for testing
jest.mock('crypto-js', () => ({
  AES: {
    encrypt: jest.fn((data, key) => ({
      toString: () => `encrypted_${data}_${key}`
    })),
    decrypt: jest.fn((encryptedData, key) => ({
      toString: () => {
        const parts = encryptedData.split('_');
        return parts[1]; // Return the original data
      }
    }))
  },
  SHA256: jest.fn((data) => ({
    toString: () => `hash_${data}`
  })),
  enc: {
    Utf8: 'utf8'
  }
}));

// Mock browser APIs
const mockLocalStorage = {
  data: {},
  getItem: jest.fn((key) => mockLocalStorage.data[key] || null),
  setItem: jest.fn((key, value) => { mockLocalStorage.data[key] = value; }),
  removeItem: jest.fn((key) => { delete mockLocalStorage.data[key]; }),
  clear: jest.fn(() => { mockLocalStorage.data = {}; })
};

const mockSessionStorage = {
  data: {},
  getItem: jest.fn((key) => mockSessionStorage.data[key] || null),
  setItem: jest.fn((key, value) => { mockSessionStorage.data[key] = value; }),
  removeItem: jest.fn((key) => { delete mockSessionStorage.data[key]; }),
  clear: jest.fn(() => { mockSessionStorage.data = {}; })
};

Object.defineProperty(window, 'localStorage', {
  value: mockLocalStorage,
  writable: true
});

Object.defineProperty(window, 'sessionStorage', {
  value: mockSessionStorage,
  writable: true
});

Object.defineProperty(window, 'navigator', {
  value: {
    userAgent: 'test-user-agent',
    language: 'en-US'
  },
  writable: true
});

Object.defineProperty(window, 'screen', {
  value: {
    width: 1920,
    height: 1080
  },
  writable: true
});

describe('SecureStorage', () => {
  beforeEach(() => {
    // Clear all storage before each test
    mockLocalStorage.clear();
    mockSessionStorage.clear();
    jest.clearAllMocks();
  });

  describe('Encryption Key Generation', () => {
    test('should generate consistent encryption key', () => {
      const key1 = secureStorage.generateEncryptionKey();
      const key2 = secureStorage.generateEncryptionKey();
      
      expect(key1).toBe(key2);
      expect(key1).toMatch(/^hash_/);
    });
  });

  describe('Encryption/Decryption', () => {
    test('should encrypt and decrypt data correctly', () => {
      const testData = { test: 'value', number: 123 };
      
      const encrypted = secureStorage.encrypt(testData);
      expect(encrypted).toBeTruthy();
      expect(encrypted).toMatch(/^encrypted_/);
      
      const decrypted = secureStorage.decrypt(encrypted);
      expect(decrypted).toEqual(testData);
    });

    test('should handle null/undefined values', () => {
      expect(secureStorage.encrypt(null)).toBeNull();
      expect(secureStorage.encrypt(undefined)).toBeNull();
      expect(secureStorage.decrypt(null)).toBeNull();
      expect(secureStorage.decrypt(undefined)).toBeNull();
    });

    test('should handle encryption errors gracefully', () => {
      const invalidData = { circular: {} };
      invalidData.circular.self = invalidData; // Create circular reference
      
      const result = secureStorage.encrypt(invalidData);
      expect(result).toBeNull();
    });
  });

  describe('Storage Operations', () => {
    test('should store sensitive data in sessionStorage', async () => {
      const walletAddress = 'test-wallet-address';
      const result = await secureStorage.setItem('wallet', walletAddress);
      
      expect(result).toBe(true);
      expect(mockSessionStorage.setItem).toHaveBeenCalledWith(
        'secure_wallet',
        expect.stringMatching(/^encrypted_/)
      );
      expect(mockLocalStorage.setItem).not.toHaveBeenCalled();
    });

    test('should store non-sensitive data in localStorage', async () => {
      const displaySettings = { theme: 'dark' };
      const result = await secureStorage.setItem('displaySettings', displaySettings);
      
      expect(result).toBe(true);
      expect(mockLocalStorage.setItem).toHaveBeenCalledWith(
        'secure_displaySettings',
        expect.stringMatching(/^encrypted_/)
      );
      expect(mockSessionStorage.setItem).not.toHaveBeenCalled();
    });

    test('should retrieve data correctly', async () => {
      const testData = { test: 'value' };
      await secureStorage.setItem('wallet', testData);
      
      const retrieved = await secureStorage.getItem('wallet');
      expect(retrieved).toEqual(testData);
    });

    test('should return null for non-existent data', async () => {
      const result = await secureStorage.getItem('non-existent');
      expect(result).toBeNull();
    });

    test('should remove data correctly', async () => {
      await secureStorage.setItem('wallet', 'test');
      secureStorage.removeItem('wallet');
      
      expect(mockSessionStorage.removeItem).toHaveBeenCalledWith('secure_wallet');
      const retrieved = await secureStorage.getItem('wallet');
      expect(retrieved).toBeNull();
    });
  });

  describe('Sensitive Data Classification', () => {
    test('should classify wallet as sensitive', async () => {
      await secureStorage.setItem('wallet', 'test-wallet');
      expect(mockSessionStorage.setItem).toHaveBeenCalled();
      expect(mockLocalStorage.setItem).not.toHaveBeenCalled();
    });

    test('should classify adminToken as sensitive', async () => {
      await secureStorage.setItem('adminToken', 'test-token');
      expect(mockSessionStorage.setItem).toHaveBeenCalled();
      expect(mockLocalStorage.setItem).not.toHaveBeenCalled();
    });

    test('should classify displaySettings as non-sensitive', async () => {
      await secureStorage.setItem('displaySettings', { theme: 'dark' });
      expect(mockLocalStorage.setItem).toHaveBeenCalled();
      expect(mockSessionStorage.setItem).not.toHaveBeenCalled();
    });
  });

  describe('Storage Availability', () => {
    test('should detect when storage is available', () => {
      const isAvailable = secureStorage.isAvailable();
      expect(isAvailable).toBe(true);
    });

    test('should handle storage errors gracefully', async () => {
      // Mock storage to throw errors
      mockLocalStorage.setItem.mockImplementation(() => {
        throw new Error('Storage error');
      });
      
      const result = await secureStorage.setItem('test', 'value');
      expect(result).toBe(false);
    });
  });

  describe('Storage Statistics', () => {
    test('should return correct storage statistics', () => {
      // Add some test data directly to mock storage
      mockLocalStorage.data['secure_displaySettings'] = 'encrypted_data';
      mockSessionStorage.data['secure_wallet'] = 'encrypted_data';
      mockSessionStorage.data['secure_adminToken'] = 'encrypted_data';
      
      const stats = secureStorage.getStats();
      
      expect(stats.localStorage).toBe(1);
      expect(stats.sessionStorage).toBe(2);
      expect(stats.total).toBe(3);
    });
  });

  describe('Clear Operations', () => {
    test('should clear all secure storage', () => {
      // Add some test data directly to mock storage
      mockLocalStorage.data['secure_displaySettings'] = 'encrypted_data';
      mockSessionStorage.data['secure_wallet'] = 'encrypted_data';
      mockLocalStorage.data['regular_data'] = 'not_encrypted';
      
      const result = secureStorage.clear();
      
      expect(result).toBe(true);
      expect(mockLocalStorage.removeItem).toHaveBeenCalledWith('secure_displaySettings');
      expect(mockSessionStorage.removeItem).toHaveBeenCalledWith('secure_wallet');
      expect(mockLocalStorage.removeItem).not.toHaveBeenCalledWith('regular_data');
    });
  });

  describe('Error Handling', () => {
    test('should handle JSON parsing errors', async () => {
      // Mock decryption to return invalid JSON
      const { AES } = require('crypto-js');
      AES.decrypt.mockReturnValue({
        toString: () => 'invalid-json'
      });
      
      const result = await secureStorage.getItem('test');
      expect(result).toBeNull();
    });

    test('should handle storage quota exceeded', async () => {
      mockLocalStorage.setItem.mockImplementation(() => {
        throw new Error('QuotaExceededError');
      });
      
      const result = await secureStorage.setItem('test', 'large-data');
      expect(result).toBe(false);
    });
  });
}); 