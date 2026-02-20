/**
 * CSRF Protection Test
 * Tests the CSRF protection implementation
 */

import csrfProtection from './csrfProtection.js';

// Mock secureStorage for testing
const mockSecureStorage = {
  data: {},
  async setItem(key, value) {
    mockSecureStorage.data[key] = value;
    return true;
  },
  async getItem(key) {
    return mockSecureStorage.data[key] || null;
  },
  removeItem(key) {
    delete mockSecureStorage.data[key];
    return true;
  }
};

// Mock Web Crypto API
const mockCrypto = {
  getRandomValues: jest.fn()
};

// Setup mocks
Object.defineProperty(window, 'crypto', {
  value: mockCrypto,
  writable: true
});

// Mock the secureStorage import
jest.mock('./secureStorage.js', () => mockSecureStorage);

// Test data
const testToken = 'test-csrf-token-12345678901234567890123456789012';
const testExpiry = (Date.now() + (24 * 60 * 60 * 1000)).toString();

// Test functions
async function testInitialization() {
  console.log('🧪 Testing CSRF Protection Initialization...');
  
  // Test Web Crypto API availability
  if (!window.crypto || !window.crypto.getRandomValues) {
    console.log('❌ Web Crypto API not available');
    return false;
  }
  
  // Test initialization
  const result = await csrfProtection.initialize();
  console.log(`✅ Initialization: ${result ? 'PASSED' : 'FAILED'}`);
  
  return result;
}

async function testTokenGeneration() {
  console.log('\n🧪 Testing CSRF Token Generation...');
  
  // Mock random values
  mockCrypto.getRandomValues.mockReturnValue(new Uint8Array(32).fill(1));
  
  // Test token generation
  const token = await csrfProtection.generateNewToken();
  const hasToken = token && token.length > 0;
  console.log(`✅ Token generation: ${hasToken ? 'PASSED' : 'FAILED'}`);
  
  // Test token storage
  const storedToken = await mockSecureStorage.getItem('csrf_token');
  const storedExpiry = await mockSecureStorage.getItem('csrf_token_expiry');
  const isStored = storedToken && storedExpiry;
  console.log(`✅ Token storage: ${isStored ? 'PASSED' : 'FAILED'}`);
  
  return hasToken && isStored;
}

async function testTokenRetrieval() {
  console.log('\n🧪 Testing CSRF Token Retrieval...');
  
  // Setup test data
  await mockSecureStorage.setItem('csrf_token', testToken);
  await mockSecureStorage.setItem('csrf_token_expiry', testExpiry);
  
  // Test token retrieval
  const token = await csrfProtection.getToken();
  const isValidToken = token === testToken;
  console.log(`✅ Token retrieval: ${isValidToken ? 'PASSED' : 'FAILED'}`);
  
  return isValidToken;
}

async function testTokenExpiry() {
  console.log('\n🧪 Testing CSRF Token Expiry...');
  
  // Setup expired token
  const expiredExpiry = (Date.now() - (60 * 60 * 1000)).toString(); // 1 hour ago
  await mockSecureStorage.setItem('csrf_token', testToken);
  await mockSecureStorage.setItem('csrf_token_expiry', expiredExpiry);
  
  // Test expired token handling
  const token = await csrfProtection.getToken();
  const isNewToken = token !== testToken;
  console.log(`✅ Token expiry handling: ${isNewToken ? 'PASSED' : 'FAILED'}`);
  
  return isNewToken;
}

async function testHeaders() {
  console.log('\n🧪 Testing CSRF Headers...');
  
  // Setup test data
  await mockSecureStorage.setItem('csrf_token', testToken);
  await mockSecureStorage.setItem('csrf_token_expiry', testExpiry);
  
  // Test headers
  const headers = await csrfProtection.addTokenToHeaders({ 'Content-Type': 'application/json' });
  const hasCsrfHeader = headers['X-CSRF-Token'] === testToken;
  const hasRequestedWith = headers['X-Requested-With'] === 'XMLHttpRequest';
  console.log(`✅ CSRF headers: ${hasCsrfHeader ? 'PASSED' : 'FAILED'}`);
  console.log(`✅ X-Requested-With header: ${hasRequestedWith ? 'PASSED' : 'FAILED'}`);
  
  return hasCsrfHeader && hasRequestedWith;
}

async function testBody() {
  console.log('\n🧪 Testing CSRF Body...');
  
  // Setup test data
  await mockSecureStorage.setItem('csrf_token', testToken);
  await mockSecureStorage.setItem('csrf_token_expiry', testExpiry);
  
  // Test body
  const body = await csrfProtection.addTokenToBody({ test: 'data' });
  const hasCsrfField = body._csrf === testToken;
  const hasOriginalData = body.test === 'data';
  console.log(`✅ CSRF body: ${hasCsrfField ? 'PASSED' : 'FAILED'}`);
  console.log(`✅ Original data preserved: ${hasOriginalData ? 'PASSED' : 'FAILED'}`);
  
  return hasCsrfField && hasOriginalData;
}

async function testResponseValidation() {
  console.log('\n🧪 Testing CSRF Response Validation...');
  
  // Test refresh response
  const refreshResponse = {
    headers: {
      get: (header) => header === 'X-CSRF-Refresh' ? 'true' : null
    }
  };
  
  const refreshResult = await csrfProtection.validateResponse(refreshResponse);
  console.log(`✅ Refresh response validation: ${!refreshResult ? 'PASSED' : 'FAILED'}`);
  
  // Test error response
  const errorResponse = {
    status: 403,
    headers: {
      get: (header) => header === 'X-CSRF-Error' ? 'true' : null
    }
  };
  
  const errorResult = await csrfProtection.validateResponse(errorResponse);
  console.log(`✅ Error response validation: ${!errorResult ? 'PASSED' : 'FAILED'}`);
  
  // Test normal response
  const normalResponse = {
    headers: {
      get: () => null
    }
  };
  
  const normalResult = await csrfProtection.validateResponse(normalResponse);
  console.log(`✅ Normal response validation: ${normalResult ? 'PASSED' : 'FAILED'}`);
  
  return !refreshResult && !errorResult && normalResult;
}

async function testTokenInfo() {
  console.log('\n🧪 Testing CSRF Token Info...');
  
  // Setup test data
  await mockSecureStorage.setItem('csrf_token', testToken);
  await mockSecureStorage.setItem('csrf_token_expiry', testExpiry);
  
  // Test token info
  const tokenInfo = await csrfProtection.getTokenInfo();
  const hasInfo = tokenInfo.hasToken && tokenInfo.tokenLength > 0;
  console.log(`✅ Token info: ${hasInfo ? 'PASSED' : 'FAILED'}`);
  
  return hasInfo;
}

async function testTokenRefresh() {
  console.log('\n🧪 Testing CSRF Token Refresh...');
  
  // Setup test data
  await mockSecureStorage.setItem('csrf_token', testToken);
  await mockSecureStorage.setItem('csrf_token_expiry', testExpiry);
  
  // Test token refresh
  const refreshResult = await csrfProtection.refreshToken();
  const newToken = await mockSecureStorage.getItem('csrf_token');
  const isRefreshed = refreshResult && newToken !== testToken;
  console.log(`✅ Token refresh: ${isRefreshed ? 'PASSED' : 'FAILED'}`);
  
  return isRefreshed;
}

async function testTokenClear() {
  console.log('\n🧪 Testing CSRF Token Clear...');
  
  // Setup test data
  await mockSecureStorage.setItem('csrf_token', testToken);
  await mockSecureStorage.setItem('csrf_token_expiry', testExpiry);
  
  // Test token clear
  const clearResult = await csrfProtection.clearToken();
  const tokenAfterClear = await mockSecureStorage.getItem('csrf_token');
  const expiryAfterClear = await mockSecureStorage.getItem('csrf_token_expiry');
  const isCleared = clearResult && !tokenAfterClear && !expiryAfterClear;
  console.log(`✅ Token clear: ${isCleared ? 'PASSED' : 'FAILED'}`);
  
  return isCleared;
}

// Run all tests
async function runAllTests() {
  console.log('🛡️ Testing CSRF Protection Implementation...\n');
  
  // Setup mocks
  mockCrypto.getRandomValues.mockReturnValue(new Uint8Array(32).fill(1));
  
  let totalTests = 0;
  let passedTests = 0;
  
  // Run test suites
  const testSuites = [
    { name: 'Initialization', test: testInitialization },
    { name: 'Token Generation', test: testTokenGeneration },
    { name: 'Token Retrieval', test: testTokenRetrieval },
    { name: 'Token Expiry', test: testTokenExpiry },
    { name: 'Headers', test: testHeaders },
    { name: 'Body', test: testBody },
    { name: 'Response Validation', test: testResponseValidation },
    { name: 'Token Info', test: testTokenInfo },
    { name: 'Token Refresh', test: testTokenRefresh },
    { name: 'Token Clear', test: testTokenClear }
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
  console.log('📊 CSRF Protection Test Summary:');
  console.log(`✅ Passed: ${passedTests}/${totalTests}`);
  console.log(`❌ Failed: ${totalTests - passedTests}/${totalTests}`);
  console.log(`📈 Success Rate: ${((passedTests / totalTests) * 100).toFixed(2)}%`);
  
  if (passedTests === totalTests) {
    console.log('\n🎉 All CSRF protection tests passed!');
    console.log('🛡️ CSRF protection is working correctly.');
    console.log('🔒 API calls are now protected against CSRF attacks!');
  } else {
    console.log('\n⚠️ Some CSRF protection tests failed. Please review the implementation.');
  }
  
  // Clean up
  mockSecureStorage.data = {};
}

// Run the tests
runAllTests().catch(console.error); 