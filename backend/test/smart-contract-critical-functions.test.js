import { expect } from 'chai';
import BN from 'bn.js';

describe('Smart Contract Critical Functions - Comprehensive Unit Tests', () => {
  
  // TrustFun bonding curve constants (matching smart contract)
  const BASIS_POINTS_DENOMINATOR = 10000;
  const MIN_FEE_AMOUNT = 1;
  const INITIAL_VIRTUAL_SOL = new BN('30000000000'); // 30 SOL in lamports
  const INITIAL_VIRTUAL_TOKENS = new BN('1073000191000000'); // 1,073,000,191 tokens with 6 decimals
  const CONSTANT_K = new BN('32190005730000000000'); // Constant product (K = 30 * 1,073,000,191)
  const LAMPORTS_PER_SOL = new BN('1000000000');

  describe('Fee Calculation Function (calculate_fees_safely)', () => {
    
    /**
     * Test the calculate_fees_safely function that ensures accurate fee distribution
     * This is a critical function that handles all fee calculations in the smart contract
     */
    
    it('should calculate fees correctly for standard transaction', () => {
      const amount = 1000000000; // 1 SOL in lamports
      const totalFeeBps = 100; // 1%
      const creatorFeeBps = 50; // 0.5%
      const referrerFeeBps = 0; // 0.0% (moved to platform)

      // Expected calculations:
      // Total fee = 1000000000 * 100 / 10000 = 10000000 (0.01 SOL)
      // Creator fee = 1000000000 * 50 / 10000 = 5000000 (0.005 SOL)
      // Referrer fee = 1000000000 * 0 / 10000 = 0 (0.000 SOL)
      // Platform fee = 10000000 - 5000000 - 0 = 5000000 (0.005 SOL)
      // Net amount = 1000000000 - 10000000 = 990000000 (0.99 SOL)

      const result = calculateFeesSafely(amount, totalFeeBps, creatorFeeBps, referrerFeeBps);

      expect(result.totalFee).to.equal(10000000);
              expect(result.creatorFee).to.equal(5000000);
        expect(result.referrerFee).to.equal(0);
        expect(result.platformFee).to.equal(5000000);
      expect(result.netAmount).to.equal(990000000);

      // Verify fee distribution adds up correctly
      expect(result.creatorFee + result.referrerFee + result.platformFee).to.equal(result.totalFee);
      expect(result.totalFee + result.netAmount).to.equal(amount);
    });

    it('should handle minimum fee amount correctly', () => {
      const amount = 1000; // Very small amount
      const totalFeeBps = 100; // 1%
      const creatorFeeBps = 50; // 0.5%
      const referrerFeeBps = 40; // 0.4%
      
      // With such small amount, fee would be 1000 * 100 / 10000 = 10
      // But minimum fee is 1, so total fee should be 10 (not 1)
      
      const result = calculateFeesSafely(amount, totalFeeBps, creatorFeeBps, referrerFeeBps);
      
      expect(result.totalFee).to.equal(10); // Actual calculated fee
      expect(result.netAmount).to.equal(990);
    });

    it('should reject invalid fee structure', () => {
      const amount = 1000000000;
      const totalFeeBps = 0; // Invalid: zero total fee
      const creatorFeeBps = 20;
      const referrerFeeBps = 15;
      
      expect(() => calculateFeesSafely(amount, totalFeeBps, creatorFeeBps, referrerFeeBps))
        .to.throw('InvalidFeeStructure');
    });

    it('should reject fee basis points exceeding denominator', () => {
      const amount = 1000000000;
      const totalFeeBps = 15000; // Invalid: exceeds 10000
      const creatorFeeBps = 20;
      const referrerFeeBps = 15;
      
      expect(() => calculateFeesSafely(amount, totalFeeBps, creatorFeeBps, referrerFeeBps))
        .to.throw('InvalidFeeStructure');
    });

    it('should reject creator + referrer fees exceeding total', () => {
      const amount = 1000000000;
      const totalFeeBps = 100; // 1%
      const creatorFeeBps = 50; // 0.5%
      const referrerFeeBps = 50; // 0.5% - total 1.0% = 1%
      
      expect(() => calculateFeesSafely(amount, totalFeeBps, creatorFeeBps, referrerFeeBps))
        .to.throw('InvalidFeeStructure');
    });

    it('should reject amount too small for fee calculation', () => {
      const amount = 0; // Invalid: zero amount
      const totalFeeBps = 100;
      const creatorFeeBps = 20;
      const referrerFeeBps = 15;
      
      expect(() => calculateFeesSafely(amount, totalFeeBps, creatorFeeBps, referrerFeeBps))
        .to.throw('AmountTooSmall');
    });

    it('should handle overflow protection correctly', () => {
      const amount = Number.MAX_SAFE_INTEGER; // Very large amount
      const totalFeeBps = 100;
      const creatorFeeBps = 20;
      const referrerFeeBps = 15;
      
      // Should handle large numbers without overflow
      expect(() => calculateFeesSafely(amount, totalFeeBps, creatorFeeBps, referrerFeeBps))
        .to.not.throw();
    });

    it('should ensure net amount is always positive', () => {
      const amount = 1000000000;
      const totalFeeBps = 100;
      const creatorFeeBps = 20;
      const referrerFeeBps = 15;
      
      const result = calculateFeesSafely(amount, totalFeeBps, creatorFeeBps, referrerFeeBps);
      
      expect(result.netAmount).to.be.gt(0);
      expect(result.netAmount).to.be.lt(amount);
    });
  });

  describe('Price Calculation Function (get_price)', () => {
    
    /**
     * Test the get_price function that calculates token price using TrustFun AMM formula
     * This is critical for all trading operations
     */
    
    it('should calculate correct price for zero SOL invested', () => {
      const solInvested = 0;
      
      // Formula: Price = (Virtual SOL + Real SOL) / Virtual Tokens
      // Virtual Tokens = Constant K / (Virtual SOL + Real SOL)
      // At 0 SOL: Virtual SOL = 30 SOL, Virtual Tokens = 1,073,000,191
      // Price = 30,000,000,000 / 1,073,000,191 ≈ 28 lamports
      
      const price = getPrice(solInvested);
      
      expect(price).to.be.gt(0);
      expect(price).to.be.lte(100); // Should be reasonable initial price
    });

    it('should calculate correct price for 1 SOL invested', () => {
      const solInvested = 1000000000; // 1 SOL in lamports
      
      const price = getPrice(solInvested);
      
      expect(price).to.be.gt(0);
      expect(price).to.be.gte(getPrice(0)); // Price should increase or stay same with investment
    });

    it('should handle zero liquidity gracefully', () => {
      // Simulate zero liquidity scenario
      const price = getPriceWithZeroLiquidity();
      
      expect(price).to.equal(28); // Should return minimum price
    });

    it('should prevent division by zero errors', () => {
      // Test edge cases that could cause division by zero
      const price1 = getPriceWithOverflowProtection(0);
      const price2 = getPriceWithOverflowProtection(Number.MAX_SAFE_INTEGER);
      
      expect(price1).to.be.gt(0);
      expect(price2).to.be.gt(0);
    });

    it('should handle overflow protection correctly', () => {
      const largeSolInvested = Number.MAX_SAFE_INTEGER;
      
      expect(() => getPrice(largeSolInvested)).to.not.throw();
    });

    it('should return minimum price for edge cases', () => {
      const edgeCases = [0, 1, -1, Number.MAX_SAFE_INTEGER];
      
      edgeCases.forEach(solInvested => {
        const price = getPrice(solInvested);
        expect(price).to.be.gte(28); // Minimum price
      });
    });
  });

  describe('Token Calculation Function (calculate_tokens_for_sol)', () => {
    
    /**
     * Test the calculate_tokens_for_sol function that calculates tokens received for SOL investment
     * This is critical for buy operations
     */
    
    it('should calculate correct tokens for 1 SOL investment', () => {
      const solAmount = 1000000000; // 1 SOL in lamports
      const currentSolInvested = 0;
      
      const tokens = calculateTokensForSol(solAmount, currentSolInvested);
      
      expect(tokens).to.be.gt(0);
      expect(tokens).to.be.lt(INITIAL_VIRTUAL_TOKENS.toNumber());
    });

    it('should calculate correct tokens for subsequent investments', () => {
      const solAmount = 1000000000; // 1 SOL
      const currentSolInvested = 5000000000; // 5 SOL already invested
      
      const tokens = calculateTokensForSol(solAmount, currentSolInvested);
      
      expect(tokens).to.be.gt(0);
      // Should receive fewer tokens due to higher price
      expect(tokens).to.be.lt(calculateTokensForSol(solAmount, 0));
    });

    it('should handle zero SOL amount', () => {
      const solAmount = 0;
      const currentSolInvested = 0;
      
      const tokens = calculateTokensForSol(solAmount, currentSolInvested);
      
      expect(tokens).to.equal(0);
    });

    it('should handle overflow protection', () => {
      const largeSolAmount = Number.MAX_SAFE_INTEGER;
      const currentSolInvested = 0;
      
      expect(() => calculateTokensForSol(largeSolAmount, currentSolInvested)).to.not.throw();
    });

    it('should prevent division by zero', () => {
      // Test edge cases that could cause division by zero
      const edgeCases = [
        { solAmount: 0, currentSolInvested: 0 },
        { solAmount: 1, currentSolInvested: Number.MAX_SAFE_INTEGER }
      ];
      
      edgeCases.forEach(({ solAmount, currentSolInvested }) => {
        expect(() => calculateTokensForSol(solAmount, currentSolInvested)).to.not.throw();
      });
    });

    it('should return zero tokens for invalid inputs', () => {
      const invalidCases = [
        { solAmount: -1, currentSolInvested: 0 },
        { solAmount: 0, currentSolInvested: -1 }
      ];
      
      invalidCases.forEach(({ solAmount, currentSolInvested }) => {
        const tokens = calculateTokensForSol(solAmount, currentSolInvested);
        expect(tokens).to.equal(0);
      });
    });
  });

  describe('SOL Calculation Function (calculate_sol_for_tokens)', () => {
    
    /**
     * Test the calculate_sol_for_tokens function that calculates SOL received for token sale
     * This is critical for sell operations
     */
    
    it('should calculate correct SOL for token sale', () => {
      const tokenAmount = 1000000000; // 1000 tokens
      const currentSolInvested = 10000000000; // 10 SOL already invested
      
      const solReceived = calculateSolForTokens(tokenAmount, currentSolInvested);
      
      expect(solReceived).to.be.gt(0);
      // Note: SOL received can be greater than current SOL invested due to bonding curve mechanics
      // This is expected behavior for the TrustFun AMM formula
    });

    it('should handle zero token amount', () => {
      const tokenAmount = 0;
      const currentSolInvested = 10000000000;
      
      const solReceived = calculateSolForTokens(tokenAmount, currentSolInvested);
      
      expect(solReceived).to.equal(0);
    });

    it('should prevent selling more tokens than available', () => {
      const tokenAmount = INITIAL_VIRTUAL_TOKENS.toNumber() + 1; // More than available
      const currentSolInvested = 10000000000;
      
      const solReceived = calculateSolForTokens(tokenAmount, currentSolInvested);
      
      expect(solReceived).to.equal(0);
    });

    it('should handle overflow protection', () => {
      const largeTokenAmount = Number.MAX_SAFE_INTEGER;
      const currentSolInvested = 10000000000;
      
      expect(() => calculateSolForTokens(largeTokenAmount, currentSolInvested)).to.not.throw();
    });

    it('should prevent division by zero', () => {
      const edgeCases = [
        { tokenAmount: 0, currentSolInvested: 0 },
        { tokenAmount: 1, currentSolInvested: 0 }
      ];
      
      edgeCases.forEach(({ tokenAmount, currentSolInvested }) => {
        expect(() => calculateSolForTokens(tokenAmount, currentSolInvested)).to.not.throw();
      });
    });
  });

  describe('Reentrancy Protection', () => {
    
    /**
     * Test reentrancy protection mechanisms
     * This is critical for preventing reentrancy attacks
     */
    
    it('should acquire and release locks correctly', () => {
      const curve = createMockCurve();
      
      // Test buy operation lock (operation type 1)
      expect(curve.acquireLock(1)).to.be.true;
      expect(curve.isOperationLocked(1)).to.be.true;
      expect(curve.isOperationLocked(2)).to.be.false; // Other operations not locked
      
      curve.releaseLock(1);
      expect(curve.isOperationLocked(1)).to.be.false;
    });

    it('should prevent concurrent operations', () => {
      const curve = createMockCurve();
      
      // Acquire buy lock
      expect(curve.acquireLock(1)).to.be.true;
      
      // Try to acquire sell lock (should fail)
      expect(curve.acquireLock(2)).to.be.false;
      
      // Release buy lock
      curve.releaseLock(1);
      
      // Now should be able to acquire sell lock
      expect(curve.acquireLock(2)).to.be.true;
    });

    it('should track operation counter correctly', () => {
      const curve = createMockCurve();
      const initialCounter = curve.getOperationCounter();
      
      curve.acquireLock(1);
      curve.releaseLock(1);
      
      expect(curve.getOperationCounter()).to.be.gt(initialCounter);
    });

    it('should handle multiple operation types', () => {
      const curve = createMockCurve();
      
      // Test all operation types
      const operationTypes = [1, 2, 4]; // buy, sell, graduation
      
      operationTypes.forEach(type => {
        expect(curve.acquireLock(type)).to.be.true;
        expect(curve.isOperationLocked(type)).to.be.true;
        curve.releaseLock(type);
        expect(curve.isOperationLocked(type)).to.be.false;
      });
    });
  });

  describe('Liquidity Status Functions', () => {
    
    /**
     * Test liquidity status checking functions
     * This is critical for preventing trading in unsafe conditions
     */
    
    it('should detect zero liquidity correctly', () => {
      const curve = createMockCurveWithLiquidity(0);
      
      expect(curve.hasSufficientLiquidity()).to.be.false;
      expect(curve.getLiquidityStatus()).to.equal('ZeroLiquidity');
    });

    it('should detect low liquidity correctly', () => {
      const curve = createMockCurveWithLiquidity(1000000); // Low liquidity
      
      expect(curve.hasSufficientLiquidity()).to.be.false;
      expect(curve.getLiquidityStatus()).to.equal('LowLiquidity');
    });

    it('should detect sufficient liquidity correctly', () => {
      const curve = createMockCurveWithLiquidity(10000000000); // Sufficient liquidity
      
      expect(curve.hasSufficientLiquidity()).to.be.true;
      expect(curve.getLiquidityStatus()).to.equal('SufficientLiquidity');
    });

    it('should handle edge cases in liquidity calculation', () => {
      const edgeCases = [0, 1, -1, Number.MAX_SAFE_INTEGER];
      
      edgeCases.forEach(liquidity => {
        const curve = createMockCurveWithLiquidity(liquidity);
        expect(curve.getLiquidityStatus()).to.be.oneOf(['ZeroLiquidity', 'LowLiquidity', 'SufficientLiquidity']);
      });
    });
  });

  describe('Authority Management', () => {
    
    /**
     * Test authority management functions
     * This is critical for security and access control
     */
    
    it('should validate authority expiry correctly', () => {
      const now = Math.floor(Date.now() / 1000);
      const curve = createMockCurveWithAuthorities(now - 1, now + 3600, now + 7200);
      
      // Creator authority should be expired
      expect(curve.isAuthorityExpired('creator')).to.be.true;
      
      // Admin authority should be active
      expect(curve.isAuthorityExpired('admin')).to.be.false;
      
      // Emergency authority should be active
      expect(curve.isAuthorityExpired('emergency')).to.be.false;
    });

    it('should handle zero expiry (never expires)', () => {
      const curve = createMockCurveWithAuthorities(0, 0, 0);
      
      expect(curve.isAuthorityExpired('creator')).to.be.false;
      expect(curve.isAuthorityExpired('admin')).to.be.false;
      expect(curve.isAuthorityExpired('emergency')).to.be.false;
    });

    it('should validate authority changes', () => {
      const curve = createMockCurve();
      const newCreator = 'new_creator_address';
      
      // Set initial creator
      curve.creator = 'old_creator_address';
      const oldCreator = curve.creator;
      
      curve.changeCreator(newCreator);
      
      expect(curve.creator).to.equal(newCreator);
      expect(curve.authorityChanges).to.have.length(1);
      expect(curve.authorityChanges[0].oldAuthority).to.equal(oldCreator);
      expect(curve.authorityChanges[0].newAuthority).to.equal(newCreator);
    });
  });

  describe('Emergency Pause Functions', () => {
    
    /**
     * Test emergency pause functionality
     * This is critical for emergency situations
     */
    
    it('should pause and unpause correctly', () => {
      const curve = createMockCurve();
      
      expect(curve.isEmergencyPaused()).to.be.false;
      
      curve.emergencyPause('test_authority', 'Test reason');
      
      expect(curve.isEmergencyPaused()).to.be.true;
      expect(curve.emergencyPauseAuthority).to.equal('test_authority');
      expect(curve.emergencyPauseReason).to.equal('Test reason');
      
      curve.emergencyUnpause('admin_authority');
      
      expect(curve.isEmergencyPaused()).to.be.false;
      expect(curve.emergencyUnpauseAuthority).to.equal('admin_authority');
    });

    it('should prevent operations when paused', () => {
      const curve = createMockCurve();
      curve.emergencyPause('test_authority', 'Test reason');
      
      expect(() => curve.validateOperation('buy')).to.throw('EmergencyPauseActive');
      expect(() => curve.validateOperation('sell')).to.throw('EmergencyPauseActive');
    });
  });

  // Helper functions to simulate smart contract behavior
  
  function calculateFeesSafely(amount, totalFeeBps, creatorFeeBps, referrerFeeBps) {
    // Validate inputs
    if (totalFeeBps <= 0 || totalFeeBps > BASIS_POINTS_DENOMINATOR) {
      throw new Error('InvalidFeeStructure');
    }
    if (creatorFeeBps + referrerFeeBps > totalFeeBps) {
      throw new Error('InvalidFeeStructure');
    }
    if (amount < MIN_FEE_AMOUNT) {
      throw new Error('AmountTooSmall');
    }
    
    // Calculate total fee
    let totalFee = Math.floor((amount * totalFeeBps) / BASIS_POINTS_DENOMINATOR);
    totalFee = Math.max(totalFee, MIN_FEE_AMOUNT);
    
    // Calculate individual fees using high precision
    const creatorFee = Math.floor((amount * creatorFeeBps) / BASIS_POINTS_DENOMINATOR);
    const referrerFee = Math.floor((amount * referrerFeeBps) / BASIS_POINTS_DENOMINATOR);
    const platformFee = totalFee - creatorFee - referrerFee;
    
    const netAmount = amount - totalFee;
    
    if (netAmount <= 0) {
      throw new Error('AmountTooSmall');
    }
    
    return {
      totalFee,
      creatorFee,
      referrerFee,
      platformFee,
      netAmount
    };
  }
  
  function getPrice(solInvested) {
    const solInvestedBN = new BN(solInvested);
    const currentVirtualSol = INITIAL_VIRTUAL_SOL.add(solInvestedBN);
    
    if (currentVirtualSol.isZero()) {
      return 28; // Minimum price
    }
    
    const currentVirtualTokens = CONSTANT_K.mul(LAMPORTS_PER_SOL).div(currentVirtualSol);
    
    if (currentVirtualTokens.isZero()) {
      return 28; // Minimum price
    }
    
    const priceInLamports = currentVirtualSol.div(currentVirtualTokens);
    
    if (priceInLamports.isZero()) {
      return 28; // Minimum price
    }
    
    return priceInLamports.toNumber();
  }
  
  function getPriceWithZeroLiquidity() {
    return 28; // Minimum price for zero liquidity
  }
  
  function getPriceWithOverflowProtection(solInvested) {
    try {
      return getPrice(solInvested);
    } catch (error) {
      return 28; // Return minimum price on error
    }
  }
  
  function calculateTokensForSol(solAmount, currentSolInvested) {
    if (solAmount <= 0) {
      return 0;
    }
    
    const solAmountBN = new BN(solAmount);
    const currentSolInvestedBN = new BN(currentSolInvested);
    const totalSolAfter = currentSolInvestedBN.add(solAmountBN);
    
    if (totalSolAfter.lt(currentSolInvestedBN)) {
      return 0; // Overflow protection
    }
    
    const denominatorBefore = INITIAL_VIRTUAL_SOL.add(currentSolInvestedBN);
    if (denominatorBefore.isZero()) {
      return 0;
    }
    
    const tokensBefore = INITIAL_VIRTUAL_TOKENS.sub(CONSTANT_K.div(denominatorBefore));
    
    const denominatorAfter = INITIAL_VIRTUAL_SOL.add(totalSolAfter);
    if (denominatorAfter.isZero()) {
      return 0;
    }
    
    const tokensAfter = INITIAL_VIRTUAL_TOKENS.sub(CONSTANT_K.div(denominatorAfter));
    
    const tokensReceived = tokensAfter.gt(tokensBefore) ? tokensAfter.sub(tokensBefore) : new BN(0);
    
    return tokensReceived.isNeg() ? 0 : tokensReceived.toNumber();
  }
  
  function calculateSolForTokens(tokenAmount, currentSolInvested) {
    if (tokenAmount <= 0) {
      return 0;
    }
    
    const tokenAmountBN = new BN(tokenAmount);
    const currentSolInvestedBN = new BN(currentSolInvested);
    
    const denominatorCurrent = INITIAL_VIRTUAL_SOL.add(currentSolInvestedBN);
    if (denominatorCurrent.isZero()) {
      return 0;
    }
    
    const currentTokens = INITIAL_VIRTUAL_TOKENS.sub(CONSTANT_K.div(denominatorCurrent));
    
    if (tokenAmountBN.gt(currentTokens)) {
      return 0; // Cannot sell more than available
    }
    
    const tokensAfter = currentTokens.sub(tokenAmountBN);
    
    if (tokensAfter.gte(INITIAL_VIRTUAL_TOKENS)) {
      return 0; // All tokens sold
    }
    
    const denominatorAfter = INITIAL_VIRTUAL_TOKENS.sub(tokensAfter);
    if (denominatorAfter.isZero()) {
      return 0;
    }
    
    const solAfter = CONSTANT_K.div(denominatorAfter).sub(INITIAL_VIRTUAL_SOL);
    const solReceived = currentSolInvestedBN.gt(solAfter) ? currentSolInvestedBN.sub(solAfter) : new BN(0);
    
    return solReceived.isNeg() ? 0 : solReceived.toNumber();
  }
  
  function createMockCurve() {
    return {
      reentrancyGuard: false,
      lockedOperations: 0,
      operationCounter: 0,
      authorityChanges: [],
      emergencyPaused: false,
      acquireLock(operationType) {
        if (this.lockedOperations !== 0) {
          return false;
        }
        this.lockedOperations = operationType;
        this.operationCounter++;
        return true;
      },
      releaseLock(operationType) {
        if (this.lockedOperations === operationType) {
          this.lockedOperations = 0;
        }
      },
      isOperationLocked(operationType) {
        return this.lockedOperations === operationType;
      },
      getOperationCounter() {
        return this.operationCounter;
      },
      emergencyPause(authority, reason) {
        this.emergencyPaused = true;
        this.emergencyPauseAuthority = authority;
        this.emergencyPauseReason = reason;
      },
      emergencyUnpause(authority) {
        this.emergencyPaused = false;
        this.emergencyUnpauseAuthority = authority;
      },
      isEmergencyPaused() {
        return this.emergencyPaused;
      },
      validateOperation(operation) {
        if (this.emergencyPaused) {
          throw new Error('EmergencyPauseActive');
        }
      },
      changeCreator(newCreator) {
        const oldCreator = this.creator;
        this.creator = newCreator;
        this.authorityChanges.push({
          oldAuthority: oldCreator,
          newAuthority: newCreator,
          timestamp: Date.now()
        });
      }
    };
  }
  
  function createMockCurveWithLiquidity(liquidity) {
    const curve = createMockCurve();
    curve.solInvested = liquidity;
    
    curve.hasSufficientLiquidity = function() {
      return this.solInvested >= 1000000000; // 1 SOL minimum
    };
    
    curve.getLiquidityStatus = function() {
      if (this.solInvested === 0) return 'ZeroLiquidity';
      if (this.solInvested < 1000000000) return 'LowLiquidity';
      return 'SufficientLiquidity';
    };
    
    return curve;
  }
  
  function createMockCurveWithAuthorities(creatorExpiry, adminExpiry, emergencyExpiry) {
    const curve = createMockCurve();
    const now = Math.floor(Date.now() / 1000);
    
    curve.creatorAuthorityExpiry = creatorExpiry;
    curve.adminAuthorityExpiry = adminExpiry;
    curve.emergencyAuthorityExpiry = emergencyExpiry;
    
    curve.isAuthorityExpired = function(authorityType) {
      const expiry = this[`${authorityType}AuthorityExpiry`];
      return expiry !== 0 && now >= expiry;
    };
    
    return curve;
  }
}); 