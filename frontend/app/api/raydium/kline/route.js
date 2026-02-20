export const dynamic = 'force-dynamic';
import { NextResponse } from 'next/server';

// Raydium Kline API Proxy
const isDevnet = process.env.SOLANA_NETWORK === 'devnet' ||
  process.env.RPC_ENDPOINT?.includes('devnet') ||
  process.env.NODE_ENV === 'development' ||
  false; // Default to mainnet

const RAYDIUM_KLINE_API_BASE = isDevnet
  ? 'https://launch-history-v1-devnet.raydium.io'
  : 'https://launch-history-v1.raydium.io';

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);

    // Extract parameters from the request
    const poolId = searchParams.get('poolId');
    const interval = searchParams.get('interval') || '1m';
    const limit = searchParams.get('limit') || '300';

    if (!poolId) {
      return NextResponse.json(
        { error: 'poolId parameter is required' },
        { status: 400 }
      );
    }

    // Construct Raydium API URL
    const raydiumUrl = `${RAYDIUM_KLINE_API_BASE}/kline?poolId=${poolId}&interval=${interval}&limit=${limit}`;

    console.log('📊 Proxying kline request to Raydium:', raydiumUrl);

    // Fetch from Raydium API
    const response = await fetch(raydiumUrl, {
      method: 'GET',
      headers: {
        'Accept': 'application/json',
        'User-Agent': 'Trustfun-TradingChart/1.0'
      },
      signal: AbortSignal.timeout(10000) // 10 second timeout
    });

    if (!response.ok) {
      console.error('Raydium kline API error:', response.status, response.statusText);
      return NextResponse.json(
        { error: 'Failed to fetch from Raydium kline API', status: response.status },
        { status: response.status }
      );
    }

    const data = await response.json();

    // Return the data with CORS headers
    return NextResponse.json(data, {
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type',
        'Cache-Control': 'no-cache, no-store, must-revalidate',
        'Pragma': 'no-cache',
        'Expires': '0'
      }
    });

  } catch (error) {
    console.error('Kline proxy error:', error);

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
