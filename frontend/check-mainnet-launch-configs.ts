import {
  Raydium,
  LAUNCHPAD_PROGRAM,
} from '@raydium-io/raydium-sdk-v2'
import { Connection, clusterApiUrl, PublicKey } from '@solana/web3.js'

async function checkMainnetLaunchConfigs() {
  console.log('🔍 Fetching Mainnet Launch Configs...\n')

  // Initialize mainnet connection
  const connection = new Connection(clusterApiUrl('mainnet-beta'))
  
  // Initialize Raydium for mainnet
  const raydium = await Raydium.load({
    connection,
    cluster: 'mainnet',
    disableLoadToken: true,
  })

  console.log('✅ Raydium initialized on mainnet-beta\n')

  try {
    // Fetch ALL launch configs from Raydium API
    console.log('📡 Fetching launch configs from Raydium API...\n')
    
    const launchConfigs = await raydium.api.fetchLaunchConfigs()
    
    console.log(`✅ Found ${launchConfigs.length} launch configs on mainnet\n`)
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n')
    
    // Display all configs with details
    launchConfigs.forEach((config, index) => {
      console.log(`📊 Config #${index + 1}`)
      console.log('─────────────────────────────────────────────────────────────')
      console.log('Name:', config.key.name)
      console.log('Config ID:', config.key.pubKey)
      console.log('Quote Token (mintB):', config.key.mintB)
      console.log('Epoch:', config.key.epoch)
      console.log('Index:', config.key.index)
      console.log('Curve Type:', config.key.curveType)
      console.log('')
      console.log('💰 Fees:')
      console.log(`  • Trade Fee Rate:     ${config.key.tradeFeeRate} bps`)
      console.log(`  • Max Share Fee Rate: ${config.key.maxShareFeeRate} bps`)
      console.log('')
      console.log('📊 Requirements:')
      console.log(`  • Min Supply A:       ${config.key.minSupplyA}`)
      console.log(`  • Max Lock Rate:      ${config.key.maxLockRate}`)
      console.log(`  • Min Sell Rate A:    ${config.key.minSellRateA}`)
      console.log(`  • Min Migrate Rate A: ${config.key.minMigrateRateA}`)
      console.log(`  • Min Fund Raising B: ${config.key.minFundRaisingB}`)
      console.log('')
      console.log('💵 Default Parameters:')
      console.log(`  • Supply Init:         ${config.defaultParams.supplyInit}`)
      console.log(`  • Total Sell A:        ${config.defaultParams.totalSellA}`)
      console.log(`  • Total Fund Raising B: ${config.defaultParams.totalFundRaisingB}`)
      console.log('')
      console.log('🔑 Fee Owners:')
      console.log(`  • Protocol Fee Owner:  ${config.key.protocolFeeOwner}`)
      console.log(`  • Migrate Fee Owner:   ${config.key.migrateFeeOwner}`)
      console.log('')
      console.log('🏦 Migration Wallets:')
      console.log(`  • Migrate to AMM:      ${config.key.migrateToAmmWallet}`)
      console.log(`  • Migrate to CPMM:     ${config.key.migrateToCpmmWallet}`)
      console.log('')
      
      // Identify quote token type
      if (config.key.mintB === 'So11111111111111111111111111111111111111112') {
        console.log('✅ This is a SOL quote token config')
      } else if (config.key.mintB === 'USD1ttGY1N17NEEHLmELoaybftRBUSErhqYiQzvEmuB') {
        console.log('✅ This is a USD1 quote token config')
      } else {
        console.log('⚠️  Quote token:', config.key.mintB)
      }
      
      console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n')
    })

    // Summary
    console.log('📋 SUMMARY')
    console.log('─────────────────────────────────────────────────────────────')
    console.log(`Total configs available: ${launchConfigs.length}\n`)
    
    // Group by quote token
    const solConfigs = launchConfigs.filter(c => c.key.mintB === 'So11111111111111111111111111111111111111112')
    const usd1Configs = launchConfigs.filter(c => c.key.mintB === 'USD1ttGY1N17NEEHLmELoaybftRBUSErhqYiQzvEmuB')
    const otherConfigs = launchConfigs.filter(c => 
      c.key.mintB !== 'So11111111111111111111111111111111111111112' && 
      c.key.mintB !== 'USD1ttGY1N17NEEHLmELoaybftRBUSErhqYiQzvEmuB'
    )
    
    console.log('📊 Configs by Quote Token:')
    console.log(`  • SOL configs:   ${solConfigs.length}`)
    console.log(`  • USD1 configs:  ${usd1Configs.length}`)
    console.log(`  • Other configs: ${otherConfigs.length}`)
    console.log('')
    
    if (solConfigs.length > 0) {
      console.log('✅ SOL Launch Config Found:')
      solConfigs.forEach(c => {
        console.log(`   - ${c.key.name}`)
        console.log(`     Config ID: ${c.key.pubKey}`)
      })
      console.log('')
    }
    
    if (usd1Configs.length > 0) {
      console.log('✅ USD1 Launch Config Found:')
      usd1Configs.forEach(c => {
        console.log(`   - ${c.key.name}`)
        console.log(`     Config ID: ${c.key.pubKey}`)
      })
      console.log('')
    }
    
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━')
    
  } catch (error) {
    console.error('❌ Error fetching launch configs:', error)
    console.error('\nError details:', error)
  }
}

checkMainnetLaunchConfigs()
  .then(() => {
    console.log('\n✅ Check completed')
    process.exit(0)
  })
  .catch((error) => {
    console.error('💥 Check failed:', error)
    process.exit(1)
  })

