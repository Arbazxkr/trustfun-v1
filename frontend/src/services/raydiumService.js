/**
 * Raydium Service - Centralized service for Raydium API interactions
 * Uses Raydium's public API endpoints for token data
 */

import axios from 'axios';
import { Buffer } from 'buffer';
import { PublicKey, Connection } from '@solana/web3.js';
import { getPdaLaunchpadVaultId, DEV_LAUNCHPAD_PROGRAM, Curve } from '@raydium-io/raydium-sdk-v2';

// Raydium API endpoints - Follow SDK pattern: mainnet URLs for mainnet cluster
const isDevnet = (typeof window !== 'undefined' && (
  window.localStorage?.getItem('solana-network') === 'devnet' ||
  process.env.NEXT_PUBLIC_SOLANA_NETWORK === 'devnet' ||
  process.env.NEXT_PUBLIC_RPC_ENDPOINT?.includes('devnet')
)) || false; // Default to mainnet for production

const MINT_INFO_URL = isDevnet
  ? 'https://launch-mint-v1-devnet.raydium.io/get/by/mints'
  : 'https://launch-mint-v1.raydium.io/get/by/mints';

const CONFIG_LIST_URL = isDevnet
  ? 'https://launch-mint-v1-devnet.raydium.io/main/configs'
  : 'https://launch-mint-v1.raydium.io/main/configs';

const TRADE_HISTORY_URL = isDevnet
  ? 'https://launch-history-v1-devnet.raydium.io/trade'
  : 'https://launch-history-v1.raydium.io/trade';

const RAYDIUM_API_BASE = isDevnet
  ? 'https://api-v3-devnet.raydium.io'
  : 'https://api-v3.raydium.io';

// Singleton connection instance - reused across all SDK calls to avoid creating multiple connections
let cachedConnection = null;
function getConnection() {
  if (!cachedConnection) {
    // Use Helius RPC for better rate limits and reliability
    const rpcUrl = process.env.NEXT_PUBLIC_SOLANA_RPC_URL
      || process.env.NEXT_PUBLIC_RPC_ENDPOINT
      || 'https://mainnet.helius-rpc.com/?api-key=5db29b92-404d-4dce-b202-053b93776b4f';
    cachedConnection = new Connection(rpcUrl, 'confirmed');
  }
  return cachedConnection;
}

/**
 * Fetch token metadata from Raydium API
 * @param {string[]} mints - Array of token mint addresses
 * @returns {Promise<Object[]>} Token metadata array
 */
export async function fetchMintInfo(mints) {
  if (!mints || mints.length === 0) return [];

  try {
    // Use the correct Raydium launchpad API endpoint
    const response = await axios.get(
      `${MINT_INFO_URL}?ids=${mints.join(',')}`,
      { timeout: 15000 }
    );

    if (response.data?.success && response.data?.data?.rows) {
      // Convert Raydium format to our expected format
      // Note: Raydium API may return incomplete supply data, but we'll get the real data from pool accounts during trading
      return response.data.data.rows.map(token => ({
        mint: token.mint,
        name: token.name || 'Unknown',
        symbol: token.symbol || '???',
        imgUrl: token.image || token.imgUrl || '',
        description: token.description || 'Token from Raydium launchpad',
        createAt: token.createAt,
        creator: token.creator,
        supply: token.supply?.toString() || '0', // API supply - may be incomplete
        decimals: token.decimals || 9,
        poolId: token.poolId,
        status: 'active',
        // Include market data from Raydium API
        marketCap: token.marketCap || 0,
        volumeU: token.volumeU || 0,
        finishingRate: token.finishingRate || 0,
        // Include mintB and config/platform info for trading
        mintB: token.mintB,
        configInfo: token.configInfo,
        platformInfo: token.platformInfo,
        // Include additional fields that might be useful
        ...token
      }));
    }

    return [];
  } catch (error) {
    console.error('Error fetching mint info:', error);
    return [];
  }
}

/**
 * Fetch token data directly from blockchain (fallback for newly created tokens)
 * @param {string} mint - Token mint address
 * @returns {Promise<Object>} Token metadata from blockchain
 */
export async function fetchTokenFromBlockchain(mint) {
  if (!mint) return null;

  try {
    const { Raydium, getPdaLaunchpadPoolId } = await import('@raydium-io/raydium-sdk-v2');
    const { PublicKey, Connection } = await import('@solana/web3.js');
    const { MintLayout, TOKEN_PROGRAM_ID } = await import('@solana/spl-token');

    const connection = getConnection();
    const mintPubkey = new PublicKey(mint);

    // Fetch mint account info
    const mintAccountInfo = await connection.getAccountInfo(mintPubkey);
    if (!mintAccountInfo) {
      console.warn('Mint account not found:', mint);
      return null;
    }

    const mintData = MintLayout.decode(mintAccountInfo.data);
    const decimals = mintData.decimals;
    const supply = Number(mintData.supply) / Math.pow(10, decimals);

    // Derive poolId from mint address
    // Trustfun uses the default config: 6s1xP3hpbAfFoNtUNF8mfHsjr2Bd97JxFJRWLbL6aHuX
    const configId = new PublicKey('6s1xP3hpbAfFoNtUNF8mfHsjr2Bd97JxFJRWLbL6aHuX');
    const programId = new PublicKey('CPMMoo8L3F4NbTegBCKVNunggL7H1ZpdTHKxQB5qKP1C'); // Raydium Launchpad program

    const { publicKey: poolId } = getPdaLaunchpadPoolId(programId, configId, mintPubkey);

    // Initialize Raydium SDK
    const raydium = await Raydium.load({
      connection,
      cluster: isDevnet ? 'devnet' : 'mainnet',
      disableLoadToken: true
    });

    // Fetch pool data from blockchain
    const poolData = await raydium.launchpad.getRpcPoolInfo({ poolId });

    if (!poolData) {
      console.warn('Pool data not found for:', poolId.toBase58());
      return null;
    }

    // Return token info in expected format
    return {
      mint,
      poolId: poolId.toBase58(),
      name: 'Loading...', // Will be updated when API indexes
      symbol: '???',
      imgUrl: '',
      description: '',
      decimals,
      supply,
      creator: poolData.creator?.toBase58() || '',
      createAt: Date.now(),
      status: 'active',
      // Pool data from blockchain
      marketCap: 0, // Calculate from pool reserves
      volumeU: 0,
      finishingRate: 0,
      configInfo: {
        pubKey: configId.toBase58(),
        curveType: 0,
        mintB: 'So11111111111111111111111111111111111111112' // SOL
      },
      mintB: {
        address: 'So11111111111111111111111111111111111111112',
        symbol: 'WSOL',
        decimals: 9
      },
      // Include pool data for trading
      poolInfo: poolData
    };
  } catch (error) {
    console.error('Error fetching token from blockchain:', error);
    return null;
  }
}

/**
 * Fetch pool information from Raydium using SDK
 * Handles both launchpad pools and graduated AMM/CPMM pools
 * @param {string} poolId - Pool ID (launchpad pool or AMM pool ID)
 * @param {string} mint - Token mint address
 * @param {string} creator - Creator address
 * @param {string} migrateAmmId - Migrated AMM pool ID (for graduated tokens)
 * @returns {Promise<Object>} Pool information with RPC data (supply, virtualA, virtualB, etc.)
 */
export async function fetchPoolInfo(poolId, mint, creator, migrateAmmId = null) {
  if (!poolId) {
    console.warn('fetchPoolInfo called with null poolId');
    return null;
  }

  try {
    const poolPublicKey = new PublicKey(poolId);
    let vaultAddresses = {};
    let poolKeys = null;
    let rpcPoolData = null;

    // Check if token is graduated (has migrateAmmId)
    const isGraduated = !!migrateAmmId;

    if (isGraduated && migrateAmmId) {
      // For graduated tokens, fetch AMM/CPMM pool data
      try {
        const ammPoolId = new PublicKey(migrateAmmId);

        // Try to fetch AMM pool keys (for standard AMM pools)
        try {
          const { Raydium } = await import('@raydium-io/raydium-sdk-v2');

          // Use singleton connection instance
          const cleanConnection = getConnection();

          // Initialize Raydium instance with clean connection
          const raydium = await Raydium.load({
            connection: cleanConnection,
            cluster: isDevnet ? 'devnet' : 'mainnet',
            disableLoadToken: true
          });

          // Fetch pool account info
          const poolAccountInfo = await cleanConnection.getAccountInfo(ammPoolId);

          if (poolAccountInfo) {
            // Try to decode as AMM pool
            try {
              const ammPoolInfo = raydium.liquidity.decodePoolInfo(poolAccountInfo);
              if (ammPoolInfo) {
                vaultAddresses.vaultA = ammPoolInfo.baseVault?.toString();
                vaultAddresses.vaultB = ammPoolInfo.quoteVault?.toString();
                vaultAddresses.tokenVault = ammPoolInfo.baseVault?.toString();
                vaultAddresses.solVault = ammPoolInfo.quoteVault?.toString();

                poolKeys = {
                  baseVault: ammPoolInfo.baseVault,
                  quoteVault: ammPoolInfo.quoteVault,
                  baseMint: ammPoolInfo.baseMint,
                  quoteMint: ammPoolInfo.quoteMint
                };
              }
            } catch (ammError) {
              // Not an AMM pool, try CPMM (following raydium-sdk-V2-demo/src/cpmm/swap.ts pattern)
              if (raydium.cpmm && typeof raydium.cpmm.getPoolInfoFromRpc === 'function') {
                try {
                  const cpmmData = await raydium.cpmm.getPoolInfoFromRpc(ammPoolId);
                  if (cpmmData && cpmmData.poolInfo) {
                    const cpmmPoolInfo = cpmmData.poolInfo;
                    vaultAddresses.vaultA = cpmmPoolInfo.vaultA?.toString();
                    vaultAddresses.vaultB = cpmmPoolInfo.vaultB?.toString();
                    vaultAddresses.tokenVault = cpmmPoolInfo.vaultA?.toString();
                    vaultAddresses.solVault = cpmmPoolInfo.vaultB?.toString();

                    poolKeys = cpmmData.poolKeys || {
                      baseVault: cpmmPoolInfo.vaultA,
                      quoteVault: cpmmPoolInfo.vaultB,
                      baseMint: cpmmPoolInfo.mintA,
                      quoteMint: cpmmPoolInfo.mintB
                    };

                    // Capture RPC data (reserves) for calculations
                    if (cpmmData.rpcData) {
                      rpcPoolData = cpmmData.rpcData;
                    }
                  }
                } catch (cpmmError) {
                  // CPMM fetching failed, pool might be a different type
                }
              }
            }
          }
        } catch (sdkError) {
          console.warn('Error fetching graduated pool data:', sdkError);
        }
      } catch (error) {
        console.warn('Error processing graduated pool:', error);
      }
    }

    // For launchpad tokens (non-graduated), fetch pool RPC data using Raydium SDK
    if (!isGraduated && mint) {
      try {
        const { Raydium, LaunchpadPool } = await import('@raydium-io/raydium-sdk-v2');

        // Use singleton connection instance
        const cleanConnection = getConnection();

        // Initialize Raydium instance
        const raydium = await Raydium.load({
          connection: cleanConnection,
          cluster: isDevnet ? 'devnet' : 'mainnet',
          disableLoadToken: true
        });

        // Fetch pool RPC data
        rpcPoolData = await raydium.launchpad.getRpcPoolInfo({ poolId: poolPublicKey });

        // Derive vault addresses
        const mintPublicKey = new PublicKey(mint);
        const { publicKey: tokenVault } = getPdaLaunchpadVaultId(DEV_LAUNCHPAD_PROGRAM, poolPublicKey, mintPublicKey);
        vaultAddresses.tokenVault = tokenVault.toBase58();
        vaultAddresses.vaultA = tokenVault.toBase58(); // For compatibility

        // For launchpad pools, there's no separate SOL vault (it's in the pool account)
        vaultAddresses.solVault = null;
        vaultAddresses.vaultB = null;
      } catch (e) {
        console.error('❌ Could not fetch launchpad pool RPC data:', {
          error: e.message,
          poolId: poolPublicKey.toBase58(),
          mint,
          stack: e.stack
        });
      }
    }

    return {
      id: poolId,
      vaultAddresses,
      poolKeys,
      isGraduated,
      // Include the full RPC pool data (supply, virtualA, virtualB, etc.)
      ...rpcPoolData
    };
  } catch (error) {
    console.error('Error fetching pool info:', error);

    // Fallback: return minimal pool info
    return {
      id: poolId,
      vaultAddresses: {},
      poolKeys: null,
      isGraduated: false
    };
  }
}

/**
 * Fetch trade history for a pool
 * @param {Object} params
 * @param {string} params.poolId - Pool ID
 * @param {number} params.limit - Number of trades to fetch
 * @param {number} params.minAmount - Minimum trade amount filter
 * @param {number} params.maxAmount - Maximum trade amount filter
 * @param {string} params.nextPageKey - Pagination key
 * @returns {Promise<Object>} Trade history with pagination
 */
export async function fetchTradeHistory({ poolId, limit = 50, minAmount, maxAmount, nextPageKey }) {
  if (!poolId) return { rows: [], nextPageKey: null };

  try {
    // Use proxy to avoid CORS issues
    let url = `/api/raydium/trade?poolId=${poolId}&limit=${limit}`;
    if (isDevnet) url += '&network=devnet';
    if (minAmount !== undefined) url += `&minAmount=${minAmount}`;
    if (maxAmount !== undefined) url += `&maxAmount=${maxAmount}`;
    if (nextPageKey) url += `&cursor=${nextPageKey}`;

    const response = await axios.get(url, { timeout: 10000 });

    if (response.data?.success && response.data?.data) {
      return {
        rows: response.data.data.rows || [],
        nextPageKey: response.data.data.nextPageKey || null
      };
    }

    return { rows: [], nextPageKey: null };
  } catch (error) {
    console.error('Error fetching trade history:', error);
    return { rows: [], nextPageKey: null };
  }
}

/**
 * Fetch holder information for a token
 * @param {Object} connection - Solana connection
 * @param {string} mint - Token mint address
 * @param {number} supply - Token supply (optional, fetched if not provided)
 * @returns {Promise<Object[]>} Holder list with percentages
 */
export async function fetchHolders(connection, mint, supply) {
  if (!connection || !mint) return [];

  try {
    const { PublicKey } = await import('@solana/web3.js');
    const { MintLayout } = await import('@solana/spl-token');

    const mintPubkey = new PublicKey(mint);

    // Get largest token accounts
    const largestAccounts = await connection.getTokenLargestAccounts(mintPubkey);

    // Get supply if not provided
    let totalSupply = supply;
    if (!totalSupply) {
      const mintInfo = await connection.getAccountInfo(mintPubkey);
      if (mintInfo) {
        const decoded = MintLayout.decode(mintInfo.data);
        totalSupply = Number(decoded.supply) / Math.pow(10, decoded.decimals);
      }
    }

    if (!totalSupply) return [];

    // Calculate percentages
    return largestAccounts.value.map((holder, idx) => ({
      rank: idx + 1,
      address: holder.address.toBase58(),
      amount: holder.uiAmount || 0,
      percentage: Number(((holder.uiAmount || 0) / totalSupply * 100).toFixed(2))
    }));
  } catch (error) {
    console.error('Error fetching holders:', error);
    return [];
  }
}

/**
 * Calculate market cap using Raydium SDK
 * @param {Object} poolInfo - Pool information
 * @param {Object} mintInfo - Mint information
 * @param {number} solPrice - SOL price in USD
 * @returns {Object} Market cap data
 */
export function calculateMarketCap(poolInfo, mintInfo, solPrice) {
  if (!poolInfo || !mintInfo || !solPrice) {
    console.warn('[calculateMarketCap]: Missing required parameters', { poolInfo, mintInfo, solPrice });
    return { currentMarketCap: 0, marketCapRange: [0, 0, 0, 0] };
  }

  try {
    const curveType = mintInfo.configInfo?.curveType || 0;

    // Validate curve type (0, 1, 2 are valid)
    if (![0, 1, 2].includes(curveType)) {
      console.warn('[calculateMarketCap]: Invalid curve type:', curveType);
      return { currentMarketCap: 0, marketCapRange: [0, 0, 0, 0] };
    }

    const curve = Curve.getCurve(curveType);

    // Validate poolInfo has required properties
    if (!poolInfo.supply || !poolInfo.mintDecimalsA || !poolInfo.virtualA || !poolInfo.virtualB || !poolInfo.realA || !poolInfo.realB) {
      console.warn('[calculateMarketCap]: poolInfo missing required properties for curve calculation', poolInfo);
      return { currentMarketCap: 0, marketCapRange: [0, 0, 0, 0] };
    }

    const poolPrice = curve.getPoolPrice({
      poolInfo,
      decimalA: poolInfo.mintDecimalsA,
      decimalB: poolInfo.mintDecimalsB || 9
    });

    // Check if poolPrice is valid
    if (!poolPrice || typeof poolPrice.mul !== 'function') {
      console.warn('[calculateMarketCap]: Invalid poolPrice returned from curve.getPoolPrice():', poolPrice);
      return { currentMarketCap: 0, marketCapRange: [0, 0, 0, 0] };
    }

    const currentMarketCap = poolPrice
      .mul(poolInfo.supply.toString())
      .div(Math.pow(10, poolInfo.mintDecimalsA))
      .mul(solPrice)
      .toNumber();

    // Calculate market cap range based on bonding curve
    const startPrice = parseFloat(mintInfo.initPrice || '0');
    const endPrice = mintInfo.endPrice ? parseFloat(mintInfo.endPrice) : startPrice * 4;
    const priceStep = (endPrice - startPrice) / 3;

    const priceRange = [
      startPrice,
      startPrice + priceStep,
      startPrice + priceStep * 2,
      endPrice
    ];

    const marketCapRange = priceRange.map(price =>
      price * poolInfo.supply.toString() / Math.pow(10, poolInfo.mintDecimalsA) * solPrice
    );

    return { currentMarketCap, marketCapRange };
  } catch (error) {
    console.error('Error calculating market cap:', error);
    return { currentMarketCap: 0, marketCapRange: [0, 0, 0, 0] };
  }
}

/**
 * Decode pool account data from blockchain
 * @param {Buffer} data - Account data buffer
 * @returns {Object} Decoded pool information
 */
export function decodePoolAccount(data) {
  try {
    return LaunchpadPool.decode(data);
  } catch (error) {
    console.error('Error decoding pool account:', error);
    return null;
  }
}

export default {
  fetchMintInfo,
  fetchTokenFromBlockchain,
  fetchPoolInfo,
  fetchTradeHistory,
  fetchHolders,
  calculateMarketCap,
  decodePoolAccount
};

