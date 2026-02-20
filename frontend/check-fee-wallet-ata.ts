import { Connection, PublicKey } from '@solana/web3.js'
import { TOKEN_PROGRAM_ID } from '@solana/spl-token'

const FEE_WALLET = 'CdosFyxXhmYFKuDWMARf7teSXvAUa7PtcEvQCbBw4Gri'

async function checkFeeWalletTokenAccounts() {
    const connection = new Connection('https://mainnet.helius-rpc.com/?api-key=5db29b92-404d-4dce-b202-053b93776b4f', 'confirmed')

    console.log('Checking token accounts for:', FEE_WALLET)

    const tokenAccounts = await connection.getTokenAccountsByOwner(
        new PublicKey(FEE_WALLET),
        { programId: TOKEN_PROGRAM_ID }
    )

    console.log('Total token accounts:', tokenAccounts.value.length)

    if (tokenAccounts.value.length === 0) {
        console.log('❌ NO TOKEN ACCOUNTS FOUND')
        console.log('This wallet needs a WSOL token account created first!')
    } else {
        console.log('✅ Token accounts exist')
    }
}

checkFeeWalletTokenAccounts()
