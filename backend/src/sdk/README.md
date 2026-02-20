# TrustFUN SDK

A comprehensive TypeScript SDK for the TrustFUN Solana token launch platform, implementing bonding curve mechanics similar to pump.fun with TrustX DEX integration.

## Features

- 🚀 **Complete Token Launch Platform** - Create, buy, and sell tokens with bonding curves
- 📊 **Advanced Calculations** - Precise bonding curve math with fee handling
- 🔄 **TrustX Integration** - Automatic migration to DEX when bonding curve completes
- 📡 **Real-time Events** - Event parsing and subscription system
- 🛠️ **Type Safety** - Full TypeScript support with comprehensive types
- ⚡ **High Performance** - Optimized calculations and connection management
- 🔒 **Security First** - Comprehensive validation and error handling

## Installation

```bash
npm install @trustfun/sdk
# or
yarn add @trustfun/sdk
```

## Quick Start

```typescript
import { createTrustFunSDK } from '@trustfun/sdk';
import { Connection, Keypair } from '@solana/web3.js';
import BN from 'bn.js';

// Create connection
const connection = new Connection('https://api.mainnet-beta.solana.com');

// Create SDK instance
const sdk = createTrustFunSDK(connection);

// Load or create keypair
const userKeypair = Keypair.fromSecretKey(/* your secret key */);

// Create a token
const { mint, transactionResult } = await sdk.createToken(
  userKeypair,
  'My Awesome Token',
  'MAT',
  'https://example.com/metadata.json',
  userKeypair.publicKey
);

console.log('Token created:', mint.toString());
console.log('Transaction:', transactionResult.signature);
```

## Core Concepts

### Bonding Curve Mechanics

TrustFUN uses an automated market maker (AMM) with the formula:

```
y = virtual_token_reserves - K/(virtual_sol_reserves + x)
```

Where:
- `y` = tokens received
- `x` = SOL invested (in lamports)
- `K` = virtual_sol_reserves × virtual_token_reserves

### Fee Structure

- **Creator Fee**: 0.5% (50 basis points) - goes to token creator
- **Platform Fee**: 0.5% (50 basis points) - goes to platform treasury

### Migration to TrustX

When a bonding curve is drained (all tokens sold), it automatically migrates to TrustX DEX:
- 93% of collected SOL goes to DEX liquidity pool
- 7% goes to platform treasury
- 200M tokens are reserved for DEX pool

## API Reference

### TrustFunSDK

Main SDK class providing all functionality.

#### Constructor

```typescript
const sdk = new TrustFunSDK(connection, options);
```

#### Token Creation

```typescript
// Create a new token
const { mint, transactionResult } = await sdk.createToken(
  userKeypair,           // Signer
  name,                  // string
  symbol,                // string
  uri,                   // string (metadata URI)
  tokenCreator          // PublicKey
);
```

#### Trading

```typescript
// Get buy quote
const buyQuote = await sdk.getBuyQuote(mint, solAmount);
console.log('Tokens received:', buyQuote.tokensReceived?.toString());
console.log('Total cost:', buyQuote.totalCost.toString());
console.log('Fee:', buyQuote.fee.toString());

// Buy tokens
await sdk.buyTokens(
  userKeypair,
  mint,
  buyQuote.tokensReceived!, // min tokens out
  buyQuote.totalCost        // max SOL cost
);

// Get sell quote
const sellQuote = await sdk.getSellQuote(mint, tokenAmount);

// Provide TrustX pool accounts once migration is configured
const trustxAccounts = {
  poolWsol: trustxPoolWsolAccount,      // Replace with actual public keys
  poolToken: trustxPoolTokenAccount,    // Replace with actual public keys
  lpTokenAccount: trustxLpTokenAccount, // Replace with actual public keys
  lpTokenMint: trustxLpTokenMint        // Replace with actual public keys
};

// Sell tokens
await sdk.sellTokens(
  userKeypair,
  mint,
  tokenAmount,
  sellQuote.solReceived!, // min SOL received
  { trustxAccounts }
);
```

#### Token Information

```typescript
// Get current price
const price = await sdk.getCurrentPrice(mint);

// Get token metrics
const metrics = await sdk.getTokenMetrics(mint);
console.log('Price:', metrics.price, 'SOL');
console.log('Market Cap:', metrics.marketCap, 'SOL');
console.log('Liquidity:', metrics.liquidity, 'SOL');
console.log('Progress:', metrics.progress, '%');

// Check if bonding curve is complete
const isComplete = await sdk.isBondingCurveComplete(mint);

// Get progress percentage
const progress = await sdk.getProgressPercentage(mint);
```

#### Account Queries

```typescript
// Get global state
const globalState = await sdk.getGlobalState();

// Get bonding curve state
const bondingCurve = await sdk.getBondingCurve(mint);

// Get token information
const tokenInfo = await sdk.getTokenInfo(mint);

// Get all tokens
const allTokens = await sdk.getAllTokens();
```

### Calculations

Direct access to bonding curve calculations:

```typescript
import { getBuyQuote, getSellQuote, getCurrentPrice } from '@trustfun/sdk';

// Get quotes with custom parameters
const quote = getBuyQuote(
  { creatorFeeBps: new BN(50), platformFeeBps: new BN(50) },
  bondingCurveState,
  solAmount,
  0.01 // 1% slippage
);
```

### Events

Subscribe to real-time events:

```typescript
// Add event listener
sdk.addEventListener({
  onCreateEvent: (event) => {
    console.log('New token created:', event.name, event.symbol);
  },
  onTradeEvent: (event) => {
    console.log('Trade executed:', event.solAmount, 'SOL for', event.tokenAmount, 'tokens');
  },
  onMigrateToTrustXEvent: (event) => {
    console.log('Token migrated to DEX:', event.mint.toString());
  },
  onError: (error) => {
    console.error('Program error:', error);
  }
});
```

### Utilities

```typescript
import { TrustFunUtils, TrustFunValidators } from '@trustfun/sdk';

// Convert between SOL and lamports
const lamports = TrustFunUtils.solToLamports(1.5);
const sol = TrustFunUtils.lamportsToSol(lamports);

// Format numbers
const formatted = TrustFunUtils.formatNumber(1500000); // "1.50M"

// Validate inputs
TrustFunUtils.validateSolAmount(amount);
TrustFunUtils.validateSlippageTolerance(0.01);
```

## Advanced Usage

### Custom Connection Options

```typescript
const sdk = new TrustFunSDK(connection, {
  commitment: 'confirmed'
});
```

### Transaction Options

```typescript
await sdk.buyTokens(userKeypair, mint, minTokensOut, maxSolCost, {
  sendOptions: {
    skipPreflight: false,
    preflightCommitment: 'confirmed'
  },
  createAtaIfNeeded: true
});
```

### Error Handling

```typescript
try {
  const result = await sdk.buyTokens(userKeypair, mint, minTokensOut, maxSolCost);
  if (!result.success) {
    console.error('Transaction failed:', result.error);
  } else {
    console.log('Transaction successful:', result.signature);
  }
} catch (error) {
  console.error('Error:', error.message);
}
```

### Migration Handling

```typescript
// Check if token has migrated
const isComplete = await sdk.isBondingCurveComplete(mint);
if (isComplete) {
  console.log('Token has migrated to DEX - use TrustX for trading');
  // Use TrustX SDK for further trading
}
```

## Constants

```typescript
import {
  TRUSTFUN_PROGRAM_ID,
  TRUSTX_PROGRAM_ID,
  INITIAL_VIRTUAL_TOKEN_RESERVES,
  INITIAL_VIRTUAL_SOL_RESERVES,
  TOKEN_TOTAL_SUPPLY
} from '@trustfun/sdk';

console.log('Program ID:', TRUSTFUN_PROGRAM_ID.toString());
console.log('Total Supply:', TOKEN_TOTAL_SUPPLY.toString());
```

## Program Addresses

### Mainnet
- TrustFUN: `2PTKa5EgCoQQUbxi9LQGiNncYYCjvuBGWVSfm15oXkir`
- TrustX: `4yG1PA17HxpmXVXo2Qd23W5ydXiwayYNj8yDFMmXfkmN`

### Devnet
- TrustFUN: `2vxgwXFWX623e4TimDmpiNm87BYZs5deQEhRzoZPHVrc`
- TrustX: `43d4ugqHL4WWzcLeu6qevNfpGxrFDaSQop7U6fPQUqNu`

## Error Codes

The SDK handles all program errors with descriptive messages:

- `6000` - NotAuthorized
- `6005` - BondingCurveComplete
- `6040` - InsufficientFunds
- `6042` - SlippageExceeded
- And many more...

## Development

### Building

```bash
cd sdk
npm install
npm run build
```

### Testing

```bash
npm test
```

### Linting

```bash
npm run lint
```

## Examples

See the `examples/` directory for complete usage examples:

- `basic-usage.ts` - Basic token creation and trading
- `advanced-trading.ts` - Advanced trading with quotes and slippage
- `event-handling.ts` - Event subscription and processing
- `migration-handling.ts` - Handling token migration to DEX

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests
5. Submit a pull request

## License

MIT License - see LICENSE file for details.

## Support

- 📖 [Documentation](https://docs.trustfun.xyz)
- 💬 [Discord](https://discord.gg/trustfun)
- 🐛 [Bug Reports](https://github.com/trustfun/trustfun-sdk/issues)
- 💡 [Feature Requests](https://github.com/trustfun/trustfun-sdk/discussions)

## Security

This SDK is designed with security in mind:

- ✅ Comprehensive input validation
- ✅ Precise fee calculations to prevent manipulation
- ✅ Checks-effects-interactions pattern
- ✅ Account ownership verification
- ✅ Overflow protection

If you discover a security vulnerability, please email security@trustfun.xyz.
