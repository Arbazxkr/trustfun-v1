import { Connection, PublicKey } from '@solana/web3.js'

const FEE_WALLET = 'CdosFyxXhmYFKuDWMARf7teSXvAUa7PtcEvQCbBw4Gri'

async function checkFeeWalletBalance() {
    const connection = new Connection('https://mainnet.helius-rpc.com/?api-key=5db29b92-404d-4dce-b202-053b93776b4f', 'confirmed')

    console.log('Checking balance for:', FEE_WALLET)

    const balance = await connection.getBalance(new PublicKey(FEE_WALLET))
    console.log('Balance:', balance / 1e9, 'SOL')

    if (balance === 0) {
        console.log('❌ Wallet is empty! It needs SOL to pay for gas.')
    }
}

checkFeeWalletBalance()
