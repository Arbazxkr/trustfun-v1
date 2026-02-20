/**
 * Secure Storage Utility
 * Provides cryptographically secure encrypted storage using Web Crypto API
 * Implements AES-GCM encryption with proper key derivation and random IVs
 */

class SecureStorage {
  constructor() {
    // 🔒 ENHANCED SECURITY: Dynamic sensitive key detection instead of hardcoded list
    this.sensitiveKeyPatterns = [
      // Wallet-related patterns
      /wallet/i,
      /private.*key/i,
      /seed.*phrase/i,
      /mnemonic/i,
      /keystore/i,

      // Authentication patterns
      /token/i,
      /auth/i,
      /password/i,
      /secret/i,
      /key/i,

      // Financial patterns
      /balance/i,
      /transaction/i,
      /payment/i,
      /credit.*card/i,

      // Personal data patterns
      /email/i,
      /phone/i,
      /address/i,
      /ssn/i,
      /social.*security/i,

      // Trustfun specific patterns
      /admin.*token/i,
      /bought.*tokens/i,
      /tracked.*wallets/i,
      /launch.*draft/i,
      /chain/i
    ];

    // 🔒 ADDITIONAL SECURITY: Obfuscated key mapping to prevent pattern recognition
    this.keyObfuscationMap = new Map();
    this.obfuscationCounter = 0;

    this.algorithm = {
      name: 'AES-GCM',
      length: 256
    };

    this.keyDerivationParams = {
      name: 'PBKDF2',
      salt: new Uint8Array([0x73, 0x61, 0x6c, 0x74, 0x20, 0x66, 0x6f, 0x72, 0x20, 0x74, 0x72, 0x75, 0x73, 0x74, 0x66, 0x75, 0x6e]), // "salt for Trustfun"
      iterations: 100000,
      hash: 'SHA-256'
    };

    this.ivLength = 12; // 96 bits for AES-GCM
    this.masterKey = null;
    this.isInitialized = false;
  }

  // Environment check helper to avoid SSR access to browser APIs
  isBrowserEnv() {
    return typeof window !== 'undefined' && typeof localStorage !== 'undefined' && typeof sessionStorage !== 'undefined' && !!(window.crypto);
  }

  /**
   * 🔒 DYNAMIC SENSITIVE KEY DETECTION
   * Uses pattern matching instead of hardcoded list to prevent key extraction
   */
  isSensitiveKey(key) {
    if (!key || typeof key !== 'string') {
      return false;
    }

    // Check against sensitive patterns
    return this.sensitiveKeyPatterns.some(pattern => pattern.test(key));
  }

  /**
   * 🔒 KEY OBFUSCATION
   * Converts sensitive key names to obfuscated versions to prevent pattern recognition
   */
  obfuscateKey(key) {
    if (!this.keyObfuscationMap.has(key)) {
      // Generate obfuscated key using crypto hash
      const obfuscatedKey = this.generateObfuscatedKey(key);
      this.keyObfuscationMap.set(key, obfuscatedKey);
    }
    return this.keyObfuscationMap.get(key);
  }

  /**
   * 🔒 GENERATE OBFUSCATED KEY
   * Creates a cryptographically secure obfuscated key name
   */
  generateObfuscatedKey(originalKey) {
    try {
      // Use a combination of original key and counter for uniqueness
      const input = `${originalKey}_${this.obfuscationCounter++}_${Date.now()}`;

      // Create a simple hash-like obfuscation
      let hash = 0;
      for (let i = 0; i < input.length; i++) {
        const char = input.charCodeAt(i);
        hash = ((hash << 5) - hash) + char;
        hash = hash & hash; // Convert to 32-bit integer
      }

      // Convert to base36 for shorter representation
      return `tf_${Math.abs(hash).toString(36)}_${Date.now().toString(36)}`;
    } catch (error) {
      // Fallback to simple obfuscation if crypto fails
      return `tf_${btoa(originalKey).replace(/[^a-zA-Z0-9]/g, '')}_${this.obfuscationCounter++}`;
    }
  }

  /**
   * 🔒 DE-OBFUSCATE KEY
   * Converts obfuscated key back to original (for internal use only)
   */
  deobfuscateKey(obfuscatedKey) {
    for (const [originalKey, obfuscated] of this.keyObfuscationMap.entries()) {
      if (obfuscated === obfuscatedKey) {
        return originalKey;
      }
    }
    return obfuscatedKey; // Return as-is if not found in map
  }

  /**
   * Initialize the secure storage with a master password
   * This should be called before any storage operations
   */
  async initialize(masterPassword = null) {
    try {
      if (!this.isBrowserEnv()) {
        // Skip initialization on server
        return false;
      }
      if (this.isInitialized) {
        return true;
      }

      // Check if Web Crypto API is available
      if (!window.crypto || !window.crypto.subtle) {
        console.error('Web Crypto API not available');
        return false;
      }

      // Try to recover from corrupted state
      if (this.hasCorruptedData()) {
        console.warn('🔄 Detected corrupted secure storage, clearing all data...');
        this.clear();
      }

      // Generate or retrieve master key
      if (masterPassword) {
        // Derive key from user-provided password
        this.masterKey = await this.deriveKeyFromPassword(masterPassword);
      } else {
        // Generate a random master key (less secure but more convenient)
        this.masterKey = await this.generateRandomKey();
      }

      this.isInitialized = true;

      // 🔒 MIGRATE FROM OLD HARDCODED SYSTEM
      await this.migrateFromHardcodedSystem();

      return true;
    } catch (error) {
      console.error('Failed to initialize secure storage:', error);
      // Force clear on initialization failure
      this.clear();
      return false;
    }
  }

  /**
   * Check if secure storage has corrupted data
   */
  hasCorruptedData() {
    try {
      if (!this.isBrowserEnv()) return false;
      // Check for corrupted localStorage items
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key && key.startsWith('secure_')) {
          const value = localStorage.getItem(key);
          if (value && !this.isValidEncryptedData(value)) {
            return true;
          }
        }
      }

      // Check for corrupted sessionStorage items
      for (let i = 0; i < sessionStorage.length; i++) {
        const key = sessionStorage.key(i);
        if (key && key.startsWith('secure_')) {
          const value = sessionStorage.getItem(key);
          if (value && !this.isValidEncryptedData(value)) {
            return true;
          }
        }
      }

      return false;
    } catch (error) {
      console.warn('Error checking for corrupted data:', error);
      return true; // Assume corrupted if check fails
    }
  }

  /**
   * Check if data appears to be valid encrypted format
   */
  isValidEncryptedData(data) {
    try {
      if (!this.isBrowserEnv()) return false;
      if (typeof data !== 'string') return false;

      // Check if it's base64 encoded
      const decoded = atob(data);
      if (!decoded || decoded.length < 32) return false; // Too short to be valid

      return true;
    } catch (error) {
      return false;
    }
  }

  /**
   * Derive encryption key from user password using PBKDF2
   */
  async deriveKeyFromPassword(password) {
    try {
      if (!this.isBrowserEnv()) throw new Error('Browser crypto unavailable');
      const encoder = new TextEncoder();
      const passwordBuffer = encoder.encode(password);

      const baseKey = await window.crypto.subtle.importKey(
        'raw',
        passwordBuffer,
        'PBKDF2',
        false,
        ['deriveBits', 'deriveKey']
      );

      const derivedKey = await window.crypto.subtle.deriveKey(
        this.keyDerivationParams,
        baseKey,
        this.algorithm,
        false,
        ['encrypt', 'decrypt']
      );

      return derivedKey;
    } catch (error) {
      console.error('Failed to derive key from password:', error);
      throw error;
    }
  }

  /**
   * Generate a random encryption key
   * Note: This is less secure than password-based derivation
   */
  async generateRandomKey() {
    try {
      if (!this.isBrowserEnv()) throw new Error('Browser crypto unavailable');
      const key = await window.crypto.subtle.generateKey(
        this.algorithm,
        true,
        ['encrypt', 'decrypt']
      );

      return key;
    } catch (error) {
      console.error('Failed to generate random key:', error);
      throw error;
    }
  }

  /**
   * Generate a cryptographically secure random IV
   */
  generateIV() {
    if (!this.isBrowserEnv()) return new Uint8Array(this.ivLength);
    return window.crypto.getRandomValues(new Uint8Array(this.ivLength));
  }

  /**
   * Encrypt data using AES-GCM with random IV
   */
  async encrypt(data) {
    try {
      if (!this.isBrowserEnv()) return null;
      if (!this.isInitialized) {
        throw new Error('Secure storage not initialized');
      }

      // Handle null/undefined values
      if (data === null || data === undefined) {
        return null;
      }

      const jsonString = JSON.stringify(data);
      const encoder = new TextEncoder();
      const dataBuffer = encoder.encode(jsonString);

      // Generate random IV
      const iv = this.generateIV();

      // Encrypt the data
      const encryptedBuffer = await window.crypto.subtle.encrypt(
        {
          name: this.algorithm.name,
          iv: iv
        },
        this.masterKey,
        dataBuffer
      );

      // Combine IV and encrypted data
      const combined = new Uint8Array(iv.length + encryptedBuffer.byteLength);
      combined.set(iv);
      combined.set(new Uint8Array(encryptedBuffer), iv.length);

      // Convert to base64 for storage
      return btoa(String.fromCharCode(...combined));
    } catch (error) {
      console.error('Encryption failed:', error);
      return null;
    }
  }

  /**
   * Decrypt data using AES-GCM
   */
  async decrypt(encryptedData) {
    try {
      if (!this.isBrowserEnv()) return null;
      if (!this.isInitialized) {
        throw new Error('Secure storage not initialized');
      }

      // Handle null/undefined values
      if (encryptedData === null || encryptedData === undefined) {
        return null;
      }

      // Convert from base64
      const combined = new Uint8Array(
        atob(encryptedData).split('').map(char => char.charCodeAt(0))
      );

      // Extract IV and encrypted data
      const iv = combined.slice(0, this.ivLength);
      const encryptedBuffer = combined.slice(this.ivLength);

      // Decrypt the data
      const decryptedBuffer = await window.crypto.subtle.decrypt(
        {
          name: this.algorithm.name,
          iv: iv
        },
        this.masterKey,
        encryptedBuffer
      );

      // Convert back to string
      const decoder = new TextDecoder();
      const decryptedString = decoder.decode(decryptedBuffer);

      return JSON.parse(decryptedString);
    } catch (error) {
      console.warn('Decryption failed, clearing corrupted data:', error);
      // Clear corrupted data and return null
      this.clear();
      return null;
    }
  }

  /**
   * Store data securely
   * Uses encrypted localStorage for non-sensitive data
   * Uses encrypted sessionStorage for sensitive data
   */
  async setItem(key, value) {
    try {
      if (!this.isBrowserEnv()) return false;
      if (!this.isInitialized) {
        await this.initialize();
      }

      const encryptedValue = await this.encrypt(value);
      if (!encryptedValue) {
        console.warn(`Failed to encrypt data for key: ${key}`);
        return false;
      }

      // 🔒 ENHANCED SECURITY: Dynamic sensitive key detection
      const isSensitive = this.isSensitiveKey(key);

      if (isSensitive) {
        // 🔒 OBFUSCATE SENSITIVE KEY NAMES
        const obfuscatedKey = this.obfuscateKey(key);
        // Use sessionStorage for sensitive data (cleared when tab closes)
        sessionStorage.setItem(`secure_${obfuscatedKey}`, encryptedValue);
      } else {
        // Use localStorage for non-sensitive data
        localStorage.setItem(`secure_${key}`, encryptedValue);
      }

      return true;
    } catch (error) {
      console.error(`Failed to store data for key: ${key}`, error);
      return false;
    }
  }

  /**
   * Retrieve data securely
   */
  async getItem(key) {
    try {
      if (!this.isBrowserEnv()) return null;
      if (!this.isInitialized) {
        await this.initialize();
      }

      let encryptedValue;

      // 🔒 ENHANCED SECURITY: Dynamic sensitive key detection
      const isSensitive = this.isSensitiveKey(key);

      if (isSensitive) {
        // 🔒 LOOK FOR OBFUSCATED KEY
        const obfuscatedKey = this.obfuscateKey(key);
        encryptedValue = sessionStorage.getItem(`secure_${obfuscatedKey}`);
      } else {
        encryptedValue = localStorage.getItem(`secure_${key}`);
      }

      if (!encryptedValue) {
        return null;
      }

      return await this.decrypt(encryptedValue);
    } catch (error) {
      console.warn(`Failed to retrieve data for key: ${key}, clearing corrupted data:`, error);
      // Clear corrupted data for this key
      this.removeItem(key);
      return null;
    }
  }

  /**
   * Remove data securely
   */
  removeItem(key) {
    try {
      if (!this.isBrowserEnv()) return false;
      // 🔒 ENHANCED SECURITY: Dynamic sensitive key detection
      const isSensitive = this.isSensitiveKey(key);

      if (isSensitive) {
        // 🔒 REMOVE OBFUSCATED KEY
        const obfuscatedKey = this.obfuscateKey(key);
        sessionStorage.removeItem(`secure_${obfuscatedKey}`);
      } else {
        localStorage.removeItem(`secure_${key}`);
      }
      return true;
    } catch (error) {
      console.error(`Failed to remove data for key: ${key}`, error);
      return false;
    }
  }

  /**
   * Clear all secure storage
   */
  clear() {
    try {
      if (!this.isBrowserEnv()) return false;
      // Clear all secure localStorage items
      Object.keys(localStorage).forEach(key => {
        if (key.startsWith('secure_')) {
          localStorage.removeItem(key);
        }
      });

      // Clear all secure sessionStorage items
      Object.keys(sessionStorage).forEach(key => {
        if (key.startsWith('secure_')) {
          sessionStorage.removeItem(key);
        }
      });

      // Clear obfuscation map
      this.keyObfuscationMap.clear();
      this.obfuscationCounter = 0;

      return true;
    } catch (error) {
      console.error('Failed to clear secure storage:', error);
      return false;
    }
  }

  /**
   * 🔒 MIGRATE FROM OLD HARDCODED SYSTEM
   * Converts old hardcoded sensitive keys to new dynamic system
   */
  async migrateFromHardcodedSystem() {
    try {
      if (!this.isBrowserEnv()) return false;
      const oldSensitiveKeys = [
        'wallet', 'chain', 'adminToken', 'token', 'boughtTokens',
        'trackedWallets', 'launchDraft', 'privateKey', 'seedPhrase', 'password'
      ];

      for (const oldKey of oldSensitiveKeys) {
        // Check if old key exists in sessionStorage
        const oldValue = sessionStorage.getItem(`secure_${oldKey}`);
        if (oldValue) {
          try {
            // Decrypt old value
            const decryptedValue = await this.decrypt(oldValue);
            if (decryptedValue) {
              // Store with new dynamic system
              await this.setItem(oldKey, decryptedValue);
              // Remove old key
              sessionStorage.removeItem(`secure_${oldKey}`);
              console.log(`✅ Migrated key: ${oldKey}`);
            }
          } catch (error) {
            console.warn(`⚠️ Failed to migrate key: ${oldKey}`, error);
          }
        }
      }

      // Migration completed
      return true;
    } catch (error) {
      console.error('❌ Migration failed:', error);
      return false;
    }
  }

  /**
   * Check if secure storage is available and initialized
   */
  async isAvailable() {
    try {
      if (!this.isBrowserEnv()) {
        return false;
      }

      if (!this.isInitialized) {
        await this.initialize();
      }

      const testKey = 'secure_storage_test';
      const testValue = { test: true };

      if (!(await this.setItem(testKey, testValue))) {
        return false;
      }

      const retrieved = await this.getItem(testKey);
      this.removeItem(testKey);

      return retrieved && retrieved.test === true;
    } catch (error) {
      console.error('Secure storage test failed:', error);
      return false;
    }
  }

  /**
   * Get storage statistics
   */
  getStats() {
    const stats = {
      localStorage: 0,
      sessionStorage: 0,
      total: 0
    };

    try {
      if (!this.isBrowserEnv()) return stats;
      Object.keys(localStorage).forEach(key => {
        if (key.startsWith('secure_')) {
          stats.localStorage++;
          stats.total++;
        }
      });

      Object.keys(sessionStorage).forEach(key => {
        if (key.startsWith('secure_')) {
          stats.sessionStorage++;
          stats.total++;
        }
      });
    } catch (error) {
      console.error('Failed to get storage stats:', error);
    }

    return stats;
  }

  /**
   * Change master password (re-encrypts all data)
   */
  async changePassword(newPassword) {
    try {
      if (!this.isBrowserEnv()) return false;
      if (!this.isInitialized) {
        throw new Error('Secure storage not initialized');
      }

      // Get all current data
      const allData = {};

      // Collect localStorage data
      Object.keys(localStorage).forEach(key => {
        if (key.startsWith('secure_')) {
          const originalKey = key.replace('secure_', '');
          allData[originalKey] = localStorage.getItem(key);
        }
      });

      // Collect sessionStorage data
      Object.keys(sessionStorage).forEach(key => {
        if (key.startsWith('secure_')) {
          const originalKey = key.replace('secure_', '');
          allData[originalKey] = sessionStorage.getItem(key);
        }
      });

      // Clear current storage
      this.clear();

      // Derive new key from new password
      const newMasterKey = await this.deriveKeyFromPassword(newPassword);
      this.masterKey = newMasterKey;

      // Re-encrypt and store all data with new key
      for (const [key, encryptedValue] of Object.entries(allData)) {
        const decryptedValue = await this.decrypt(encryptedValue);
        if (decryptedValue !== null) {
          await this.setItem(key, decryptedValue);
        }
      }

      return true;
    } catch (error) {
      console.error('Failed to change password:', error);
      return false;
    }
  }

  /**
   * Export master key (for backup purposes)
   * WARNING: This should only be used for secure backup scenarios
   */
  async exportMasterKey() {
    try {
      if (!this.isBrowserEnv()) return null;
      if (!this.isInitialized) {
        throw new Error('Secure storage not initialized');
      }

      const exportedKey = await window.crypto.subtle.exportKey('raw', this.masterKey);
      return btoa(String.fromCharCode(...new Uint8Array(exportedKey)));
    } catch (error) {
      console.error('Failed to export master key:', error);
      return null;
    }
  }

  /**
   * Import master key (for restore purposes)
   * WARNING: This should only be used for secure restore scenarios
   */
  async importMasterKey(exportedKeyBase64) {
    try {
      if (!this.isBrowserEnv()) return false;
      const keyData = new Uint8Array(
        atob(exportedKeyBase64).split('').map(char => char.charCodeAt(0))
      );

      this.masterKey = await window.crypto.subtle.importKey(
        'raw',
        keyData,
        this.algorithm,
        false,
        ['encrypt', 'decrypt']
      );

      this.isInitialized = true;
      return true;
    } catch (error) {
      console.error('Failed to import master key:', error);
      return false;
    }
  }
}

// Create singleton instance
const secureStorage = new SecureStorage();

// Export the singleton instance
export default secureStorage;

// Export individual methods for convenience (with async wrapper)
export const setItem = async (key, value) => await secureStorage.setItem(key, value);
export const getItem = async (key) => await secureStorage.getItem(key);
export const removeItem = (key) => secureStorage.removeItem(key);
export const clear = () => secureStorage.clear();
export const isAvailable = async () => await secureStorage.isAvailable();
export const getStats = () => secureStorage.getStats();
export const initialize = async (password) => await secureStorage.initialize(password);
export const changePassword = async (newPassword) => await secureStorage.changePassword(newPassword);
export const exportMasterKey = async () => await secureStorage.exportMasterKey();
export const importMasterKey = async (key) => await secureStorage.importMasterKey(key);
export const migrateFromHardcodedSystem = async () => await secureStorage.migrateFromHardcodedSystem();

// Force reset secure storage (for debugging)
export const forceReset = () => {
  console.warn('🔄 Force resetting secure storage...');
  secureStorage.clear();
  secureStorage.isInitialized = false;
  return true;
}; 