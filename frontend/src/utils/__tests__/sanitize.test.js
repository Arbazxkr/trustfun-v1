import { 
  isValidAmount, 
  isValidSolanaAddress, 
  validateTradeForm, 
  validateTokenForm,
  sanitizeText 
} from '../sanitize.js';

describe('Validation Functions', () => {
  describe('isValidAmount', () => {
    test('should validate positive numbers', () => {
      expect(isValidAmount('10')).toBe(true);
      expect(isValidAmount('0.5')).toBe(true);
      expect(isValidAmount('1000000')).toBe(true);
    });

    test('should reject invalid amounts', () => {
      expect(isValidAmount('0')).toBe(false);
      expect(isValidAmount('-1')).toBe(false);
      expect(isValidAmount('')).toBe(false);
      expect(isValidAmount(null)).toBe(false);
      expect(isValidAmount(undefined)).toBe(false);
      expect(isValidAmount('abc')).toBe(false);
    });
  });

  describe('isValidSolanaAddress', () => {
    test('should validate valid Solana addresses', () => {
      expect(isValidSolanaAddress('11111111111111111111111111111112')).toBe(true);
      expect(isValidSolanaAddress('So11111111111111111111111111111111111111112')).toBe(true);
    });

    test('should reject invalid addresses', () => {
      expect(isValidSolanaAddress('')).toBe(false);
      expect(isValidSolanaAddress('invalid')).toBe(false);
      expect(isValidSolanaAddress('123')).toBe(false);
      expect(isValidSolanaAddress(null)).toBe(false);
      expect(isValidSolanaAddress(undefined)).toBe(false);
    });
  });

  describe('validateTradeForm', () => {
    test('should validate correct trade data', () => {
      const validData = {
        amount: '10',
        wallet: '11111111111111111111111111111112',
        referrer: null
      };
      const result = validateTradeForm(validData);
      expect(result.isValid).toBe(true);
      expect(Object.keys(result.errors)).toHaveLength(0);
    });

    test('should reject invalid trade data', () => {
      const invalidData = {
        amount: '0',
        wallet: 'invalid',
        referrer: 'invalid'
      };
      const result = validateTradeForm(invalidData);
      expect(result.isValid).toBe(false);
      expect(result.errors.amount).toBeDefined();
      expect(result.errors.wallet).toBeDefined();
      expect(result.errors.referrer).toBeDefined();
    });

    test('should reject self-referral', () => {
      const selfReferralData = {
        amount: '10',
        wallet: '11111111111111111111111111111112',
        referrer: '11111111111111111111111111111112'
      };
      const result = validateTradeForm(selfReferralData);
      expect(result.isValid).toBe(false);
      expect(result.errors.referrer).toBe('Cannot refer yourself');
    });
  });

  describe('validateTokenForm', () => {
    test('should validate correct token data', () => {
      const validData = {
        name: 'Test Token',
        symbol: 'TEST',
        description: 'A test token'
      };
      const result = validateTokenForm(validData);
      expect(result.isValid).toBe(true);
      expect(Object.keys(result.errors)).toHaveLength(0);
    });

    test('should reject invalid token data', () => {
      const invalidData = {
        name: '',
        symbol: 'T',
        description: ''
      };
      const result = validateTokenForm(invalidData);
      expect(result.isValid).toBe(false);
      expect(result.errors.name).toBeDefined();
      expect(result.errors.symbol).toBeDefined();
      expect(result.errors.description).toBeDefined();
    });
  });

  describe('sanitizeText', () => {
    test('should sanitize HTML content', () => {
      const htmlContent = '<script>alert("xss")</script>Hello <b>World</b>';
      const sanitized = sanitizeText(htmlContent);
      expect(sanitized).toBe('Hello World');
    });

    test('should handle null/undefined', () => {
      expect(sanitizeText(null)).toBe('');
      expect(sanitizeText(undefined)).toBe('');
      expect(sanitizeText('')).toBe('');
    });
  });
}); 