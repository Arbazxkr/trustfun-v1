const { Connection, PublicKey } = require('@solana/web3.js');

const RPC_ENDPOINT = 'https://api.mainnet-beta.solana.com';
const connection = new Connection(RPC_ENDPOINT, 'confirmed');

const Trustfun_NEW_TX = '4gSxNjAuCDG92Pdnswv7xYmpUekk7wThYbqwkHBWC3vqrfytsa9ZsVehtoLe38qGtEW8kxXtmBhzKutczteZuTSr';
const BONKFUN_TX = 'kFVvQpsac8hb5UeA5PaaDcxiQgUNv6pZJNJhGm2b2Ni9aPTBqFuuTvZuvwvnsf59t7WvbZuphHKryQUz2Um6vVL';

async function deepAnalyze(txSignature, name) {
    console.log(`\n${'='.repeat(100)}`);
    console.log(`🔍 DEEP ANALYSIS: ${name}`);
    console.log(`${'='.repeat(100)}\n`);

    try {
        const tx = await connection.getTransaction(txSignature, {
            maxSupportedTransactionVersion: 0,
            commitment: 'confirmed'
        });

        if (!tx) {
            console.error(`❌ Transaction not found: ${txSignature}`);
            return null;
        }

        console.log(`✅ Transaction Found: ${txSignature}`);
        console.log(`   Block Time: ${new Date(tx.blockTime * 1000).toISOString()}`);
        console.log(`   Slot: ${tx.slot}`);
        console.log(`   Status: ${tx.meta.err ? '❌ FAILED' : '✅ SUCCESS'}`);

        if (tx.meta.err) {
            console.log(`   Error Details: ${JSON.stringify(tx.meta.err, null, 2)}`);
        }

        // Get accounts
        const accountKeys = tx.transaction.message.staticAccountKeys || tx.transaction.message.accountKeys;
        console.log(`\n👥 ACCOUNTS (${accountKeys.length} total):`);
        console.log(`${'─'.repeat(100)}`);

        accountKeys.forEach((key, i) => {
            const pubkey = key.toBase58 ? key.toBase58() : key;
            const isSigner = tx.transaction.message.isAccountSigner(i);
            const isWritable = tx.transaction.message.isAccountWritable(i);
            const badges = [];
            if (isSigner) badges.push('🔑 SIGNER');
            if (isWritable) badges.push('✏️  WRITABLE');
            console.log(`   [${i.toString().padStart(2)}] ${pubkey} ${badges.join(' ')}`);
        });

        // Get instructions
        const instructions = tx.transaction.message.compiledInstructions || tx.transaction.message.instructions;
        console.log(`\n📝 INSTRUCTIONS (${instructions.length} total):`);
        console.log(`${'─'.repeat(100)}`);

        instructions.forEach((ix, i) => {
            const programIdIndex = ix.programIdIndex;
            const programId = accountKeys[programIdIndex];
            const programIdStr = programId.toBase58 ? programId.toBase58() : programId;

            // Identify program
            let programName = 'Unknown Program';
            if (programIdStr === 'LanMV9sAd7wArD4vJFi2qDdfnVhFxYSUg6eADduJ3uj') programName = '🚀 Raydium Launchpad';
            else if (programIdStr === 'TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA') programName = '🪙 Token Program';
            else if (programIdStr === 'ATokenGPvbdGVxr1b2hvZbsiqW5xWH25efTNsLJA8knL') programName = '🏦 Associated Token';
            else if (programIdStr === '11111111111111111111111111111111') programName = '⚙️  System Program';
            else if (programIdStr === 'metaqbxxUerdq28cj1RbAWkYQm3ybzjb6a8bt518x1s') programName = '📋 Metadata Program';
            else if (programIdStr === 'ComputeBudget111111111111111111111111111111') programName = '💻 Compute Budget';

            console.log(`\n   ━━━ Instruction #${i + 1}: ${programName} ━━━`);
            console.log(`   Program ID: ${programIdStr}`);
            console.log(`   Accounts: ${ix.accountKeyIndexes?.length || ix.accounts?.length || 0}`);
            console.log(`   Data Length: ${ix.data.length} bytes`);

            // Show discriminator
            if (ix.data.length >= 8) {
                const discriminator = Buffer.from(ix.data).slice(0, 8);
                const discArray = Array.from(discriminator);
                console.log(`   Discriminator: [${discArray.join(', ')}]`);

                // Try to identify Raydium instructions
                const discStr = discArray.join(',');
                let instructionName = 'Unknown';

                if (discStr === '67,153,175,39,218,16,38,32') instructionName = '🎯 InitializeV2';
                else if (discStr === '250,234,13,123,213,156,19,236') instructionName = '💰 BuyExactIn';
                else if (discStr === '228,110,204,119,253,247,15,185') instructionName = '💸 SellExactIn';

                if (instructionName !== 'Unknown') {
                    console.log(`   ✨ Identified: ${instructionName}`);
                }
            }

            // Show first 32 bytes of data in hex
            const dataHex = Buffer.from(ix.data).toString('hex');
            console.log(`   Data (hex): ${dataHex.substring(0, 64)}${dataHex.length > 64 ? '...' : ''}`);
        });

        // Show logs
        if (tx.meta.logMessages && tx.meta.logMessages.length > 0) {
            console.log(`\n📜 TRANSACTION LOGS:`);
            console.log(`${'─'.repeat(100)}`);

            // Group and categorize logs
            const raydiumLogs = [];
            const errorLogs = [];
            const successLogs = [];
            const otherLogs = [];

            tx.meta.logMessages.forEach(log => {
                if (log.includes('LanMV9sAd7wArD4vJFi2qDdfnVhFxYSUg6eADduJ3uj')) raydiumLogs.push(log);
                else if (log.includes('error') || log.includes('Error') || log.includes('failed')) errorLogs.push(log);
                else if (log.includes('success')) successLogs.push(log);
                else otherLogs.push(log);
            });

            if (raydiumLogs.length > 0) {
                console.log(`\n   🚀 Raydium Launchpad Logs:`);
                raydiumLogs.forEach(log => console.log(`      ${log}`));
            }

            if (errorLogs.length > 0) {
                console.log(`\n   ❌ Error Logs:`);
                errorLogs.forEach(log => console.log(`      ${log}`));
            }
        }

        // Compute units
        console.log(`\n💻 PERFORMANCE METRICS:`);
        console.log(`${'─'.repeat(100)}`);
        console.log(`   Compute Units Consumed: ${tx.meta.computeUnitsConsumed || 'N/A'}`);
        console.log(`   Fee: ${tx.meta.fee} lamports (${(tx.meta.fee / 1e9).toFixed(6)} SOL)`);

        return {
            signature: txSignature,
            success: !tx.meta.err,
            accounts: accountKeys.length,
            instructions: instructions.length,
            computeUnits: tx.meta.computeUnitsConsumed,
            logs: tx.meta.logMessages,
            transaction: tx
        };

    } catch (error) {
        console.error(`❌ Error: ${error.message}`);
        return null;
    }
}

async function main() {
    console.log('\n🎯 ANALYZING YOUR LATEST Trustfun TRANSACTION VS BONKFUN\n');

    const TrustfunData = await deepAnalyze(Trustfun_NEW_TX, 'YOUR Trustfun TOKEN');
    console.log('\n\n');
    const bonkfunData = await deepAnalyze(BONKFUN_TX, 'BONKFUN REFERENCE');

    if (!TrustfunData || !bonkfunData) {
        console.log('\n❌ Could not analyze both transactions');
        return;
    }

    console.log(`\n\n${'='.repeat(100)}`);
    console.log(`📊 SIDE-BY-SIDE COMPARISON`);
    console.log(`${'='.repeat(100)}\n`);

    console.log('   Metric'.padEnd(30), '|', 'Your Trustfun'.padEnd(25), '|', 'BonkFun'.padEnd(25), '|', 'Difference');
    console.log('   ' + '─'.repeat(28), '|', '─'.repeat(24), '|', '─'.repeat(24), '|', '─'.repeat(15));

    const metrics = [
        ['Status', TrustfunData.success ? '✅ Success' : '❌ Failed', bonkfunData.success ? '✅ Success' : '❌ Failed', ''],
        ['Accounts', TrustfunData.accounts, bonkfunData.accounts, `Δ ${bonkfunData.accounts - TrustfunData.accounts}`],
        ['Instructions', TrustfunData.instructions, bonkfunData.instructions, `Δ ${bonkfunData.instructions - TrustfunData.instructions}`],
        ['Compute Units', TrustfunData.computeUnits?.toLocaleString() || 'N/A', bonkfunData.computeUnits?.toLocaleString() || 'N/A', ''],
    ];

    metrics.forEach(([metric, Trustfun, bonkfun, diff]) => {
        console.log('  ', metric.padEnd(28), '|', String(Trustfun).padEnd(24), '|', String(bonkfun).padEnd(24), '|', diff);
    });

    console.log(`\n${'='.repeat(100)}`);
    console.log(`🎯 VERDICT`);
    console.log(`${'='.repeat(100)}\n`);

    if (TrustfunData.instructions < bonkfunData.instructions) {
        console.log(`   ⚠️  YOUR TRANSACTION IS INCOMPLETE!`);
        console.log(`   
   Missing ${bonkfunData.instructions - TrustfunData.instructions} instruction(s) compared to BonkFun.
   
   This is why Phantom flags your transaction:
   • Incomplete transaction pattern looks suspicious
   • Missing critical setup/buy instructions
   • Doesn't match the expected Raydium launch flow
   
   Solution:
   • Ensure SDK is sending ALL transactions (not just first one)
   • Check if execute() is configured correctly
   • Verify buyAmount is being processed properly
`);
    } else if (TrustfunData.instructions === bonkfunData.instructions) {
        console.log(`   ✅ INSTRUCTION COUNT MATCHES!`);
        console.log(`   
   If still getting warnings, the issue might be:
   • Different account ordering
   • Wrong platform ID
   • Different instruction data
`);
    }

    console.log(`\n${'='.repeat(100)}\n`);
}

main().then(() => process.exit(0)).catch(err => {
    console.error('Fatal error:', err);
    process.exit(1);
});
