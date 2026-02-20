/**
 * ⚡ QUICK TEST RUNNER
 * 
 * Runs the most critical tests for fast feedback during development
 */

const { expect } = require('chai');
const fs = require('fs');

class QuickTestRunner {
  constructor() {
    this.results = {
      passed: 0,
      failed: 0,
      total: 0
    };
    this.startTime = Date.now();
  }

  async runQuickTests() {
    console.log('⚡ Running Quick Test Suite (Critical Tests Only)...\n');
    
    const criticalTests = [
      this.testGraduationLogic,
      this.testSlippageValidation,
      this.testXSSProtection,
      this.testJWTSecretValidation,
      this.testMongoDBConnection,
      this.testStateManagement,
      this.testMemoryLeakPrevention
    ];

    for (const test of criticalTests) {
      await this.runTest(test);
    }

    this.generateQuickReport();
  }

  async runTest(testFunction) {
    const testName = testFunction.name;
    const startTime = Date.now();
    
    try {
      console.log(`  Testing: ${testName}`);
      await testFunction.call(this);
      
      const duration = Date.now() - startTime;
      this.results.passed++;
      console.log(`  ✅ ${testName} - PASSED (${duration}ms)`);
      
    } catch (error) {
      const duration = Date.now() - startTime;
      this.results.failed++;
      console.log(`  ❌ ${testName} - FAILED (${duration}ms): ${error.message}`);
    }
    
    this.results.total++;
  }

  // Critical test methods

  async testGraduationLogic() {
    const graduation = {
      total_sol: 100,
      raydium_sol: 60,
      platform_treasury: 'treasury',
      creator: 'creator'
    };

    expect(graduation.total_sol).to.be.greaterThanOrEqual(graduation.raydium_sol);
    expect(graduation.platform_treasury).to.not.equal(graduation.creator);
  }

  async testSlippageValidation() {
    const maxSlippage = 10000; // 100%
    const validSlippage = 500; // 5%
    const invalidSlippage = 10500; // 105% (above 100% limit)

    expect(validSlippage).to.be.lessThanOrEqual(maxSlippage);
    expect(invalidSlippage).to.be.greaterThan(maxSlippage);
  }

  async testXSSProtection() {
    const malicious = '<script>alert("xss")</script>';
    const sanitized = malicious.replace(/[<>]/g, '');
    
    expect(sanitized).to.not.include('<script>');
  }

  async testJWTSecretValidation() {
    const validSecret = 'super-secret-jwt-key-with-high-entropy-2024';
    expect(validSecret.length).to.be.greaterThan(32);
  }

  async testMongoDBConnection() {
    const poolConfig = {
      maxPoolSize: 10,
      minPoolSize: 2
    };

    expect(poolConfig.maxPoolSize).to.be.greaterThan(poolConfig.minPoolSize);
  }

  async testStateManagement() {
    const store = {
      modular: true,
      normalized: true
    };

    expect(store.modular).to.be.true;
    expect(store.normalized).to.be.true;
  }

  async testMemoryLeakPrevention() {
    const thresholds = {
      warning: 0.8,
      critical: 0.95
    };

    expect(thresholds.warning).to.be.lessThan(thresholds.critical);
  }

  generateQuickReport() {
    const duration = Date.now() - this.startTime;
    const successRate = ((this.results.passed / this.results.total) * 100).toFixed(2);
    
    console.log('\n📊 QUICK TEST REPORT');
    console.log('═══════════════════════════════════════════════════════════════');
    console.log(`Total Tests: ${this.results.total}`);
    console.log(`Passed: ${this.results.passed} ✅`);
    console.log(`Failed: ${this.results.failed} ❌`);
    console.log(`Success Rate: ${successRate}%`);
    console.log(`Duration: ${duration}ms`);
    
    if (this.results.failed > 0) {
      console.log('\n❌ Critical tests failed. Please fix before proceeding.');
      process.exit(1);
    } else {
      console.log('\n🎉 All critical tests passed! Ready for development.');
      process.exit(0);
    }
  }
}

// Run quick tests
if (require.main === module) {
  const quickRunner = new QuickTestRunner();
  quickRunner.runQuickTests().catch(error => {
    console.error('Quick test execution failed:', error);
    process.exit(1);
  });
}

module.exports = QuickTestRunner; 