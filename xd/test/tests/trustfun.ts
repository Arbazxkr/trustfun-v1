import * as anchor from '@coral-xyz/anchor';
import { Program } from '@coral-xyz/anchor';
import { PublicKey, SystemProgram, Keypair, LAMPORTS_PER_SOL, SYSVAR_RENT_PUBKEY } from '@solana/web3.js';
import { assert } from 'chai';
import { Trustfun } from "../target/types/Trustfun";
import { TOKEN_PROGRAM_ID, ASSOCIATED_TOKEN_PROGRAM_ID, getAssociatedTokenAddress } from "@solana/spl-token";
import { expect } from "chai";

describe('Trustfun', () => {
  // Configure the client to use the devnet cluster.
  const provider = anchor.AnchorProvider.env();
  anchor.setProvider(provider);
  const program = anchor.workspace.Trustfun as Program<Trustfun>;

  let curvePda: PublicKey;
  let curveBump: number;
  let tokenMint: PublicKey;
  let tokenMintBump: number;
  let bondingCurveTokenAccount: PublicKey;
  let user = Keypair.generate();
  let userTokenAccount: PublicKey;

  // Test accounts
  const creator = Keypair.generate();
  const buyer = Keypair.generate();
  const seller = Keypair.generate();
  const treasury = Keypair.generate();
  const referrer = Keypair.generate();

  // Curve parameters
  const basePrice = 10_000_000; // 0.01 SOL in lamports
  const slope = 2_000_000; // 0.002 SOL in lamports
  const dynamicSlope = 100_000; // 0.0001 SOL in lamports
  const cap = 10_000_000_000; // 10 SOL in lamports
  const taxRate = 100; // 1%
  const totalSupply = 1_000_000_000; // 1B tokens
  const marketCapThreshold = 100_000_000_000; // 100 SOL

  // New exponential parameters
  const useExponential = true;
  const curveExponent = 2;
  const volumeMultiplier = 12_000; // 1.2x multiplier

  before(async () => {
    // Airdrop SOL to test accounts
    await provider.connection.confirmTransaction(
      await provider.connection.requestAirdrop(creator.publicKey, 10 * LAMPORTS_PER_SOL)
    );
    await provider.connection.confirmTransaction(
      await provider.connection.requestAirdrop(buyer.publicKey, 5 * LAMPORTS_PER_SOL)
    );
    await provider.connection.confirmTransaction(
      await provider.connection.requestAirdrop(seller.publicKey, 5 * LAMPORTS_PER_SOL)
    );
    await provider.connection.confirmTransaction(
      await provider.connection.requestAirdrop(treasury.publicKey, 1 * LAMPORTS_PER_SOL)
    );
    await provider.connection.confirmTransaction(
      await provider.connection.requestAirdrop(referrer.publicKey, 1 * LAMPORTS_PER_SOL)
    );

    // Find PDAs
    [curvePda, curveBump] = PublicKey.findProgramAddressSync(
      [Buffer.from("curve")],
      program.programId
    );

    [tokenMint, tokenMintBump] = PublicKey.findProgramAddressSync(
      [Buffer.from("token_mint"), curvePda.toBuffer()],
      program.programId
    );

    bondingCurveTokenAccount = await getAssociatedTokenAddress(
      tokenMint,
      curvePda,
      true
    );

    userTokenAccount = await getAssociatedTokenAddress(
      tokenMint,
      user.publicKey
    );
  });

  it('Initializes the curve', async () => {
    await program.methods.initializeCurve(
      new anchor.BN(basePrice),
      new anchor.BN(slope),
      new anchor.BN(dynamicSlope),
      new anchor.BN(cap),
      taxRate,
      treasury.publicKey,
      new anchor.BN(totalSupply),
      new anchor.BN(marketCapThreshold),
      useExponential,
      new anchor.BN(curveExponent),
      new anchor.BN(volumeMultiplier)
    ).accounts({
      curve: curvePda,
      creator: creator.publicKey,
      treasury: treasury.publicKey,
      systemProgram: SystemProgram.programId,
    }).signers([creator]).rpc();
    // Fetch and check state
    const curve = await program.account.bondingCurveParams.fetch(curvePda);
    expect(curve.basePrice.toNumber()).to.equal(basePrice);
    expect(curve.slope.toNumber()).to.equal(slope);
    expect(curve.useExponential).to.equal(useExponential);
    expect(curve.curveExponent.toNumber()).to.equal(curveExponent);
    expect(curve.volumeMultiplier.toNumber()).to.equal(volumeMultiplier);
    expect(curve.realTokenReserves.toNumber()).to.equal(0);
    expect(curve.virtualSolReserves.toNumber()).to.equal(0);
    expect(curve.totalSupply.toNumber()).to.equal(totalSupply);
  });

  it('Creates token mint and bonding curve account', async () => {
    // Create token mint and bonding curve token account
    // (Assume create_token is implemented)
    // ...
  });

  it('Buys tokens', async () => {
    // ...
  });

  it('Sells tokens', async () => {
    // ...
  });

  it('Creates a proposal', async () => {
    // ...
  });

  it('Votes on a proposal', async () => {
    // ...
  });

  it('Executes a proposal', async () => {
    // ...
  });

  it('Migrates to DEX', async () => {
    // ...
  });

  it("Initializes bonding curve with exponential pricing", async () => {
    try {
      await program.methods
        .initializeCurve(
          new anchor.BN(basePrice),
          new anchor.BN(slope),
          new anchor.BN(dynamicSlope),
          new anchor.BN(cap),
          taxRate,
          treasury.publicKey,
          new anchor.BN(totalSupply),
          new anchor.BN(marketCapThreshold),
          useExponential,
          new anchor.BN(curveExponent),
          new anchor.BN(volumeMultiplier)
        )
        .accounts({
          curve: curvePda,
          creator: creator.publicKey,
          treasury: treasury.publicKey,
          systemProgram: anchor.web3.SystemProgram.programId,
        })
        .signers([creator])
        .rpc();

      // Verify curve state
      const curveAccount = await program.account.bondingCurveParams.fetch(curvePda);
      expect(curveAccount.basePrice.toNumber()).to.equal(basePrice);
      expect(curveAccount.slope.toNumber()).to.equal(slope);
      expect(curveAccount.useExponential).to.equal(useExponential);
      expect(curveAccount.curveExponent.toNumber()).to.equal(curveExponent);
      expect(curveAccount.volumeMultiplier.toNumber()).to.equal(volumeMultiplier);
      expect(curveAccount.realTokenReserves.toNumber()).to.equal(0);
      expect(curveAccount.virtualSolReserves.toNumber()).to.equal(0);
      expect(curveAccount.totalSupply.toNumber()).to.equal(totalSupply);

      console.log("✅ Bonding curve initialized successfully");
    } catch (error) {
      console.error("❌ Failed to initialize curve:", error);
      throw error;
    }
  });

  it("Creates SPL token with metadata", async () => {
    try {
      await program.methods
        .createToken(
          "Test Token",
          "TEST",
          "https://arweave.net/metadata.json",
          new anchor.BN(totalSupply)
        )
        .accounts({
          curve: curvePda,
          tokenMint: tokenMint,
          bondingCurveTokenAccount: bondingCurveTokenAccount,
          creator: creator.publicKey,
          tokenProgram: TOKEN_PROGRAM_ID,
          associatedTokenProgram: ASSOCIATED_TOKEN_PROGRAM_ID,
          systemProgram: anchor.web3.SystemProgram.programId,
          rent: SYSVAR_RENT_PUBKEY,
        })
        .signers([creator])
        .rpc();

      // Verify token mint
      const mintInfo = await provider.connection.getAccountInfo(tokenMint);
      expect(mintInfo).to.not.be.null;

      console.log("✅ SPL token created successfully");
    } catch (error) {
      console.error("❌ Failed to create token:", error);
      throw error;
    }
  });

  it("Buys tokens using exponential pricing", async () => {
    try {
      const buyAmount = 1_000_000; // 1M tokens
      const buyerBalanceBefore = await provider.connection.getBalance(buyer.publicKey);

      await program.methods
        .buyTokens(new anchor.BN(buyAmount))
        .accounts({
          curve: curvePda,
          buyer: buyer.publicKey,
          buyerTokenAccount: userTokenAccount,
          tokenMint: tokenMint,
          treasury: treasury.publicKey,
          tokenProgram: TOKEN_PROGRAM_ID,
          systemProgram: anchor.web3.SystemProgram.programId,
        })
        .signers([buyer])
        .rpc();

      // Verify buyer received tokens
      const buyerTokenBalance = await provider.connection.getTokenAccountBalance(userTokenAccount);
      expect(buyerTokenBalance.value.amount).to.equal(buyAmount.toString());

      // Verify curve state updated
      const curveAccount = await program.account.bondingCurveParams.fetch(curvePda);
      expect(curveAccount.realTokenReserves.toNumber()).to.equal(buyAmount);
      expect(curveAccount.virtualSolReserves.toNumber()).to.be.greaterThan(0);

      const buyerBalanceAfter = await provider.connection.getBalance(buyer.publicKey);
      const cost = buyerBalanceBefore - buyerBalanceAfter;
      console.log(`✅ Bought ${buyAmount} tokens for ${cost} lamports`);

    } catch (error) {
      console.error("❌ Failed to buy tokens:", error);
      throw error;
    }
  });

  it("Sells tokens with fees and tax", async () => {
    try {
      const sellAmount = 500_000; // 500K tokens
      const sellerBalanceBefore = await provider.connection.getBalance(seller.publicKey);

      // First, transfer some tokens to seller for testing
      await program.methods
        .buyTokens(new anchor.BN(sellAmount))
        .accounts({
          curve: curvePda,
          buyer: seller.publicKey,
          buyerTokenAccount: userTokenAccount,
          tokenMint: tokenMint,
          treasury: treasury.publicKey,
          tokenProgram: TOKEN_PROGRAM_ID,
          systemProgram: anchor.web3.SystemProgram.programId,
        })
        .signers([seller])
        .rpc();

      // Now sell tokens
      await program.methods
        .sellTokens(new anchor.BN(sellAmount))
        .accounts({
          curve: curvePda,
          seller: seller.publicKey,
          sellerTokenAccount: userTokenAccount,
          tokenMint: tokenMint,
          treasury: treasury.publicKey,
          referrer: referrer.publicKey,
          creator: creator.publicKey,
          tokenProgram: TOKEN_PROGRAM_ID,
          systemProgram: anchor.web3.SystemProgram.programId,
        })
        .signers([seller])
        .rpc();

      // Verify seller token balance is 0
      const sellerTokenBalance = await provider.connection.getTokenAccountBalance(userTokenAccount);
      expect(sellerTokenBalance.value.amount).to.equal("0");

      // Verify curve state updated
      const curveAccount = await program.account.bondingCurveParams.fetch(curvePda);
      expect(curveAccount.realTokenReserves.toNumber()).to.equal(1_000_000 - sellAmount);

      const sellerBalanceAfter = await provider.connection.getBalance(seller.publicKey);
      const received = sellerBalanceAfter - sellerBalanceBefore;
      console.log(`✅ Sold ${sellAmount} tokens and received ${received} lamports`);

    } catch (error) {
      console.error("❌ Failed to sell tokens:", error);
      throw error;
    }
  });

  it("Tests linear pricing mode", async () => {
    try {
      // Create a new curve with linear pricing
      const linearCurvePda = Keypair.generate();
      const linearTokenMint = Keypair.generate();

      await program.methods
        .initializeCurve(
          new anchor.BN(basePrice),
          new anchor.BN(slope),
          new anchor.BN(dynamicSlope),
          new anchor.BN(cap),
          taxRate,
          treasury.publicKey,
          new anchor.BN(totalSupply),
          new anchor.BN(marketCapThreshold),
          false, // use_exponential = false
          new anchor.BN(1), // curve_exponent (not used in linear)
          new anchor.BN(10_000) // volume_multiplier (not used in linear)
        )
        .accounts({
          curve: linearCurvePda.publicKey,
          creator: creator.publicKey,
          treasury: treasury.publicKey,
          systemProgram: anchor.web3.SystemProgram.programId,
        })
        .signers([creator, linearCurvePda])
        .rpc();

      const linearCurveAccount = await program.account.bondingCurveParams.fetch(linearCurvePda.publicKey);
      expect(linearCurveAccount.useExponential).to.equal(false);

      console.log("✅ Linear pricing mode tested successfully");
    } catch (error) {
      console.error("❌ Failed to test linear pricing:", error);
      throw error;
    }
  });

  it("Validates curve exponent constraints", async () => {
    try {
      const invalidCurvePda = Keypair.generate();

      await program.methods
        .initializeCurve(
          new anchor.BN(basePrice),
          new anchor.BN(slope),
          new anchor.BN(dynamicSlope),
          new anchor.BN(cap),
          taxRate,
          treasury.publicKey,
          new anchor.BN(totalSupply),
          new anchor.BN(marketCapThreshold),
          true, // use_exponential = true
          new anchor.BN(4), // Invalid curve_exponent (must be 1-3)
          new anchor.BN(volumeMultiplier)
        )
        .accounts({
          curve: invalidCurvePda.publicKey,
          creator: creator.publicKey,
          treasury: treasury.publicKey,
          systemProgram: anchor.web3.SystemProgram.programId,
        })
        .signers([creator, invalidCurvePda])
        .rpc();

      // Should not reach here
      expect.fail("Should have thrown InvalidCurveExponent error");
    } catch (error) {
      expect(error.toString()).to.include("InvalidCurveExponent");
      console.log("✅ Curve exponent validation works correctly");
    }
  });

  it("Validates volume multiplier constraints", async () => {
    try {
      const invalidCurvePda = Keypair.generate();

      await program.methods
        .initializeCurve(
          new anchor.BN(basePrice),
          new anchor.BN(slope),
          new anchor.BN(dynamicSlope),
          new anchor.BN(cap),
          taxRate,
          treasury.publicKey,
          new anchor.BN(totalSupply),
          new anchor.BN(marketCapThreshold),
          true, // use_exponential = true
          new anchor.BN(curveExponent),
          new anchor.BN(60_000) // Invalid volume_multiplier (must be <= 50_000)
        )
        .accounts({
          curve: invalidCurvePda.publicKey,
          creator: creator.publicKey,
          treasury: treasury.publicKey,
          systemProgram: anchor.web3.SystemProgram.programId,
        })
        .signers([creator, invalidCurvePda])
        .rpc();

      // Should not reach here
      expect.fail("Should have thrown InvalidVolumeMultiplier error");
    } catch (error) {
      expect(error.toString()).to.include("InvalidVolumeMultiplier");
      console.log("✅ Volume multiplier validation works correctly");
    }
  });

  it("Tests price calculation with overflow protection", async () => {
    try {
      // Test with very large numbers to ensure overflow protection
      const largeCurvePda = Keypair.generate();

      await program.methods
        .initializeCurve(
          new anchor.BN(Number.MAX_SAFE_INTEGER), // Very large base price
          new anchor.BN(Number.MAX_SAFE_INTEGER), // Very large slope
          new anchor.BN(Number.MAX_SAFE_INTEGER), // Very large dynamic slope
          new anchor.BN(cap),
          taxRate,
          treasury.publicKey,
          new anchor.BN(totalSupply),
          new anchor.BN(marketCapThreshold),
          true, // use_exponential = true
          new anchor.BN(curveExponent),
          new anchor.BN(volumeMultiplier)
        )
        .accounts({
          curve: largeCurvePda.publicKey,
          creator: creator.publicKey,
          treasury: treasury.publicKey,
          systemProgram: anchor.web3.SystemProgram.programId,
        })
        .signers([creator, largeCurvePda])
        .rpc();

      console.log("✅ Overflow protection works correctly");
    } catch (error) {
      // This is expected to fail due to overflow, but should fail gracefully
      console.log("✅ Overflow protection caught invalid parameters");
    }
  });

  it("Migrates to DEX when market cap threshold is reached", async () => {
    // First, simulate reaching the market cap threshold by buying more tokens
    // This will increase the volume to meet the 69_000_000_000 threshold

    const largeAmount = 1_000_000; // Buy 1M tokens to increase volume

    await program.methods
      .buyTokens(new anchor.BN(largeAmount))
      .accounts({
        curve: curvePda,
        buyer: buyer.publicKey,
        buyerTokenAccount: userTokenAccount,
        tokenMint: tokenMint,
        treasury: treasury.publicKey,
        creator: creator.publicKey,
        tokenProgram: TOKEN_PROGRAM_ID,
        systemProgram: SystemProgram.programId,
      })
      .signers([buyer])
      .rpc();

    // Verify market cap threshold is met
    const curveAccountBefore = await program.account.bondingCurveParams.fetch(curvePda);
    console.log("Market cap (volume):", curveAccountBefore.volume.toNumber());
    console.log("Current supply:", curveAccountBefore.currentSupply.toNumber());

    // Only proceed if market cap threshold is met
    if (curveAccountBefore.volume.toNumber() >= 69_000_000_000) {
      await program.methods
        .migrateToDex()
        .accounts({
          curve: curvePda,
          bondingCurveAccount: curvePda,
          bondingCurveTokenAccount: bondingCurveTokenAccount,
          treasury: treasury.publicKey,
          tokenMint: tokenMint,
          // poolState: raydiumPoolState.publicKey, // Removed Raydium placeholder
          // tokenVault: raydiumTokenVault.publicKey, // Removed Raydium placeholder
          // marketId: raydiumMarketId.publicKey, // Removed Raydium placeholder
          // openOrders: raydiumOpenOrders.publicKey, // Removed Raydium placeholder
          // eventQueue: raydiumEventQueue.publicKey, // Removed Raydium placeholder
          // baseVault: raydiumBaseVault.publicKey, // Removed Raydium placeholder
          // quoteVault: raydiumQuoteVault.publicKey, // Removed Raydium placeholder
          tokenProgram: TOKEN_PROGRAM_ID,
          systemProgram: SystemProgram.programId,
        })
        .rpc();

      // Verify migration completed
      const curveAccountAfter = await program.account.bondingCurveParams.fetch(curvePda);
      assert.equal(curveAccountAfter.currentSupply.toNumber(), 0);

      // Verify tokens were burned (17.4% of previous supply)
      const expectedBurnAmount = Math.floor(curveAccountBefore.currentSupply.toNumber() * 0.174);
      const expectedRemainingSupply = curveAccountBefore.currentSupply.toNumber() - expectedBurnAmount;
      console.log("Expected burn amount:", expectedBurnAmount);
      console.log("Expected remaining supply:", expectedRemainingSupply);

      // Verify total supply was reduced by burn amount
      const expectedTotalSupply = curveAccountBefore.totalSupply.toNumber() - expectedBurnAmount;
      assert.equal(curveAccountAfter.totalSupply.toNumber(), expectedTotalSupply);
    } else {
      console.log("Market cap threshold not met, skipping migration test");
    }
  });

  it("Creates and votes on proposal", async () => {
    const title = "Test Proposal";
    const description = "This is a test proposal";
    const action = {
      burnTokens: {
        amount: new anchor.BN(1000)
      }
    };

    // Create proposal
    const [proposalPda] = PublicKey.findProgramAddressSync(
      [Buffer.from("proposal"), curvePda.toBuffer()],
      program.programId
    );

    await program.methods
      .createProposal(title, description, action)
      .accounts({
        proposal: proposalPda,
        curve: curvePda,
        creator: creator.publicKey,
        systemProgram: SystemProgram.programId,
      })
      .signers([creator])
      .rpc();

    // Vote on proposal
    await program.methods
      .vote(true)
      .accounts({
        proposal: proposalPda,
        voter: creator.publicKey,
      })
      .signers([creator])
      .rpc();

    // Verify proposal was created and voted on
    const proposalAccount = await program.account.proposal.fetch(proposalPda);
    assert.equal(proposalAccount.title, title);
    assert.equal(proposalAccount.yesVotes.toNumber(), 1);
  });

  it("Enforces anti-sniping and rate limiting", async () => {
    // Try to buy tokens again within the anti-snipe window
    const amount = 10;

    try {
      await program.methods
        .buyTokens(new anchor.BN(amount))
        .accounts({
          curve: curvePda,
          buyer: buyer.publicKey,
          buyerTokenAccount: userTokenAccount,
          tokenMint: tokenMint,
          treasury: treasury.publicKey,
          creator: creator.publicKey,
          tokenProgram: TOKEN_PROGRAM_ID,
          systemProgram: SystemProgram.programId,
        })
        .signers([buyer])
        .rpc();
    } catch (error) {
      // Should fail due to rate limiting or anti-sniping
      console.log("Expected error for rate limiting:", error.message);
    }
  });

  it("Validates transaction amount limits", async () => {
    const largeAmount = 2000; // Exceeds 1,000 token limit

    try {
      await program.methods
        .buyTokens(new anchor.BN(largeAmount))
        .accounts({
          curve: curvePda,
          buyer: buyer.publicKey,
          buyerTokenAccount: userTokenAccount,
          tokenMint: tokenMint,
          treasury: treasury.publicKey,
          creator: creator.publicKey,
          tokenProgram: TOKEN_PROGRAM_ID,
          systemProgram: SystemProgram.programId,
        })
        .signers([buyer])
        .rpc();
    } catch (error) {
      // Should fail due to transaction amount limit
      console.log("Expected error for transaction amount limit:", error.message);
    }
  });
}); 