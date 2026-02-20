import { Connection, PublicKey } from '@solana/web3.js'
import { LaunchpadPool } from '@raydium-io/raydium-sdk-v2'

const TX_SIGNATURE = '4YV2iQRrrhsajkwybtY415WF5Ksprbddywcr41iaEySsR764kyYsu2v3eYY69CQpNDcoRuvmnHTBEH5xyT95X8ai'
const Trustfun_PLATFORM_ID = 'B9xPLpz61u7dX4q2ELuZWMb6bkodgv37aHcsfRGoLgo'
const LAUNCHPAD_PROGRAM = new PublicKey('LPDv2vMb7yN8NmDUaod1JjFvkUWvJuWUvv2hPsw4Gfg')

async function checkUSD1Transaction() {
    const connection = new Connection('https://mainnet.helius-rpc.com/?api-key=5db29b92-404d-4dce-b202-053b93776b4f', 'confirmed')

    console.log('🔍 Checking Transaction:', TX_SIGNATURE)
    console.log('🔑 Trustfun Platform ID:', Trustfun_PLATFORM_ID)
    console.log('')

    try {
        // Get transaction details
        const tx = await connection.getTransaction(TX_SIGNATURE, {
            maxSupportedTransactionVersion: 0,
            commitment: 'confirmed'
        })

        if (!tx) {
            console.log('❌ Transaction not found')
            return
        }

        console.log('✅ Transaction Found')
        console.log('Slot:', tx.slot)
        console.log('Block Time:', tx.blockTime ? new Date(tx.blockTime * 1000).toISOString() : 'N/A')
        console.log('Fee:', tx.meta?.fee ? (tx.meta.fee / 1e9).toFixed(6) + ' SOL' : 'N/A')
        console.log('')

        // Check logs for program invocations
        if (tx.meta?.logMessages) {
            console.log('📋 Transaction Logs:')
            const relevantLogs = tx.meta.logMessages.filter(log =>
                log.includes('LPDv2') || log.includes('invoke') || log.includes('success')
            )
            relevantLogs.forEach(log => console.log('  ', log))
            console.log('')
        }

        // Get all accounts from meta (post token balances will show the pool)
        let poolAccount: {
            address: string
            platformId: string
            configId: string
            mintA: string
            mintB: string
            platformFee: string
        } | null = null

        if (tx.meta?.postTokenBalances) {
            console.log('📊 Token Balances Changed:')
            for (const balance of tx.meta.postTokenBalances) {
                console.log(`  Account Index ${balance.accountIndex}: ${balance.mint}`)
                console.log(`    Owner: ${balance.owner}`)
                console.log(`    Amount: ${balance.uiTokenAmount.uiAmountString}`)
            }
            console.log('')
        }

        // Try to find pool from account keys in meta
        if (tx.meta?.loadedAddresses) {
            console.log('📍 Loaded Addresses (from lookup tables):')
            console.log('  Writable:', tx.meta.loadedAddresses.writable.map(k => k.toBase58()))
            console.log('  Readonly:', tx.meta.loadedAddresses.readonly.map(k => k.toBase58()))
            console.log('')
        }

        // Check all accounts mentioned in the transaction
        const allAccounts = [
            ...tx.transaction.message.staticAccountKeys,
            ...(tx.meta?.loadedAddresses?.writable || []),
            ...(tx.meta?.loadedAddresses?.readonly || [])
        ]

        console.log('🔍 Checking', allAccounts.length, 'accounts for pool data...')

        for (const key of allAccounts) {
            try {
                const accountInfo = await connection.getAccountInfo(key)
                if (accountInfo && accountInfo.owner.equals(LAUNCHPAD_PROGRAM)) {
                    try {
                        const poolData = LaunchpadPool.decode(accountInfo.data)
                        poolAccount = {
                            address: key.toBase58(),
                            platformId: poolData.platformId.toBase58(),
                            configId: poolData.configId.toBase58(),
                            mintA: poolData.mintA.toBase58(),
                            mintB: poolData.mintB.toBase58(),
                            platformFee: poolData.platformFee.toString()
                        }
                        break
                    } catch (e) {
                        // Not a pool account
                    }
                }
            } catch (e) {
                // Skip
            }
        }

        console.log('')

        if (poolAccount) {
            console.log('🎯 Pool Account Found:', poolAccount.address)
            console.log('Platform ID:', poolAccount.platformId)
            console.log('Config ID:', poolAccount.configId)
            console.log('Mint A (Token):', poolAccount.mintA)
            console.log('Mint B (Quote):', poolAccount.mintB)
            console.log('Platform Fee (lamports):', poolAccount.platformFee)
            console.log('')

            if (poolAccount.platformId === Trustfun_PLATFORM_ID) {
                console.log('✅ This transaction used Trustfun platform')
            } else {
                console.log('⚠️  This transaction used a DIFFERENT platform:', poolAccount.platformId)
                console.log('Expected:', Trustfun_PLATFORM_ID)
            }
        } else {
            console.log('⚠️  Could not find pool account in transaction')
        }

    } catch (error) {
        console.error('Error:', error)
    }
}

checkUSD1Transaction()
