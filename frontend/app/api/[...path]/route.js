export const dynamic = 'force-dynamic';
import { NextResponse } from 'next/server';

// Catch-all API route to proxy requests to the backend
export async function GET(request, { params }) {
  return handleRequest(request, params, 'GET');
}

export async function POST(request, { params }) {
  return handleRequest(request, params, 'POST');
}

export async function PUT(request, { params }) {
  return handleRequest(request, params, 'PUT');
}

export async function DELETE(request, { params }) {
  return handleRequest(request, params, 'DELETE');
}

export async function PATCH(request, { params }) {
  return handleRequest(request, params, 'PATCH');
}

async function handleRequest(request, params, method) {
  try {
    // Get the path from params
    const path = params.path.join('/');

    // Get the backend URL
    const backendUrl = process.env.NEXT_PUBLIC_BACKEND_URL || 'https://api.Trustfun.xyz';

    // Construct the backend URL
    const backendApiUrl = `${backendUrl}/api/${path}`;

    // Log proxy details for debugging
    console.log(`🔀 [Frontend Proxy] ${method} ${path} → ${backendApiUrl}`);
    console.log(`🔀 [Frontend Proxy] Content-Type: ${request.headers.get('content-type') || 'none'}`);
    console.log(`🔀 [Frontend Proxy] Is multipart: ${(request.headers.get('content-type') || '').includes('multipart/form-data')}`);

    // Get query parameters
    const url = new URL(request.url);
    const searchParams = url.searchParams.toString();
    const fullBackendUrl = searchParams ? `${backendApiUrl}?${searchParams}` : backendApiUrl;

    // Prepare headers
    const headers = new Headers();

    // Copy relevant headers from the original request
    const relevantHeaders = [
      'authorization',
      'content-type',
      'accept',
      'user-agent',
      'x-forwarded-for',
      'x-real-ip',
      'cookie'
    ];

    for (const header of relevantHeaders) {
      const value = request.headers.get(header);
      if (value) {
        headers.set(header, value);
      }
    }

    // Prepare request options
    const requestOptions = {
      method,
      headers,
      // Don't follow redirects
      redirect: 'manual',
      // Add duplex option for newer Fetch API compatibility
      duplex: 'half'
    };

    // Add body for non-GET requests
    if (method !== 'GET' && method !== 'HEAD') {
      // Check if this is multipart form data (file upload)
      const contentType = request.headers.get('content-type') || '';

      if (contentType.includes('multipart/form-data')) {
        // For multipart data, preserve the original request body as-is
        // Don't convert to text as it will corrupt binary data
        const clonedRequest = request.clone();
        requestOptions.body = clonedRequest.body;

        // Preserve the original content-type header
        headers.set('content-type', contentType);
      } else {
        // For non-multipart data, use text as before
        const body = await request.text();
        if (body) {
          requestOptions.body = body;
        }
      }
    }

    // Make the request to the backend
    let response;
    try {
      response = await fetch(fullBackendUrl, requestOptions);
    } catch (fetchError) {
      console.error('🔀 [Frontend Proxy] Fetch error:', fetchError);
      console.error('🔀 [Frontend Proxy] Request options:', requestOptions);
      throw new Error(`Fetch API error: ${fetchError.message}`);
    }

    // Get response data
    const responseText = await response.text();

    // Create response headers
    const responseHeaders = new Headers();

    // Copy relevant response headers
    const relevantResponseHeaders = [
      'content-type',
      'cache-control',
      'etag',
      'last-modified',
      'set-cookie'
    ];

    for (const header of relevantResponseHeaders) {
      const value = response.headers.get(header);
      if (value) {
        responseHeaders.set(header, value);
      }
    }

    // Add CORS headers
    responseHeaders.set('Access-Control-Allow-Origin', '*');
    responseHeaders.set('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, PATCH, OPTIONS');
    responseHeaders.set('Access-Control-Allow-Headers', 'Content-Type, Authorization');

    // Add cache busting headers to prevent browser caching
    responseHeaders.set('Cache-Control', 'no-cache, no-store, must-revalidate, max-age=0');
    responseHeaders.set('Pragma', 'no-cache');
    responseHeaders.set('Expires', '0');
    responseHeaders.set('Surrogate-Control', 'no-store');

    // Add timestamp header for cache busting
    responseHeaders.set('X-Cache-Bust', Date.now().toString());

    // Return the response
    return new NextResponse(responseText, {
      status: response.status,
      statusText: response.statusText,
      headers: responseHeaders
    });

  } catch (error) {
    console.error('API proxy error:', error);

    return NextResponse.json(
      {
        error: 'Internal server error',
        message: error.message
      },
      { status: 500 }
    );
  }
}

// Handle OPTIONS requests for CORS
export async function OPTIONS(request) {
  return new NextResponse(null, {
    status: 200,
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, PATCH, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    },
  });
}
