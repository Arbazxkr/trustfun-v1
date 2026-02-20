import { PublicKey } from '@solana/web3.js';
import { TOKEN_PROGRAM_ID, getAssociatedTokenAddress } from '@solana/spl-token';
import { Trustfun_PROGRAM_ID } from '../sdk/src/types';

// TrustX program ID for deriving pool vault addresses
const TRUSTX_PROGRAM_ID = new PublicKey('43d4ugqHL4WWzcLeu6qevNfpGxrFDaSQop7U6fPQUqNu');

/**
 * Derive special addresses for token holders identification
 * Similar to Raydium's address derivation logic
 * This should be called in the parent component, not in hooks
 */
export async function deriveSpecialAddresses(mint, creatorWallet, tokenInfo) {
  try {
    const mintPk = new PublicKey(mint);
    const creatorPk = new PublicKey(creatorWallet);

    // Get creator's associated token account (Owner ATA)
    const ownerAta = await getAssociatedTokenAddress(mintPk, creatorPk, false, TOKEN_PROGRAM_ID);

    // For Trustfun, we don't have pool vault or mint vault like Raydium
    // But we can identify bonding curve related addresses
    let poolVault = null;
    let poolVaults = []; // Array of all pool vault addresses
    let mintVault = null;

    // Check for DEX pool vault addresses (for graduated tokens)
    // These are the actual token vault addresses that hold liquidity in the pool
    if (tokenInfo?.dexToken0Vault) {
      poolVaults.push(tokenInfo.dexToken0Vault);
    }
    if (tokenInfo?.dexToken1Vault) {
      poolVaults.push(tokenInfo.dexToken1Vault);
    }

    // If vaults aren't in tokenInfo but token has a pool, derive them dynamically
    // This matches the pattern used in graduation-service.js
    if (poolVaults.length === 0 && tokenInfo?.graduated && tokenInfo?.dexPool) {
      try {
        const poolPublicKey = new PublicKey(tokenInfo.dexPool);

        // Derive vault addresses using TrustX seeds (same as graduation-service.js)
        const [tokenVault] = PublicKey.findProgramAddressSync(
          [Buffer.from('pool_vault'), poolPublicKey.toBuffer(), Buffer.from([0])],
          TRUSTX_PROGRAM_ID
        );

        const [solVault] = PublicKey.findProgramAddressSync(
          [Buffer.from('pool_vault'), poolPublicKey.toBuffer(), Buffer.from([1])],
          TRUSTX_PROGRAM_ID
        );

        poolVaults.push(tokenVault.toBase58());
        poolVaults.push(solVault.toBase58());
      } catch (error) {
        console.warn('Failed to derive pool vault addresses:', error);
      }
    }

    // Legacy check for trustxPool (if still used)
    if (tokenInfo?.graduated && tokenInfo?.trustxPool?.poolAddress) {
      const legacyPoolAddress = tokenInfo.trustxPool.poolAddress;
      if (!poolVaults.includes(legacyPoolAddress)) {
        poolVaults.push(legacyPoolAddress);
      }
    }

    // Set poolVault to the first vault found (for backward compatibility)
    if (poolVaults.length > 0) {
      poolVault = poolVaults[0];
    }

    // For bonding curve vault (mintVault), derive the bonding curve PDA
    // During bonding curve phase, tokens are held in the bonding curve's associated token account
    // The bonding curve PDA itself is the authority, but tokens are in its ATA
    let bondingCurveAta = null;
    try {
      const [bondingCurvePda] = PublicKey.findProgramAddressSync(
        [Buffer.from('bonding_curve'), mintPk.toBuffer()],
        Trustfun_PROGRAM_ID
      );
      mintVault = bondingCurvePda.toBase58();

      // Derive the bonding curve's associated token account (holds tokens during curve phase)
      // This is the actual token account that holds the remaining tokens in the bonding curve
      bondingCurveAta = await getAssociatedTokenAddress(
        mintPk,
        bondingCurvePda,
        true // allowOwnerOffCurve (PDA can own token accounts)
      );

      // Add bonding curve ATA to poolVaults for non-graduated tokens
      // This marks the bonding curve's token account as a "liquidity pool" holder
      if (!tokenInfo?.graduated && bondingCurveAta) {
        poolVaults.push(bondingCurveAta.toBase58());
      }
    } catch (error) {
      console.warn('Failed to derive bonding curve PDA or ATA:', error);
    }

    return {
      ownerAta: ownerAta.toBase58(),
      poolVault,
      poolVaults, // Array of all pool vault addresses to check against (includes bonding curve ATA for non-graduated tokens)
      mintVault, // Bonding curve PDA address
      bondingCurveAta: bondingCurveAta ? bondingCurveAta.toBase58() : null // Bonding curve ATA address
    };
  } catch (error) {
    console.error('Error deriving special addresses:', error);
    return {
      ownerAta: null,
      poolVault: null,
      poolVaults: [],
      mintVault: null,
      bondingCurveAta: null
    };
  }
}
