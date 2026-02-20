const { Connection, PublicKey } = require('@solana/web3.js');
const { TOKEN_PROGRAM_ID } = require('@solana/spl-token');
const BN = require('bn.js');

async function checkTrustfunToken() {
  const connection = new Connection('https://mainnet.helius-rpc.com/?api-key=27c7be83-a1d6-4853-aea0-84780643f593', 'confirmed');
  const mint = new PublicKey('dVx6CV4VffkQzKVLJdh3zgsvH7cK8LztJ7gGPyWGqdr');

  try {
    console.log('Checking Trustfun token:', mint.toString());

    // Get mint account info
    const mintAccount = await connection.getAccountInfo(mint);
    if (mintAccount) {
      console.log('Mint account data length:', mintAccount.data.length);
      console.log('Mint account lamports:', mintAccount.lamports);
    } else {
      console.log('Mint account not found');
    }

    // Calculate bonding curve address
    const Trustfun_PROGRAM_ID = new PublicKey('2vxgwXFWX623e4TimDmpiNm87BYZs5deQEhRzoZPHVrc');
    const [bondingCurve] = PublicKey.findProgramAddressSync(
      [Buffer.from('bonding_curve'), mint.toBuffer()],
      Trustfun_PROGRAM_ID
    );

    console.log('Bonding curve address:', bondingCurve.toString());

    // Get bonding curve account
    const bondingCurveAccount = await connection.getAccountInfo(bondingCurve);
    if (bondingCurveAccount) {
      console.log('Bonding curve account exists!');
      console.log('Data length:', bondingCurveAccount.data.length);

      // Parse bonding curve data (simplified)
      const data = bondingCurveAccount.data;
      const realTokenReserves = new BN(data.slice(0, 8), 'le');
      const realSolReserves = new BN(data.slice(8, 16), 'le');
      const currentSolInvested = new BN(data.slice(16, 24), 'le');
      const complete = data[24] === 1;

      console.log('Bonding curve data:');
      console.log('- Real token reserves:', realTokenReserves.toString());
      console.log('- Real SOL reserves:', realSolReserves.toString());
      console.log('- Current SOL invested:', currentSolInvested.toString());
      console.log('- Complete:', complete);
    } else {
      console.log('Bonding curve account does not exist');
    }

    // Get token accounts
    const tokenAccounts = await connection.getProgramAccounts(TOKEN_PROGRAM_ID, {
      filters: [
        {
          dataSize: 165,
        },
        {
          memcmp: {
            offset: 0,
            bytes: mint.toString(),
          },
        },
      ],
    });

    console.log('\nToken accounts:');
    for (const account of tokenAccounts) {
      const accountInfo = await getAccount(connection, account.account.owner);
      console.log('- Account:', account.pubkey.toString());
      console.log('  Balance:', accountInfo.amount.toString());
      console.log('  Owner:', accountInfo.owner.toString());
    }

  } catch (error) {
    console.error('Error checking Trustfun token:', error.message);
  }
}

checkTrustfunToken();
