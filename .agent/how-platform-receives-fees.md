# How Trustfun Platform Receives Fees

## Overview

Trustfun uses the **Raydium Launchpad SDK** with a custom platform configuration to collect fees. The platform earns revenue through a two-phase fee structure:

1. **Bonding Curve Phase (Launchpad)** - During token launch and initial trading
2. **Post-Migration Phase (CPMM DEX)** - After token graduates to Raydium DEX

---

## Platform Configuration

Your platform was created using the Raydium SDK with these key settings:

### Mainnet Configuration (UPDATED)
```typescript
// Platform Admin & Fee Collection Wallet
platformClaimFeeWallet: "CdosFyxXhmYFKuDWMARf7teSXvAUa7PtcEvQCbBw4Gri"
platformLockNftWallet: "CdosFyxXhmYFKuDWMARf7teSXvAUa7PtcEvQCbBw4Gri"

// Fee Rates (Bonding Curve Phase)
feeRate: 10000 bps         // 1.0% platform fee
creatorFeeRate: 500 bps    // 0.05% creator fee
TOTAL: 1.05% during launchpad

// LP Distribution (Post-Migration)
platformScale: 600,000     // Platform gets 60% of LP tokens
creatorScale: 400,000      // Creator gets 40% of LP tokens
burnScale: 0               // 0% burned
```

---

## Phase 1: Bonding Curve Fees (Launchpad Phase)

### How Fees Are Collected

During the launchpad phase, fees are collected on every buy/sell transaction:

**Buy Transaction:**
```
User pays: 1.0 SOL
├─ Platform Fee (1.0%):  0.0100 SOL → Platform Fee Vault
├─ Creator Fee (0.05%):  0.0005 SOL → Creator Fee Vault
└─ Net Investment:       0.9895 SOL → Bonding Curve
```

**Sell Transaction:**
```
User receives: 1.0 SOL (before fees)
├─ Platform Fee (1.0%):  -0.0100 SOL → Platform Fee Vault
├─ Creator Fee (0.05%):  -0.0005 SOL → Creator Fee Vault
└─ Net Payout:           0.9895 SOL → User
```

### Fee Storage Mechanism

Raydium uses **Program-Derived Address (PDA) vaults** to store fees:

**Platform Fee Vault:**
```typescript
// Derived from: [platformId, mintB (WSOL)]
getPdaPlatformVault(
  LAUNCHPAD_PROGRAM,
  platformId,
  NATIVE_MINT  // WSOL
)
```

**Platform Fee Vault Authority:**
```typescript
// Derived from: ["platform_fee_vault_auth_seed"]
getPdaPlatformFeeVaultAuth(LAUNCHPAD_PROGRAM)
```

### Key Points:
- ✅ Fees are automatically collected on **every trade**
- ✅ Stored in **PDA vaults** (program-controlled accounts)
- ✅ Platform fee = **1.0%** of trade value
- ✅ Creator fee = **0.05%** of trade value (separate vault)

---

## Phase 2: Post-Migration Fees (CPMM DEX Phase)

When a token graduates from the bonding curve to Raydium CPMM DEX:

### Direct Fees
```typescript
// CPMM Config #4 fees
Trading Fee: 1.0%    → Goes to liquidity pool
Creator Fee: 0.05%   → Goes to token creator
TOTAL: 1.05%
```

### LP Token Revenue
The platform receives **60% of the LP tokens** from the migrated pool:

```typescript
migrateCpLockNftScale: {
  platformScale: 600000,   // 60% → Platform
  creatorScale: 400000,    // 40% → Creator
  burnScale: 0             // 0%   → Burned
}
```

**Why this matters:**
- The platform owns **60% of the liquidity**
- Platform earns **60% of trading fees** (1.0% per swap)
- Creator earns **40% of trading fees** (incentivizes quality projects)
- Platform can hold LP tokens long-term for continuous revenue
- Platform can sell LP tokens if needed

---

## How to Claim Fees

The Raydium SDK provides **two methods** to claim platform fees:

### Method 1: Claim from Individual Pool

Claims fees from a specific token's bonding curve:

```typescript
import { Raydium } from '@raydium-io/raydium-sdk-v2';

const { execute } = await raydium.launchpad.claimPlatformFee({
  programId: LAUNCHPAD_PROGRAM,
  platformId: new PublicKey('YOUR_PLATFORM_ID'),
  platformClaimFeeWallet: new PublicKey('CdosFyxXhmYFKuDWMARf7teSXvAUa7PtcEvQCbBw4Gri'),
  poolId: new PublicKey('TOKEN_POOL_ID'),
  txVersion: TxVersion.V0,
});

await execute({ sendAndConfirm: true });
```

### Method 2: Claim from Platform Vault

Claims all accumulated fees from the platform-wide vault:

```typescript
const { execute } = await raydium.launchpad.claimVaultPlatformFee({
  programId: LAUNCHPAD_PROGRAM,
  platformId: new PublicKey('YOUR_PLATFORM_ID'),
  claimFeeWallet: new PublicKey('CdosFyxXhmYFKuDWMARf7teSXvAUa7PtcEvQCbBw4Gri'),
  mintB: NATIVE_MINT,  // WSOL
  txVersion: TxVersion.V0,
});

await execute({ sendAndConfirm: true });
```

---

## Complete Fee Flow Diagram

```
┌─────────────────────────────────────────────────────────────┐
│                      USER TRADES                            │
└─────────────┬───────────────────────────────────────────────┘
              │
              ↓
      ┌───────────────┐
      │  Buy/Sell TX  │
      └───────┬───────┘
              │
              ├─→ 0.5% → Platform Fee Vault (PDA)
              │           ↓
              │    claimPlatformFee() or claimVaultPlatformFee()
              │           ↓
              │    CdosFyxXhmYFKuDWMARf7teSXvAUa7PtcEvQCbBw4Gri
              │
              ├─→ 0.5% → Creator Fee Vault (PDA)
              │           ↓
              │    claimCreatorFee()
              │           ↓
              │    Token Creator Wallet
              │
              └─→ 99.0% → Bonding Curve / User
                          
┌─────────────────────────────────────────────────────────────┐
│              TOKEN GRADUATES TO DEX                         │
└─────────────┬───────────────────────────────────────────────┘
              │
              ↓
      ┌───────────────┐
      │  Migration TX │
      └───────┬───────┘
              │
              ├─→ 100% LP Tokens → Platform NFT Wallet
              │                     CdosFyxXhmYFKuDWMARf7teSXvAUa7PtcEvQCbBw4Gri
              │
              └─→ Trading continues on Raydium CPMM
                  • 1.0% trading fee → LP holders (Platform)
                  • 0.05% creator fee → Token creator
```

---

## Revenue Breakdown Example

Let's say a token has $100,000 in total trading volume during launchpad:

### Launchpad Phase Revenue:
```
Total Volume: $100,000
Platform Fee (0.5%): $500
Creator Fee (0.5%): $500  (goes to token creator)
```

### Post-Migration Revenue:
```
Assume $50,000/day trading volume after migration:

Daily LP Fee Revenue:
$50,000 × 1.0% = $500/day
→ Platform receives 100% = $500/day

Monthly: $500 × 30 = $15,000/month
Yearly: $500 × 365 = $182,500/year
```

**Total Platform Revenue = Launchpad Fees + LP Fee Revenue**

---

## Important Accounts

| Account Type | Address | Purpose |
|--------------|---------|---------|
| **Platform Admin** | 8iG7Ca7ogX2xU6rCtrrEn77RsDEATK6xm1SZ92cviWQi | Platform owner wallet |
| **Fee Wallet** | CdosFyxXhmYFKuDWMARf7teSXvAUa7PtcEvQCbBw4Gri | Receives claimed fees |
| **NFT Wallet** | CdosFyxXhmYFKuDWMARf7teSXvAUa7PtcEvQCbBw4Gri | Receives LP tokens |
| **Platform ID** | (PDA derived from admin) | Platform configuration account |

---

## Fee Claiming Best Practices

### When to Claim Fees

1. **Regular Intervals**: Claim weekly or monthly to accumulate fees
2. **High Volume Events**: Claim after major trading events
3. **Before Migrations**: Clear fees before token graduates
4. **Gas Optimization**: Batch claims when possible

### Security Considerations

⚠️ **Important:** Only the `platformClaimFeeWallet` can claim fees
- Keep private key secure and backed up
- Consider using a hardware wallet
- Set up multi-sig for production
- Monitor vault balances regularly

### Monitoring Fee Accumulation

You can check accumulated fees by querying the platform vault:

```typescript
import { getAccount } from '@solana/spl-token';

// Get platform vault address
const { publicKey: vaultAddress } = getPdaPlatformVault(
  LAUNCHPAD_PROGRAM,
  platformId,
  NATIVE_MINT
);

// Get vault balance
const vaultAccount = await getAccount(connection, vaultAddress);
console.log('Accumulated fees:', vaultAccount.amount / 1e9, 'SOL');
```

---

## Summary

✅ **Launchpad Phase**: 0.5% fee per trade → Platform Fee Vault  
✅ **Post-Migration Phase**: 100% of LP tokens → Continuous trading fee revenue  
✅ **Claim Method**: Use Raydium SDK's `claimPlatformFee()` or `claimVaultPlatformFee()`  
✅ **Fee Recipient**: `CdosFyxXhmYFKuDWMARf7teSXvAUa7PtcEvQCbBw4Gri`  

---

## Next Steps

1. **Implement Fee Claiming**: Create a script to claim fees regularly
2. **Build Dashboard**: Show real-time fee accumulation
3. **Automate Claims**: Set up automated fee collection (weekly/monthly)
4. **Track Revenue**: Monitor both launchpad and LP fee revenue
5. **LP Management**: Develop strategy for managing LP token holdings

---

## Reference Files

- Platform Config: `/frontend/create-Trustfun-platform-mainnet.ts`
- Claim Examples: `/raydium frontend and sdk/raydium-sdk-V2-demo/src/launchpad/claimPlatformFee.ts`
- PDA Derivation: `/raydium frontend and sdk/raydium-sdk-V2-demo/raydium-sdk-V2/src/raydium/launchpad/pda.ts`
