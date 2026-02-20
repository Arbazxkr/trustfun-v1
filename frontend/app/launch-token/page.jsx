import dynamic from 'next/dynamic';

const LaunchToken = dynamic(() => import('./LaunchTokenApp'), { ssr: false });

// Generate metadata for the launch token page
export async function generateMetadata() {
  return {
    title: 'Launch Your Token',
    description: 'Create your own Solana token in seconds on Trustfun. No coding required. Start your memecoin journey today.',
    keywords: ['launch token', 'create token', 'meme coin', 'solana', 'bonding curve', 'token creation', 'USD1'],
    openGraph: {
      type: 'website',
      url: 'https://Trustfun.xyz/launch-token',
      title: 'Launch Token',
      description: 'Launch and trade meme coins on Trustfun.',
      image: 'https://Trustfun.xyz/trust.jpeg?v=1',
      imageWidth: 1024,
      imageHeight: 1024,
      imageType: 'image/jpeg',
      imageAlt: 'Trustfun',
      siteName: 'Trustfun',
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
          url: '/Trustfun.png?v=1',
          width: 1200,
          height: 630,
          alt: 'Trustfun',
          type: 'image/png',
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      url: 'https://Trustfun.xyz/launch-token',
      title: 'Launch Token',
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
      canonical: '/launch-token',
    },
  };
}

export default function Page() {
  return <LaunchToken />;
}


