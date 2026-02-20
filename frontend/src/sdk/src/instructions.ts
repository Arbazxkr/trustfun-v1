import {
  PublicKey,
  SystemProgram,
  SYSVAR_RENT_PUBKEY,
  TransactionInstruction,
  Connection,
  GetProgramAccountsFilter
} from '@solana/web3.js';
import {
  TOKEN_PROGRAM_ID,
  ASSOCIATED_TOKEN_PROGRAM_ID
} from '@solana/spl-token';
import BN from 'bn.js';
import {
  Trustfun_PROGRAM_ID,
  MPL_TOKEN_METADATA_ID,
  pda,
  InitializeGlobalStateParams,
  CreateTokenParams,
  BuyTokensParams,
  SellTokensParams,
  SetParamsParams,
  UpdateAddressesParams,
  TrustxPoolAccounts
} from './types';

// Helper function for creating associated token account instruction
function createAssociatedTokenAccountInstruction(
  payer: PublicKey,
  associatedToken: PublicKey,
  owner: PublicKey,
  mint: PublicKey
): TransactionInstruction {
  const keys = [
    { pubkey: payer, isSigner: true, isWritable: true },
    { pubkey: associatedToken, isSigner: false, isWritable: true },
    { pubkey: owner, isSigner: false, isWritable: false },
    { pubkey: mint, isSigner: false, isWritable: false },
    { pubkey: SystemProgram.programId, isSigner: false, isWritable: false },
    { pubkey: TOKEN_PROGRAM_ID, isSigner: false, isWritable: false },
    { pubkey: SYSVAR_RENT_PUBKEY, isSigner: false, isWritable: false },
    { pubkey: ASSOCIATED_TOKEN_PROGRAM_ID, isSigner: false, isWritable: false },
  ];

  return new TransactionInstruction({
    keys,
    programId: ASSOCIATED_TOKEN_PROGRAM_ID,
    data: Buffer.alloc(0),
  });
}

// ============================================================================
// INSTRUCTION DISCRIMINATORS (from Anchor - CORRECT VALUES)
// ============================================================================

const INSTRUCTION_DISCRIMINATORS = {
  initializeGlobalState: Buffer.from([232, 254, 209, 244, 123, 89, 154, 207]),
  createToken: Buffer.from([84, 52, 204, 228, 24, 140, 234, 75]),
  buyTokens: Buffer.from([189, 21, 230, 133, 247, 2, 110, 42]),
  sellTokens: Buffer.from([114, 242, 25, 12, 62, 126, 92, 2]),
  triggerMigration: Buffer.from([203, 45, 140, 132, 115, 100, 209, 156]),
  migrateToTrustx: Buffer.from([126, 127, 166, 98, 25, 235, 80, 236]),
  setParams: Buffer.from([27, 234, 178, 52, 147, 2, 187, 141]),
  updateAddresses: Buffer.from([207, 87, 39, 151, 249, 225, 189, 216]),
  extendAccount: Buffer.from([234, 102, 194, 203, 150, 72, 62, 229])
};

// ============================================================================
// SERIALIZATION HELPERS
// ============================================================================

function serializeU64(value: BN): Buffer {
  const buf = Buffer.alloc(8);
  buf.writeBigUInt64LE(BigInt(value.toString()));
  return buf;
}

function serializeString(value: string): Buffer {
  const strBuf = Buffer.from(value, 'utf-8');
  const lenBuf = Buffer.alloc(4);
  lenBuf.writeUInt32LE(strBuf.length);
  return Buffer.concat([lenBuf, strBuf]);
}

function serializePubkey(value: PublicKey): Buffer {
  return value.toBuffer();
}

// ============================================================================
// INSTRUCTION BUILDERS
// ============================================================================

export class TrustfunInstructions {

  /**
   * Initialize global state for the Trustfun program
   */
  static initializeGlobalState(
    accounts: {
      global: PublicKey;
      authority: PublicKey;
    },
    params: InitializeGlobalStateParams
  ): TransactionInstruction {
    const data = Buffer.concat([
      INSTRUCTION_DISCRIMINATORS.initializeGlobalState,
      serializePubkey(params.platformTreasury),
      serializePubkey(params.platformWallet)
    ]);

    const keys = [
      { pubkey: accounts.global, isSigner: false, isWritable: true },
      { pubkey: accounts.authority, isSigner: true, isWritable: true },
      { pubkey: SystemProgram.programId, isSigner: false, isWritable: false }
    ];

    return new TransactionInstruction({
      programId: Trustfun_PROGRAM_ID,
      keys,
      data
    });
  }

  /**
   * Create a new token with bonding curve
   */
  static createToken(
    accounts: {
      mint: PublicKey;
      bondingCurve: PublicKey;
      associatedBondingCurve: PublicKey;
      global: PublicKey;
      user: PublicKey;
      tokenProgram: PublicKey;
      associatedTokenProgram: PublicKey;
      systemProgram: PublicKey;
      rent: PublicKey;
      tokenMetadataProgram: PublicKey;
      metadata: PublicKey;
    },
    params: CreateTokenParams
  ): TransactionInstruction {
    const data = Buffer.concat([
      INSTRUCTION_DISCRIMINATORS.createToken,
      serializeString(params.name),
      serializeString(params.symbol),
      serializeString(params.uri),
      serializePubkey(params.tokenCreator)
    ]);

    const keys = [
      { pubkey: accounts.mint, isSigner: true, isWritable: true },
      { pubkey: accounts.bondingCurve, isSigner: false, isWritable: true },
      { pubkey: accounts.associatedBondingCurve, isSigner: false, isWritable: true },
      { pubkey: accounts.global, isSigner: false, isWritable: true },
      { pubkey: accounts.user, isSigner: true, isWritable: true },
      { pubkey: accounts.tokenProgram, isSigner: false, isWritable: false },
      { pubkey: accounts.associatedTokenProgram, isSigner: false, isWritable: false },
      { pubkey: accounts.systemProgram, isSigner: false, isWritable: false },
      { pubkey: accounts.rent, isSigner: false, isWritable: false },
      { pubkey: accounts.tokenMetadataProgram, isSigner: false, isWritable: false },
      { pubkey: accounts.metadata, isSigner: false, isWritable: true }
    ];

    return new TransactionInstruction({
      programId: Trustfun_PROGRAM_ID,
      keys,
      data
    });
  }

  /**
   * Buy tokens using SOL
   */
  static buyTokens(
    accounts: {
      global: PublicKey;
      feeRecipient: PublicKey;
      bondingCurve: PublicKey;
      associatedBondingCurve: PublicKey;
      associatedUser: PublicKey;
      user: PublicKey;
      creator: PublicKey;
      platformTreasury: PublicKey;
      mint: PublicKey;
      systemProgram: PublicKey;
      tokenProgram: PublicKey;
      associatedTokenProgram: PublicKey;
      rent: PublicKey;
    },
    params: BuyTokensParams
  ): TransactionInstruction {
    const data = Buffer.concat([
      INSTRUCTION_DISCRIMINATORS.buyTokens,
      serializeU64(params.minTokensOut),
      serializeU64(params.maxSolCost)
    ]);

    const keys = [
      { pubkey: accounts.global, isSigner: false, isWritable: true },
      { pubkey: accounts.feeRecipient, isSigner: false, isWritable: true },
      { pubkey: accounts.bondingCurve, isSigner: false, isWritable: true },
      { pubkey: accounts.associatedBondingCurve, isSigner: false, isWritable: true },
      { pubkey: accounts.associatedUser, isSigner: false, isWritable: true },
      { pubkey: accounts.user, isSigner: true, isWritable: true },
      { pubkey: accounts.creator, isSigner: false, isWritable: true },
      { pubkey: accounts.platformTreasury, isSigner: false, isWritable: true },
      { pubkey: accounts.mint, isSigner: false, isWritable: true },
      { pubkey: accounts.systemProgram, isSigner: false, isWritable: false },
      { pubkey: accounts.tokenProgram, isSigner: false, isWritable: false },
      { pubkey: accounts.associatedTokenProgram, isSigner: false, isWritable: false },
      { pubkey: accounts.rent, isSigner: false, isWritable: false }
    ];

    return new TransactionInstruction({
      programId: Trustfun_PROGRAM_ID,
      keys,
      data
    });
  }

  /**
   * Sell tokens for SOL
   */
  static sellTokens(
    accounts: {
      global: PublicKey;
      feeRecipient: PublicKey;
      mint: PublicKey;
      bondingCurve: PublicKey;
      associatedBondingCurve: PublicKey;
      associatedUser: PublicKey;
      user: PublicKey;
      creator: PublicKey;
      platformTreasury: PublicKey;
      trustxPoolWsolAccount: PublicKey;
      trustxPoolTokenAccount: PublicKey;
      trustxLpTokenAccount: PublicKey;
      trustxLpTokenMint: PublicKey;
      systemProgram: PublicKey;
      tokenProgram: PublicKey;
      rent: PublicKey;
    },
    params: SellTokensParams
  ): TransactionInstruction {
    const data = Buffer.concat([
      INSTRUCTION_DISCRIMINATORS.sellTokens,
      serializeU64(params.amount),
      serializeU64(params.minSolReceived)
    ]);

    const keys = [
      { pubkey: accounts.global, isSigner: false, isWritable: true },
      { pubkey: accounts.feeRecipient, isSigner: false, isWritable: true },
      { pubkey: accounts.mint, isSigner: false, isWritable: true },
      { pubkey: accounts.bondingCurve, isSigner: false, isWritable: true },
      { pubkey: accounts.associatedBondingCurve, isSigner: false, isWritable: true },
      { pubkey: accounts.associatedUser, isSigner: false, isWritable: true },
      { pubkey: accounts.user, isSigner: true, isWritable: true },
      { pubkey: accounts.creator, isSigner: false, isWritable: true },
      { pubkey: accounts.platformTreasury, isSigner: false, isWritable: true },
      { pubkey: accounts.trustxPoolWsolAccount, isSigner: false, isWritable: true },
      { pubkey: accounts.trustxPoolTokenAccount, isSigner: false, isWritable: true },
      { pubkey: accounts.trustxLpTokenAccount, isSigner: false, isWritable: true },
      { pubkey: accounts.trustxLpTokenMint, isSigner: false, isWritable: false },
      { pubkey: accounts.systemProgram, isSigner: false, isWritable: false },
      { pubkey: accounts.tokenProgram, isSigner: false, isWritable: false },
      { pubkey: accounts.rent, isSigner: false, isWritable: false }
    ];

    return new TransactionInstruction({
      programId: Trustfun_PROGRAM_ID,
      keys,
      data
    });
  }

  /**
   * Trigger migration to TrustX DEX
   */
  static triggerMigration(
    accounts: {
      global: PublicKey;
      bondingCurve: PublicKey;
      mint: PublicKey;
      associatedBondingCurve: PublicKey;
      platformTreasury: PublicKey;
      platformWallet: PublicKey;
      platformTokenCustody: PublicKey;
      platformWsolAccount: PublicKey;
      platformLpCustody: PublicKey;
      trustxProgram: PublicKey;
      trustxAmmConfig: PublicKey;
      trustxPool: PublicKey;
      trustxLpMint: PublicKey;
      trustxTokenVault: PublicKey;
      trustxWsolVault: PublicKey;
      trustxObservationState: PublicKey;
      wsolMint: PublicKey;
      systemProgram: PublicKey;
      tokenProgram: PublicKey;
    }
  ): TransactionInstruction {
    const data = INSTRUCTION_DISCRIMINATORS.triggerMigration;

    const keys = [
      { pubkey: accounts.global, isSigner: false, isWritable: true },
      { pubkey: accounts.bondingCurve, isSigner: false, isWritable: true },
      { pubkey: accounts.mint, isSigner: false, isWritable: true },
      { pubkey: accounts.associatedBondingCurve, isSigner: false, isWritable: true },
      { pubkey: accounts.platformTreasury, isSigner: false, isWritable: true },
      { pubkey: accounts.platformWallet, isSigner: false, isWritable: true },
      { pubkey: accounts.platformTokenCustody, isSigner: false, isWritable: true },
      { pubkey: accounts.platformWsolAccount, isSigner: false, isWritable: true },
      { pubkey: accounts.platformLpCustody, isSigner: false, isWritable: true },
      { pubkey: accounts.trustxProgram, isSigner: false, isWritable: false },
      { pubkey: accounts.trustxAmmConfig, isSigner: false, isWritable: false },
      { pubkey: accounts.trustxPool, isSigner: false, isWritable: true },
      { pubkey: accounts.trustxLpMint, isSigner: false, isWritable: true },
      { pubkey: accounts.trustxTokenVault, isSigner: false, isWritable: true },
      { pubkey: accounts.trustxWsolVault, isSigner: false, isWritable: true },
      { pubkey: accounts.trustxObservationState, isSigner: false, isWritable: true },
      { pubkey: accounts.wsolMint, isSigner: false, isWritable: false },
      { pubkey: accounts.systemProgram, isSigner: false, isWritable: false },
      { pubkey: accounts.tokenProgram, isSigner: false, isWritable: false }
    ];

    return new TransactionInstruction({
      programId: Trustfun_PROGRAM_ID,
      keys,
      data
    });
  }

  /**
   * Manual migration to TrustX (admin function)
   */
  static migrateToTrustx(
    accounts: {
      global: PublicKey;
      bondingCurve: PublicKey;
      mint: PublicKey;
      associatedBondingCurve: PublicKey;
      authority: PublicKey;
      platformTreasury: PublicKey;
      platformTokenCustody: PublicKey;
      platformWsolAccount: PublicKey;
      platformLpCustody: PublicKey;
      trustxProgram: PublicKey;
      trustxAmmConfig: PublicKey;
      trustxPool: PublicKey;
      trustxLpMint: PublicKey;
      trustxTokenVault: PublicKey;
      trustxWsolVault: PublicKey;
      trustxObservationState: PublicKey;
      wsolMint: PublicKey;
      systemProgram: PublicKey;
      tokenProgram: PublicKey;
      associatedTokenProgram: PublicKey;
      rent: PublicKey;
    }
  ): TransactionInstruction {
    const data = INSTRUCTION_DISCRIMINATORS.migrateToTrustx;

    const keys = [
      { pubkey: accounts.global, isSigner: false, isWritable: true },
      { pubkey: accounts.bondingCurve, isSigner: false, isWritable: true },
      { pubkey: accounts.mint, isSigner: false, isWritable: true },
      { pubkey: accounts.associatedBondingCurve, isSigner: false, isWritable: true },
      { pubkey: accounts.authority, isSigner: true, isWritable: true },
      { pubkey: accounts.platformTreasury, isSigner: false, isWritable: true },
      { pubkey: accounts.platformTokenCustody, isSigner: false, isWritable: true },
      { pubkey: accounts.platformWsolAccount, isSigner: false, isWritable: true },
      { pubkey: accounts.platformLpCustody, isSigner: false, isWritable: true },
      { pubkey: accounts.trustxProgram, isSigner: false, isWritable: false },
      { pubkey: accounts.trustxAmmConfig, isSigner: false, isWritable: false },
      { pubkey: accounts.trustxPool, isSigner: false, isWritable: true },
      { pubkey: accounts.trustxLpMint, isSigner: false, isWritable: true },
      { pubkey: accounts.trustxTokenVault, isSigner: false, isWritable: true },
      { pubkey: accounts.trustxWsolVault, isSigner: false, isWritable: true },
      { pubkey: accounts.trustxObservationState, isSigner: false, isWritable: true },
      { pubkey: accounts.wsolMint, isSigner: false, isWritable: false },
      { pubkey: accounts.systemProgram, isSigner: false, isWritable: false },
      { pubkey: accounts.tokenProgram, isSigner: false, isWritable: false },
      { pubkey: accounts.associatedTokenProgram, isSigner: false, isWritable: false },
      { pubkey: accounts.rent, isSigner: false, isWritable: false }
    ];

    return new TransactionInstruction({
      programId: Trustfun_PROGRAM_ID,
      keys,
      data
    });
  }

  /**
   * Set global parameters (admin function)
   */
  static setParams(
    accounts: {
      global: PublicKey;
      authority: PublicKey;
    },
    params: SetParamsParams
  ): TransactionInstruction {
    const data = Buffer.concat([
      INSTRUCTION_DISCRIMINATORS.setParams,
      serializeU64(params.creatorFeeBps),
      serializeU64(params.platformFeeBps),
      serializeU64(params.trustxSolAmount),
      serializeU64(params.trustxTokenAmount)
    ]);

    const keys = [
      { pubkey: accounts.global, isSigner: false, isWritable: true },
      { pubkey: accounts.authority, isSigner: true, isWritable: true },
      { pubkey: SystemProgram.programId, isSigner: false, isWritable: false }
    ];

    return new TransactionInstruction({
      programId: Trustfun_PROGRAM_ID,
      keys,
      data
    });
  }

  /**
   * Update addresses (admin function)
   */
  static updateAddresses(
    accounts: {
      global: PublicKey;
      authority: PublicKey;
    },
    params: UpdateAddressesParams
  ): TransactionInstruction {
    const data = Buffer.concat([
      INSTRUCTION_DISCRIMINATORS.updateAddresses,
      serializePubkey(params.newFeeRecipient),
      serializePubkey(params.newPlatformTreasury),
      serializePubkey(params.newPlatformWallet)
    ]);

    const keys = [
      { pubkey: accounts.global, isSigner: false, isWritable: true },
      { pubkey: accounts.authority, isSigner: true, isWritable: true },
      { pubkey: SystemProgram.programId, isSigner: false, isWritable: false }
    ];

    return new TransactionInstruction({
      programId: Trustfun_PROGRAM_ID,
      keys,
      data
    });
  }

  /**
   * Extend account for future upgrades
   */
  static extendAccount(
    accounts: {
      account: PublicKey;
      user: PublicKey;
    }
  ): TransactionInstruction {
    const data = INSTRUCTION_DISCRIMINATORS.extendAccount;

    const keys = [
      { pubkey: accounts.account, isSigner: false, isWritable: true },
      { pubkey: accounts.user, isSigner: true, isWritable: true },
      { pubkey: SystemProgram.programId, isSigner: false, isWritable: false }
    ];

    return new TransactionInstruction({
      programId: Trustfun_PROGRAM_ID,
      keys,
      data
    });
  }
}

// ============================================================================
// HELPER FUNCTIONS
// ============================================================================

export class TrustfunHelpers {

  /**
   * Get all required accounts for creating a token
   */
  static getCreateTokenAccounts(
    mint: PublicKey,
    user: PublicKey,
    tokenCreator: PublicKey
  ) {
    const bondingCurve = pda.bondingCurve(mint);
    const associatedBondingCurve = TrustfunHelpers.getAssociatedTokenAddress(
      mint,
      bondingCurve
    );
    const associatedUser = TrustfunHelpers.getAssociatedTokenAddress(mint, user);
    const metadata = pda.metadata(mint);
    const global = pda.global;

    return {
      mint,
      bondingCurve,
      associatedBondingCurve,
      global,
      user,
      tokenProgram: TOKEN_PROGRAM_ID,
      associatedTokenProgram: ASSOCIATED_TOKEN_PROGRAM_ID,
      systemProgram: SystemProgram.programId,
      rent: SYSVAR_RENT_PUBKEY,
      tokenMetadataProgram: MPL_TOKEN_METADATA_ID,
      metadata
    };
  }

  /**
   * Get all required accounts for buying tokens
   */
  static getBuyTokensAccounts(
    mint: PublicKey,
    user: PublicKey,
    global: any,
    bondingCurve: any
  ) {
    const bondingCurvePda = pda.bondingCurve(mint);
    const associatedBondingCurve = TrustfunHelpers.getAssociatedTokenAddress(
      mint,
      bondingCurvePda
    );
    const associatedUser = TrustfunHelpers.getAssociatedTokenAddress(mint, user);

    return {
      global: pda.global,
      feeRecipient: global.feeRecipient || pda.global, // Fallback to global PDA
      mint,
      bondingCurve: bondingCurvePda,
      associatedBondingCurve,
      associatedUser,
      user,
      creator: bondingCurve.creator || pda.global, // Fallback to global PDA
      platformTreasury: global.platformTreasury || pda.global, // Fallback to global PDA
      systemProgram: SystemProgram.programId,
      tokenProgram: TOKEN_PROGRAM_ID,
      associatedTokenProgram: ASSOCIATED_TOKEN_PROGRAM_ID,
      rent: SYSVAR_RENT_PUBKEY
    };
  }

  /**
   * Get all required accounts for selling tokens
   */
  static getSellTokensAccounts(
    mint: PublicKey,
    user: PublicKey,
    global: any,
    bondingCurve: any,
    trustxAccounts?: TrustxPoolAccounts
  ) {
    // For bonding curve sells, trustxAccounts is not needed
    // For migrated token sells, trustxAccounts is required
    const bondingCurvePda = pda.bondingCurve(mint);
    const associatedBondingCurve = TrustfunHelpers.getAssociatedTokenAddress(
      mint,
      bondingCurvePda
    );
    const associatedUser = TrustfunHelpers.getAssociatedTokenAddress(mint, user);

    const baseAccounts = {
      global: pda.global,
      feeRecipient: global.feeRecipient,
      mint,
      bondingCurve: bondingCurvePda,
      associatedBondingCurve,
      associatedUser,
      user,
      creator: bondingCurve.creator,
      platformTreasury: global.platformTreasury,
      systemProgram: SystemProgram.programId,
      tokenProgram: TOKEN_PROGRAM_ID,
      rent: SYSVAR_RENT_PUBKEY
    };

    // Always include TrustX accounts - use provided accounts or dummy placeholders
    // The program checks if bonding curve is complete to determine if TrustX accounts are used
    const finalAccounts = {
      ...baseAccounts,
      trustxPoolWsolAccount: trustxAccounts?.poolWsol || pda.global, // Use global as dummy
      trustxPoolTokenAccount: trustxAccounts?.poolToken || pda.global, // Use global as dummy
      trustxLpTokenAccount: trustxAccounts?.lpTokenAccount || pda.global, // Use global as dummy
      trustxLpTokenMint: trustxAccounts?.lpTokenMint || pda.global // Use global as dummy
    };

    return finalAccounts;
  }

  /**
   * Get associated token address
   */
  static getAssociatedTokenAddress(
    mint: PublicKey,
    owner: PublicKey
  ): PublicKey {
    return PublicKey.findProgramAddressSync(
      [
        owner.toBuffer(),
        TOKEN_PROGRAM_ID.toBuffer(),
        mint.toBuffer(),
      ],
      ASSOCIATED_TOKEN_PROGRAM_ID
    )[0];
  }

  /**
   * Create associated token account instruction if needed
   */
  static createAssociatedTokenAccount(
    mint: PublicKey,
    owner: PublicKey,
    payer: PublicKey
  ): TransactionInstruction {
    return createAssociatedTokenAccountInstruction(
      payer,
      TrustfunHelpers.getAssociatedTokenAddress(mint, owner),
      owner,
      mint
    );
  }
}
