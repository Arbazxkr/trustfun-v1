import { Connection, PublicKey } from '@solana/web3.js'
import { AccountLayout } from '@solana/spl-token'

const TOKEN_ACCOUNT = 'ALPWGfHyb1inw4adVgvHsWWtoEAgZpnGPny4FDJSWzuJ'

async function checkTokenAccount() {
    const connection = new Connection('https://mainnet.helius-rpc.com/?api-key=5db29b92-404d-4dce-b202-053b93776b4f', 'confirmed')

    console.log('Checking token account:', TOKEN_ACCOUNT)
    console.log('')

    try {
        const accountInfo = await connection.getAccountInfo(new PublicKey(TOKEN_ACCOUNT))

        if (!accountInfo) {
            console.log('❌ Account not found')
            return
        }

        // Decode token account data
        const tokenAccountData = AccountLayout.decode(accountInfo.data)

        console.log('✅ Token Account Info:')
        console.log('Mint (Token):', tokenAccountData.mint.toBase58())
        console.log('Owner (Wallet):', tokenAccountData.owner.toBase58())
        console.log('Amount:', tokenAccountData.amount.toString())
        console.log('Delegate:', tokenAccountData.delegateOption ? tokenAccountData.delegate.toBase58() : 'None')
        console.log('State:', tokenAccountData.state === 1 ? 'Initialized' : 'Other')
        console.log('Is Native:', tokenAccountData.isNativeOption ? 'Yes (Wrapped SOL)' : 'No')
        console.log('')

        // Check if it's USD1
        if (tokenAccountData.mint.toBase58() === 'USD1ttGY1N17NEEHLmELoaybftRBUSErhqYiQzvEmuB') {
            console.log('💵 This is a USD1 token account')
        }

        // Get token balance in human-readable format
        const balance = await connection.getTokenAccountBalance(new PublicKey(TOKEN_ACCOUNT))
        console.log('Balance (UI):', balance.value.uiAmountString, balance.value.uiAmount)

    } catch (error) {
        console.error('Error:', error)
    }
}

checkTokenAccount()
