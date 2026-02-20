import AdvancedApp from './AdvancedApp';

// Generate metadata for the advanced page
export async function generateMetadata() {
  return {
    title: 'Advanced Analytics',
    description: 'Pro-level trading tools for Solana meme coins. Real-time scanning, advanced filters, and deep market insights on Trustfun.',
    keywords: ['advanced analytics', 'token analysis', 'meme coins', 'solana', 'cryptocurrency', 'market analysis', 'trading tools', 'USD1'],
    openGraph: {
      type: 'website',
      url: 'https://Trustfun.xyz/advanced',
      title: 'Advanced Analytics | Trustfun',
      description: 'Pro-level trading tools for Solana meme coins. Real-time scanning, advanced filters, and deep market insights on Trustfun.',
      image: 'https://Trustfun.xyz/trust.jpeg?v=1',
      imageWidth: 1024,
      imageHeight: 1024,
      imageType: 'image/jpeg',
      imageAlt: 'Trustfun',
      siteName: 'Trustfun',
      locale: 'en_US',
      images: [
        {
          url: 'https://Trustfun.xyz/trust.jpeg?v=1',
          width: 1024,
          height: 1024,
          alt: 'Trustfun',
          type: 'image/jpeg',
        },
        {
          url: 'https://Trustfun.xyz/Trustfun.png?v=1',
          width: 1200,
          height: 630,
          alt: 'Trustfun',
          type: 'image/png',
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      url: 'https://Trustfun.xyz/advanced',
      title: 'Advanced Analytics | Trustfun',
      description: 'Pro-level trading tools for Solana meme coins. Real-time scanning, advanced filters, and deep market insights on Trustfun.',
      image: 'https://Trustfun.xyz/xlogo-twitter-final.jpg',
      imageAlt: 'Trustfun',
      site: '@Trustfun',
      creator: '@Trustfun',
      images: [
        {
          url: 'https://Trustfun.xyz/xlogo-twitter-final.jpg',
          alt: 'Trustfun',
        },
      ],
    },
    alternates: {
      canonical: '/advanced',
    },
  };
}

export default function Page() {
  return <AdvancedApp />;
}


