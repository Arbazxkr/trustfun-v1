import { Connection } from '@solana/web3.js'

const TX_SIG = '4YV2iQRrrhsajkwybtY415WF5Ksprbddywcr41iaEySsR764kyYsu2v3eYY69CQpNDcoRuvmnHTBEH5xyT95X8ai'

async function analyzeTransaction() {
    const connection = new Connection('https://mainnet.helius-rpc.com/?api-key=5db29b92-404d-4dce-b202-053b93776b4f', 'confirmed')

    console.log('🔍 Analyzing transaction:', TX_SIG)
    console.log('')

    const tx = await connection.getTransaction(TX_SIG, {
        maxSupportedTransactionVersion: 0,
        commitment: 'confirmed'
    })

    if (!tx || !tx.meta) {
        console.log('Transaction not found')
        return
    }

    console.log('📊 Post Token Balances (who received what):')
    console.log('')

    if (tx.meta.postTokenBalances) {
        for (const balance of tx.meta.postTokenBalances) {
            console.log(`Account Index ${balance.accountIndex}:`)
            console.log(`  Mint: ${balance.mint}`)
            console.log(`  Owner: ${balance.owner}`)
            console.log(`  Amount: ${balance.uiTokenAmount.uiAmountString}`)
            console.log('')
        }
    }

    // Get all account keys
    const allAccounts = [
        ...tx.transaction.message.staticAccountKeys,
        ...(tx.meta.loadedAddresses?.writable || []),
        ...(tx.meta.loadedAddresses?.readonly || [])
    ]

    console.log('📋 All Accounts in Transaction:')
    allAccounts.forEach((acc, idx) => {
        console.log(`[${idx}] ${acc.toBase58()}`)
    })

    console.log('')
    console.log('🔍 Looking for 56XVRVAsgWv6ADaxzoNnbL38LMoWKM5WiSAhrAWUbd2p...')
    const targetIdx = allAccounts.findIndex(acc => acc.toBase58() === '56XVRVAsgWv6ADaxzoNnbL38LMoWKM5WiSAhrAWUbd2p')

    if (targetIdx >= 0) {
        console.log(`✅ Found at account index ${targetIdx}`)

        // Check if this index appears in token balances
        const tokenBalance = tx.meta.postTokenBalances?.find(b => b.accountIndex === targetIdx)
        if (tokenBalance) {
            console.log('💰 This account received:')
            console.log(`  Token: ${tokenBalance.mint}`)
            console.log(`  Amount: ${tokenBalance.uiTokenAmount.uiAmountString}`)
            console.log(`  Owner: ${tokenBalance.owner}`)
        }
    } else {
        console.log('❌ Not found in transaction accounts')
    }
}

analyzeTransaction()
