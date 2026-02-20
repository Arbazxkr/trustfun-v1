import * as anchor from "@coral-xyz/anchor";
import { PublicKey, SystemProgram, SYSVAR_RENT_PUBKEY } from "@solana/web3.js";
import { Program } from "@coral-xyz/anchor";
import fs from "fs";
import path from "path";

async function main() {
  // Configure client
  const provider = anchor.AnchorProvider.env();
  anchor.setProvider(provider);

  const wallet = provider.wallet as anchor.Wallet;

  console.log("🚀 Starting TrustX deployment...");

  // Load the program
  const programId = new PublicKey("BTfxP8XdcbRS77kZ874zaGFLbAoSMLPxfrazJ2irWhHN");
  const idl = JSON.parse(fs.readFileSync(path.join(__dirname, "TrustX/target/idl/trustx.json"), "utf8"));

  const program = new Program(idl, programId, provider);

  console.log("Program ID:", programId.toString());
  console.log("Deployer:", wallet.publicKey.toString());

  try {
    // Check if program is deployed
    const programInfo = await provider.connection.getAccountInfo(programId);

    if (programInfo) {
      console.log("✅ TrustX program already deployed");

      // Create AmmConfig
      console.log("📊 Creating AmmConfig...");

      const ammConfigIndex = 0;
      const tradeFeeRate = 10000; // 1% = 10,000 / 1,000,000 basis points (matches TrustX TOTAL_FEE_RATE)
      const protocolFeeRate = 4000; // 0.4% = 4,000 / 1,000,000 basis points (matches TrustX PLATFORM_FEE_RATE)
      const fundFeeRate = 0; // No fund fee (matches TrustX)
      const createPoolFee = anchor.web3.LAMPORTS_PER_SOL / 1000; // 0.001 SOL
      const creatorFeeRate = 6000; // 0.6% = 6,000 / 1,000,000 basis points (matches TrustX CREATOR_FEE_RATE)

      const [ammConfig] = PublicKey.findProgramAddressSync(
        [Buffer.from("amm_config"), Buffer.from([ammConfigIndex])],
        program.programId
      );

      console.log("AmmConfig address:", ammConfig.toString());

      await program.methods
        .createAmmConfig(
          ammConfigIndex,
          new anchor.BN(tradeFeeRate),
          new anchor.BN(protocolFeeRate),
          new anchor.BN(fundFeeRate),
          new anchor.BN(createPoolFee),
          new anchor.BN(creatorFeeRate)
        )
        .accounts({
          admin: wallet.publicKey,
          ammConfig: ammConfig,
          systemProgram: SystemProgram.programId,
          rent: SYSVAR_RENT_PUBKEY,
        })
        .rpc();

      console.log("✅ AmmConfig created successfully!");

    } else {
      console.log("📦 TrustX program not deployed. Please deploy it first.");
    }

  } catch (error) {
    console.error("❌ Error:", error);
  }
}

main().catch(console.error);
