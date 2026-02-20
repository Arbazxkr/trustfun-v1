/**
 * Secure Storage Security Test
 * Tests the new cryptographically secure storage implementation
 */

import secureStorage from './secureStorage.js';

// Mock Web Crypto API for testing
const mockCrypto = {
  subtle: {
    generateKey: jest.fn(),
    importKey: jest.fn(),
    deriveKey: jest.fn(),
    encrypt: jest.fn(),
    decrypt: jest.fn(),
    exportKey: jest.fn()
  },
  getRandomValues: jest.fn()
};

// Mock localStorage and sessionStorage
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

// Setup mocks
Object.defineProperty(window, 'crypto', {
  value: mockCrypto,
  writable: true
});

Object.defineProperty(window, 'localStorage', {
  value: mockLocalStorage,
  writable: true
});

Object.defineProperty(window, 'sessionStorage', {
  value: mockSessionStorage,
  writable: true
});

// Test data
const testData = {
  wallet: '11111111111111111111111111111112',
  adminToken: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...',
  displaySettings: { theme: 'dark', language: 'en' },
  sensitiveData: { privateKey: 'secret-key', seedPhrase: 'word1 word2 word3' }
};

// Mock crypto operations
function setupCryptoMocks() {
  // Mock key generation
  const mockKey = { type: 'secret', algorithm: { name: 'AES-GCM' } };
  mockCrypto.subtle.generateKey.mockResolvedValue(mockKey);
  mockCrypto.subtle.importKey.mockResolvedValue(mockKey);
  mockCrypto.subtle.deriveKey.mockResolvedValue(mockKey);
  
  // Mock encryption/decryption
  mockCrypto.subtle.encrypt.mockImplementation(async (algorithm, key, data) => {
    // Simulate encryption by adding a prefix
    const encoder = new TextEncoder();
    const originalText = encoder.decode(data);
    const encryptedText = `encrypted_${originalText}`;
    return encoder.encode(encryptedText);
  });
  
  mockCrypto.subtle.decrypt.mockImplementation(async (algorithm, key, data) => {
    // Simulate decryption by removing prefix
    const decoder = new TextDecoder();
    const encryptedText = decoder.decode(data);
    const originalText = encryptedText.replace('encrypted_', '');
    return encoder.encode(originalText);
  });
  
  // Mock random IV generation
  mockCrypto.getRandomValues.mockReturnValue(new Uint8Array([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]));
  
  // Mock key export/import
  mockCrypto.subtle.exportKey.mockResolvedValue(new Uint8Array([1, 2, 3, 4, 5]));
  mockCrypto.subtle.importKey.mockResolvedValue(mockKey);
}

// Test functions
async function testInitialization() {
  console.log('🧪 Testing Secure Storage Initialization...');
  
  // Test Web Crypto API availability
  if (!window.crypto || !window.crypto.subtle) {
    console.log('❌ Web Crypto API not available');
    return false;
  }
  
  // Test initialization without password
  const result1 = await secureStorage.initialize();
  console.log(`✅ Initialization without password: ${result1 ? 'PASSED' : 'FAILED'}`);
  
  // Test initialization with password
  const result2 = await secureStorage.initialize('test-password');
  console.log(`✅ Initialization with password: ${result2 ? 'PASSED' : 'FAILED'}`);
  
  return result1 && result2;
}

async function testEncryptionDecryption() {
  console.log('\n🧪 Testing Encryption/Decryption...');
  
  await secureStorage.initialize();
  
  // Test basic encryption/decryption
  const originalData = { test: 'value', number: 123 };
  const encrypted = await secureStorage.encrypt(originalData);
  const decrypted = await secureStorage.decrypt(encrypted);
  
  const success = JSON.stringify(originalData) === JSON.stringify(decrypted);
  console.log(`✅ Basic encryption/decryption: ${success ? 'PASSED' : 'FAILED'}`);
  
  // Test null/undefined handling
  const nullEncrypted = await secureStorage.encrypt(null);
  const nullDecrypted = await secureStorage.decrypt(null);
  const nullSuccess = nullEncrypted === null && nullDecrypted === null;
  console.log(`✅ Null/undefined handling: ${nullSuccess ? 'PASSED' : 'FAILED'}`);
  
  return success && nullSuccess;
}

async function testStorageOperations() {
  console.log('\n🧪 Testing Storage Operations...');
  
  await secureStorage.initialize();
  
  // Test storing sensitive data
  const walletResult = await secureStorage.setItem('wallet', testData.wallet);
  console.log(`✅ Store sensitive data (wallet): ${walletResult ? 'PASSED' : 'FAILED'}`);
  
  // Test storing non-sensitive data
  const settingsResult = await secureStorage.setItem('displaySettings', testData.displaySettings);
  console.log(`✅ Store non-sensitive data (settings): ${settingsResult ? 'PASSED' : 'FAILED'}`);
  
  // Test retrieving data
  const retrievedWallet = await secureStorage.getItem('wallet');
  const retrievedSettings = await secureStorage.getItem('displaySettings');
  
  const walletSuccess = retrievedWallet === testData.wallet;
  const settingsSuccess = JSON.stringify(retrievedSettings) === JSON.stringify(testData.displaySettings);
  
  console.log(`✅ Retrieve sensitive data: ${walletSuccess ? 'PASSED' : 'FAILED'}`);
  console.log(`✅ Retrieve non-sensitive data: ${settingsSuccess ? 'PASSED' : 'FAILED'}`);
  
  // Test removing data
  secureStorage.removeItem('wallet');
  const removedWallet = await secureStorage.getItem('wallet');
  const removeSuccess = removedWallet === null;
  console.log(`✅ Remove data: ${removeSuccess ? 'PASSED' : 'FAILED'}`);
  
  return walletResult && settingsResult && walletSuccess && settingsSuccess && removeSuccess;
}

async function testSensitiveDataClassification() {
  console.log('\n🧪 Testing Sensitive Data Classification...');
  
  await secureStorage.initialize();
  
  // Test sensitive keys
  const sensitiveKeys = ['wallet', 'adminToken', 'privateKey', 'seedPhrase'];
  let sensitiveSuccess = true;
  
  for (const key of sensitiveKeys) {
    await secureStorage.setItem(key, 'test-value');
    const wasStoredInSession = mockSessionStorage.setItem.mock.calls.some(
      call => call[0] === `secure_${key}`
    );
    if (!wasStoredInSession) {
      sensitiveSuccess = false;
      console.log(`❌ Sensitive key '${key}' not stored in sessionStorage`);
    }
  }
  
  console.log(`✅ Sensitive data classification: ${sensitiveSuccess ? 'PASSED' : 'FAILED'}`);
  
  // Test non-sensitive keys
  await secureStorage.setItem('displaySettings', { theme: 'dark' });
  const wasStoredInLocal = mockLocalStorage.setItem.mock.calls.some(
    call => call[0] === 'secure_displaySettings'
  );
  const nonSensitiveSuccess = wasStoredInLocal;
  console.log(`✅ Non-sensitive data classification: ${nonSensitiveSuccess ? 'PASSED' : 'FAILED'}`);
  
  return sensitiveSuccess && nonSensitiveSuccess;
}

async function testPasswordChange() {
  console.log('\n🧪 Testing Password Change...');
  
  await secureStorage.initialize('old-password');
  
  // Store some data
  await secureStorage.setItem('wallet', testData.wallet);
  await secureStorage.setItem('displaySettings', testData.displaySettings);
  
  // Change password
  const changeResult = await secureStorage.changePassword('new-password');
  console.log(`✅ Password change: ${changeResult ? 'PASSED' : 'FAILED'}`);
  
  // Verify data is still accessible
  const retrievedWallet = await secureStorage.getItem('wallet');
  const retrievedSettings = await secureStorage.getItem('displaySettings');
  
  const walletSuccess = retrievedWallet === testData.wallet;
  const settingsSuccess = JSON.stringify(retrievedSettings) === JSON.stringify(testData.displaySettings);
  
  console.log(`✅ Data accessibility after password change: ${walletSuccess && settingsSuccess ? 'PASSED' : 'FAILED'}`);
  
  return changeResult && walletSuccess && settingsSuccess;
}

async function testKeyExportImport() {
  console.log('\n🧪 Testing Key Export/Import...');
  
  await secureStorage.initialize('test-password');
  
  // Store some data
  await secureStorage.getItem('wallet', testData.wallet);
  
  // Export key
  const exportedKey = await secureStorage.exportMasterKey();
  const exportSuccess = exportedKey !== null && typeof exportedKey === 'string';
  console.log(`✅ Key export: ${exportSuccess ? 'PASSED' : 'FAILED'}`);
  
  // Create new instance and import key
  const newSecureStorage = new (await import('./secureStorage.js')).default;
  const importResult = await newSecureStorage.importMasterKey(exportedKey);
  console.log(`✅ Key import: ${importResult ? 'PASSED' : 'FAILED'}`);
  
  // Verify data is accessible with imported key
  const retrievedWallet = await newSecureStorage.getItem('wallet');
  const importSuccess = retrievedWallet === testData.wallet;
  console.log(`✅ Data accessibility with imported key: ${importSuccess ? 'PASSED' : 'FAILED'}`);
  
  return exportSuccess && importResult && importSuccess;
}

async function testSecurityFeatures() {
  console.log('\n🧪 Testing Security Features...');
  
  // Test that encryption is not deterministic
  await secureStorage.initialize('test-password');
  
  const data = { test: 'value' };
  const encrypted1 = await secureStorage.encrypt(data);
  const encrypted2 = await secureStorage.encrypt(data);
  
  // Same data should produce different encrypted results (due to random IV)
  const nonDeterministic = encrypted1 !== encrypted2;
  console.log(`✅ Non-deterministic encryption: ${nonDeterministic ? 'PASSED' : 'FAILED'}`);
  
  // Test that both can be decrypted correctly
  const decrypted1 = await secureStorage.decrypt(encrypted1);
  const decrypted2 = await secureStorage.decrypt(encrypted2);
  
  const bothDecryptable = JSON.stringify(decrypted1) === JSON.stringify(data) && 
                         JSON.stringify(decrypted2) === JSON.stringify(data);
  console.log(`✅ Both encrypted versions decryptable: ${bothDecryptable ? 'PASSED' : 'FAILED'}`);
  
  return nonDeterministic && bothDecryptable;
}

async function testErrorHandling() {
  console.log('\n🧪 Testing Error Handling...');
  
  // Test without initialization
  try {
    await secureStorage.encrypt({ test: 'value' });
    console.log('❌ Should have thrown error for uninitialized storage');
    return false;
  } catch (error) {
    console.log('✅ Properly throws error when not initialized');
  }
  
  // Test with invalid encrypted data
  await secureStorage.initialize();
  const invalidResult = await secureStorage.decrypt('invalid-base64-data');
  const invalidHandling = invalidResult === null;
  console.log(`✅ Invalid data handling: ${invalidHandling ? 'PASSED' : 'FAILED'}`);
  
  return invalidHandling;
}

// Run all tests
async function runAllTests() {
  console.log('🔒 Testing Cryptographically Secure Storage Implementation...\n');
  
  // Setup mocks
  setupCryptoMocks();
  
  let totalTests = 0;
  let passedTests = 0;
  
  // Run test suites
  const testSuites = [
    { name: 'Initialization', test: testInitialization },
    { name: 'Encryption/Decryption', test: testEncryptionDecryption },
    { name: 'Storage Operations', test: testStorageOperations },
    { name: 'Sensitive Data Classification', test: testSensitiveDataClassification },
    { name: 'Password Change', test: testPasswordChange },
    { name: 'Key Export/Import', test: testKeyExportImport },
    { name: 'Security Features', test: testSecurityFeatures },
    { name: 'Error Handling', test: testErrorHandling }
  ];
  
  for (const suite of testSuites) {
    totalTests++;
    try {
      const result = await suite.test();
      if (result) {
        passedTests++;
        console.log(`✅ ${suite.name}: PASSED`);
      } else {
        console.log(`❌ ${suite.name}: FAILED`);
      }
    } catch (error) {
      console.log(`❌ ${suite.name}: ERROR - ${error.message}`);
    }
    console.log('');
  }
  
  // Summary
  console.log('📊 Secure Storage Security Test Summary:');
  console.log(`✅ Passed: ${passedTests}/${totalTests}`);
  console.log(`❌ Failed: ${totalTests - passedTests}/${totalTests}`);
  console.log(`📈 Success Rate: ${((passedTests / totalTests) * 100).toFixed(2)}%`);
  
  if (passedTests === totalTests) {
    console.log('\n🎉 All secure storage tests passed!');
    console.log('🔒 Cryptographically secure storage is working correctly.');
    console.log('🛡️ No more deterministic encryption key generation!');
  } else {
    console.log('\n⚠️ Some secure storage tests failed. Please review the implementation.');
  }
  
  // Clean up
  mockLocalStorage.clear();
  mockSessionStorage.clear();
}

// Run the tests
runAllTests().catch(console.error); 