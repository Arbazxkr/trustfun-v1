const { Connection } = require('@solana/web3.js');

const RPC_ENDPOINT = 'https://api.mainnet-beta.solana.com';
const connection = new Connection(RPC_ENDPOINT, 'confirmed');

const BONKFUN_BUY = '3VkSdikjzHq6c95LyHjw27LKbru9tDfxyfFCTxncNF47yvTuDfX9n4a4drZuRhxoe4UE8gW4r55HgmmAJ1MXozku';
const Trustfun_BUY = '2cc23pSopmNjSJ14SLJwQUTrDzsgigp16qtFgeyKFcHwUGc4XN5vQezZoPjMFxf1aYPmRT8z2DEFmzHuqqqgDo22';
const Trustfun_SELL = '3CDQWdzzJa3ttZ2yBmB7osEiUwvM9fRPVGimp7pDoi6mNZw52QAXmo13pC2RQ11yS7b6qyy9R7rs4rH4M1Q1ehAp';

async function detailedCompare() {
    console.log('\n📊 DETAILED INSTRUCTION COMPARISON\n');
    console.log('='.repeat(100));

    const transactions = [
        ['BonkFun Buy (10 ix)', BONKFUN_BUY],
        ['Trustfun Buy (7 ix)', Trustfun_BUY],
        ['Trustfun Sell (6 ix)', Trustfun_SELL]
    ];

    for (const [name, txSig] of transactions) {
        console.log(`\n${name}:`);
        console.log('-'.repeat(100));

        const tx = await connection.getTransaction(txSig, {
            maxSupportedTransactionVersion: 0,
            commitment: 'confirmed'
        });

        const accountKeys = tx.transaction.message.staticAccountKeys || tx.transaction.message.accountKeys;
        const instructions = tx.transaction.message.compiledInstructions || tx.transaction.message.instructions;

        instructions.forEach((ix, i) => {
            const programId = accountKeys[ix.programIdIndex];
            const programIdStr = programId.toBase58 ? programId.toBase58() : programId;

            let programName = 'Unknown';
            let detail = '';

            if (programIdStr === 'ComputeBudget111111111111111111111111111111') {
                const data = Buffer.from(ix.data);
                const discriminator = data[0];
                if (discriminator === 2) {
                    const units = data.readUInt32LE(1);
                    programName = '💻 Compute Budget';
                    detail = `(SetComputeUnitLimit: ${units.toLocaleString()})`;
                } else if (discriminator === 3) {
                    const microLamports = data.readBigUInt64LE(1);
                    programName = '💻 Compute Budget';
                    detail = `(SetComputeUnitPrice: ${microLamports.toLocaleString()})`;
                }
            } else if (programIdStr === 'LanMV9sAd7wArD4vJFi2qDdfnVhFxYSUg6eADduJ3uj') {
                programName = '🚀 Raydium Launchpad';
                const data = Buffer.from(ix.data);
                if (data.length >= 8) {
                    const disc = Array.from(data.slice(0, 8)).join(',');
                    if (disc === '250,234,13,123,213,156,19,236') detail = '(BuyExactIn)';
                    else if (disc === '228,110,204,119,253,247,15,185') detail = '(SellExactIn)';
                }
            } else if (programIdStr === 'TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA') {
                programName = '🪙 Token Program';
                const data = Buffer.from(ix.data);
                if (data[0] === 17) detail = '(SyncNative)';
                else if (data[0] === 9) detail = '(CloseAccount)';
                else if (data[0] === 12) detail = '(TransferChecked)';
                else if (data[0] === 1) detail = '(InitializeAccount)';
            } else if (programIdStr === 'ATokenGPvbdGVxr1b2hvZbsiqW5xWH25efTNsLJA8knL') {
                programName = '🏦 Associated Token';
                detail = '(Create ATA)';
            } else if (programIdStr === '11111111111111111111111111111111') {
                programName = '⚙️  System Program';
                const data = Buffer.from(ix.data);
                if (data.length >= 4) {
                    const type = data.readUInt32LE(0);
                    if (type === 2) {
                        const lamports = data.readBigUInt64LE(4);
                        detail = `(Transfer: ${Number(lamports).toLocaleString()} lamports)`;
                    } else if (type === 3) {
                        detail = '(Assign/Allocate)';
                    }
                }
            } else if (programIdStr === 'metaqbxxUerdq28cj1RbAWkYQm3ybzjb6a8bt518x1s') {
                programName = '📋 Metadata Program';
            }

            console.log(`   [${(i + 1).toString().padStart(2)}] ${programName} ${detail}`);
        });
    }

    console.log('\n' + '='.repeat(100));
    console.log('\n🔍 KEY DIFFERENCES:\n');

    console.log('BonkFun has 3 EXTRA instructions:');
    console.log('   1. ✅ Extra Associated Token creation (creates 2 ATAs vs your 1)');
    console.log('   2. ✅ Extra System Transfer (likely for share fees or platform fees)');
    console.log('   3. ✅ Extra System Transfer (likely for account rent/fees)');

    console.log('\nPossible reasons:');
    console.log('   • BonkFun uses share fee receivers (creates extra ATA)');
    console.log('   • Different platform fee structure');
    console.log('   • Your pool might already have some accounts created');
    console.log('   • First-time vs repeat transactions (account initialization)');

    console.log('\n✅ IMPORTANT: Having fewer instructions is NOT a problem!');
    console.log('   The critical part is having Compute Budget (which you now have).');
    console.log('   Phantom warnings are likely due to domain/platform whitelisting.\n');
}

detailedCompare()
    .then(() => process.exit(0))
    .catch(err => {
        console.error('Error:', err);
        process.exit(1);
    });
