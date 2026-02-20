import {
  TxVersion,
  DEVNET_PROGRAM_ID,
  Raydium,
  getPdaPlatformId,
} from './raydium-sdk-V2'
import { PublicKey, Keypair, Connection, clusterApiUrl } from '@solana/web3.js'
import BN from 'bn.js'
import bs58 from 'bs58'

// Admin wallet private key
// Admin wallet private key (SECURED)
// Use environment variables or local safe-file config
const ADMIN_PRIVATE_KEY = process.env.ADMIN_PRIVATE_KEY || 'YOUR_PRIVATE_KEY_HERE';
const ADMIN_PUBKEY = '8iG7Ca7ogX2xU6rContrrEn77RsDEATK6xm1SZ92cviWQi'

async function createTrustfunPlatformDevnet() {
  console.log('🚀 Creating Trustfun Platform Config on Devnet...')

  // Create keypair from private key
  const adminKeypair = Keypair.fromSecretKey(bs58.decode(ADMIN_PRIVATE_KEY))

  console.log('Admin Wallet:', adminKeypair.publicKey.toBase58())

  // Initialize Raydium
  const connection = new Connection(clusterApiUrl('devnet'))
  const raydium = await Raydium.load({
    connection,
    owner: adminKeypair,
    cluster: 'devnet',
    // Disable token account loading for faster init
    disableLoadToken: true,
  })

  console.log('✅ Raydium initialized')

  // Check wallet balance
  const balance = await connection.getBalance(adminKeypair.publicKey)
  console.log('💰 Wallet Balance:', balance / 1e9, 'SOL')

  if (balance < 1e9) { // Less than 1 SOL
    console.log('⚠️  Insufficient balance. Requesting airdrop...')
    try {
      const airdropSig = await connection.requestAirdrop(adminKeypair.publicKey, 2e9) // 2 SOL
      await connection.confirmTransaction(airdropSig)
      console.log('✅ Airdrop successful:', airdropSig)
    } catch (error) {
      console.log('❌ Airdrop failed, continuing anyway...', (error as Error).message)
    }
  }

  // Check if platform already exists
  const { publicKey: platformId } = getPdaPlatformId(DEVNET_PROGRAM_ID.LAUNCHPAD_PROGRAM, adminKeypair.publicKey)
  console.log('🔍 Checking for existing platform:', platformId.toBase58())

  try {
    const platformAccount = await connection.getAccountInfo(platformId)
    if (platformAccount) {
      console.log('⚠️  Platform already exists! Platform ID:', platformId.toBase58())
      return {
        platformId: platformId.toBase58(),
        status: 'already_exists',
        txId: null
      }
    }
  } catch (error) {
    console.log('✅ No existing platform found, proceeding...')
  }

  // Platform configuration parameters
  const platformConfigParams = {
    programId: DEVNET_PROGRAM_ID.LAUNCHPAD_PROGRAM,
    platformAdmin: adminKeypair.publicKey,
    platformClaimFeeWallet: new PublicKey('CdosFyxXhmYFKuDWMARf7teSXvAUa7PtcEvQCbBw4Gri'),
    platformLockNftWallet: new PublicKey('CdosFyxXhmYFKuDWMARf7teSXvAUa7PtcEvQCbBw4Gri'),

    // Required for all platform configs (even CPMM)
    cpConfigId: new PublicKey('5MxLgy9oPdTC3YgkiePHqr3EoCRD9uLVYRQS2ANAs7wy'), // Devnet CP config
    transferFeeExtensionAuth: adminKeypair.publicKey, // Use admin wallet

    // 0.5% platform + 0.5% creator fees
    feeRate: new BN(500),        // 0.5% platform fee
    creatorFeeRate: new BN(500), // 0.5% creator fee

    // 50/50 split of CPMM fees
    migrateCpLockNftScale: {
      platformScale: new BN(500000),   // 50% → $0.42 from 1% fees
      creatorScale: new BN(500000),    // 50% → $0.42 from 1% fees
      burnScale: new BN(0)             // 0% burned
    },

    // Platform branding
    name: 'Trustfun',
    web: 'https://Trustfun.xyz',
    img: 'https://gateway.pinata.cloud/ipfs/bafybeiglka5kdkh4eja472gdbsk5p3fdluppyvsuepnnivhu7wyf27sdcu',

    txVersion: TxVersion.V0,
  }

  console.log('📋 Platform Config Parameters:')
  console.log('- Admin:', platformConfigParams.platformAdmin.toBase58())
  console.log('- Claim Fee Wallet:', platformConfigParams.platformClaimFeeWallet.toBase58())
  console.log('- Lock NFT Wallet:', platformConfigParams.platformLockNftWallet.toBase58())
  console.log('- Fee Rate:', platformConfigParams.feeRate.toString(), 'bps (0.5%)')
  console.log('- Creator Fee Rate:', platformConfigParams.creatorFeeRate.toString(), 'bps (0.5%)')
  console.log('- Platform Scale:', platformConfigParams.migrateCpLockNftScale.platformScale.toString(), '(50%)')
  console.log('- Creator Scale:', platformConfigParams.migrateCpLockNftScale.creatorScale.toString(), '(50%)')
  console.log('- Burn Scale:', platformConfigParams.migrateCpLockNftScale.burnScale.toString(), '(0%)')

  try {
    console.log('📡 Submitting platform config transaction...')

    const { transaction, extInfo, execute } = await raydium.launchpad.createPlatformConfig(platformConfigParams)

    console.log('Transaction created successfully')

    // Execute the transaction
    const sentInfo = await execute({ sendAndConfirm: true })

    console.log('🎉 Trustfun Platform Config Created Successfully!')
    console.log('🔑 Platform ID:', extInfo.platformId.toBase58())
    console.log('🔗 Transaction:', `https://explorer.solana.com/tx/${sentInfo.txId}?cluster=devnet`)

    return {
      platformId: extInfo.platformId.toBase58(),
      txId: sentInfo.txId,
      network: 'devnet'
    }

  } catch (error) {
    console.error('❌ Platform config creation failed:', error)
    throw error
  }
}

// Execute the deployment
createTrustfunPlatformDevnet()
  .then((result) => {
    if (result.status === 'already_exists') {
      console.log('ℹ️  Platform already exists:', result)
      process.exit(0)
    } else {
      console.log('✅ Deployment completed:', result)
      process.exit(0)
    }
  })
  .catch((error) => {
    console.error('💥 Deployment failed:', error)
    process.exit(1)
  })
