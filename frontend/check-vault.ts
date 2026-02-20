import { PublicKey } from '@solana/web3.js'
import { NATIVE_MINT } from '@solana/spl-token'
import { LAUNCHPAD_PROGRAM, getPdaPlatformVault } from '@raydium-io/raydium-sdk-v2'

const PLATFORM_ID = 'B9xPLpz61u7dX4q2ELuZWMb6bkodgv37aHcsfRGoLgo'

async function checkVaultDerivation() {
    console.log('Platform ID:', PLATFORM_ID)

    const { publicKey: vaultAddress } = getPdaPlatformVault(
        LAUNCHPAD_PROGRAM,
        new PublicKey(PLATFORM_ID),
        NATIVE_MINT
    )

    console.log('Derived Vault Address:', vaultAddress.toBase58())

    const ON_CHAIN_VAULT = '4hS8V48VXe2J3fm2N4SwPh7oS4JGLeobh3DacbxziPGY'

    if (vaultAddress.toBase58() === ON_CHAIN_VAULT) {
        console.log('✅ MATCH! Vault address is correct.')
    } else {
        console.log('❌ MISMATCH! SDK derives a different vault address.')
    }
}

checkVaultDerivation()
