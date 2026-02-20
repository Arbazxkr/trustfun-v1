export const dynamic = 'force-dynamic';
import { NextResponse } from 'next/server';

// Raydium Trade History API Proxy
export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);

    // Extract parameters from the request
    const poolId = searchParams.get('poolId');
    const limit = searchParams.get('limit') || '50';

    if (!poolId) {
      return NextResponse.json(
        { error: 'poolId parameter is required' },
        { status: 400 }
      );
    }

    // Determine if devnet or mainnet
    const isDevnet = searchParams.get('network') === 'devnet';
    const host = isDevnet
      ? 'https://launch-history-v1-devnet.raydium.io'
      : 'https://launch-history-v1.raydium.io';

    // Construct Raydium API URL
    const raydiumUrl = `${host}/trade?poolId=${poolId}&limit=${limit}`;

    // Fetch from Raydium API
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 10000);

    const response = await fetch(raydiumUrl, {
      method: 'GET',
      headers: {
        'Accept': 'application/json',
      },
      signal: controller.signal
    });
    clearTimeout(timeout);

    if (!response.ok) {
      const errorText = await response.text().catch(() => 'No error details');
      console.error('Raydium Trade API error:', {
        status: response.status,
        statusText: response.statusText,
        url: raydiumUrl,
        errorBody: errorText
      });
      return NextResponse.json(
        {
          success: false,
          error: 'Failed to fetch from Raydium Trade API',
          status: response.status
        },
        { status: response.status }
      );
    }

    const data = await response.json();

    // Return the data with CORS headers
    return NextResponse.json(data, {
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'GET, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type',
        'Cache-Control': 'public, max-age=10, stale-while-revalidate=30'
      }
    });

  } catch (error) {
    console.error('Raydium Trade proxy error:', error);

    if (error.name === 'AbortError') {
      return NextResponse.json(
        { error: 'Request timeout' },
        { status: 408 }
      );
    }

    return NextResponse.json(
      { error: 'Internal server error', details: error.message },
      { status: 500 }
    );
  }
}

// Handle OPTIONS for CORS preflight
export async function OPTIONS() {
  return NextResponse.json({}, {
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
    }
  });
}
