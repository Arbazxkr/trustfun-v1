import {
  DEVNET_PROGRAM_ID,
  Raydium,
} from '@raydium-io/raydium-sdk-v2'
import { PublicKey, Connection, clusterApiUrl } from '@solana/web3.js'

// CP Config ID from Trustfun platform
const CP_CONFIG_ID = '5MxLgy9oPdTC3YgkiePHqr3EoCRD9uLVYRQS2ANAs7wy'

async function checkCpConfig() {
  console.log('🔍 Checking CP Config for Trustfun Platform...')
  console.log('CP Config ID:', CP_CONFIG_ID)

  // Initialize connection
  const connection = new Connection(clusterApiUrl('devnet'))

  // Initialize Raydium
  const raydium = await Raydium.load({
    connection,
    cluster: 'devnet',
    disableLoadToken: true,
  })

  console.log('✅ Raydium initialized')

  try {
    // Fetch CP config from API
    console.log('\n📡 Fetching CP config from Raydium API...')

    const cpmmConfigs = await raydium.api.getCpmmConfigs()

    console.log(`✅ Found ${cpmmConfigs.length} CPMM configs`)

    // Find our specific config
    const ourConfig = cpmmConfigs.find(config => config.id === CP_CONFIG_ID)

    if (!ourConfig) {
      console.log('❌ Config not found in API response')
      console.log('\nAvailable configs:')
      cpmmConfigs.forEach(config => {
        console.log(`- ${config.id}`)
        console.log(`  tradeFeeRate: ${config.tradeFeeRate}`)
        console.log(`  protocolFeeRate: ${config.protocolFeeRate}`)
        console.log(`  fundFeeRate: ${config.fundFeeRate}`)
        console.log(`  creatorFeeRate: ${config.creatorFeeRate}`)
        console.log(`  createPoolFee: ${config.createPoolFee}`)
        console.log('')
      })
      return
    }

    console.log('\n✅ Found Trustfun CP Config!')
    console.log('\n📊 CP Config Details:')
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━')
    console.log('Config ID:', ourConfig.id)
    console.log('Index:', ourConfig.index)
    console.log('')
    console.log('Fee Structure:')
    console.log('  tradeFeeRate:', ourConfig.tradeFeeRate, 'bps', `(${ourConfig.tradeFeeRate / 100}%)`)
    console.log('  protocolFeeRate:', ourConfig.protocolFeeRate, 'bps', `(${ourConfig.protocolFeeRate / 100}%)`)
    console.log('  fundFeeRate:', ourConfig.fundFeeRate, 'bps', `(${ourConfig.fundFeeRate / 100}%)`)
    console.log('  creatorFeeRate:', ourConfig.creatorFeeRate, 'bps', `(${ourConfig.creatorFeeRate / 100}%)`)
    console.log('')
    console.log('Pool Creation:')
    console.log('  createPoolFee:', ourConfig.createPoolFee, 'lamports', `(${Number(ourConfig.createPoolFee) / 1e9} SOL)`)
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━')

    // Analyze the creator fee
    console.log('\n🎯 Analysis:')
    if (ourConfig.creatorFeeRate === 0) {
      console.log('✅ CONFIRMED: creatorFeeRate is 0')
      console.log('   → NO separate creator fee on CPMM pool trades')
      console.log('   → Creators ONLY earn from locked LP NFT trading fees')
      console.log('   → Raydium\'s "Pool trading" section would show 0 for Trustfun tokens')
    } else {
      console.log('⚠️  creatorFeeRate is NOT zero:', ourConfig.creatorFeeRate, 'bps')
      console.log('   → Creators earn', ourConfig.creatorFeeRate / 100, '% on CPMM pool trades')
      console.log('   → This is SEPARATE from locked LP NFT fees')
      console.log('   → Dashboard should implement "Pool trading" fee collection')
    }

    // Calculate total fees
    const totalFeeRate = ourConfig.tradeFeeRate + ourConfig.creatorFeeRate
    console.log('\n💰 Total Fees on CPMM Trades:')
    console.log('  Trading Fee:', ourConfig.tradeFeeRate / 100, '%')
    console.log('  Creator Fee:', ourConfig.creatorFeeRate / 100, '%')
    console.log('  TOTAL:', totalFeeRate / 100, '%')

  } catch (error) {
    console.error('❌ Error fetching CP config:', error)

    // Try direct on-chain fetch as fallback
    console.log('\n🔄 Trying direct on-chain fetch...')
    try {
      const configPubkey = new PublicKey(CP_CONFIG_ID)
      const accountInfo = await connection.getAccountInfo(configPubkey)

      if (!accountInfo) {
        console.log('❌ Config account not found on-chain')
        return
      }

      console.log('✅ Config account found on-chain')
      console.log('Owner:', accountInfo.owner.toBase58())
      console.log('Data length:', accountInfo.data.length)
      console.log('Lamports:', accountInfo.lamports)

      // Try to decode the data
      console.log('\n📊 Raw config data (first 200 bytes):')
      console.log(accountInfo.data.slice(0, 200).toString('hex'))

    } catch (onChainError) {
      console.error('❌ On-chain fetch also failed:', onChainError)
    }
  }
}

checkCpConfig()
  .then(() => {
    console.log('\n✅ Check completed')
    process.exit(0)
  })
  .catch((error) => {
    console.error('💥 Check failed:', error)
    process.exit(1)
  })

