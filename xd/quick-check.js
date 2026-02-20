const { Connection } = require('@solana/web3.js');

const RPC_ENDPOINT = 'https://api.mainnet-beta.solana.com';
const connection = new Connection(RPC_ENDPOINT, 'confirmed');

const TX = '2cc23pSopmNjSJ14SLJwQUTrDzsgigp16qtFgeyKFcHwUGc4XN5vQezZoPjMFxf1aYPmRT8z2DEFmzHuqqqgDo22';

async function quickCheck(txSignature) {
    const tx = await connection.getTransaction(txSignature, {
        maxSupportedTransactionVersion: 0,
        commitment: 'confirmed'
    });

    if (!tx) {
        console.error('Transaction not found');
        return;
    }

    const accountKeys = tx.transaction.message.staticAccountKeys || tx.transaction.message.accountKeys;
    const instructions = tx.transaction.message.compiledInstructions || tx.transaction.message.instructions;

    console.log(`\n📊 Transaction: ${txSignature}`);
    console.log(`   Block Time: ${new Date(tx.blockTime * 1000).toLocaleString()}`);
    console.log(`   Instructions: ${instructions.length}`);
    console.log(`   Fee: ${tx.meta.fee} lamports\n`);

    let hasComputeBudget = false;

    instructions.forEach((ix, i) => {
        const programId = accountKeys[ix.programIdIndex];
        const programIdStr = programId.toBase58 ? programId.toBase58() : programId;

        let name = 'Unknown';
        if (programIdStr === 'ComputeBudget111111111111111111111111111111') {
            name = '💻 Compute Budget';
            hasComputeBudget = true;
        } else if (programIdStr === 'LanMV9sAd7wArD4vJFi2qDdfnVhFxYSUg6eADduJ3uj') {
            name = '🚀 Raydium Launchpad';
        } else if (programIdStr === 'TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA') {
            name = '🪙 Token Program';
        } else if (programIdStr === 'ATokenGPvbdGVxr1b2hvZbsiqW5xWH25efTNsLJA8knL') {
            name = '🏦 Associated Token';
        } else if (programIdStr === '11111111111111111111111111111111') {
            name = '⚙️  System Program';
        }

        console.log(`   [${i + 1}] ${name}`);
    });

    console.log(`\n${hasComputeBudget ? '✅' : '❌'} Compute Budget: ${hasComputeBudget ? 'PRESENT' : 'MISSING'}`);

    if (!hasComputeBudget) {
        console.log(`\n⚠️  THIS IS AN OLD TRANSACTION (before your code changes)!`);
        console.log(`   To test the fix, you need to make a NEW transaction:`);
        console.log(`   1. Do a new buy/sell transaction`);
        console.log(`   2. Share the new transaction signature`);
        console.log(`   3. We'll verify it has compute budget instructions\n`);
    } else {
        console.log(`\n✅ This transaction has compute budget - looking good!\n`);
    }
}

quickCheck(TX)
    .then(() => process.exit(0))
    .catch(err => {
        console.error('Error:', err);
        process.exit(1);
    });
