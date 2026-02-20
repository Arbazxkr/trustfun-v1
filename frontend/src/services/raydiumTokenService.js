import { Connection, PublicKey } from '@solana/web3.js';
import { TOKEN_PROGRAM_ID, TOKEN_2022_PROGRAM_ID, getMint } from '@solana/spl-token';
import { parseTokenAccountResp } from '@raydium-io/raydium-sdk-v2';

/**
 * Raydium-based token balance fetching service
 * Fetches token balances directly from Solana blockchain using RPC
 * Based on Raydium SDK implementation
 */

// Use the same Helius devnet RPC as holders section for consistency
const HELIUS_RPC_URL = 'https://mainnet.helius-rpc.com/?api-key=27c7be83-a1d6-4853-aea0-84780643f593';
const HELIUS_RPC_URL_FALLBACK = 'https://mainnet.helius-rpc.com/?api-key=5db29b92-404d-4dce-b202-053b93776b4f';

// Raydium API endpoints for mainnet
const RAYDIUM_API_BASE = 'https://api-v3.raydium.io';
const RAYDIUM_MINT_INFO_ENDPOINT = '/mint/ids';
const RAYDIUM_MINT_API = 'https://launch-mint-v1.raydium.io';

/**
 * Fetch token metadata from Raydium API
 * @param {Array<string>} mintAddresses - Array of token mint addresses
 * @returns {Promise<Object>} Map of mint address to token metadata
 */
const fetchTokenMetadataFromRaydium = async (mintAddresses) => {
  try {
    if (!mintAddresses || mintAddresses.length === 0) {
      return {};
    }

    const uniqueMints = [...new Set(mintAddresses)];
    const batchSize = 50;
    const metadataMap = {};

    for (let i = 0; i < uniqueMints.length; i += batchSize) {
      const batch = uniqueMints.slice(i, i + batchSize);
      const mintsQuery = batch.join(',');

      try {
        const response = await fetch(`${RAYDIUM_API_BASE}${RAYDIUM_MINT_INFO_ENDPOINT}?mints=${mintsQuery}`);

        if (response.ok) {
          const data = await response.json();
          if (data && Array.isArray(data)) {
            data.forEach(token => {
              if (token && token.address) {
                metadataMap[token.address] = {
                  name: token.name || token.symbol || 'Unknown',
                  symbol: token.symbol || 'UNKNOWN',
                  image: token.logoURI || null,
                  decimals: token.decimals || 9
                };
              }
            });
          }
        }
      } catch (err) {
        console.warn(`Failed to fetch metadata batch ${i}:`, err);
      }
    }

    return metadataMap;
  } catch (error) {
    console.warn('Error fetching token metadata from Raydium:', error);
    return {};
  }
};

/**
 * Fetch token prices from Jupiter API
 * @param {Array<string>} mints - Array of mint addresses
 * @returns {Promise<Object>} Map of mint to price data
 */
const fetchTokenPricesFromDexScreener = async (mints) => {
  try {
    if (!mints || mints.length === 0) return {};

    const uniqueMints = [...new Set(mints)];
    const batchSize = 30; // DexScreener limit
    const allPrices = {};

    for (let i = 0; i < uniqueMints.length; i += batchSize) {
      const batch = uniqueMints.slice(i, i + batchSize);
      const ids = batch.join(',');

      try {
        const response = await fetch(`https://api.dexscreener.com/latest/dex/tokens/${ids}`);
        if (response.ok) {
          const data = await response.json();
          if (data && data.pairs) {
            const bestPairs = {};
            data.pairs.forEach(pair => {
              if (pair && pair.baseToken && pair.baseToken.address) {
                const mint = pair.baseToken.address;
                // Prefer pairs with higher liquiditiy
                if (!bestPairs[mint] || (pair.liquidity?.usd > (bestPairs[mint].liquidity?.usd || 0))) {
                  bestPairs[mint] = pair;
                }
              }
            });

            Object.values(bestPairs).forEach(pair => {
              if (pair && pair.baseToken && pair.priceUsd) {
                allPrices[pair.baseToken.address] = {
                  usdPrice: parseFloat(pair.priceUsd),
                  priceChange24h: pair.priceChange?.h24 || 0
                };
              }
            });
          }
        }
      } catch (err) {
        console.warn(`Failed to fetch DexScreener prices batch ${i}:`, err);
      }
    }

    return allPrices;
  } catch (error) {
    console.warn('Error fetching prices from DexScreener:', error);
    return {};
  }
};

/**
 * Fetch all platform tokens (tokens created on our launchpad)
 * @param {string} walletAddress - The wallet public key as string
 * @returns {Promise<Set>} Set of platform token mint addresses
 */
const fetchPlatformTokens = async (walletAddress) => {
  try {
    // Fetch all tokens from the platform (not just user's created tokens)
    const response = await fetch(`${RAYDIUM_MINT_API}/get/list?sort=new&size=100`);

    if (!response.ok) {
      console.warn('Failed to fetch platform tokens from Raydium API');
      return new Set();
    }

    const data = await response.json();

    if (!data.success || !data.data?.rows) {
      return new Set();
    }

    // Create a set of all platform token mints
    const platformMints = new Set(data.data.rows.map(token => token.mint));
    return platformMints;
  } catch (error) {
    console.warn('Error fetching platform tokens:', error);
    return new Set();
  }
};

const fetchTokenDataFromGeckoTerminal = async (mints) => {
  try {
    if (!mints || mints.length === 0) return {};

    const uniqueMints = [...new Set(mints)];
    const batchSize = 30;
    const allData = {};

    for (let i = 0; i < uniqueMints.length; i += batchSize) {
      const batch = uniqueMints.slice(i, i + batchSize);
      const ids = batch.join(',');

      try {
        const response = await fetch(`https://api.geckoterminal.com/api/v2/networks/solana/tokens/multi/${ids}`);
        if (response.ok) {
          const data = await response.json();
          if (data && data.data) {
            data.data.forEach(item => {
              if (item && item.attributes) {
                const attr = item.attributes;
                // GeckoTerminal returns address in attributes usually
                const address = attr.address || item.id.replace('solana_', '');
                allData[address] = {
                  name: attr.name,
                  symbol: attr.symbol,
                  image: attr.image_url,
                  decimals: attr.decimals,
                  price: parseFloat(attr.price_usd || '0')
                };
              }
            });
          }
        }
      } catch (err) {
        console.warn(`GeckoTerminal batch ${i} failed:`, err);
      }
    }
    return allData;
  } catch (error) {
    console.warn('Error fetching from GeckoTerminal:', error);
    return {};
  }
};

/**
 * Fetch all token accounts for a wallet address using Raydium SDK approach
 * Only returns native SOL and platform tokens (tokens created on our launchpad)
 * @param {string} walletAddress - The wallet public key as string
 * @param {Connection} connection - Optional Solana connection instance
 * @returns {Promise<Array>} Array of token balances with metadata
 */
/**
 * Fetch all token accounts for a wallet using Helius DAS API (Fastest Method)
 * Falls back to standard RPC if DAS fails
 * @param {string} walletAddress - The wallet public key
 * @returns {Promise<Array>} Array of token balances with metadata
 */
export const fetchWalletTokenBalances = async (walletAddress) => {
  try {
    if (!walletAddress) throw new Error('Wallet address is required');

    // 1. Fetch via Helius DAS API (Digital Asset Standard)
    // This returns metadata + balances + prices (sometimes) in one call
    const response = await fetch(HELIUS_RPC_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        jsonrpc: '2.0',
        id: 'das-fetch',
        method: 'getAssetsByOwner',
        params: {
          ownerAddress: walletAddress,
          page: 1,
          limit: 1000,
          displayOptions: {
            showFungible: true,
            showNativeBalance: true, // Includes SOL
          },
        },
      }),
    });

    const { result } = await response.json();

    if (result && result.items) {
      // DAS API Success! Map the results.
      const balances = result.items.map((item) => {
        const isSOL = item.id === 'So11111111111111111111111111111111111111112'; // Wrapper or Native ID in DAS
        const isNative = item.interface === 'Qwerty' || item.id === '11111111111111111111111111111111'; // Check native flag or ID
        const tokenAmount = item.token_info?.balance || 0;
        const decimals = item.token_info?.decimals || 9;

        // Handle native SOL specifically if returned as a separate item type or check native balance field
        // Note: DAS often returns SOL as a "native_balance" field in the root, not always in items.
        // But with showNativeBalance: true, it might be in items or root. 
        // Let's rely on mapping standard fungibles first.

        let amount = 0;
        if (item.token_info) {
          amount = item.token_info.balance / Math.pow(10, item.token_info.decimals);
        }

        const isUSD1 = item.id === 'USD1ttGY1N17NEEHLmELoaybftRBUSErhqYiQzvEmuB';

        // Determine Name, Symbol, Image
        let name = item.content?.metadata?.name || 'Unknown';
        let symbol = item.content?.metadata?.symbol || 'Unknown';
        let image = item.content?.links?.image || item.content?.files?.[0]?.uri || null;

        if (isUSD1) {
          name = 'USD1';
          symbol = 'USD1';
          image = '/USD1ttGY1N17NEEHLmELoaybftRBUSErhqYiQzvEmuB.webp';
        }

        return {
          name: name,
          symbol: symbol,
          image: image,
          mint: item.id,
          amount: amount,
          decimals: decimals,
          price: item.token_info?.price_info?.price_per_token || (isUSD1 ? 1 : 0), // USD1 is stable
          valueUsd: (amount * (item.token_info?.price_info?.price_per_token || (isUSD1 ? 1 : 0))),
          isNative: false // Adjusted below for SOL
        };
      });

      // Helius DAS 'nativeBalance' for SOL usually comes in the root result object, not items array
      if (result.nativeBalance) {
        const solBalanceLamports = result.nativeBalance.lamports || 0;
        const solAmount = solBalanceLamports / 1e9;

        // Add SOL to start of list
        balances.unshift({
          name: 'Solana',
          symbol: 'SOL',
          image: '/solana-sol-logo.svg',
          mint: 'SOL', // Or wrapped SOL address
          amount: solAmount,
          decimals: 9,
          price: result.nativeBalance.price_per_sol || 0, // Sometimes provided
          valueUsd: solAmount * (result.nativeBalance.price_per_sol || 0),
          isNative: true
        });
      }

      // ENRICHMENT: Fetch 24h Price Changes from DexScreener/Jupiter for better accuracy
      // Helius DAS prices are sometimes stale or lack change %
      const mints = balances.map(b => b.mint);
      try {
        // We reuse the DexScreener fetcher from fallback which now has priceChange
        const priceMap = await fetchTokenPricesFromDexScreener(mints);
        balances.forEach(b => {
          const key = b.isNative ? 'So11111111111111111111111111111111111111112' : b.mint;
          if (priceMap[key]) {
            b.priceChange24h = priceMap[key].priceChange24h || 0;
            // Can also update price for consistency but let's stick to change primarily to avoid flickering
          }
        });
      } catch (e) {
        console.warn('Failed to fetch price changes for enrichment', e);
      }

      // Filter out weird zero balance artifacts if any, but keep SOL
      return balances.filter(b => b.amount > 0 || b.isNative);
    }

    // Fallback if DAS response structure is unexpected
    throw new Error('DAS API returned unexpected format');

  } catch (error) {
    console.warn('⚡ Helius DAS failed, falling back to standard RPC:', error);
    // FALLBACK: Use the old standard RPC method (simplified here for brevity, 
    // real implementation would call the original logic or a separate function)
    return fetchWalletTokenBalancesStandard(walletAddress);
  }
};

/**
 * Standard RPC Fallback (Renamed from original fetchWalletTokenBalances)
 * Kept for reliability in case DAS fails.
 */
export const fetchWalletTokenBalancesStandard = async (walletAddress, connection = null) => {
  try {
    const conn = connection || new Connection(HELIUS_RPC_URL, 'confirmed');
    const owner = new PublicKey(walletAddress);

    // Fetch token accounts in parallel
    const [solAccountResp, tokenAccountResp, token2022Req] = await Promise.all([
      conn.getAccountInfo(owner, { commitment: 'confirmed' }),
      conn.getTokenAccountsByOwner(
        owner,
        { programId: TOKEN_PROGRAM_ID },
        { commitment: 'confirmed' }
      ),
      conn.getTokenAccountsByOwner(
        owner,
        { programId: TOKEN_2022_PROGRAM_ID },
        { commitment: 'confirmed' }
      )
    ]);

    // Parse token accounts using Raydium SDK parser
    const tokenAccountData = parseTokenAccountResp({
      owner,
      solAccountResp,
      tokenAccountResp: {
        context: tokenAccountResp.context,
        value: [...tokenAccountResp.value, ...token2022Req.value]
      }
    });

    // Filter to include all tokens with a positive balance
    const filteredAccounts = tokenAccountData.tokenAccounts.filter(tokenAccount => {
      if (tokenAccount.isNative) return true; // Always include SOL
      return tokenAccount.amount.toString() !== '0';
    });

    // Collect all non-SOL mint addresses for metadata fetching
    const mintAddresses = filteredAccounts
      .filter(acc => !acc.isNative)
      .map(acc => acc.mint.toString());

    // Fetch metadata, prices, and decimals
    let unifiedData = {};
    const allMints = [...mintAddresses, 'So11111111111111111111111111111111111111112'];

    try {
      unifiedData = await fetchTokenDataFromGeckoTerminal(allMints);
    } catch (e) {
      console.warn('GeckoTerminal fetch failed, falling back:', e);
    }

    // Populate maps from unified data
    const metadataMap = {};
    const priceMap = {};

    const missingMints = allMints.filter(m => !unifiedData[m]);

    if (missingMints.length > 0) {
      const [raydiumMeta, dexPrices] = await Promise.all([
        fetchTokenMetadataFromRaydium(missingMints),
        fetchTokenPricesFromDexScreener(missingMints)
      ]);

      Object.entries(raydiumMeta).forEach(([k, v]) => metadataMap[k] = v);
      Object.entries(dexPrices).forEach(([k, v]) => priceMap[k] = v);
    }

    Object.entries(unifiedData).forEach(([mint, data]) => {
      metadataMap[mint] = {
        name: data.name,
        symbol: data.symbol,
        image: data.image,
        decimals: data.decimals
      };
      priceMap[mint] = { usdPrice: data.price };
    });

    const mintInfos = await Promise.all(
      mintAddresses.map(async (mintAddr) => {
        if (metadataMap[mintAddr] && metadataMap[mintAddr].decimals) {
          return { mint: mintAddr, decimals: metadataMap[mintAddr].decimals };
        }
        try {
          const mintPubkey = new PublicKey(mintAddr);
          const mintInfo = await getMint(conn, mintPubkey, 'confirmed');
          return { mint: mintAddr, decimals: mintInfo.decimals };
        } catch (error) {
          return { mint: mintAddr, decimals: 9 };
        }
      })
    );

    const decimalsMap = {};
    mintInfos.forEach(info => {
      decimalsMap[info.mint] = info.decimals;
    });

    const balances = filteredAccounts.map((tokenAccount) => {
      const isSOL = tokenAccount.isNative;
      const mintAddress = tokenAccount.mint.toString();
      const USD1_MINT = 'USD1ttGY1N17NEEHLmELoaybftRBUSErhqYiQzvEmuB';
      const isUSD1 = mintAddress === USD1_MINT;
      const decimals = isSOL ? 9 : (decimalsMap[mintAddress] || 9);
      const amount = Number(tokenAccount.amount.toString()) / Math.pow(10, decimals);
      const metadata = metadataMap[mintAddress] || {};

      const priceKey = isSOL ? 'So11111111111111111111111111111111111111112' : mintAddress;
      const priceData = priceMap[priceKey] || null;
      const price = priceData ? parseFloat(priceData.usdPrice) : 0;
      const priceChange = priceData ? (priceData.priceChange24h || 0) : 0;
      const valueUsd = amount * price;

      let imageUrl;
      if (isSOL) {
        imageUrl = '/solana-sol-logo.svg';
      } else if (isUSD1) {
        imageUrl = '/USD1ttGY1N17NEEHLmELoaybftRBUSErhqYiQzvEmuB.webp';
      } else {
        imageUrl = metadata.image || `https://cdn.jup.ag/assets/mainnet/${mintAddress}/logo.png`;
      }

      return {
        name: isSOL ? 'Solana' : isUSD1 ? 'USD1' : (metadata.name || mintAddress.slice(0, 6)),
        symbol: isSOL ? 'SOL' : isUSD1 ? 'USD1' : (metadata.symbol || mintAddress.slice(0, 6)),
        image: imageUrl,
        mint: mintAddress,
        amount: amount,
        price: price,
        priceChange24h: priceChange,
        valueUsd: valueUsd,
        rawAmount: tokenAccount.amount.toString(),
        decimals: decimals,
        publicKey: tokenAccount.publicKey?.toString(),
        isNative: tokenAccount.isNative,
        isAssociated: tokenAccount.isAssociated,
        programId: tokenAccount.programId?.toString()
      };
    });

    balances.sort((a, b) => b.amount - a.amount);
    return balances;

  } catch (error) {
    console.error('❌ Standard RPC Fallback failed:', error);
    throw error;
  }
};

/**
 * Fetch token balance for a specific mint
 * @param {string} walletAddress - The wallet public key as string
 * @param {string} mintAddress - The token mint address
 * @param {Connection} connection - Optional Solana connection instance
 * @returns {Promise<Object>} Token balance object
 */
export const fetchTokenBalance = async (walletAddress, mintAddress, connection = null) => {
  try {
    const balances = await fetchWalletTokenBalances(walletAddress, connection);
    return balances.find(b => b.mint === mintAddress) || null;
  } catch (error) {
    console.error('Error fetching token balance:', error);
    throw error;
  }
};

/**
 * Get SOL balance only (faster than fetching all tokens)
 * @param {string} walletAddress - The wallet public key as string
 * @param {Connection} connection - Optional Solana connection instance
 * @returns {Promise<number>} SOL balance
 */
export const fetchSolBalance = async (walletAddress, connection = null) => {
  try {
    if (!walletAddress) {
      throw new Error('Wallet address is required');
    }

    const conn = connection || new Connection(HELIUS_RPC_URL, 'confirmed');
    const owner = new PublicKey(walletAddress);

    const balance = await conn.getBalance(owner, 'confirmed');
    return balance / 1e9; // Convert lamports to SOL
  } catch (error) {
    console.error('Error fetching SOL balance:', error);
    throw error;
  }
};

/**
 * Create a reusable connection instance
 * @returns {Connection} Solana connection instance
 */
export const createConnection = () => {
  return new Connection(HELIUS_RPC_URL, 'confirmed');
};

/**
 * Subscribe to account changes (for real-time updates)
 * @param {string} walletAddress - The wallet public key as string
 * @param {Function} callback - Callback function to execute on account change
 * @param {Connection} connection - Optional Solana connection instance
 * @returns {number} Subscription ID
 */
export const subscribeToAccountChanges = (walletAddress, callback, connection = null) => {
  try {
    const conn = connection || new Connection(HELIUS_RPC_URL, 'confirmed');
    const owner = new PublicKey(walletAddress);

    const subscriptionId = conn.onAccountChange(
      owner,
      (accountInfo) => {
        callback(accountInfo);
      },
      'confirmed'
    );

    return subscriptionId;
  } catch (error) {
    console.error('Error subscribing to account changes:', error);
    throw error;
  }
};

/**
 * Unsubscribe from account changes
 * @param {number} subscriptionId - The subscription ID to remove
 * @param {Connection} connection - Optional Solana connection instance
 */
export const unsubscribeFromAccountChanges = (subscriptionId, connection = null) => {
  try {
    const conn = connection || new Connection(HELIUS_RPC_URL, 'confirmed');
    conn.removeAccountChangeListener(subscriptionId);
  } catch (error) {
    console.error('Error unsubscribing from account changes:', error);
  }
};

/**
 * Fetch launched tokens created by a wallet using Raydium Launchpad API
 * This uses Raydium's centralized API that indexes all launchpad activity
 * @param {string} walletAddress - The wallet public key as string
 * @returns {Promise<Array>} Array of launched tokens with metadata
 */
export const fetchLaunchedTokens = async (walletAddress) => {
  try {
    if (!walletAddress) {
      throw new Error('Wallet address is required');
    }



    // Use Raydium's launchpad API (mainnet) to fetch tokens created by this wallet
    const RAYDIUM_MINT_API = 'https://launch-mint-v1.raydium.io';
    const response = await fetch(`${RAYDIUM_MINT_API}/get/by/user?wallet=${walletAddress}&size=100`);

    if (!response.ok) {
      throw new Error(`Raydium API error: ${response.status} ${response.statusText}`);
    }

    const data = await response.json();

    if (!data.success || !data.data?.rows) {
      console.warn('⚠️ No launched tokens found or API error');
      return [];
    }

    // Transform Raydium API response to our format
    const launchedTokens = data.data.rows.map(token => ({
      address: token.mint,
      mint: token.mint,
      tokenAddress: token.mint, // Add this for consistency
      name: token.name || 'Unknown Token',
      symbol: token.symbol || 'UNKNOWN',
      image: token.imgUrl || null, // Use imgUrl for token image
      decimals: token.decimals || 9,
      creator: token.creator,
      createAt: token.createAt, // Keep original timestamp
      // Additional Raydium-specific fields
      marketCap: token.marketCap,
      price: token.endPrice || token.initPrice, // Current price
      volumeU: token.volumeU, // USD volume
      volumeA: token.volumeA, // Token A volume
      volumeB: token.volumeB, // Token B (SOL) volume
      supply: token.supply,
      finishingRate: token.finishingRate,
      poolId: token.poolId,
      configId: token.configId,
      mintB: token.mintB, // CRITICAL: Quote token info for fee vault PDA
      graduated: token.status === 2 || token.finishingRate >= 100, // Check if graduated
      // For compatibility with existing code
      isCreator: true,
      earnings: 0, // Will be fetched separately from fee services
      launchDate: token.createAt, // Use createAt timestamp
      volume: token.volumeU || 0 // USD volume
    }));


    return launchedTokens;
  } catch (error) {
    console.error('❌ Error fetching launched tokens from Raydium API:', error);
    // Return empty array instead of throwing to allow fallback to backend
    return [];
  }
};

/**
 * Fetch token metadata from on-chain
 * @param {string} mintAddress - The token mint address
 * @param {Connection} connection - Optional Solana connection instance
 * @returns {Promise<Object>} Token metadata
 */
export const fetchTokenMetadata = async (mintAddress, connection = null) => {
  try {
    const conn = connection || new Connection(HELIUS_RPC_URL, 'confirmed');
    const mintPubkey = new PublicKey(mintAddress);

    // Fetch mint account info
    const mintInfo = await conn.getAccountInfo(mintPubkey, 'confirmed');

    if (!mintInfo) {
      throw new Error('Token mint not found');
    }

    // Parse basic mint data
    const supply = mintInfo.data.readBigUInt64LE(36); // Supply is at offset 36
    const decimals = mintInfo.data.readUInt8(44); // Decimals at offset 44
    const isInitialized = mintInfo.data.readUInt8(45) === 1; // Initialized flag at offset 45

    return {
      mint: mintAddress,
      supply: Number(supply),
      decimals,
      isInitialized,
      owner: mintInfo.owner.toString()
    };
  } catch (error) {
    console.error('Error fetching token metadata:', error);
    throw error;
  }
};

export default {
  fetchWalletTokenBalances,
  fetchTokenBalance,
  fetchSolBalance,
  fetchLaunchedTokens,
  fetchTokenMetadata,
  createConnection,
  subscribeToAccountChanges,
  unsubscribeFromAccountChanges
};

