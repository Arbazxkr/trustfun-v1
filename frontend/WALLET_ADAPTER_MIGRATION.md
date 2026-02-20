# Wallet Adapter Migration Plan

## Goal
Switch from direct `window.solana` usage to `@solana/wallet-adapter-react`

## Files to Update

### 1. `/src/hooks/trade/useTradeTransactions.js` ✅ (In Progress)
**Current:** Manually creates wallet adapter from `window.phantom?.solana || window.solana`
**New:** Use `useWalletAdapter()` hook

Changes needed:
- Add `const { raydiumWalletAdapter, wallet, connection, isConnected } = useWalletAdapter();`
- Replace manual wallet adapter creation in `executeBuyTransaction` 
- Replace manual wallet adapter creation in `executeSellTransaction`
- Remove `window.phantom?.solana || window.solana` references

### 2. `/app/launch-token/LaunchTokenApp.jsx`
**Current:** Uses `window.phantom?.solana || window.solana` for signing
**New:** Use `useWalletAdapter()` hook

Changes needed:
- Add `useWalletAdapter()` hook
- Replace `signAllTransactions` function with wallet adapter's method
- Use raydiumWalletAdapter for Raydium SDK

### 3. `/src/components/LaunchTokenBuyModal.jsx`
**Current:** Uses `window.phantom?.solana || window.solana` for wallet detection
**New:** Use `useWalletAdapter()` hook

Changes needed:
- Add `use WalletAdapter()` hook
- Get wallet from adapter instead of window

### 4. `/src/contexts/MainContext.jsx`
**Current:** Uses `window.phantom?.solana || window.solana` for disconnect/sync
**New:** This one is tricky - MainContext is a global provider, might need to keep as-is OR integrate with wallet adapter context

### 5. `/app/user-dashboard/UserDashboardApp.jsx`
**Current:** Uses `mainContext.wallet || window.phantom?.solana || window.solana`
**New:** Use `useWalletAdapter()` hook

### 6. `/src/services/blockchain/solana.js`
**Current:** Uses `window.phantom?.solana || window.solana` for `connectSolanaWallet()`
**New:** Keep as fallback utility, but pages should use wallet adapter hook

### 7. `/src/utils/transactionBuilder.js` & `/src/utils/directTransactions.js`
**Current:** Uses `window.phantom?.solana || window.solana` 
**New:** These are utilities - they receive wallet as parameter, so just ensure they receive wallet adapter object

### 8. `/src/store/useTokenStore.ts`
**Current:** Uses `window.solana?.publicKey`
**New:** Access from wallet adapter context or pass wallet as parameter

## Benefits
1. ✅ Proper Phantom integration (no warnings)
2. ✅ Multi-wallet support (Phantom, Solflare, etc.)
3. ✅ Wallet auto-connects on page load
4. ✅ Proper transaction signing flow
5. ✅ Wallet handles blockhash and feePayer (fixes the root cause!)

## Implementation Order
1. ✅ Create `useWalletAdapter()` hook
2. Update `useTradeTransactions.js` (trade page)
3. Update `LaunchTokenApp.jsx` (launch page)
4. Update smaller components
5. Test everything
6. Remove old `window.solana` references

## Key Change
**Before:**
```javascript
const provider = window.phantom?.solana || window.solana;
const walletAdapter = {
  publicKey: new PublicKey(wallet),
  signAllTransactions: async (txs) => await provider.signAllTransactions(txs)
};
```

**After:**
```javascript
const { raydiumWalletAdapter } = useWalletAdapter();
// Use raydiumWalletAdapter directly - it already has publicKey and signAllTransactions bound
```
