export const dynamic = 'force-dynamic';
import { NextResponse } from 'next/server';

// Birdeye OHLCV API Proxy
const BIRDEYE_API_BASE = 'https://birdeye-proxy.raydium.io';

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);

    // Extract parameters from the request
    const baseAddress = searchParams.get('base_address');
    const quoteAddress = searchParams.get('quote_address');
    const type = searchParams.get('type') || '1m';
    const timeFrom = searchParams.get('time_from');
    const timeTo = searchParams.get('time_to');

    if (!baseAddress || !quoteAddress || !timeFrom || !timeTo) {
      return NextResponse.json(
        { error: 'base_address, quote_address, time_from, and time_to parameters are required' },
        { status: 400 }
      );
    }

    // Construct Birdeye API URL
    const birdeyeUrl = `${BIRDEYE_API_BASE}/defi/ohlcv/base_quote?base_address=${baseAddress}&quote_address=${quoteAddress}&type=${type}&time_from=${timeFrom}&time_to=${timeTo}`;

    console.log('📊 Proxying OHLCV request to Birdeye:', birdeyeUrl);

    // Fetch from Birdeye API
    const response = await fetch(birdeyeUrl, {
      method: 'GET',
      headers: {
        'Accept': 'application/json',
        'User-Agent': 'Trustfun-TradingChart/1.0'
      },
      signal: AbortSignal.timeout(10000) // 10 second timeout
    });

    if (!response.ok) {
      const errorText = await response.text().catch(() => 'No error details');
      console.error('Birdeye OHLCV API error:', {
        status: response.status,
        statusText: response.statusText,
        url: birdeyeUrl,
        errorBody: errorText
      });
      return NextResponse.json(
        {
          success: false,
          error: 'Failed to fetch from Birdeye OHLCV API',
          status: response.status,
          details: errorText
        },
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
    console.error('Birdeye OHLCV proxy error:', error);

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
