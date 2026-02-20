const { PublicKey } = require('@solana/web3.js');
const { findProgramAddressSync } = require('@solana/web3.js');

// Pump.fun program ID
const programId = new PublicKey('6EF8rrecthR5Dkzon8Nwu78hRvfCKubJ14M5uBEwF6P');

// Token mint
const mint = new PublicKey('7m5ck6UDyf781kg9AMufW3AzJjw6XXmD28i1eD1qpump');

// Derive bonding curve PDA using same seeds as Pump.fun
const [bondingCurvePDA] = findProgramAddressSync(
  [Buffer.from('bonding-curve'), mint.toBuffer()],
  programId
);

console.log('Bonding Curve PDA:', bondingCurvePDA.toString());

// Also derive associated bonding curve (ATA for the bonding curve)
const associatedTokenProgram = new PublicKey('ATokenGPvbdGVxr1b2hvZbsiqW5xWH25efTNsLJA8knL');
const tokenProgram = new PublicKey('TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA');

const [associatedBondingCurve] = findProgramAddressSync(
  [
    bondingCurvePDA.toBuffer(),
    tokenProgram.toBuffer(),
    mint.toBuffer()
  ],
  associatedTokenProgram
);

console.log('Associated Bonding Curve (ATA):', associatedBondingCurve.toString());
