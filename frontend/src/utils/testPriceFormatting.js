/**
 * Test Price Formatting Improvements
 * Verifies that price display precision issues are resolved
 */

import { formatPrice, formatPriceSmart, lamportsToSol } from './formatters.js';

/**
 * Test cases for different price magnitudes
 */
const testCases = [
  // Very small prices (the main issue)
  { lamports: 28, expected: '2.80e-8', description: 'Minimum price (28 lamports)' },
  { lamports: 100, expected: '0.000000100 ◎', description: '100 lamports' },
  { lamports: 1000, expected: '0.00000100 ◎', description: '1000 lamports' },
  { lamports: 10000, expected: '0.0000100 ◎', description: '10000 lamports' },
  { lamports: 100000, expected: '0.000100 ◎', description: '100000 lamports' },
  { lamports: 1000000, expected: '0.00100 ◎', description: '1M lamports' },
  
  // Small prices
  { lamports: 10000000, expected: '0.0100 ◎', description: '10M lamports' },
  { lamports: 100000000, expected: '0.100 ◎', description: '100M lamports' },
  { lamports: 500000000, expected: '0.500 ◎', description: '500M lamports' },
  
  // Medium prices
  { lamports: 1000000000, expected: '1.00 ◎', description: '1 SOL' },
  { lamports: 1500000000, expected: '1.50 ◎', description: '1.5 SOL' },
  { lamports: 10000000000, expected: '10.00 ◎', description: '10 SOL' },
  
  // Large prices
  { lamports: 100000000000, expected: '100.0 ◎', description: '100 SOL' },
  { lamports: 1000000000000, expected: '1000.0 ◎', description: '1000 SOL' },
  
  // Edge cases
  { lamports: 0, expected: '0 ◎', description: 'Zero price' },
  { lamports: -1, expected: '0 ◎', description: 'Negative price' },
  { lamports: null, expected: '0 ◎', description: 'Null price' },
  { lamports: undefined, expected: '0 ◎', description: 'Undefined price' },
  { lamports: 'invalid', expected: '0 ◎', description: 'Invalid price' },
];

/**
 * Test smart formatting with different options
 */
const smartFormatTestCases = [
  { lamports: 28, options: { showSymbol: false }, expected: '2.80e-8', description: 'No symbol' },
  { lamports: 28, options: { showUSD: true }, expected: '2.80e-8', description: 'With USD (scientific notation)' },
  { lamports: 1000000000, options: { showUSD: true }, expected: '1.00 ◎ ($150.00)', description: '1 SOL with USD' },
  { lamports: 28, options: { compact: false }, expected: '0.000000028 ◎', description: 'Non-compact' },
];

/**
 * Run all tests
 */
function runPriceFormattingTests() {
  console.log('🧪 Testing Price Formatting Improvements...\n');
  
  let passedTests = 0;
  let totalTests = 0;
  
  // Test basic formatPrice function
  console.log('📊 Testing formatPrice function:');
  testCases.forEach((testCase, index) => {
    totalTests++;
    try {
      const result = formatPrice(testCase.lamports);
      const passed = result === testCase.expected;
      
      if (passed) {
        passedTests++;
        console.log(`✅ Test ${index + 1}: ${testCase.description}`);
        console.log(`   Input: ${testCase.lamports} lamports`);
        console.log(`   Output: ${result}`);
      } else {
        console.log(`❌ Test ${index + 1}: ${testCase.description}`);
        console.log(`   Input: ${testCase.lamports} lamports`);
        console.log(`   Expected: ${testCase.expected}`);
        console.log(`   Got: ${result}`);
      }
    } catch (error) {
      console.log(`❌ Test ${index + 1}: ${testCase.description} - ERROR`);
      console.log(`   Error: ${error.message}`);
    }
    console.log('');
  });
  
  // Test smart formatting
  console.log('🧠 Testing formatPriceSmart function:');
  smartFormatTestCases.forEach((testCase, index) => {
    totalTests++;
    try {
      const result = formatPriceSmart(testCase.lamports, testCase.options);
      const passed = result === testCase.expected;
      
      if (passed) {
        passedTests++;
        console.log(`✅ Smart Test ${index + 1}: ${testCase.description}`);
        console.log(`   Input: ${testCase.lamports} lamports, options:`, testCase.options);
        console.log(`   Output: ${result}`);
      } else {
        console.log(`❌ Smart Test ${index + 1}: ${testCase.description}`);
        console.log(`   Input: ${testCase.lamports} lamports, options:`, testCase.options);
        console.log(`   Expected: ${testCase.expected}`);
        console.log(`   Got: ${result}`);
      }
    } catch (error) {
      console.log(`❌ Smart Test ${index + 1}: ${testCase.description} - ERROR`);
      console.log(`   Error: ${error.message}`);
    }
    console.log('');
  });
  
  // Test lamportsToSol conversion
  console.log('🔄 Testing lamportsToSol conversion:');
  const conversionTests = [
    { lamports: 1000000000, expected: 1, description: '1 SOL' },
    { lamports: 28, expected: 0.000000028, description: '28 lamports' },
    { lamports: 1000000, expected: 0.001, description: '1M lamports' },
  ];
  
  conversionTests.forEach((testCase, index) => {
    totalTests++;
    try {
      const result = lamportsToSol(testCase.lamports);
      const passed = Math.abs(result - testCase.expected) < 0.000000001; // Allow for floating point precision
      
      if (passed) {
        passedTests++;
        console.log(`✅ Conversion Test ${index + 1}: ${testCase.description}`);
        console.log(`   Input: ${testCase.lamports} lamports`);
        console.log(`   Output: ${result} SOL`);
      } else {
        console.log(`❌ Conversion Test ${index + 1}: ${testCase.description}`);
        console.log(`   Input: ${testCase.lamports} lamports`);
        console.log(`   Expected: ${testCase.expected} SOL`);
        console.log(`   Got: ${result} SOL`);
      }
    } catch (error) {
      console.log(`❌ Conversion Test ${index + 1}: ${testCase.description} - ERROR`);
      console.log(`   Error: ${error.message}`);
    }
    console.log('');
  });
  
  // Summary
  const successRate = ((passedTests / totalTests) * 100).toFixed(2);
  console.log('📈 Test Summary:');
  console.log(`   Total Tests: ${totalTests}`);
  console.log(`   Passed: ${passedTests}`);
  console.log(`   Failed: ${totalTests - passedTests}`);
  console.log(`   Success Rate: ${successRate}%`);
  
  if (passedTests === totalTests) {
    console.log('\n🎉 All price formatting tests passed! The precision issues have been resolved.');
  } else {
    console.log('\n⚠️ Some tests failed. Please review the price formatting implementation.');
  }
  
  return { passed: passedTests, total: totalTests, successRate };
}

/**
 * Test specific edge cases that were problematic before
 */
function testProblematicCases() {
  console.log('\n🔍 Testing Previously Problematic Cases:');
  
  const problematicCases = [
    { lamports: 28, description: 'Minimum price that was showing as 0' },
    { lamports: 100, description: 'Small price that was showing incorrect precision' },
    { lamports: 1000, description: 'Price that was being truncated' },
    { lamports: 1000000, description: 'Price that was showing too many decimals' },
  ];
  
  problematicCases.forEach((testCase, index) => {
    const result = formatPrice(testCase.lamports);
    console.log(`   Case ${index + 1}: ${testCase.description}`);
    console.log(`   ${testCase.lamports} lamports → ${result}`);
    console.log('');
  });
}

// Export for use in other test files
export { runPriceFormattingTests, testProblematicCases };

// Run tests if this file is executed directly
if (typeof window !== 'undefined') {
  // Browser environment
  window.runPriceFormattingTests = runPriceFormattingTests;
  window.testProblematicCases = testProblematicCases;
} else {
  // Node.js environment
  runPriceFormattingTests();
  testProblematicCases();
} 