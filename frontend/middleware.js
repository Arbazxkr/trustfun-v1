import { NextResponse } from 'next/server';

/**
 * Middleware to handle clean referral URLs: trustfun.xyz/@arbaz
 * 
 * Supports both:
 *   - /@username  (3-30 chars, alphanumeric + underscores)
 *   - /@walletAddress (32-44 chars, base58)
 * 
 * Internally rewrites to /?ref=value so the homepage loads with referral tracking.
 * The browser URL stays as /@arbaz.
 */
export function middleware(request) {
    const { pathname } = request.nextUrl;

    // Match /@identifier pattern (username: 3-30 chars OR wallet: 32-44 chars)
    const refMatch = pathname.match(/^\/@([a-zA-Z0-9_]{3,44})$/);

    if (refMatch) {
        const identifier = refMatch[1];
        const url = request.nextUrl.clone();
        url.pathname = `/referral/${identifier}`;
        url.searchParams.set('ref', identifier);
        return NextResponse.rewrite(url);
    }

    return NextResponse.next();
}

export const config = {
    // Only run middleware on paths that could be /@username or /@wallet
    // Exclude API, static files, _next, etc.
    matcher: ['/((?!api|_next/static|_next/image|favicon.ico|.*\\..*).*)'],
};
