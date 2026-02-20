/**
 * Fee/Treasury destination control
 * Centralized, server-side allowlists for any account that can receive fees/treasury funds.
 * Never trust caller-provided destination wallets for sensitive flows.
 */

import { PublicKey } from '@solana/web3.js';

// Defaults from environment
const ENV_PLATFORM_WALLET = process.env.PLATFORM_PUBLIC_KEY || '8iG7Ca7ogX2xU6rCtrrEn77RsDEATK6xm1SZ92cviWQi';
const ENV_TREASURY_WALLET = process.env.PLATFORM_TREASURY_PUBLIC_KEY || 'CdosFyxXhmYFKuDWMARf7teSXvAUa7PtcEvQCbBw4Gri';
const ENV_REFERRAL_PAYER_WALLET = process.env.REFERRAL_PAYER_PUBLIC_KEY || 'HtdTbU2tAthtrorhhkEPfAR3zVCEbBEfQx3SMWakAi9D';

// Optional comma-separated allowlists (exact base58 addresses)
const ALLOWED_PLATFORM_WALLETS = (process.env.ALLOWED_PLATFORM_WALLETS || ENV_PLATFORM_WALLET)
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean);

const ALLOWED_TREASURY_WALLETS = (process.env.ALLOWED_TREASURY_WALLETS || ENV_TREASURY_WALLET)
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean);

const ALLOWED_REFERRAL_PAYER_WALLETS = (process.env.ALLOWED_REFERRAL_PAYER_WALLETS || ENV_REFERRAL_PAYER_WALLET)
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean);

export function isAllowedPlatformWallet(wallet) {
  try {
    const pk = new PublicKey(wallet).toBase58();
    return ALLOWED_PLATFORM_WALLETS.includes(pk);
  } catch {
    return false;
  }
}

export function isAllowedTreasuryWallet(wallet) {
  try {
    const pk = new PublicKey(wallet).toBase58();
    return ALLOWED_TREASURY_WALLETS.includes(pk);
  } catch {
    return false;
  }
}

export function isAllowedReferralPayerWallet(wallet) {
  try {
    const pk = new PublicKey(wallet).toBase58();
    return ALLOWED_REFERRAL_PAYER_WALLETS.includes(pk);
  } catch {
    return false;
  }
}

export function getPlatformWallet() {
  const pk = new PublicKey(ENV_PLATFORM_WALLET).toBase58();
  if (!isAllowedPlatformWallet(pk)) {
    throw new Error('Configured PLATFORM_PUBLIC_KEY is not in ALLOWED_PLATFORM_WALLETS');
  }
  return pk;
}

export function getPlatformTreasury() {
  const pk = new PublicKey(ENV_TREASURY_WALLET).toBase58();
  if (!isAllowedTreasuryWallet(pk)) {
    throw new Error('Configured PLATFORM_TREASURY_PUBLIC_KEY is not in ALLOWED_TREASURY_WALLETS');
  }
  return pk;
}

export function getReferralPayerWallet() {
  const pk = new PublicKey(ENV_REFERRAL_PAYER_WALLET).toBase58();
  if (!isAllowedReferralPayerWallet(pk)) {
    throw new Error('Configured REFERRAL_PAYER_PUBLIC_KEY is not in ALLOWED_REFERRAL_PAYER_WALLETS');
  }
  return pk;
}

export default {
  isAllowedPlatformWallet,
  isAllowedTreasuryWallet,
  isAllowedReferralPayerWallet,
  getPlatformWallet,
  getPlatformTreasury,
  getReferralPayerWallet,
};

