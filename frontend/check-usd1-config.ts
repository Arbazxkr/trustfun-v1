import {
  DEVNET_PROGRAM_ID,
  Raydium,
} from '@raydium-io/raydium-sdk-v2'
import { PublicKey, Connection, clusterApiUrl } from '@solana/web3.js'

async function checkUSD1Config() {
  console.log('🔍 Checking USD1 Launch Configuration...')

  // Initialize Raydium
  const connection = new Connection(clusterApiUrl('devnet'))
  const raydium = await Raydium.load({
    connection,
    cluster: 'devnet',
    disableLoadToken: true,
  })

  console.log('✅ Raydium initialized')

  // Fetch available launch configs
  console.log('📊 Fetching available launch configurations...')
  const launchConfigs = await raydium.api.fetchLaunchConfigs()

  // Find USD1 launch config
  const usd1LaunchConfig = launchConfigs.find(config =>
    config.key.mintB === 'USDCoctVLVnvTXBEuP9s8hntucdJokbo17RwHuNXemT'
  )

  if (!usd1LaunchConfig) {
    console.log('Available configs:')
    launchConfigs.forEach(config => {
      console.log(`- ${config.key.name}: ${config.key.mintB}`)
    })
    throw new Error('No USD1 launch configuration found')
  }

  console.log('✅ Found USD1 launch config:', usd1LaunchConfig.key.name)
  console.log('Config ID:', usd1LaunchConfig.key.pubKey)
  console.log('Default params from API:')
  console.log('- Supply:', usd1LaunchConfig.defaultParams.supplyInit)
  console.log('- Sell A:', usd1LaunchConfig.defaultParams.totalSellA)
  console.log('- Fund Raising B:', usd1LaunchConfig.defaultParams.totalFundRaisingB)

  // Convert to readable numbers
  const supply = Number(usd1LaunchConfig.defaultParams.supplyInit)
  const sellA = Number(usd1LaunchConfig.defaultParams.totalSellA)
  const fundB = Number(usd1LaunchConfig.defaultParams.totalFundRaisingB)

  console.log('')
  console.log('📊 Readable USD1 Config Values:')
  console.log('- Total Supply:', (supply / 1e6).toLocaleString(), 'USD1 tokens')
  console.log('- For Sale:', (sellA / 1e6).toLocaleString(), 'USD1 tokens')
  console.log('- Fundraising Target:', (fundB / 1e6).toLocaleString(), 'USD1')

  const sellPercent = (sellA / supply) * 100
  console.log('- Sell Percentage:', sellPercent.toFixed(1) + '%')

  console.log('')
  console.log('💡 Raydium UI would use these defaults for USD1 launches')
}

checkUSD1Config()
  .then(() => {
    console.log('✅ Check completed')
    process.exit(0)
  })
  .catch((error) => {
    console.error('💥 Check failed:', error)
    process.exit(1)
  })
