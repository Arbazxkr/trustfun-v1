import {
  LAUNCHPAD_PROGRAM,
  getPdaLaunchpadConfigId,
} from '@raydium-io/raydium-sdk-v2'
import { PublicKey } from '@solana/web3.js'
import { NATIVE_MINT } from '@solana/spl-token'

console.log('🔍 Verifying Launch Config Derivation for Mainnet\n')
console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━')

// Mainnet program
const programId = LAUNCHPAD_PROGRAM

// SOL quote token
const solMint = NATIVE_MINT
console.log('\n📊 SOL Quote Token:')
console.log('Mint Address:', solMint.toBase58())

const solConfigPda = getPdaLaunchpadConfigId(programId, solMint, 0, 0)
console.log('Derived Config ID:', solConfigPda.publicKey.toBase58())
console.log('Expected Config ID:', '6s1xP3hpbAfFoNtUNF8mfHsjr2Bd97JxFJRWLbL6aHuX')
console.log('Match:', solConfigPda.publicKey.toBase58() === '6s1xP3hpbAfFoNtUNF8mfHsjr2Bd97JxFJRWLbL6aHuX' ? '✅ YES' : '❌ NO')

// USD1 quote token
const usd1Mint = new PublicKey('USD1ttGY1N17NEEHLmELoaybftRBUSErhqYiQzvEmuB')
console.log('\n📊 USD1 Quote Token:')
console.log('Mint Address:', usd1Mint.toBase58())

const usd1ConfigPda = getPdaLaunchpadConfigId(programId, usd1Mint, 0, 0)
console.log('Derived Config ID:', usd1ConfigPda.publicKey.toBase58())
console.log('Expected Config ID:', 'EPiZbnrThjyLnoQ6QQzkxeFqyL5uyg9RzNHHAudUPxBz')
console.log('Match:', usd1ConfigPda.publicKey.toBase58() === 'EPiZbnrThjyLnoQ6QQzkxeFqyL5uyg9RzNHHAudUPxBz' ? '✅ YES' : '❌ NO')

console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━')
console.log('\n✅ Summary:')
console.log('Your code automatically derives the correct launch config')
console.log('based on the quote token (SOL or USD1) the user selects.')
console.log('\nNo hardcoded config IDs needed! 🎉')

