import { Suspense } from 'react';
import dynamic from 'next/dynamic';

// Dynamically import ExplorerApp with SSR enabled
const ExplorerApp = dynamic(() => import('../../explorer/ExplorerApp'), {
    ssr: true, // ✅ Enable SSR for AI crawlers
    loading: () => null
});

// ISR: Revalidate every 60 seconds to keep content fresh
export const revalidate = 60;

// Generate custom metadata for referral links /@username
export async function generateMetadata({ params }) {
    const code = params.code;
    const referralUrl = `https://trustfun.xyz/@${code}`;
    const referralImage = 'https://trustfun.xyz/images/referral-card.jpg';

    return {
        title: 'Earn 10% from Every Creator You Bring',
        description: 'Refer creators to Trustfun and earn 10% from the trading fees their tokens generate. Build your network. Earn from volume.',
        keywords: ['meme coins', 'solana', 'cryptocurrency', 'token launch', 'trading', 'Trustfun', 'USD1', 'referral', 'earn'],
        openGraph: {
            type: 'website',
            url: referralUrl,
            title: 'Earn 10% From Every Creator You Bring',
            description: 'Bring creators to Trustfun. Earn 10% from the trading fees their tokens generate.',
            images: [
                {
                    url: referralImage,
                    width: 1200,
                    height: 800,
                    type: 'image/jpeg',
                    alt: 'Trustfun Referral - Earn 10%',
                }
            ],
            siteName: 'Trustfun',
        },
        twitter: {
            card: 'summary_large_image',
            url: referralUrl,
            title: 'Earn 10% From Every Creator You Bring',
            description: 'Refer creators. Earn from their token trading activity.',
            images: [referralImage],
            site: '@Trustfun',
            creator: '@Trustfun',
        },
        alternates: {
            canonical: referralUrl,
        },
    };
}

/**
 * Fetch initial tokens on server for SEO/AI crawlers
 * This runs on the server and provides real HTML content
 * (Duplicated from home page to ensure consistent rendering)
 */
async function fetchInitialTokens() {
    try {
        const response = await fetch(
            'https://launch-mint-v1.raydium.io/get/list?platformId=B9xPLpz61u7dX4q2ELuZWMb6bkodgv37aHcsfRGoLgo&sort=lastTrade&size=50&mintType=default',
            {
                next: { revalidate: 60 }, // Cache for 60 seconds
                headers: {
                    'Accept': 'application/json',
                }
            }
        );

        if (!response.ok) {
            console.error('Failed to fetch tokens:', response.status);
            return [];
        }

        const data = await response.json();
        return data?.data?.rows || [];
    } catch (error) {
        console.error('Error fetching initial tokens:', error);
        return [];
    }
}

export default async function ReferralPage({ params }) {
    // Fetch tokens on server for ISR
    const initialTokens = await fetchInitialTokens();
    const { code } = params;

    return (
        <div className="min-h-screen bg-[#0f0f0f]">
            {/* Hidden content for crawlers/SEO */}
            <noscript>
                <div style={{ padding: '20px', color: 'white' }}>
                    <h1>Join {code} on Trustfun - Solana Meme Coin Launchpad</h1>
                    <p>Launch and trade meme coins on Solana with SOL & USD1 support</p>
                    <p>Referral Code: {code}</p>
                    <div>
                        {initialTokens.slice(0, 20).map((token) => (
                            <div key={token.mint} style={{ marginBottom: '20px', borderBottom: '1px solid #333', paddingBottom: '10px' }}>
                                <h2>{token.name} (${token.symbol})</h2>
                                <p>{token.description || 'No description available'}</p>
                                <p>Market Cap: ${token.marketCap?.toLocaleString() || 'N/A'}</p>
                                <a href={`/trade/${token.mint}`} style={{ color: '#fbbf24' }}>Trade {token.symbol}</a>
                            </div>
                        ))}
                    </div>
                </div>
            </noscript>

            {/* Main app with server-fetched data */}
            <ExplorerApp initialTokens={initialTokens} />
        </div>
    );
}
