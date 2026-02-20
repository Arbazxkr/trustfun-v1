import { Connection, PublicKey } from '@solana/web3.js'

const ACCOUNT = '5jr98AtiGDFdfa1imSoRoupjDpbqN3z5dmBQ1H6Decp6'

async function checkAccountOwner() {
    const connection = new Connection('https://mainnet.helius-rpc.com/?api-key=5db29b92-404d-4dce-b202-053b93776b4f', 'confirmed')

    console.log('Checking account:', ACCOUNT)

    try {
        const accountInfo = await connection.getAccountInfo(new PublicKey(ACCOUNT))

        if (!accountInfo) {
            console.log('❌ Account not found or has no data')
            return
        }

        console.log('\n✅ Account Info:')
        console.log('Owner:', accountInfo.owner.toBase58())
        console.log('Lamports:', accountInfo.lamports / 1e9, 'SOL')
        console.log('Data Length:', accountInfo.data.length, 'bytes')
        console.log('Executable:', accountInfo.executable)
        console.log('Rent Epoch:', accountInfo.rentEpoch)

        // Check if it's a known program
        const knownPrograms: Record<string, string> = {
            'TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA': 'SPL Token Program',
            'LPDv2vMb7yN8NmDUaod1JjFvkUWvJuWUvv2hPsw4Gfg': 'Raydium Launchpad Program (OLD)',
            'LanMV9sAd7wArD4vJFi2qDdfnVhFxYSUg6eADduJ3uj': 'Raydium Launchpad Program',
            '11111111111111111111111111111111': 'System Program',
            'ATokenGPvbdGVxr1b2hvZbsiqW5xWH25efTNsLJA8knL': 'Associated Token Program'
        }

        const ownerStr = accountInfo.owner.toBase58()
        if (knownPrograms[ownerStr]) {
            console.log('Program Name:', knownPrograms[ownerStr])
        }

    } catch (error) {
        console.error('Error:', error)
    }
}

checkAccountOwner()
