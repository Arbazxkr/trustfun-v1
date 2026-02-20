import {
  PublicKey,
  Transaction,
  TransactionInstruction,
  SystemProgram,
  LAMPORTS_PER_SOL,
  SYSVAR_RENT_PUBKEY
} from '@solana/web3.js';
import {
  TOKEN_PROGRAM_ID,
  ASSOCIATED_TOKEN_PROGRAM_ID,
  createAssociatedTokenAccountInstruction,
  getAssociatedTokenAddressSync
} from '@solana/spl-token';
import { Buffer } from 'buffer';

import { calculateTokensForSol, calculateSolForTokens } from './bondingCurve';
import { Trustfun_PROGRAM_ID } from '../services/blockchain/solana';
import websocketSigningClient from '../services/websocketSigningClient';
import { useSolanaConnection } from '../contexts/SolanaConnectionContext';

const PROGRAM_ID = new PublicKey(Trustfun_PROGRAM_ID);
const GLOBAL_PDA = PublicKey.findProgramAddressSync([Buffer.from('global')], PROGRAM_ID)[0];
const MIGRATION_AUTHORITY_PDA = PublicKey.findProgramAddressSync([
  Buffer.from('migration_authority')
], PROGRAM_ID)[0];

const BUY_DISCRIMINATOR = Buffer.from([0x0f, 0x5c, 0xbd, 0xa7, 0xd4, 0x13, 0xa6, 0x47]);
const SELL_DISCRIMINATOR = Buffer.from([0x22, 0xb9, 0x02, 0x54, 0xce, 0x77, 0xb6, 0xbe]);

const PLATFORM_TREASURY = new PublicKey('CdosFyxXhmYFKuDWMARf7teSXvAUa7PtcEvQCbBw4Gri');
const PLATFORM_WALLET = new PublicKey('8iG7Ca7ogX2xU6rCtrrEn77RsDEATK6xm1SZ92cviWQi');
const TRUSTX_PROGRAM_ID = new PublicKey('43d4ugqHL4WWzcLeu6qevNfpGxrFDaSQop7U6fPQUqNu');
const WSOL_MINT = new PublicKey('So11111111111111111111111111111111111111112');

const deriveBondingCurvePda = (mint) =>
  PublicKey.findProgramAddressSync([Buffer.from('bonding_curve'), mint.toBuffer()], PROGRAM_ID)[0];

const getCreatorPubkey = (tokenInfo) => {
  const value = tokenInfo?.creatorWallet || tokenInfo?.creator;
  if (!value) {
    throw new Error('Creator wallet is required for trading');
  }
  return new PublicKey(value);
};

const resolveBondingCurve = (mint, tokenInfo) => {
  if (tokenInfo?.bondingCurveAddress) {
    return new PublicKey(tokenInfo.bondingCurveAddress);
  }
  return deriveBondingCurvePda(mint);
};

const resolvePlatformTokenCustody = (mint) =>
  getAssociatedTokenAddressSync(mint, PLATFORM_WALLET, false, TOKEN_PROGRAM_ID, ASSOCIATED_TOKEN_PROGRAM_ID);

const resolvePlatformWsolAccount = () =>
  getAssociatedTokenAddressSync(WSOL_MINT, PLATFORM_WALLET, false, TOKEN_PROGRAM_ID, ASSOCIATED_TOKEN_PROGRAM_ID);

const DEFAULT_PUBKEY = new PublicKey('11111111111111111111111111111111');

const resolveOptionalPubkey = (value, fallback = DEFAULT_PUBKEY) => {
  if (!value) return fallback;
  try {
    return new PublicKey(value);
  } catch (_) {
    return fallback;
  }
};

const resolveTrustxAccounts = (tokenInfo, mint, bondingCurve) => ({
  trustxProgram: TRUSTX_PROGRAM_ID,
  trustxAmmConfig: resolveOptionalPubkey(tokenInfo?.trustxAmmConfig, bondingCurve),
  trustxPool: resolveOptionalPubkey(tokenInfo?.trustxPool, bondingCurve),
  trustxLpMint: resolveOptionalPubkey(tokenInfo?.trustxLpMint, mint)
});

const ensureUserAta = async (transaction, connection, owner, mint) => {
  const ata = getAssociatedTokenAddressSync(mint, owner, false, TOKEN_PROGRAM_ID, ASSOCIATED_TOKEN_PROGRAM_ID);
  const info = await connection.getAccountInfo(ata);
  if (!info) {
    transaction.add(
      createAssociatedTokenAccountInstruction(
        owner,
        ata,
        owner,
        mint,
        TOKEN_PROGRAM_ID,
        ASSOCIATED_TOKEN_PROGRAM_ID
      )
    );
  }
  return ata;
};

export const buildBuyTransaction = async ({
  mint,
  amount,
  slippage,
  buyer,
  tokenInfo,
  connection
}) => {
  if (!mint || !buyer || !tokenInfo || !connection) {
    throw new Error('Missing arguments for buy transaction');
  }

  const mintPubkey = new PublicKey(mint);
  const buyerPubkey = new PublicKey(buyer);
  const creatorPubkey = getCreatorPubkey(tokenInfo);
  const bondingCurvePda = resolveBondingCurve(mintPubkey, tokenInfo);

  const transaction = new Transaction();
  const associatedBondingCurve = getAssociatedTokenAddressSync(
    mintPubkey,
    bondingCurvePda,
    true,
    TOKEN_PROGRAM_ID,
    ASSOCIATED_TOKEN_PROGRAM_ID
  );

  const associatedUser = await ensureUserAta(transaction, connection, buyerPubkey, mintPubkey);

  const amountLamports = Math.floor(Number(amount) * LAMPORTS_PER_SOL);
  if (Number.isNaN(amountLamports) || amountLamports <= 0) {
    throw new Error('Invalid SOL amount for buy');
  }

  const currentSolInvestedLamports = Number(
    tokenInfo?.currentSolInvestedLamports ?? tokenInfo?.currentSolInvested ?? 0
  );
  const remainingTokensBase = Number(tokenInfo?.bondingCurveTokensRemaining ?? 800_000_000_000_000);

  const expectedTokensBase = calculateTokensForSol(
    amountLamports,
    currentSolInvestedLamports,
    remainingTokensBase
  );
  const minTokensBase = Math.max(
    Math.floor(expectedTokensBase * (1 - Number(slippage || 0) / 100)),
    0
  );

  // UPDATED: Only send accounts that exist in BuyTokens struct
  const buyInstruction = createBuyInstruction({
    global: GLOBAL_PDA,
    feeRecipient: PLATFORM_TREASURY,
    mint: mintPubkey,
    bondingCurve: bondingCurvePda,
    associatedBondingCurve,
    associatedUser,
    user: buyerPubkey,
    creator: creatorPubkey,
    platformTreasury: PLATFORM_TREASURY,
    // REMOVED: platformWallet, platformTokenCustody, platformWsolAccount, platformLpCustody, migrationAuthority
    // REMOVED: All TrustX accounts (trustxProgram, trustxAmmConfig, trustxPool, trustxLpMint)
    systemProgram: SystemProgram.programId,
    tokenProgram: TOKEN_PROGRAM_ID,
    associatedTokenProgram: ASSOCIATED_TOKEN_PROGRAM_ID,
    rent: SYSVAR_RENT_PUBKEY,
    minTokensOut: minTokensBase,
    maxSolCost: amountLamports
  });

  transaction.add(buyInstruction);

  const { blockhash, lastValidBlockHeight } = await connection.getLatestBlockhash('confirmed');
  transaction.recentBlockhash = blockhash;
  transaction.lastValidBlockHeight = lastValidBlockHeight;
  transaction.feePayer = buyerPubkey;

  return {
    transaction,
    expectedTokens: expectedTokensBase,
    minTokensOut: minTokensBase,
    maxSolCost: amountLamports
  };
};

export const buildSellTransaction = async ({
  mint,
  tokenAmount,
  slippage,
  seller,
  tokenInfo,
  connection
}) => {
  if (!mint || !seller || !tokenInfo || !connection) {
    throw new Error('Missing arguments for sell transaction');
  }

  const mintPubkey = new PublicKey(mint);
  const sellerPubkey = new PublicKey(seller);
  const creatorPubkey = getCreatorPubkey(tokenInfo);
  const bondingCurvePda = resolveBondingCurve(mintPubkey, tokenInfo);

  const transaction = new Transaction();
  const associatedBondingCurve = getAssociatedTokenAddressSync(
    mintPubkey,
    bondingCurvePda,
    true,
    TOKEN_PROGRAM_ID,
    ASSOCIATED_TOKEN_PROGRAM_ID
  );
  const associatedUser = await ensureUserAta(transaction, connection, sellerPubkey, mintPubkey);
  const platformTokenCustody = resolvePlatformTokenCustody(mintPubkey);
  const platformWsolAccount = resolvePlatformWsolAccount();
  const platformLpCustody = resolvePlatformLpCustody(mintPubkey);
  const trustxAccounts = resolveTrustxAccounts(tokenInfo, mintPubkey, bondingCurvePda);

  const tokenAmountBase = Math.floor(Number(tokenAmount) * 1_000_000);
  if (Number.isNaN(tokenAmountBase) || tokenAmountBase <= 0) {
    throw new Error('Invalid token amount for sell');
  }

  const currentSolInvestedLamports = Number(
    tokenInfo?.currentSolInvestedLamports ?? tokenInfo?.currentSolInvested ?? 0
  );

  const expectedSolLamports = calculateSolForTokens(tokenAmountBase, currentSolInvestedLamports);
  const minSolLamports = Math.max(
    Math.floor(expectedSolLamports * (1 - Number(slippage || 0) / 100)),
    0
  );

  const sellInstruction = createSellInstruction({
    global: GLOBAL_PDA,
    feeRecipient: PLATFORM_TREASURY,
    mint: mintPubkey,
    bondingCurve: bondingCurvePda,
    associatedBondingCurve,
    associatedUser,
    user: sellerPubkey,
    creator: creatorPubkey,
    platformTreasury: PLATFORM_TREASURY,
    platformWallet: PLATFORM_WALLET,
    platformTokenCustody,
    platformWsolAccount,
    platformLpCustody,
    migrationAuthority: MIGRATION_AUTHORITY_PDA,
    trustxProgram: trustxAccounts.trustxProgram,
    trustxAmmConfig: trustxAccounts.trustxAmmConfig,
    trustxPool: trustxAccounts.trustxPool,
    trustxLpMint: trustxAccounts.trustxLpMint,
    systemProgram: SystemProgram.programId,
    tokenProgram: TOKEN_PROGRAM_ID,
    rent: SYSVAR_RENT_PUBKEY,
    amount: tokenAmountBase,
    minSolReceived: minSolLamports
  });

  transaction.add(sellInstruction);

  const { blockhash, lastValidBlockHeight } = await connection.getLatestBlockhash('confirmed');
  transaction.recentBlockhash = blockhash;
  transaction.lastValidBlockHeight = lastValidBlockHeight;
  transaction.feePayer = sellerPubkey;

  return {
    transaction,
    minSolReceived: minSolLamports,
    expectedSolLamports,
    tokenAmountRaw: tokenAmountBase
  };
};

const createBuyInstruction = (accounts) => {
  const data = Buffer.alloc(8 + 8 + 8);
  BUY_DISCRIMINATOR.copy(data, 0);
  data.writeBigUInt64LE(BigInt(accounts.minTokensOut), 8);
  data.writeBigUInt64LE(BigInt(accounts.maxSolCost), 16);

  // FIXED: Account order must match BuyTokens struct exactly
  const keys = [
    { pubkey: accounts.global, isSigner: false, isWritable: true },                    // 1. global
    { pubkey: accounts.feeRecipient, isSigner: false, isWritable: true },             // 2. fee_recipient
    { pubkey: accounts.bondingCurve, isSigner: false, isWritable: true },             // 3. bonding_curve
    { pubkey: accounts.associatedBondingCurve, isSigner: false, isWritable: true },  // 4. associated_bonding_curve
    { pubkey: accounts.associatedUser, isSigner: false, isWritable: true },           // 5. associated_user
    { pubkey: accounts.user, isSigner: true, isWritable: true },                      // 6. user
    { pubkey: accounts.creator, isSigner: false, isWritable: true },                  // 7. creator
    { pubkey: accounts.platformTreasury, isSigner: false, isWritable: true },        // 8. platform_treasury
    { pubkey: accounts.mint, isSigner: false, isWritable: true },                     // 9. mint
    { pubkey: accounts.systemProgram, isSigner: false, isWritable: false },           // 10. system_program
    { pubkey: accounts.tokenProgram, isSigner: false, isWritable: false },            // 11. token_program
    { pubkey: accounts.associatedTokenProgram, isSigner: false, isWritable: false }, // 12. associated_token_program
    { pubkey: accounts.rent, isSigner: false, isWritable: false }                     // 13. rent
  ];

  return new TransactionInstruction({
    keys,
    programId: PROGRAM_ID,
    data
  });
};

const createSellInstruction = (accounts) => {
  const data = Buffer.alloc(8 + 8 + 8);
  SELL_DISCRIMINATOR.copy(data, 0);
  data.writeBigUInt64LE(BigInt(accounts.amount), 8);
  data.writeBigUInt64LE(BigInt(accounts.minSolReceived), 16);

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
    { pubkey: accounts.platformWallet, isSigner: false, isWritable: true },
    { pubkey: accounts.platformTokenCustody, isSigner: false, isWritable: true },
    { pubkey: accounts.platformWsolAccount, isSigner: false, isWritable: true },
    { pubkey: accounts.platformLpCustody, isSigner: false, isWritable: true },
    { pubkey: accounts.migrationAuthority, isSigner: false, isWritable: false },
    { pubkey: accounts.trustxProgram, isSigner: false, isWritable: false },
    { pubkey: accounts.trustxAmmConfig, isSigner: false, isWritable: false },
    { pubkey: accounts.trustxPool, isSigner: false, isWritable: true },
    { pubkey: accounts.trustxLpMint, isSigner: false, isWritable: true },
    { pubkey: accounts.systemProgram, isSigner: false, isWritable: false },
    { pubkey: accounts.tokenProgram, isSigner: false, isWritable: false },
    { pubkey: accounts.rent, isSigner: false, isWritable: false }
  ];

  return new TransactionInstruction({
    keys,
    programId: PROGRAM_ID,
    data
  });
};

export const executeTransaction = async (connection, signedTransaction) => {
  const signature = await connection.sendRawTransaction(signedTransaction.serialize(), {
    skipPreflight: false,
    preflightCommitment: 'confirmed',
    maxRetries: 3
  });
  await connection.confirmTransaction(signature, 'confirmed');
  return signature;
};

// ==================== RAYDIUM-STYLE MULTI-TRANSACTION SYSTEM ====================

// Exactly like Raydium's MultiTxExecuteParam
export const MultiTxExecuteParam = {
  skipPreflight: false,
  recentBlockHash: null,
  sendAndConfirm: false,
  notSendToRpc: false,
  sequentially: false,        // Raydium's sequential execution flag
  skipTxCount: 0,
  onTxUpdate: null // Raydium's progress callback
};

export const TxUpdateParams = {
  txId: '',
  status: 'sent', // 'success' | 'error' | 'sent'
  signedTx: null
};

// Trustfun's signAllTransactions implementation (exactly like Raydium)
const createSignAllTransactions = (walletType, userId, tokenAddress, connection) => {
  return async (transactions) => {
    const provider = window.phantom?.solana || window.solana;
    if (walletType === 'phantom' && provider) {
      // Phantom wallet signing - sign each transaction individually (exactly like Raydium's external wallet)
      const signedTransactions = [];
      for (const tx of transactions) {
        const signedTx = await provider.signTransaction(tx);
        signedTransactions.push(signedTx);
      }
      return signedTransactions;

    } else if (walletType === 'custodial' && userId && tokenAddress) {
      // Custodial wallet WebSocket signing - sign each transaction individually (exactly like Raydium's external wallet)
      const signedTransactions = [];
      for (const tx of transactions) {
        const transactionData = tx.serialize({
          requireAllSignatures: false,
          verifySignatures: false
        }).toString('base64');

        const result = await websocketSigningClient.signTransaction(
          transactionData,
          userId,
          tokenAddress
        );

        // Backend returns the fully signed transaction as base64
        // Deserialize it back to a proper signed Transaction object (exactly like Raydium expects)
        const signedTxBuffer = Buffer.from(result.signedTransaction, 'base64');
        const signedTx = Transaction.from(signedTxBuffer);

        signedTransactions.push(signedTx);
      }
      return signedTransactions;

    } else {
      throw new Error('No valid wallet configuration for signAllTransactions');
    }
  };
};

// Build multi-transaction batch (exactly like Raydium's buildMultiTx)
export const buildMultiTransaction = (
  transactions,
  connection,
  walletType = 'phantom',
  userId = null,
  tokenAddress = null
) => {
  // Create signAllTransactions function (exactly like Raydium)
  const signAllTransactions = createSignAllTransactions(walletType, userId, tokenAddress, connection);

  return {
    transactions: transactions,
    signers: [], // Raydium style - empty signers for external signing
    execute: async (executeParams) => {
      const {
        sequentially,
        onTxUpdate,
        skipTxCount = 0,
        skipPreflight = true,
        sendAndConfirm = false
      } = executeParams || {};

      // Exactly like Raydium's execute logic
      const results = [];
      let processedTxs = [];

      if (sequentially) {
        // Execute transactions one by one (exactly like Raydium)
        let i = 0;
        for (const tx of transactions) {
          ++i;
          if (i <= skipTxCount) {
            processedTxs.push({ txId: "", status: "success", signedTx: tx });
            continue;
          }

          try {
            // Use signAllTransactions for both wallet types (exactly like Raydium)
            const signedTxs = await signAllTransactions([tx]);
            const signedTx = signedTxs[0];

            let txId;
            if (sendAndConfirm) {
              // Use sendAndConfirmTransaction (exactly like Raydium)
              txId = await connection.sendAndConfirmTransaction(signedTx, [], { skipPreflight });
            } else {
              txId = await connection.sendRawTransaction(signedTx.serialize(), { skipPreflight });
            }

            const result = { txId, status: sendAndConfirm ? "success" : "sent", signedTx };
            processedTxs.push(result);
            onTxUpdate?.([...processedTxs]);

            results.push(txId);
          } catch (error) {
            const result = { txId: "", status: "error", signedTx: tx, error };
            processedTxs.push(result);
            onTxUpdate?.([...processedTxs]);
            throw error;
          }
        }
      } else {
        // Parallel execution (exactly like Raydium)
        const promises = transactions.map(async (tx, index) => {
          if (index < skipTxCount) {
            processedTxs.push({ txId: "", status: "success", signedTx: tx });
            return "";
          }

          try {
            // Use signAllTransactions for both wallet types (exactly like Raydium)
            const signedTxs = await signAllTransactions([tx]);
            const signedTx = signedTxs[0];

            let txId;
            if (sendAndConfirm) {
              txId = await connection.sendAndConfirmTransaction(signedTx, [], { skipPreflight });
            } else {
              txId = await connection.sendRawTransaction(signedTx.serialize(), { skipPreflight });
            }

            const result = { txId, status: sendAndConfirm ? "success" : "sent", signedTx };
            processedTxs.push(result);
            onTxUpdate?.([...processedTxs]);

            return txId;
          } catch (error) {
            const result = { txId: "", status: "error", signedTx: tx, error };
            processedTxs.push(result);
            onTxUpdate?.([...processedTxs]);
            throw error;
          }
        });

        results.push(...await Promise.all(promises));
      }

      return { txIds: results, signedTxs: transactions };
    }
  };
};

// Build batch buy transactions (exactly like Raydium's approach)
export const buildBatchBuy = async (amounts, slippage, tokenInfo, buyer, connection, walletType = 'phantom', userId = null, tokenAddress = null) => {
  const transactions = [];
  const tokenAddr = tokenAddress || tokenInfo?.address;

  for (const amount of amounts) {
    const { transaction } = await buildBuyTransaction({
      mint: tokenInfo?.mint || tokenAddr,
      amount: Number(amount),
      slippage: Number(slippage),
      buyer: buyer,
      tokenInfo,
      connection: connection
    });
    transactions.push(transaction);
  }

  return buildMultiTransaction(transactions, connection, walletType, userId, tokenAddr);
};

// Build batch sell transactions (exactly like Raydium's approach)
export const buildBatchSell = async (amounts, slippage, tokenInfo, seller, connection, walletType = 'phantom', userId = null, tokenAddress = null) => {
  const transactions = [];
  const tokenAddr = tokenAddress || tokenInfo?.address;

  for (const amount of amounts) {
    const { transaction } = await buildSellTransaction({
      mint: tokenInfo?.mint || tokenAddr,
      tokenAmount: Number(amount),
      slippage: Number(slippage),
      seller: seller,
      tokenInfo,
      connection: connection
    });
    transactions.push(transaction);
  }

  return buildMultiTransaction(transactions, connection, walletType, userId, tokenAddr);
};
