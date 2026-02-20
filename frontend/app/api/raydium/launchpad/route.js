export const dynamic = 'force-dynamic';
import { NextResponse } from 'next/server';

// Raydium API - Environment-aware URLs like SDK pattern
// Note: NEXT_PUBLIC_ vars are client-only, use regular env vars for server-side
const isDevnet = process.env.SOLANA_NETWORK === 'devnet' ||
  process.env.RPC_ENDPOINT?.includes('devnet') ||
  process.env.NODE_ENV === 'development' || // Default to devnet in development
  false; // Default to mainnet for production

const RAYDIUM_API_BASE = isDevnet
  ? 'https://launch-mint-v1-devnet.raydium.io'
  : 'https://launch-mint-v1.raydium.io';

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);

    // Extract parameters from the request
    const platformId = searchParams.get('platformId') || 'Trustfun'; // Show only Trustfun platform tokens
    const sort = searchParams.get('sort') || 'trending';
    const size = searchParams.get('size') || '100';
    const mintType = searchParams.get('mintType') || 'default';
    const includeNsfw = searchParams.get('includeNsfw') === 'true';
    const nextPageId = searchParams.get('nextPageId'); // Critical for pagination!
    const mint = searchParams.get('mint'); // For individual token lookup

    // Handle individual token requests differently
    if (mint) {
      // For individual tokens, fetch a larger list and filter
      const raydiumUrl = new URL('/get/list', RAYDIUM_API_BASE);
      raydiumUrl.searchParams.set('platformId', 'Trustfun'); // Show only Trustfun platform tokens
      raydiumUrl.searchParams.set('sort', 'lastTrade'); // Most recent activity
      raydiumUrl.searchParams.set('size', '100'); // Match Raydium frontend default
      raydiumUrl.searchParams.set('mintType', 'default');
      raydiumUrl.searchParams.set('includeNsfw', 'true');

      console.log('Fetching individual token:', mint, 'from Raydium API:', raydiumUrl.toString());

      const response = await fetch(raydiumUrl.toString(), {
        method: 'GET',
        headers: {
          'Accept': 'application/json',
          'User-Agent': 'Trustfun-Explorer/1.0'
        },
        signal: AbortSignal.timeout(15000) // Longer timeout for larger requests
      });

      if (!response.ok) {
        console.error('Raydium API error:', response.status, response.statusText);
        return NextResponse.json(
          { error: 'Failed to fetch from Raydium API', status: response.status },
          { status: response.status }
        );
      }

      const data = await response.json();

      // Filter for the specific mint
      const matchingToken = data?.data?.rows?.find(token => token.mint === mint);

      if (matchingToken) {
        // Return the single token in the expected format
        const filteredData = {
          ...data,
          data: {
            ...data.data,
            rows: [matchingToken]
          }
        };
        return NextResponse.json(filteredData, {
          headers: {
            'Access-Control-Allow-Origin': '*',
            'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
            'Access-Control-Allow-Headers': 'Content-Type',
            'Cache-Control': 'no-cache, no-store, must-revalidate',
            'Pragma': 'no-cache',
            'Expires': '0'
          }
        });
      } else {
        // Token not found
        return NextResponse.json({
          id: 'not-found',
          success: true,
          data: { rows: [] }
        }, {
          headers: {
            'Access-Control-Allow-Origin': '*',
            'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
            'Access-Control-Allow-Headers': 'Content-Type'
          }
        });
      }
    }

    // Handle list requests (original logic)
    const raydiumUrl = new URL('/get/list', RAYDIUM_API_BASE);
    raydiumUrl.searchParams.set('platformId', platformId);
    raydiumUrl.searchParams.set('sort', sort);
    raydiumUrl.searchParams.set('size', size);
    raydiumUrl.searchParams.set('mintType', mintType);
    if (includeNsfw) {
      raydiumUrl.searchParams.set('includeNsfw', 'true');
    }
    if (nextPageId) {
      raydiumUrl.searchParams.set('nextPageId', nextPageId);
    }

    console.log('Proxying to Raydium API:', raydiumUrl.toString());

    // Fetch from Raydium API
    const response = await fetch(raydiumUrl.toString(), {
      method: 'GET',
      headers: {
        'Accept': 'application/json',
        'User-Agent': 'Trustfun-Explorer/1.0'
      },
      // Add timeout
      signal: AbortSignal.timeout(10000) // 10 second timeout
    });

    if (!response.ok) {
      console.error('Raydium API error:', response.status, response.statusText);
      return NextResponse.json(
        { error: 'Failed to fetch from Raydium API', status: response.status },
        { status: response.status }
      );
    }

    const data = await response.json();

    // Return the data with CORS headers - no caching for fresh live data
    return NextResponse.json(data, {
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type',
        'Cache-Control': 'no-cache, no-store, must-revalidate', // No caching for live data
        'Pragma': 'no-cache',
        'Expires': '0'
      }
    });

  } catch (error) {
    console.error('Proxy error:', error);

    if (error.name === 'AbortError') {
      return NextResponse.json(
        { error: 'Request timeout' },
        { status: 408 }
      );
    }

    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

// Handle OPTIONS for CORS preflight
export async function OPTIONS() {
  return NextResponse.json({}, {
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
    }
  });
}
