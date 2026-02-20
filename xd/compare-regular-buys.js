const { Connection, PublicKey } = require('@solana/web3.js');

const RPC_ENDPOINT = 'https://api.mainnet-beta.solana.com';
const connection = new Connection(RPC_ENDPOINT, 'confirmed');

const Trustfun_BUY = 'rSETnvk3jRw39mYxakDPydUFTgqsq61636n115m9hwifTn2HLvw89mDPousDbc5XhfPEhwoWx8HN4G3Jy1cyyb9';
const BONKFUN_BUY = '3VkSdikjzHq6c95LyHjw27LKbru9tDfxyfFCTxncNF47yvTuDfX9n4a4drZuRhxoe4UE8gW4r55HgmmAJ1MXozku';

async function analyzeRegularBuy(txSignature, name) {
    console.log(`\n${'='.repeat(100)}`);
    console.log(`🛒 ANALYZING REGULAR BUY: ${name}`);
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

        console.log(`✅ Transaction: ${txSignature}`);
        console.log(`   Block Time: ${new Date(tx.blockTime * 1000).toISOString()}`);
        console.log(`   Status: ${tx.meta.err ? '❌ FAILED' : '✅ SUCCESS'}`);

        const accountKeys = tx.transaction.message.staticAccountKeys || tx.transaction.message.accountKeys;
        const instructions = tx.transaction.message.compiledInstructions || tx.transaction.message.instructions;

        // Count signers
        const signers = [];
        accountKeys.forEach((key, i) => {
            if (tx.transaction.message.isAccountSigner(i)) {
                signers.push(key.toBase58 ? key.toBase58() : key);
            }
        });

        console.log(`\n📊 TRANSACTION STATS:`);
        console.log(`   Total Accounts: ${accountKeys.length}`);
        console.log(`   Total Instructions: ${instructions.length}`);
        console.log(`   Number of Signers: ${signers.length}`);
        console.log(`   Compute Units: ${tx.meta.computeUnitsConsumed?.toLocaleString() || 'N/A'}`);
        console.log(`   Fee: ${tx.meta.fee} lamports`);

        console.log(`\n🔑 SIGNERS (${signers.length}):`);
        signers.forEach((signer, i) => {
            console.log(`   [${i + 1}] ${signer}`);
        });

        console.log(`\n📋 INSTRUCTION BREAKDOWN:`);
        console.log(`${'─'.repeat(100)}`);

        instructions.forEach((ix, i) => {
            const programIdIndex = ix.programIdIndex;
            const programId = accountKeys[programIdIndex];
            const programIdStr = programId.toBase58 ? programId.toBase58() : programId;

            let programName = 'Unknown';
            if (programIdStr === 'LanMV9sAd7wArD4vJFi2qDdfnVhFxYSUg6eADduJ3uj') programName = '🚀 Raydium Launchpad';
            else if (programIdStr === 'TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA') programName = '🪙 Token Program';
            else if (programIdStr === 'ATokenGPvbdGVxr1b2hvZbsiqW5xWH25efTNsLJA8knL') programName = '🏦 Associated Token';
            else if (programIdStr === '11111111111111111111111111111111') programName = '⚙️  System Program';
            else if (programIdStr === 'ComputeBudget111111111111111111111111111111') programName = '💻 Compute Budget';

            console.log(`\n   Instruction #${i + 1}: ${programName}`);
            console.log(`   Program: ${programIdStr}`);
            console.log(`   Data Length: ${ix.data.length} bytes`);

            if (ix.data.length >= 8) {
                const discriminator = Buffer.from(ix.data).slice(0, 8);
                const discArray = Array.from(discriminator);
                console.log(`   Discriminator: [${discArray.join(', ')}]`);

                const discStr = discArray.join(',');
                if (discStr === '250,234,13,123,213,156,19,236') console.log(`   ✨ Instruction: BuyExactIn`);
                else if (discStr === '228,110,204,119,253,247,15,185') console.log(`   ✨ Instruction: SellExactIn`);
            }
        });

        // Platform ID detection
        console.log(`\n🏢 PLATFORM DETECTION:`);
        const platformAccounts = accountKeys.filter((key) => {
            const keyStr = key.toBase58 ? key.toBase58() : key;
            // Known platform IDs
            return keyStr === '4Bu96XjU84XjPDSpveTVf6LYGCkfW5FK7SNkREWcEfV4' || // Raydium
                keyStr === 'B9xPLpz61u7dX4q2ELuZWMb6bkodgv37aHcsfRGoLgo' || // Trustfun mainnet
                keyStr === '8pCtbn9iatQ8493mDQax4xfEUjhoVBpUWYVQoRU18333'; // BonkFun
        });

        if (platformAccounts.length > 0) {
            platformAccounts.forEach(platform => {
                const platformStr = platform.toBase58 ? platform.toBase58() : platform;
                if (platformStr === '4Bu96XjU84XjPDSpveTVf6LYGCkfW5FK7SNkREWcEfV4') {
                    console.log(`   ✅ Using Raydium Platform: ${platformStr}`);
                } else if (platformStr === 'B9xPLpz61u7dX4q2ELuZWMb6bkodgv37aHcsfRGoLgo') {
                    console.log(`   ⚠️  Using Trustfun Platform: ${platformStr}`);
                } else if (platformStr === '8pCtbn9iatQ8493mDQax4xfEUjhoVBpUWYVQoRU18333') {
                    console.log(`   ✅ Using BonkFun Platform: ${platformStr}`);
                }
            });
        } else {
            console.log(`   ❓ No known platform ID detected`);
        }

        // Check for errors in logs
        if (tx.meta.logMessages) {
            const errors = tx.meta.logMessages.filter(log =>
                log.includes('error') || log.includes('Error') || log.includes('failed')
            );

            if (errors.length > 0) {
                console.log(`\n❌ ERRORS IN LOGS:`);
                errors.forEach(err => console.log(`   ${err}`));
            }
        }

        return {
            signature: txSignature,
            success: !tx.meta.err,
            accounts: accountKeys.length,
            instructions: instructions.length,
            signers: signers.length,
            computeUnits: tx.meta.computeUnitsConsumed,
            fee: tx.meta.fee,
            transaction: tx
        };

    } catch (error) {
        console.error(`❌ Error: ${error.message}`);
        return null;
    }
}

async function main() {
    console.log('\n🔍 COMPARING REGULAR BUY TRANSACTIONS\n');

    const TrustfunData = await analyzeRegularBuy(Trustfun_BUY, 'Trustfun');
    console.log('\n\n');
    const bonkfunData = await analyzeRegularBuy(BONKFUN_BUY, 'BONKFUN');

    if (!TrustfunData || !bonkfunData) {
        console.log('\n❌ Could not analyze both transactions');
        return;
    }

    console.log(`\n\n${'='.repeat(100)}`);
    console.log(`📊 COMPARISON: Trustfun vs BONKFUN`);
    console.log(`${'='.repeat(100)}\n`);

    const comparison = [
        ['Metric', 'Trustfun', 'BonkFun', 'Difference'],
        ['─'.repeat(25), '─'.repeat(20), '─'.repeat(20), '─'.repeat(20)],
        ['Status', TrustfunData.success ? '✅ Success' : '❌ Failed', bonkfunData.success ? '✅ Success' : '❌ Failed', ''],
        ['Accounts', TrustfunData.accounts, bonkfunData.accounts, `Δ ${Math.abs(bonkfunData.accounts - TrustfunData.accounts)}`],
        ['Instructions', TrustfunData.instructions, bonkfunData.instructions, `Δ ${Math.abs(bonkfunData.instructions - TrustfunData.instructions)}`],
        ['Signers', TrustfunData.signers, bonkfunData.signers, TrustfunData.signers !== bonkfunData.signers ? '⚠️  DIFFERENT!' : '✅ Same'],
        ['Compute Units', TrustfunData.computeUnits?.toLocaleString() || 'N/A', bonkfunData.computeUnits?.toLocaleString() || 'N/A', ''],
        ['Fee (lamports)', TrustfunData.fee, bonkfunData.fee, Math.abs(bonkfunData.fee - TrustfunData.fee)],
    ];

    comparison.forEach(row => {
        console.log(`   ${row[0].padEnd(25)} | ${String(row[1]).padEnd(20)} | ${String(row[2]).padEnd(20)} | ${row[3]}`);
    });

    console.log(`\n${'='.repeat(100)}`);
    console.log(`🎯 KEY FINDINGS`);
    console.log(`${'='.repeat(100)}\n`);

    if (TrustfunData.signers > 1) {
        console.log(`   ⚠️  ISSUE FOUND: Trustfun has ${TrustfunData.signers} signers!`);
        console.log(`   Phantom flags transactions with multiple signers.`);
        console.log(`   Regular buy transactions should only have 1 signer (the buyer).`);
    }

    if (TrustfunData.instructions !== bonkfunData.instructions) {
        console.log(`   ⚠️  ISSUE FOUND: Instruction count mismatch!`);
        console.log(`   Trustfun: ${TrustfunData.instructions} instructions`);
        console.log(`   BonkFun: ${bonkfunData.instructions} instructions`);
        console.log(`   Missing ${bonkfunData.instructions - TrustfunData.instructions} instruction(s)`);
    }

    if (TrustfunData.signers === 1 && TrustfunData.instructions === bonkfunData.instructions) {
        console.log(`   🤔 Transaction structure looks correct...`);
        console.log(`   The issue might be:`);
        console.log(`   • Your Trustfun platform ID is flagged by Phantom`);
        console.log(`   • Your domain needs to be whitelisted`);
        console.log(`   • Account ordering or instruction data differences`);
    }

    console.log(`\n${'='.repeat(100)}\n`);
}

main().then(() => process.exit(0)).catch(err => {
    console.error('Fatal error:', err);
    process.exit(1);
});
