const { Connection, PublicKey } = require('@solana/web3.js');
const bs58 = require('bs58');

const RPC_ENDPOINT = 'https://api.mainnet-beta.solana.com';
const connection = new Connection(RPC_ENDPOINT, 'confirmed');

const Trustfun_TX = '2ZCWFn9bqNJ5AaDLDAg62iXrLUZE8VbjVN7Z9EH5gT6yxuMpPdPaPk412CVergZ1oPYkARWEv2AxGmiFyp2AfPzd';
const BONKFUN_TX = 'kFVvQpsac8hb5UeA5PaaDcxiQgUNv6pZJNJhGm2b2Ni9aPTBqFuuTvZuvwvnsf59t7WvbZuphHKryQUz2Um6vVL';

async function analyzeTransaction(txSignature, name) {
    console.log(`\n${'='.repeat(80)}`);
    console.log(`📊 ANALYZING ${name} TRANSACTION`);
    console.log(`${'='.repeat(80)}\n`);

    try {
        const tx = await connection.getTransaction(txSignature, {
            maxSupportedTransactionVersion: 0,
            commitment: 'confirmed'
        });

        if (!tx) {
            console.error(`❌ Transaction not found: ${txSignature}`);
            return null;
        }

        console.log(`✅ Transaction Found`);
        console.log(`   Signature: ${txSignature}`);
        console.log(`   Slot: ${tx.slot}`);
        console.log(`   Block Time: ${new Date(tx.blockTime * 1000).toISOString()}`);

        // Transaction metadata
        console.log(`\n📋 TRANSACTION METADATA:`);
        console.log(`   Fee: ${tx.meta.fee} lamports`);
        console.log(`   Status: ${tx.meta.err ? '❌ FAILED' : '✅ SUCCESS'}`);

        if (tx.meta.err) {
            console.log(`   Error: ${JSON.stringify(tx.meta.err, null, 2)}`);
        }

        // Accounts involved
        console.log(`\n👥 ACCOUNTS (${tx.transaction.message.staticAccountKeys?.length || tx.transaction.message.accountKeys.length}):`);
        const accountKeys = tx.transaction.message.staticAccountKeys || tx.transaction.message.accountKeys;
        accountKeys.forEach((key, i) => {
            const pubkey = key.toBase58 ? key.toBase58() : key;
            const isSigner = tx.transaction.message.isAccountSigner(i);
            const isWritable = tx.transaction.message.isAccountWritable(i);
            console.log(`   [${i}] ${pubkey} ${isSigner ? '🔑 SIGNER' : ''} ${isWritable ? '✏️ WRITABLE' : ''}`);
        });

        // Instructions
        console.log(`\n📝 INSTRUCTIONS (${tx.transaction.message.compiledInstructions?.length || tx.transaction.message.instructions.length}):`);
        const instructions = tx.transaction.message.compiledInstructions || tx.transaction.message.instructions;

        instructions.forEach((ix, i) => {
            const programIdIndex = ix.programIdIndex;
            const programId = accountKeys[programIdIndex];
            const programIdStr = programId.toBase58 ? programId.toBase58() : programId;

            console.log(`\n   Instruction #${i}:`);
            console.log(`      Program: ${programIdStr}`);
            console.log(`      Accounts: ${ix.accountKeyIndexes?.length || ix.accounts?.length || 0}`);
            console.log(`      Data (hex): ${Buffer.from(ix.data).toString('hex').substring(0, 64)}...`);
            console.log(`      Data (length): ${ix.data.length} bytes`);

            // Try to decode instruction discriminator (first 8 bytes)
            if (ix.data.length >= 8) {
                const discriminator = Buffer.from(ix.data).slice(0, 8);
                console.log(`      Discriminator: [${Array.from(discriminator).join(', ')}]`);
            }
        });

        // Log entries (for program errors)
        if (tx.meta.logMessages) {
            console.log(`\n📜 LOGS (${tx.meta.logMessages.length} messages):`);
            tx.meta.logMessages.forEach((log, i) => {
                if (log.includes('error') || log.includes('Error') || log.includes('failed') || log.includes('Failed')) {
                    console.log(`   ❌ [${i}] ${log}`);
                } else if (log.includes('success') || log.includes('Success')) {
                    console.log(`   ✅ [${i}] ${log}`);
                } else if (log.includes('Program log:')) {
                    console.log(`   📝 [${i}] ${log}`);
                } else {
                    console.log(`   ℹ️  [${i}] ${log}`);
                }
            });
        }

        // Compute units consumed
        console.log(`\n💻 COMPUTE UNITS:`);
        console.log(`   Consumed: ${tx.meta.computeUnitsConsumed || 'N/A'}`);

        // Return data for comparison
        return {
            signature: txSignature,
            success: !tx.meta.err,
            error: tx.meta.err,
            fee: tx.meta.fee,
            accounts: accountKeys.length,
            instructions: instructions.length,
            computeUnits: tx.meta.computeUnitsConsumed,
            logs: tx.meta.logMessages,
            transaction: tx
        };

    } catch (error) {
        console.error(`❌ Error analyzing transaction: ${error.message}`);
        return null;
    }
}

async function compareTransactions() {
    console.log('\n🔍 COMPARING Trustfun VS BONKFUN TRANSACTIONS\n');

    const TrustfunData = await analyzeTransaction(Trustfun_TX, 'Trustfun');
    const bonkfunData = await analyzeTransaction(BONKFUN_TX, 'BONKFUN');

    if (!TrustfunData || !bonkfunData) {
        console.log('\n❌ Could not fetch both transactions for comparison');
        return;
    }

    console.log(`\n${'='.repeat(80)}`);
    console.log(`📊 COMPARISON SUMMARY`);
    console.log(`${'='.repeat(80)}\n`);

    const comparison = [
        ['Metric', 'Trustfun', 'BonkFun', 'Difference'],
        ['─'.repeat(20), '─'.repeat(20), '─'.repeat(20), '─'.repeat(20)],
        ['Status', TrustfunData.success ? '✅ Success' : '❌ Failed', bonkfunData.success ? '✅ Success' : '❌ Failed', ''],
        ['Fee (lamports)', TrustfunData.fee, bonkfunData.fee, Math.abs(TrustfunData.fee - bonkfunData.fee)],
        ['Accounts', TrustfunData.accounts, bonkfunData.accounts, Math.abs(TrustfunData.accounts - bonkfunData.accounts)],
        ['Instructions', TrustfunData.instructions, bonkfunData.instructions, Math.abs(TrustfunData.instructions - bonkfunData.instructions)],
        ['Compute Units', TrustfunData.computeUnits || 'N/A', bonkfunData.computeUnits || 'N/A', ''],
    ];

    comparison.forEach(row => {
        console.log(`   ${row[0].padEnd(20)} | ${String(row[1]).padEnd(20)} | ${String(row[2]).padEnd(20)} | ${String(row[3])}`);
    });

    // Key differences in logs
    console.log(`\n🔍 KEY DIFFERENCES IN LOGS:`);

    if (TrustfunData.error) {
        console.log(`\n❌ Trustfun Error:`);
        console.log(`   ${JSON.stringify(TrustfunData.error, null, 2)}`);
    }

    // Find error logs in Trustfun
    const TrustfunErrors = TrustfunData.logs.filter(log =>
        log.includes('error') || log.includes('Error') || log.includes('failed')
    );

    if (TrustfunErrors.length > 0) {
        console.log(`\n❌ Trustfun Error Logs:`);
        TrustfunErrors.forEach(log => console.log(`   ${log}`));
    }

    // Success logs in BonkFun
    const bonkfunSuccess = bonkfunData.logs.filter(log =>
        log.includes('success') || log.includes('Success')
    );

    if (bonkfunSuccess.length > 0) {
        console.log(`\n✅ BonkFun Success Logs:`);
        bonkfunSuccess.forEach(log => console.log(`   ${log}`));
    }

    console.log(`\n${'='.repeat(80)}`);
    console.log(`🎯 ROOT CAUSE ANALYSIS`);
    console.log(`${'='.repeat(80)}\n`);

    if (!TrustfunData.success && bonkfunData.success) {
        console.log(`❌ Trustfun transaction FAILED while BonkFun SUCCEEDED`);
        console.log(`\nPossible causes:`);
        console.log(`   1. Wrong platform ID or configuration`);
        console.log(`   2. Invalid instruction data/discriminator`);
        console.log(`   3. Account mismatch or missing accounts`);
        console.log(`   4. Insufficient funds or wrong amounts`);
        console.log(`   5. Program version mismatch`);
    }
}

// Run the comparison
compareTransactions().then(() => {
    console.log('\n✅ Analysis complete\n');
    process.exit(0);
}).catch(error => {
    console.error('❌ Fatal error:', error);
    process.exit(1);
});
