import {
  TxVersion,
  DEVNET_PROGRAM_ID
} from '@raydium-io/raydium-sdk-v2'
import { initSdk } from '../config'
import { PublicKey } from '@solana/web3.js'
import BN from 'bn.js'

export const createTrustfunPlatformDevnet = async () => {
  const raydium = await initSdk()
  const owner = new PublicKey('8iG7Ca7ogX2xU6rContrrEn77RsDEATK6xm1SZ92cviWQi')

  console.log('🔧 Creating Trustfun platform on devnet...')

  // Trustfun platform configuration
  const { transaction, extInfo, execute } = await raydium.launchpad.createPlatformConfig({
    programId: DEVNET_PROGRAM_ID.LAUNCHPAD_PROGRAM, // 🔴 DEVNET

    // Platform administration
    platformAdmin: owner,
    platformClaimFeeWallet: new PublicKey('CdosFyxXhmYFKuDWMARf7teSXvAUa7PtcEvQCbBw4Gri'),
    platformLockNftWallet: new PublicKey('5x7Hy7xMF977eLnBTbmAKWrEUDGZf8sTeX7zFQSaFftB'),

    // CP Config (Concentrated Pool config) - Devnet version
    cpConfigId: new PublicKey('5MxLgy9oPdTC3YgkiePHqr3EoCRD9uLVYRQS2ANAs7wy'), // Same config

    // Transfer fee extension (for Token2022)
    transferFeeExtensionAuth: owner,

    // Fee rates (0.5% each)
    creatorFeeRate: new BN(500), // 0.5%
    feeRate: new BN(500), // 0.5% platform fee

    // LP Distribution: 100% to Raydium Burn&Earn
    migrateCpLockNftScale: {
      platformScale: new BN(0),        // 0% to platform
      creatorScale: new BN(0),         // 0% to creator
      burnScale: new BN(1000000)       // 100% to burn&earn system
    },

    // Platform branding
    name: 'Trustfun',
    web: 'https://Trustfun.xyz',
    img: 'https://gateway.pinata.cloud/ipfs/bafybeiglka5kdkh4eja472gdbsk5p3fdluppyvsuepnnivhu7wyf27sdcu',

    txVersion: TxVersion.V0,
  })

  console.log('📡 Submitting transaction...')

  try {
    const sentInfo = await execute({ sendAndConfirm: true })
    console.log('✅ Trustfun Platform Created on Devnet!')
    console.log('🔑 Platform ID:', extInfo.platformId.toBase58())
    console.log('🔗 Transaction:', `https://explorer.solana.com/tx/${sentInfo.txId}?cluster=devnet`)

    return {
      platformId: extInfo.platformId.toBase58(),
      txId: sentInfo.txId,
      network: 'devnet'
    }
  } catch (error) {
    console.error('❌ Platform creation failed:', error)
    throw error
  }
}

// Execute the platform creation
createTrustfunPlatformDevnet()
  .then((result) => {
    console.log('🎉 Success:', result)
    process.exit(0)
  })
  .catch((error) => {
    console.error('💥 Error:', error)
    process.exit(1)
  })
