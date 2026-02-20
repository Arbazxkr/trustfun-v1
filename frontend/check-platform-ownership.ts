import { Connection, PublicKey } from '@solana/web3.js'

const ACCOUNT = '56XVRVAsgWv6ADaxzoNnbL38LMoWKM5WiSAhrAWUbd2p'
const Trustfun_PLATFORM_ID = 'B9xPLpz61u7dX4q2ELuZWMb6bkodgv37aHcsfRGoLgo'
const RAYDIUM_LAUNCHPAD = 'LanMV9sAd7wArD4vJFi2qDdfnVhFxYSUg6eADduJ3uj'

async function checkAccountOwnership() {
    const connection = new Connection('https://mainnet.helius-rpc.com/?api-key=5db29b92-404d-4dce-b202-053b93776b4f', 'confirmed')

    console.log('🔍 Checking account:', ACCOUNT)
    console.log('')

    try {
        const accountPubkey = new PublicKey(ACCOUNT)
        const accountInfo = await connection.getAccountInfo(accountPubkey)

        if (!accountInfo) {
            console.log('❌ Account does not exist on-chain (never initialized)')
            console.log('')
            console.log('This is likely a PDA (Program Derived Address) that will be created when needed.')
            console.log('Let me check if it\'s derived from your platform...')
            console.log('')

            // Try to derive the PDA for platform fee vault
            const launchpadProgram = new PublicKey(RAYDIUM_LAUNCHPAD)
            const platformId = new PublicKey(Trustfun_PLATFORM_ID)

            // Common PDA seeds for Raydium Launchpad
            const seeds = [
                ['platform_fee_vault', platformId.toBuffer()],
                ['fee_vault', platformId.toBuffer()],
                ['vault', platformId.toBuffer()],
                ['platform', platformId.toBuffer(), Buffer.from('fee')],
            ]

            for (const seed of seeds) {
                try {
                    const [pda, bump] = PublicKey.findProgramAddressSync(seed, launchpadProgram)
                    if (pda.toBase58() === ACCOUNT) {
                        console.log('✅ MATCH FOUND!')
                        console.log('This PDA belongs to YOUR Trustfun platform!')
                        console.log('PDA:', pda.toBase58())
                        console.log('Bump:', bump)
                        console.log('Seeds:', seed.map(s => s instanceof Buffer ? (s.length === 32 ? 'PublicKey' : s.toString()) : s))
                        console.log('')
                        console.log('💰 This is YOUR platform fee vault - fees WILL go to you!')
                        return
                    }
                } catch (e) {
                    // Skip invalid seeds
                }
            }

            console.log('⚠️  Could not match this PDA to your platform with common seeds')
            console.log('It might use a different seed structure or belong to another platform')

            return
        }

        console.log('✅ Account exists on-chain')
        console.log('Owner Program:', accountInfo.owner.toBase58())
        console.log('Lamports:', accountInfo.lamports / 1e9, 'SOL')
        console.log('Data Length:', accountInfo.data.length, 'bytes')
        console.log('')

        if (accountInfo.owner.toBase58() === RAYDIUM_LAUNCHPAD) {
            console.log('✅ This account is owned by Raydium Launchpad program')
            console.log('Checking if it belongs to your platform...')

            // Try to decode as different account types
            const { LaunchpadPool, LaunchpadConfig } = await import('@raydium-io/raydium-sdk-v2')

            try {
                const poolData = LaunchpadPool.decode(accountInfo.data)
                console.log('📊 This is a Launchpad Pool')
                console.log('Platform ID:', poolData.platformId.toBase58())

                if (poolData.platformId.toBase58() === Trustfun_PLATFORM_ID) {
                    console.log('✅ This pool belongs to YOUR Trustfun platform!')
                } else {
                    console.log('❌ This pool belongs to a different platform')
                }
            } catch (e) {
                try {
                    const configData = LaunchpadConfig.decode(accountInfo.data)
                    console.log('⚙️  This is a Launchpad Config')
                    console.log('Platform ID:', configData.platformId.toBase58())

                    if (configData.platformId.toBase58() === Trustfun_PLATFORM_ID) {
                        console.log('✅ This config belongs to YOUR Trustfun platform!')
                    } else {
                        console.log('❌ This config belongs to a different platform')
                    }
                } catch (e2) {
                    console.log('⚠️  Could not decode as Pool or Config')
                    console.log('Raw data (first 100 bytes):', accountInfo.data.slice(0, 100).toString('hex'))
                }
            }
        } else {
            console.log('ℹ️  This account is owned by:', accountInfo.owner.toBase58())
        }

    } catch (error) {
        console.error('Error:', error)
    }
}

checkAccountOwnership()
