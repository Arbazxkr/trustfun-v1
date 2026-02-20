import { Connection, PublicKey } from '@solana/web3.js'

// From the screenshot, the actual Raydium Launchpad program
const RAYDIUM_LAUNCHPAD_PROGRAM = 'LanMV9sAd7wArD4vJFi2qDdfnVhFxYSUg6eADduJ3uj'
const POOL_ADDRESS = 'WLHv2UAZm6z4KyaaELi5pjdbJh6RESMva1Rnn8pJVVh'
const Trustfun_PLATFORM_ID = 'B9xPLpz61u7dX4q2ELuZWMb6bkodgv37aHcsfRGoLgo'

async function checkPoolOwnerAndPlatform() {
    const connection = new Connection('https://mainnet.helius-rpc.com/?api-key=5db29b92-404d-4dce-b202-053b93776b4f', 'confirmed')

    console.log('🔍 Checking Pool:', POOL_ADDRESS)
    console.log('📋 Raydium Launchpad Program:', RAYDIUM_LAUNCHPAD_PROGRAM)
    console.log('🔑 Trustfun Platform ID:', Trustfun_PLATFORM_ID)
    console.log('')

    try {
        const poolPubkey = new PublicKey(POOL_ADDRESS)
        const accountInfo = await connection.getAccountInfo(poolPubkey)

        if (!accountInfo) {
            console.log('❌ Pool account not found')
            return
        }

        console.log('✅ Pool Account Found')
        console.log('Owner Program:', accountInfo.owner.toBase58())
        console.log('Data Length:', accountInfo.data.length, 'bytes')
        console.log('Executable:', accountInfo.executable)
        console.log('')

        // Try to decode using the LaunchpadPool layout
        const { LaunchpadPool } = await import('@raydium-io/raydium-sdk-v2')

        try {
            const poolData = LaunchpadPool.decode(accountInfo.data)

            console.log('📊 Decoded Pool Information:')
            console.log('Platform ID:', poolData.platformId.toBase58())
            console.log('Config ID:', poolData.configId.toBase58())
            console.log('Creator:', poolData.creator.toBase58())
            console.log('Mint A (Token):', poolData.mintA.toBase58())
            console.log('Mint B (Quote):', poolData.mintB.toBase58())
            console.log('Platform Fee:', poolData.platformFee.toString())
            console.log('')

            if (poolData.platformId.toBase58() === Trustfun_PLATFORM_ID) {
                console.log('✅ This pool uses Trustfun platform ID!')
                console.log('💰 You SHOULD be receiving fees')
            } else {
                console.log('❌ This pool uses DIFFERENT platform:', poolData.platformId.toBase58())
                console.log('💔 Fees go to this platform, not Trustfun')
            }
        } catch (decodeError) {
            console.log('❌ Failed to decode as LaunchpadPool')
            console.log('Error:', decodeError.message)
            console.log('')
            console.log('Raw data (first 100 bytes):')
            console.log(accountInfo.data.slice(0, 100).toString('hex'))
        }

    } catch (error) {
        console.error('Error:', error)
    }
}

checkPoolOwnerAndPlatform()
