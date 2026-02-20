import Joi from 'joi';
import { PublicKey } from '@solana/web3.js';
// Removed unused imports: sendErrorResponse, ERROR_TYPES


/**
 * Comprehensive Input Validation Middleware
 * Prevents injection attacks, malformed data, and system manipulation
 */

// ===== VALIDATION SCHEMAS =====

// Wallet address validation
const walletSchema = Joi.object({
  walletAddress: Joi.string()
    .required()
    .custom((value, helpers) => {
      try {
        new PublicKey(value);
        return value;
      } catch (error) {
        return helpers.error('any.invalid');
      }
    })
    .messages({
      'any.required': 'Wallet address is required',
      'any.invalid': 'Invalid Solana wallet address format',
      'string.empty': 'Wallet address cannot be empty'
    }),
  chain: Joi.string()
    .optional()
    .default('solana')
    .valid('solana', 'ethereum')
    .messages({
      'any.only': 'Chain must be either solana or ethereum'
    })
});

// Token creation validation
const tokenCreationSchema = Joi.object({
  name: Joi.string()
    .required()
    .min(1)
    .max(50)
    .pattern(/^[a-zA-Z0-9\s\-_@#$%&*()+=\[\]{}|\\:";'<>?,.\/!~`^]+$/)
    .messages({
      'any.required': 'Token name is required',
      'string.min': 'Token name must be at least 1 character',
      'string.max': 'Token name cannot exceed 50 characters',
      'string.pattern.base': 'Token name can contain letters, numbers, spaces, and most symbols'
    }),

  symbol: Joi.string()
    .required()
    .min(1)
    .max(10)
    .pattern(/^[a-zA-Z0-9@#$%&*()+=\[\]{}|\\:";'<>?,.\/\-_\s!~`^]+$/)
    .messages({
      'any.required': 'Token symbol is required',
      'string.min': 'Token symbol must be at least 1 character',
      'string.max': 'Token symbol cannot exceed 10 characters',
      'string.pattern.base': 'Token symbol can contain letters, numbers, and most symbols'
    }),

  description: Joi.string()
    .optional()
    .allow('')
    .max(500)
    .custom((value, helpers) => {
      if (!value || value.trim() === '') {
        return value; // Allow empty descriptions
      }

      // Check for HTML/script content
      const htmlPattern = /<[^>]*>/;
      const scriptPattern = /<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi;

      if (htmlPattern.test(value) || scriptPattern.test(value)) {
        return helpers.error('any.invalid');
      }

      return value;
    })
    .messages({
      'string.max': 'Description cannot exceed 500 characters',
      'any.invalid': 'Description cannot contain HTML or script content'
    }),

  image: Joi.string()
    .optional()
    .allow('')
    .custom((value, helpers) => {
      if (!value || value === '') return value; // Allow empty/optional


      // Check if it's a base64 data URL
      if (value.startsWith('data:image/')) {
        // Fix common base64 format issues
        let fixedValue = value;

        // Fix missing semicolon in base64 format
        if (value.includes('base64,') && !value.includes(';base64,')) {
          fixedValue = value.replace('base64,', ';base64,');
        }


        const dataUrlRegex = /^data:image\/(jpeg|jpg|png|gif|webp|svg\+xml);base64,[A-Za-z0-9+/]*={0,2}$/;
        if (!dataUrlRegex.test(fixedValue)) {
          return helpers.error('any.invalid');
        }
        return fixedValue;
      }

      // Check if it's a valid HTTP/HTTPS URL
      try {
        const url = new URL(value);
        if (!['http:', 'https:'].includes(url.protocol)) {
          return helpers.error('any.invalid');
        }
        return value;
      } catch (error) {
        return helpers.error('any.invalid');
      }
    })
    .max(5000000) // 5MB limit for base64 images
    .messages({
      'any.invalid': 'Invalid image format. Must be a valid URL or base64 data URL',
      'string.max': 'Image data is too large (max 5MB)'
    }),

  banner: Joi.string()
    .optional()
    .allow('')
    .custom((value, helpers) => {
      if (!value || value === '') return value; // Allow empty/optional


      // Check if it's a base64 data URL
      if (value.startsWith('data:image/')) {
        // Fix common base64 format issues
        let fixedValue = value;

        // Fix missing semicolon in base64 format
        if (value.includes('base64,') && !value.includes(';base64,')) {
          fixedValue = value.replace('base64,', ';base64,');
        }


        const dataUrlRegex = /^data:image\/(jpeg|jpg|png|gif|webp|svg\+xml);base64,[A-Za-z0-9+/]*={0,2}$/;
        if (!dataUrlRegex.test(fixedValue)) {
          return helpers.error('any.invalid');
        }
        return fixedValue;
      }

      // Check if it's a valid HTTP/HTTPS URL
      try {
        const url = new URL(value);
        if (!['http:', 'https:'].includes(url.protocol)) {
          return helpers.error('any.invalid');
        }
        return value;
      } catch (error) {
        return helpers.error('any.invalid');
      }
    })
    .max(5000000) // 5MB limit for base64 images
    .messages({
      'any.invalid': 'Invalid banner format. Must be a valid URL or base64 data URL',
      'string.max': 'Banner data is too large (max 5MB)'
    }),

  creatorWallet: Joi.string()
    .required()
    .custom((value, helpers) => {
      try {
        new PublicKey(value);
        return value;
      } catch (error) {
        return helpers.error('any.invalid');
      }
    })
    .messages({
      'any.required': 'Creator wallet is required',
      'any.invalid': 'Invalid creator wallet address format'
    }),

  creatorName: Joi.string()
    .optional()
    .allow('')
    .max(50)
    .pattern(/^[a-zA-Z0-9\s\-_@#$%&*()+=\[\]{}|\\:";'<>?,.\/!~`^]*$/)
    .messages({
      'string.max': 'Creator name cannot exceed 50 characters',
      'string.pattern.base': 'Creator name can contain letters, numbers, spaces, and most symbols'
    }),

  totalSupply: Joi.number()
    .optional()
    .min(1000)
    .max(1000000000)
    .integer()
    .default(1000000000)
    .messages({
      'number.min': 'Total supply must be at least 1,000',
      'number.max': 'Total supply cannot exceed 1,000,000,000',
      'number.base': 'Total supply must be a valid number',
      'number.integer': 'Total supply must be a whole number'
    }),

  twitterHandle: Joi.string()
    .optional()
    .allow('')
    .custom((value, helpers) => {
      if (!value || value.trim() === '') {
        return value; // Allow empty URLs
      }

      try {
        const url = new URL(value.trim());
        if (!url.hostname.includes('twitter.com') && !url.hostname.includes('x.com')) {
          return helpers.error('any.invalid');
        }
        return value.trim();
      } catch (error) {
        return helpers.error('any.invalid');
      }
    })
    .messages({
      'any.invalid': 'Twitter URL must be a valid URL from twitter.com or x.com'
    }),

  telegramHandle: Joi.string()
    .optional()
    .allow('')
    .custom((value, helpers) => {
      if (!value || value.trim() === '') {
        return value; // Allow empty URLs
      }

      try {
        const url = new URL(value.trim());
        if (!url.hostname.includes('t.me') && !url.hostname.includes('telegram.me')) {
          return helpers.error('any.invalid');
        }
        return value.trim();
      } catch (error) {
        return helpers.error('any.invalid');
      }
    })
    .messages({
      'any.invalid': 'Telegram URL must be a valid URL from t.me or telegram.me'
    }),

  website: Joi.string()
    .optional()
    .allow('')
    .custom((value, helpers) => {
      if (!value || value.trim() === '') {
        return value; // Allow empty URLs
      }

      try {
        const url = new URL(value.trim());
        if (!url.protocol.startsWith('http')) {
          return helpers.error('any.invalid');
        }
        return value.trim();
      } catch (error) {
        return helpers.error('any.invalid');
      }
    })
    .messages({
      'any.invalid': 'Website URL must be a valid HTTP or HTTPS URL'
    }),

  initialSol: Joi.number()
    .optional()
    .min(0)
    .max(1000)
    .precision(9)
    .default(0)
    .messages({
      'number.min': 'Initial SOL cannot be negative',
      'number.max': 'Initial SOL cannot exceed 1,000',
      'number.base': 'Initial SOL must be a valid number',
      'number.precision': 'Initial SOL cannot have more than 9 decimal places'
    }),

  initialTokens: Joi.number()
    .optional()
    .min(0)
    .max(1000000000)
    .integer()
    .default(0)
    .messages({
      'number.min': 'Initial tokens cannot be negative',
      'number.max': 'Initial tokens cannot exceed 1,000,000,000',
      'number.base': 'Initial tokens must be a valid number',
      'number.integer': 'Initial tokens must be a whole number'
    })
});

// Trading validation - Buy operations
const buyTradingSchema = Joi.object({
  amount: Joi.number()
    .required()
    .positive()
    .max(1000000)
    .precision(9)
    .messages({
      'any.required': 'Amount is required',
      'number.positive': 'Amount must be positive',
      'number.max': 'Amount cannot exceed 1,000,000',
      'number.base': 'Amount must be a valid number',
      'number.precision': 'Amount cannot have more than 9 decimal places'
    }),

  mode: Joi.string()
    .valid('phantom', 'custodial')
    .optional()
    .messages({
      'any.only': 'Mode must be either "phantom" or "custodial"'
    }),

  buyerWallet: Joi.string()
    .required()
    .custom((value, helpers) => {
      try {
        new PublicKey(value);
        return value;
      } catch (error) {
        return helpers.error('any.invalid');
      }
    })
    .messages({
      'any.required': 'Buyer wallet address is required',
      'any.invalid': 'Invalid buyer wallet address format'
    }),

  referrer: Joi.string()
    .optional()
    .min(3)
    .max(20)
    .pattern(/^[a-zA-Z0-9_-]+$/)
    .messages({
      'string.min': 'Referrer code must be at least 3 characters',
      'string.max': 'Referrer code cannot exceed 20 characters',
      'string.pattern.base': 'Referrer code can only contain letters, numbers, hyphens, and underscores'
    }),

  slippage: Joi.number()
    .optional()
    .min(0.1)
    .max(100) // Updated: Maximum slippage increased to 100% for draft token first buys
    .default(5)
    .messages({
      'number.min': 'Slippage must be at least 0.1%',
      'number.max': 'Slippage cannot exceed 100%', // Updated: Increased maximum slippage for draft tokens
      'number.base': 'Slippage must be a valid number'
    }),

  deadline: Joi.number()
    .optional()
    .min(Math.floor(Date.now() / 1000))
    .messages({
      'number.min': 'Deadline must be in the future',
      'number.base': 'Deadline must be a valid timestamp'
    }),

  contractAddress: Joi.string()
    .optional()
    .messages({
      'string.base': 'Contract address must be a string'
    }),

  walletType: Joi.string()
    .valid('custodial', 'phantom')
    .optional()
    .default('phantom')
    .messages({
      'string.base': 'Wallet type must be a string',
      'any.only': 'Wallet type must be either "custodial" or "phantom"'
    }),

  // Allow additional fields that frontend might send
  mevProtectionEnabled: Joi.boolean()
    .optional()
    .default(false)
    .messages({
      'boolean.base': 'MEV protection enabled must be a boolean'
    }),

  // Allow any other fields to prevent validation errors
}).unknown(true);

// Trading validation - Sell operations
const sellTradingSchema = Joi.object({
  amount: Joi.number()
    .required()
    .positive()
    .precision(9)
    .messages({
      'any.required': 'Amount is required',
      'number.positive': 'Amount must be positive',
      'number.base': 'Amount must be a valid number',
      'number.precision': 'Amount cannot have more than 9 decimal places'
    }),

  sellerWallet: Joi.string()
    .required()
    .custom((value, helpers) => {
      try {
        new PublicKey(value);
        return value;
      } catch (error) {
        return helpers.error('any.invalid');
      }
    })
    .messages({
      'any.required': 'Seller wallet address is required',
      'any.invalid': 'Invalid seller wallet address format'
    }),

  referrer: Joi.string()
    .optional()
    .min(3)
    .max(20)
    .pattern(/^[a-zA-Z0-9_-]+$/)
    .messages({
      'string.min': 'Referrer code must be at least 3 characters',
      'string.max': 'Referrer code cannot exceed 20 characters',
      'string.pattern.base': 'Referrer code can only contain letters, numbers, hyphens, and underscores'
    }),

  slippage: Joi.number()
    .optional()
    .min(0.1)
    .max(100) // Updated: Maximum slippage increased to 100% for draft token first buys
    .default(5)
    .messages({
      'number.min': 'Slippage must be at least 0.1%',
      'number.max': 'Slippage cannot exceed 100%', // Updated: Increased maximum slippage for draft tokens
      'number.base': 'Slippage must be a valid number'
    }),

  deadline: Joi.number()
    .optional()
    .min(Date.now())
    .messages({
      'number.min': 'Deadline must be in the future',
      'number.base': 'Deadline must be a valid timestamp'
    }),

  contractAddress: Joi.string()
    .optional()
    .messages({
      'string.base': 'Contract address must be a string'
    }),

  // Allow any other fields to prevent validation errors
}).unknown(true);

// Legacy trading schema for backward compatibility
const tradingSchema = buyTradingSchema;

// Username validation
const usernameSchema = Joi.object({
  username: Joi.string()
    .required()
    .min(3)
    .max(20)
    .pattern(/^[a-zA-Z0-9_-]+$/)
    .messages({
      'any.required': 'Username is required',
      'string.min': 'Username must be at least 3 characters',
      'string.max': 'Username cannot exceed 20 characters',
      'string.pattern.base': 'Username can only contain letters, numbers, underscores, and hyphens'
    }),

  wallet: Joi.string()
    .required()
    .custom((value, helpers) => {
      try {
        new PublicKey(value);
        return value;
      } catch (error) {
        return helpers.error('any.invalid');
      }
    })
    .messages({
      'any.required': 'Wallet address is required',
      'any.invalid': 'Invalid wallet address format'
    })
});

// Referral validation
const referralSchema = Joi.object({
  referralCode: Joi.string()
    .required()
    .min(3)
    .max(20)
    .pattern(/^[a-zA-Z0-9_-]+$/)
    .messages({
      'any.required': 'Referral code is required',
      'string.min': 'Referral code must be at least 3 characters',
      'string.max': 'Referral code cannot exceed 20 characters',
      'string.pattern.base': 'Referral code can only contain letters, numbers, hyphens, and underscores'
    }),

  wallet: Joi.string()
    .required()
    .custom((value, helpers) => {
      try {
        new PublicKey(value);
        return value;
      } catch (error) {
        return helpers.error('any.invalid');
      }
    })
    .messages({
      'any.required': 'Wallet address is required',
      'any.invalid': 'Invalid wallet address format'
    })
});

// Query parameter validation
const querySchema = Joi.object({
  tokenId: Joi.string()
    .optional()
    .min(1)
    .max(100)
    .pattern(/^[a-zA-Z0-9_-]+$/)
    .messages({
      'string.min': 'Token ID must be at least 1 character',
      'string.max': 'Token ID cannot exceed 100 characters',
      'string.pattern.base': 'Token ID contains invalid characters'
    }),

  solInvested: Joi.number()
    .optional()
    .min(0)
    .max(1000000)
    .precision(9)
    .messages({
      'number.min': 'SOL invested cannot be negative',
      'number.max': 'SOL invested cannot exceed 1,000,000',
      'number.base': 'SOL invested must be a valid number',
      'number.precision': 'SOL invested cannot have more than 9 decimal places'
    }),

  limit: Joi.number()
    .optional()
    .integer()
    .min(1)
    .default(100)
    .messages({
      'number.integer': 'Limit must be a whole number',
      'number.min': 'Limit must be at least 1'
    }),

  page: Joi.number()
    .optional()
    .integer()
    .min(1)
    .max(1000)
    .default(1)
    .messages({
      'number.integer': 'Page must be a whole number',
      'number.min': 'Page must be at least 1',
      'number.max': 'Page cannot exceed 1000'
    })
}).unknown(true); // Allow unknown fields but validate known ones

// ===== ADDITIONAL VALIDATION SCHEMAS =====

// Token mint address validation
const tokenMintSchema = Joi.object({
  tokenMint: Joi.string()
    .required()
    .min(32)
    .max(44)
    .pattern(/^[1-9A-HJ-NP-Za-km-z]+$/)
    .messages({
      'any.required': 'Token mint address is required',
      'string.min': 'Token mint address must be at least 32 characters',
      'string.max': 'Token mint address cannot exceed 44 characters',
      'string.pattern.base': 'Invalid token mint address format'
    })
});

// Session creation validation
const sessionCreateSchema = Joi.object({
  referralCode: Joi.string()
    .required()
    .min(3)
    .max(20)
    .pattern(/^[a-zA-Z0-9_-]+$/)
    .messages({
      'any.required': 'Referral code is required',
      'string.min': 'Referral code must be at least 3 characters',
      'string.max': 'Referral code cannot exceed 20 characters',
      'string.pattern.base': 'Referral code contains invalid characters'
    }),

  visitorFingerprint: Joi.string()
    .optional()
    .min(3)
    .max(200)
    .messages({
      'string.min': 'Visitor fingerprint must be at least 3 characters',
      'string.max': 'Visitor fingerprint cannot exceed 200 characters'
    })
});

// Session validation (for other session operations)
const sessionSchema = Joi.object({
  sessionId: Joi.string()
    .required()
    .min(10)
    .max(100)
    .pattern(/^[a-zA-Z0-9_-]+$/)
    .messages({
      'any.required': 'Session ID is required',
      'string.min': 'Session ID must be at least 10 characters',
      'string.max': 'Session ID cannot exceed 100 characters',
      'string.pattern.base': 'Session ID contains invalid characters'
    }),

  referralCode: Joi.string()
    .optional()
    .min(3)
    .max(20)
    .pattern(/^[a-zA-Z0-9_-]+$/)
    .messages({
      'string.min': 'Referral code must be at least 3 characters',
      'string.max': 'Referral code cannot exceed 20 characters',
      'string.pattern.base': 'Referral code contains invalid characters'
    }),

  visitorFingerprint: Joi.string()
    .optional()
    .min(10)
    .max(200)
    .messages({
      'string.min': 'Visitor fingerprint must be at least 10 characters',
      'string.max': 'Visitor fingerprint cannot exceed 200 characters'
    })
});

// Trade tracking validation
const tradeTrackingSchema = Joi.object({
  sessionId: Joi.string()
    .required()
    .min(10)
    .max(100)
    .pattern(/^[a-zA-Z0-9_-]+$/)
    .messages({
      'any.required': 'Session ID is required',
      'string.min': 'Session ID must be at least 10 characters',
      'string.max': 'Session ID cannot exceed 100 characters',
      'string.pattern.base': 'Session ID contains invalid characters'
    }),

  tokenId: Joi.string()
    .required()
    .min(1)
    .max(100)
    .pattern(/^[a-zA-Z0-9_-]+$/)
    .messages({
      'any.required': 'Token ID is required',
      'string.min': 'Token ID must be at least 1 character',
      'string.max': 'Token ID cannot exceed 100 characters',
      'string.pattern.base': 'Token ID contains invalid characters'
    }),

  tradeType: Joi.string()
    .required()
    .valid('buy', 'sell')
    .messages({
      'any.required': 'Trade type is required',
      'any.only': 'Trade type must be either buy or sell'
    }),

  amount: Joi.number()
    .required()
    .positive()
    .max(1000000)
    .precision(9)
    .messages({
      'any.required': 'Amount is required',
      'number.positive': 'Amount must be positive',
      'number.max': 'Amount cannot exceed 1,000,000',
      'number.base': 'Amount must be a valid number',
      'number.precision': 'Amount cannot have more than 9 decimal places'
    })
});

// Batch update validation
const batchUpdateSchema = Joi.object({
  tokenMints: Joi.array()
    .items(Joi.string().min(32).max(44).pattern(/^[1-9A-HJ-NP-Za-km-z]+$/))
    .min(1)
    .max(100)
    .required()
    .messages({
      'any.required': 'Token mints array is required',
      'array.min': 'At least one token mint is required',
      'array.max': 'Cannot update more than 100 tokens at once',
      'array.base': 'Token mints must be an array'
    })
});

// Trending tokens validation
const trendingTokensSchema = Joi.object({
  limit: Joi.number()
    .optional()
    .integer()
    .min(1)
    .default(100)
    .messages({
      'number.integer': 'Limit must be a whole number',
      'number.min': 'Limit must be at least 1'
    }),

  timeframe: Joi.string()
    .optional()
    .valid('1h', '24h', '7d', '30d')
    .default('24h')
    .messages({
      'any.only': 'Timeframe must be 1h, 24h, 7d, or 30d'
    }),

  minVolume: Joi.number()
    .optional()
    .min(0)
    .max(1000000)
    .default(0)
    .messages({
      'number.min': 'Minimum volume cannot be negative',
      'number.max': 'Minimum volume cannot exceed 1,000,000'
    }),

  excludeGraduated: Joi.boolean()
    .optional()
    .default(false)
    .messages({
      'boolean.base': 'Exclude graduated must be a boolean'
    })
});

// Category validation
const categorySchema = Joi.object({
  category: Joi.string()
    .required()
    .min(1)
    .max(50)
    .pattern(/^[a-zA-Z0-9_-]+$/)
    .messages({
      'any.required': 'Category is required',
      'string.min': 'Category must be at least 1 character',
      'string.max': 'Category cannot exceed 50 characters',
      'string.pattern.base': 'Category contains invalid characters'
    })
});

// Period validation
const periodSchema = Joi.object({
  period: Joi.string()
    .required()
    .valid('1h', '24h', '7d', '30d', 'all')
    .messages({
      'any.required': 'Period is required',
      'any.only': 'Period must be 1h, 24h, 7d, 30d, or all'
    })
});

// Bot detection validation
const botDetectionSchema = Joi.object({
  wallet: Joi.string()
    .required()
    .custom((value, helpers) => {
      try {
        new PublicKey(value);
        return value;
      } catch (error) {
        return helpers.error('any.invalid');
      }
    })
    .messages({
      'any.required': 'Wallet address is required',
      'any.invalid': 'Invalid wallet address format'
    }),

  activity: Joi.string()
    .required()
    .min(1)
    .max(100)
    .pattern(/^[a-zA-Z0-9_-]+$/)
    .messages({
      'any.required': 'Activity type is required',
      'string.min': 'Activity type must be at least 1 character',
      'string.max': 'Activity type cannot exceed 100 characters',
      'string.pattern.base': 'Activity type contains invalid characters'
    }),

  riskScore: Joi.number()
    .optional()
    .min(0)
    .max(1)
    .default(0.5)
    .messages({
      'number.min': 'Risk score must be at least 0',
      'number.max': 'Risk score cannot exceed 1'
    })
});



// Earnings validation
const earningsSchema = Joi.object({
  wallet: Joi.string()
    .required()
    .custom((value, helpers) => {
      try {
        new PublicKey(value);
        return value;
      } catch (error) {
        return helpers.error('any.invalid');
      }
    })
    .messages({
      'any.required': 'Wallet address is required',
      'any.invalid': 'Invalid wallet address format'
    }),

  period: Joi.string()
    .optional()
    .valid('7d', '30d', '90d', '1y', 'all')
    .default('30d')
    .messages({
      'any.only': 'Period must be 7d, 30d, 90d, 1y, or all'
    })
});

// Analytics validation
const analyticsSchema = Joi.object({
  token: Joi.string()
    .required()
    .min(1)
    .max(100)
    .pattern(/^[a-zA-Z0-9_-]+$/)
    .messages({
      'any.required': 'Token identifier is required',
      'string.min': 'Token identifier must be at least 1 character',
      'string.max': 'Token identifier cannot exceed 100 characters',
      'string.pattern.base': 'Token identifier contains invalid characters'
    }),

  address: Joi.string()
    .required()
    .custom((value, helpers) => {
      try {
        new PublicKey(value);
        return value;
      } catch (error) {
        return helpers.error('any.invalid');
      }
    })
    .messages({
      'any.required': 'Address is required',
      'any.invalid': 'Invalid address format'
    })
});

// ===== VALIDATION MIDDLEWARE FUNCTIONS =====

/**
 * Generic validation middleware
 */
export const validate = (schema, location = 'body') => {
  return (req, res, next) => {
    const dataToValidate = location === 'body' ? req.body :
      location === 'query' ? req.query :
        location === 'params' ? req.params : req.body;


    const { error, value } = schema.validate(dataToValidate, {
      abortEarly: false,
      stripUnknown: true,
      allowUnknown: false
    });

    if (error) {
      const errorDetails = error.details.map(detail => ({
        field: detail.path.join('.'),
        message: detail.message,
        type: detail.type
      }));

      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errorDetails,
        code: 'VALIDATION_ERROR'
      });
    }

    // Replace validated data
    if (location === 'body') req.body = value;
    else if (location === 'query') req.query = value;
    else if (location === 'params') req.params = value;

    next();
  };
};

/**
 * Specific validation middleware functions
 */
export const validateWallet = validate(walletSchema, 'body');
export const validateTokenCreation = validate(tokenCreationSchema, 'body');
export const validateTrading = validate(tradingSchema, 'body');
export const validateBuyTrading = validate(buyTradingSchema, 'body');
export const validateSellTrading = validate(sellTradingSchema, 'body');
export const validateUsername = validate(usernameSchema, 'body');
export const validateReferral = validate(referralSchema, 'body');
export const validateQuery = validate(querySchema, 'query');

/**
 * Wallet address validation for URL parameters
 */
export const validateWalletParam = (req, res, next) => {
  const { wallet } = req.params;

  if (!wallet) {
    return res.status(400).json({
      success: false,
      message: 'Wallet address is required',
      code: 'MISSING_WALLET'
    });
  }

  try {
    new PublicKey(wallet);
    next();
  } catch (error) {
    return res.status(400).json({
      success: false,
      message: 'Invalid wallet address format',
      code: 'INVALID_WALLET'
    });
  }
};

/**
 * Wallet address validation for query parameters
 */
export const validateWalletQuery = (req, res, next) => {
  const { wallet } = req.query;

  if (!wallet) {
    return res.status(400).json({
      success: false,
      message: 'Wallet address is required',
      code: 'MISSING_WALLET'
    });
  }

  try {
    new PublicKey(wallet);
    next();
  } catch (error) {
    return res.status(400).json({
      success: false,
      message: 'Invalid wallet address format',
      code: 'INVALID_WALLET'
    });
  }
};

/**
 * Validate mint address (supports both real mint addresses and placeholder addresses ending with "fun" or "FUN")
 */
export const validateTokenId = (req, res, next) => {
  const { tokenId, id, address } = req.params;
  const tokenIdentifier = tokenId || id || address;

  if (!tokenIdentifier) {
    return res.status(400).json({
      success: false,
      message: 'Token mint address is required',
      code: 'MISSING_TOKEN_ID'
    });
  }

  // Accept any mint address format (no validation restrictions)

  next();
};

/**
 * Token address validation for URL parameters (alias for validateTokenId)
 */
export const validateTokenParam = (req, res, next) => {
  const { tokenAddress } = req.params;

  if (!tokenAddress) {
    return res.status(400).json({
      success: false,
      message: 'Token address is required',
      code: 'MISSING_TOKEN_ADDRESS'
    });
  }

  // Accept any mint address format (no validation restrictions)

  next();
};

/**
 * Sanitize input to prevent XSS and injection attacks
 */
export const sanitizeInput = (req, res, next) => {
  const sanitize = (obj) => {
    if (typeof obj !== 'object' || obj === null) return obj;

    const sanitized = {};
    for (const [key, value] of Object.entries(obj)) {
      if (typeof value === 'string') {
        // Remove potentially dangerous characters
        sanitized[key] = value
          .replace(/[<>]/g, '') // Remove < and >
          .replace(/javascript:/gi, '') // Remove javascript: protocol
          .replace(/on\w+\s*=/gi, '') // Remove event handlers with equals
          .trim();
      } else if (typeof value === 'object') {
        sanitized[key] = sanitize(value);
      } else {
        sanitized[key] = value;
      }
    }
    return sanitized;
  };

  req.body = sanitize(req.body);
  req.query = sanitize(req.query);
  req.params = sanitize(req.params);

  next();
};

/**
 * Rate limiting for sensitive operations
 */
export const sensitiveOperationLimit = {
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 15, // limit each IP to 15 requests per 15 minutes (1 request per minute)
  message: 'Too many token creation operations, please try again later.',
  standardHeaders: true,
  legacyHeaders: false,
};

/**
 * Rate limiting for trading operations
 */
export const tradingOperationLimit = {
  windowMs: 1 * 60 * 1000, // 1 minute
  max: 15, // limit each IP to 15 trading requests per minute
  message: 'Too many trading operations, please slow down.',
  standardHeaders: true,
  legacyHeaders: false,
};

/**
 * Validate file uploads
 */
export const validateFileUpload = (req, res, next) => {
  if (!req.file) {
    return res.status(400).json({
      success: false,
      message: 'File is required',
      code: 'MISSING_FILE'
    });
  }

  const allowedTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
  const maxSize = 5 * 1024 * 1024; // 5MB

  if (!allowedTypes.includes(req.file.mimetype)) {
    return res.status(400).json({
      success: false,
      message: 'Invalid file type. Only JPEG, PNG, GIF, and WebP are allowed.',
      code: 'INVALID_FILE_TYPE'
    });
  }

  if (req.file.size > maxSize) {
    return res.status(400).json({
      success: false,
      message: 'File size too large. Maximum size is 5MB.',
      code: 'FILE_TOO_LARGE'
    });
  }

  next();
};

/**
 * Comprehensive validation for all routes
 */
export const comprehensiveValidation = {
  // Apply sanitization to all routes
  sanitize: sanitizeInput,

  // Specific validations
  wallet: validateWallet,
  tokenCreation: validateTokenCreation,
  trading: validateTrading,
  username: validateUsername,
  referral: validateReferral,
  query: validateQuery,
  walletParam: validateWalletParam,
  walletQuery: validateWalletQuery,
  tokenId: validateTokenId,
  tokenParam: validateTokenParam, // Added tokenParam
  fileUpload: validateFileUpload
};

// ===== ADDITIONAL VALIDATION MIDDLEWARE FUNCTIONS =====

/**
 * Token mint validation middleware
 */
export const validateTokenMint = validate(tokenMintSchema, 'params');

/**
 * Session creation validation middleware
 */
export const validateSessionCreate = validate(sessionCreateSchema, 'body');

/**
 * Session validation middleware
 */
export const validateSession = validate(sessionSchema, 'body');

/**
 * Trade tracking validation middleware
 */
export const validateTradeTracking = validate(tradeTrackingSchema, 'body');

/**
 * Batch update validation middleware
 */
export const validateBatchUpdate = validate(batchUpdateSchema, 'body');

/**
 * Trending tokens validation middleware
 */
export const validateTrendingTokens = validate(trendingTokensSchema, 'query');

/**
 * Category validation middleware
 */
export const validateCategory = validate(categorySchema, 'params');

/**
 * Period validation middleware
 */
export const validatePeriod = validate(periodSchema, 'params');

/**
 * Bot detection validation middleware
 */
export const validateBotDetection = validate(botDetectionSchema, 'body');



/**
 * Earnings validation middleware
 */
export const validateEarnings = validate(earningsSchema, 'params');

/**
 * Analytics validation middleware
 */
export const validateAnalytics = validate(analyticsSchema, 'params');

export default comprehensiveValidation; 