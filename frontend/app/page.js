import { Suspense } from 'react';
import dynamic from 'next/dynamic';
import Image from 'next/image';

// Dynamically import ExplorerApp with SSR enabled
const ExplorerApp = dynamic(() => import('./explorer/ExplorerApp'), {
  ssr: true, // ✅ Enable SSR for AI crawlers
  loading: () => null
});

// ISR: Revalidate every 60 seconds to keep content fresh
export const revalidate = 60;

// Generate metadata for the home page
export async function generateMetadata() {
  return {
    title: 'Trustfun',
    description: 'Launch and trade meme coins on Trustfun.',
    keywords: ['meme coins', 'solana', 'cryptocurrency', 'token launch', 'trading', 'Trustfun', 'USD1'],
    openGraph: {
      type: 'website',
      url: 'https://Trustfun.xyz/',
      title: 'Trustfun',
      description: 'Launch and trade meme coins on Trustfun.',
      image: 'https://Trustfun.xyz/trust.jpeg?v=1',
      imageWidth: 1024,
      imageHeight: 1024,
      imageType: 'image/jpeg',
      imageAlt: 'Trustfun',
      siteName: 'Trustfun',
      determiner: 'the',
      locale: 'en_US',
      images: [
        {
          url: '/trust.jpeg?v=1',
          width: 1024,
          height: 1024,
          alt: 'Trustfun',
          type: 'image/jpeg',
        },
        {
          url: '/trust.jpeg?v=1',
          width: 1200,
          height: 630,
          alt: 'Trustfun',
          type: 'image/jpeg',
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      url: 'https://Trustfun.xyz/',
      title: 'Trustfun',
      description: 'Launch and trade meme coins on Trustfun.',
      image: 'https://Trustfun.xyz/xlogo-twitter-final.jpg',
      imageAlt: 'Trustfun',
      site: '@Trustfun',
      creator: '@Trustfun',
      images: [
        {
          url: '/xlogo-twitter-final.jpg',
          alt: 'Trustfun',
        },
      ],
    },
    alternates: {
      canonical: '/',
    },
  };
}

/**
 * Fetch initial tokens on server for SEO/AI crawlers
 * This runs on the server and provides real HTML content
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

export default async function HomePage() {
  // Fetch tokens on server for ISR
  const initialTokens = await fetchInitialTokens();

  return (
    <div className="min-h-screen bg-[#0f0f0f]">
      {/* Hidden content for crawlers/SEO */}
      <noscript>
        <div style={{ padding: '20px', color: 'white' }}>
          <h1>Trustfun - Solana Meme Coin Launchpad</h1>
          <p>Launch and trade meme coins on Solana with SOL & USD1 support</p>
          <div>
            {initialTokens.slice(0, 20).map((token) => (
              <div key={token.mint} style={{ marginBottom: '20px', borderBottom: '1px solid #333', paddingBottom: '10px' }}>
                <h2>{token.name} (${token.symbol})</h2>
                <p>{token.description || 'No description available'}</p>
                <p>Market Cap: ${token.marketCap?.toLocaleString() || 'N/A'}</p>
                <p>Created: {token.createAt ? new Date(token.createAt).toLocaleDateString() : 'N/A'}</p>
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
