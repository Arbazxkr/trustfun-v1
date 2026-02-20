import { Connection, PublicKey } from '@solana/web3.js'
import { LAUNCHPAD_PROGRAM, Raydium } from '@raydium-io/raydium-sdk-v2'

const PLATFORM_ID = 'B9xPLpz61u7dX4q2ELuZWMb6bkodgv37aHcsfRGoLgo'

async function checkPlatformAuthority() {
    const connection = new Connection('https://mainnet.helius-rpc.com/?api-key=5db29b92-404d-4dce-b202-053b93776b4f', 'confirmed')

    console.log('Checking Platform:', PLATFORM_ID)

    // Fetch account info
    const info = await connection.getAccountInfo(new PublicKey(PLATFORM_ID))

    if (!info) {
        console.log('❌ Platform account not found!')
        return
    }

    console.log('✅ Platform account exists')
    console.log('Owner Program:', info.owner.toBase58())

    // We need to decode the data to see the authority
    // Since we don't have the layout handy, let's just dump the raw data bytes 
    // The authority (Pubkey) is usually at the start of the account data (after discriminator)

    // Standard Anchor discriminator is 8 bytes
    // Pubkey is 32 bytes
    // So bytes 8-40 should be the authority

    const authorityBytes = info.data.slice(8, 40)
    const authority = new PublicKey(authorityBytes)

    console.log('🔑 Authority (Admin):', authority.toBase58())

    const EXPECTED_ADMIN = '8iG7Ca7ogX2xU6rCtrrEn77RsDEATK6xm1SZ92cviWQi'
    if (authority.toBase58() === EXPECTED_ADMIN) {
        console.log('✅ MATCH! Your wallet is the admin.')
    } else {
        console.log('❌ MISMATCH! Your wallet is NOT the admin.')
        console.log('Expected:', EXPECTED_ADMIN)
    }
}

checkPlatformAuthority()
