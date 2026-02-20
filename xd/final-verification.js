const { Connection } = require('@solana/web3.js');

const RPC_ENDPOINT = 'https://api.mainnet-beta.solana.com';
const connection = new Connection(RPC_ENDPOINT, 'confirmed');

const Trustfun_NEW = '3CDQWdzzJa3ttZ2yBmB7osEiUwvM9fRPVGimp7pDoi6mNZw52QAXmo13pC2RQ11yS7b6qyy9R7rs4rH4M1Q1ehAp';
const BONKFUN = '3VkSdikjzHq6c95LyHjw27LKbru9tDfxyfFCTxncNF47yvTuDfX9n4a4drZuRhxoe4UE8gW4r55HgmmAJ1MXozku';

async function compareBoth() {
    console.log('\n🔍 FINAL VERIFICATION: Trustfun (NEW) vs BonkFun\n');

    for (const [name, txSig] of [['Trustfun (NEW)', Trustfun_NEW], ['BonkFun', BONKFUN]]) {
        const tx = await connection.getTransaction(txSig, {
            maxSupportedTransactionVersion: 0,
            commitment: 'confirmed'
        });

        const accountKeys = tx.transaction.message.staticAccountKeys || tx.transaction.message.accountKeys;
        const instructions = tx.transaction.message.compiledInstructions || tx.transaction.message.instructions;

        console.log(`${name}:`);

        instructions.forEach((ix) => {
            const programId = accountKeys[ix.programIdIndex];
            const programIdStr = programId.toBase58 ? programId.toBase58() : programId;

            if (programIdStr === 'ComputeBudget111111111111111111111111111111') {
                const data = Buffer.from(ix.data);
                const discriminator = data[0];

                if (discriminator === 2) {
                    const units = data.readUInt32LE(1);
                    console.log(`  ✅ Compute Units: ${units.toLocaleString()}`);
                } else if (discriminator === 3) {
                    const microLamports = data.readBigUInt64LE(1);
                    console.log(`  ✅ Priority Fee: ${microLamports.toLocaleString()} microLamports`);
                }
            }
        });
        console.log();
    }

    console.log('✅ If values match, Phantom warnings should be gone!\n');
}

compareBoth()
    .then(() => process.exit(0))
    .catch(err => {
        console.error('Error:', err);
        process.exit(1);
    });
