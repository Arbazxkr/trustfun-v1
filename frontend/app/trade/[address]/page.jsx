

import dynamic from 'next/dynamic';

const Trade = dynamic(() => import('./TradeApp'), { ssr: false });

// Generate dynamic metadata for trade pages
export async function generateMetadata({ params }) {
  const tokenAddress = params.address;
  let title = `Trade ${tokenAddress}`;
  let description = 'Launch and trade meme coins on Trustfun.';
  let symbol = 'Token';

  try {
    const response = await fetch(`https://launch-mint-v1.raydium.io/get/by/mints?ids=${tokenAddress}`, { next: { revalidate: 60 } });

    if (response.ok) {
      const data = await response.json();
      const tokenData = data?.data?.rows?.[0];

      if (tokenData?.symbol) {
        symbol = tokenData.symbol;
        title = `Trade ${symbol} on Trustfun | Live Price & Chart`;
        description = `Trade $${symbol} on Trustfun. View real-time price, chart, and market cap. The best place to launch and trade meme coins on Solana.`;
      }
    }
  } catch (error) {
    console.error('Failed to fetch token metadata:', error);
  }

  return {
    title: title,
    description: description,
    keywords: ['trade', 'buy', 'sell', symbol, 'meme coin', 'solana', 'trading', tokenAddress, 'USD1'],
    openGraph: {
      type: 'website',
      url: `https://Trustfun.xyz/trade/${tokenAddress}`,
      title: title,
      description: description,
      images: [
        {
          url: `https://Trustfun.xyz/trade/${tokenAddress}/opengraph-image`,
          width: 1200,
          height: 630,
          type: 'image/png',
          alt: `${title} - Trade on Trustfun`,
        }
      ],
      siteName: 'Trustfun',
      locale: 'en_US',
    },
    twitter: {
      card: 'summary_large_image',
      url: `https://Trustfun.xyz/trade/${tokenAddress}`,
      title: title,
      description: description,
      images: [`https://Trustfun.xyz/trade/${tokenAddress}/opengraph-image`],
      site: '@Trustfun',
      creator: '@Trustfun',
    },
    alternates: {
      canonical: `https://Trustfun.xyz/trade/${tokenAddress}`,
    },
  };
}



import OGImagePrewarmer from './OGImagePrewarmer';

export default function Page() {
  return (
    <>
      <OGImagePrewarmer />
      <Trade />
    </>
  );
}


