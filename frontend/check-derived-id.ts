import { PublicKey } from '@solana/web3.js'
import { LAUNCHPAD_PROGRAM, getPdaPlatformId } from '@raydium-io/raydium-sdk-v2'

const MY_WALLET = '8iG7Ca7ogX2xU6rCtrrEn77RsDEATK6xm1SZ92cviWQi'

async function checkDerivedPlatformId() {
    console.log('My Wallet:', MY_WALLET)

    const { publicKey: derivedPlatformId } = getPdaPlatformId(
        LAUNCHPAD_PROGRAM,
        new PublicKey(MY_WALLET)
    )

    console.log('Derived Platform ID:', derivedPlatformId.toBase58())

    const CURRENT_ID = 'B9xPLpz61u7dX4q2ELuZWMb6bkodgv37aHcsfRGoLgo'

    if (derivedPlatformId.toBase58() === CURRENT_ID) {
        console.log('✅ MATCH! This Platform ID belongs to your wallet.')
    } else {
        console.log('❌ MISMATCH! The Platform ID you are using does NOT belong to this wallet.')
        console.log('You should be using:', derivedPlatformId.toBase58())
    }
}

checkDerivedPlatformId()
