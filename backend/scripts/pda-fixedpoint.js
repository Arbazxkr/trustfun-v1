// Compute a consistent pair of PDAs for (bonding_curve, mint) that satisfy:
// bonding_curve = PDA(["bonding_curve", mint]) and mint = PDA(["mint", bonding_curve])
// If convergence is not reached in a few iterations, we try multiple random seeds.

import { PublicKey, Keypair } from '@solana/web3.js';

const PROGRAM_ID = new PublicKey('2vxgwXFWX623e4TimDmpiNm87BYZs5deQEhRzoZPHVrc');

async function deriveBondingCurve(mint) {
  const [pda] = PublicKey.findProgramAddressSync([Buffer.from('bonding_curve'), mint.toBuffer()], PROGRAM_ID);
  return pda;
}

async function deriveMint(bondingCurve) {
  const [pda] = PublicKey.findProgramAddressSync([Buffer.from('mint'), bondingCurve.toBuffer()], PROGRAM_ID);
  return pda;
}

async function findFixedPoint(iterations = 32, attempts = 64) {
  for (let attempt = 0; attempt < attempts; attempt++) {
    let mint = Keypair.generate().publicKey;
    let lastMint = null;
    for (let i = 0; i < iterations; i++) {
      const bondingCurve = await deriveBondingCurve(mint);
      const newMint = await deriveMint(bondingCurve);
      if (newMint.equals(mint)) {
        return { mint, bondingCurve, iterations: i + 1, attempt };
      }
      lastMint = mint;
      mint = newMint;
    }
  }
  return null;
}

(async () => {
  const res = await findFixedPoint();
  if (!res) {
    process.exit(1);
  }
})();

