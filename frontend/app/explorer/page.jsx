
import dynamic from 'next/dynamic';

// Dynamically import ExplorerApp with SSR enabled
const ExplorerApp = dynamic(() => import('./ExplorerApp'), {
    ssr: true, // ✅ Enable SSR for AI crawlers
    loading: () => null
});

// ISR: Revalidate every 60 seconds
export const revalidate = 60;

// Generate metadata for the explorer page
export async function generateMetadata() {
    return {
        title: 'Explorer',
        description: 'The ONLY Memecoin Launcher You\'ll Ever Need. SOL & USD1 Native. Memes, Trades, All-In-One. Discover trending Solana coins.',
        keywords: ['token explorer', 'meme coins', 'solana', 'cryptocurrency', 'trading', 'prices', 'charts', 'USD1', 'Trustfun'],
        openGraph: {
            type: 'website',
            url: 'https://Trustfun.xyz/explorer',
            title: 'Explorer | Trustfun',
            description: 'The ONLY Memecoin Launcher You\'ll Ever Need. SOL & USD1 Native. Memes, Trades, All-In-One.',
            image: 'https://Trustfun.xyz/trust.jpeg?v=1',
            siteName: 'Trustfun',
        },
        twitter: {
            card: 'summary_large_image',
            url: 'https://Trustfun.xyz/explorer',
            title: 'Explorer | Trustfun',
            description: 'The ONLY Memecoin Launcher You\'ll Ever Need. SOL & USD1 Native. Memes, Trades, All-In-One.',
            image: 'https://Trustfun.xyz/xlogo-twitter-final.jpg',
        },
        alternates: {
            canonical: '/explorer',
        },
    };
}

/**
 * Fetch initial tokens on server for SEO/AI crawlers
 */
async function fetchInitialTokens() {
    try {
        const response = await fetch(
            'https://launch-mint-v1.raydium.io/get/list?platformId=B9xPLpz61u7dX4q2ELuZWMb6bkodgv37aHcsfRGoLgo&sort=lastTrade&size=50&mintType=default',
            {
                next: { revalidate: 60 },
                headers: { 'Accept': 'application/json' }
            }
        );

        if (!response.ok) return [];
        const data = await response.json();
        return data?.data?.rows || [];
    } catch (error) {
        console.error('Error fetching initial tokens:', error);
        return [];
    }
}

export default async function ExplorerPage() {
    const initialTokens = await fetchInitialTokens();

    return (
        <div className="min-h-screen bg-[#0f0f0f]">
            {/* Hidden content for crawlers/SEO */}
            <noscript>
                <div style={{ padding: '20px', color: 'white' }}>
                    <h1>Trustfun Explorer - Discover Solana Meme Coins</h1>
                    <p>The best place to find new SOL and USD1 meme coins.</p>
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
