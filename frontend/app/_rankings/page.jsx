import ReferralLeaderboardApp from './ReferralLeaderboardApp';

// Generate metadata for the rankings page
export async function generateMetadata() {
  return {
    title: 'Token Rankings',
    description: 'Launch and trade meme coins on Trustfun.',
    keywords: ['rankings', 'top tokens', 'trending', 'meme coins', 'solana', 'performance', 'leaderboard'],
    openGraph: {
      type: 'website',
      url: 'https://Trustfun.xyz/rankings',
      title: 'Token Rankings',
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
      url: 'https://Trustfun.xyz/rankings',
      title: 'Token Rankings',
      description: 'Launch and trade meme coins on Trustfun.',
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
      canonical: '/rankings',
    },
  };
}

export default function Page() {
  return <ReferralLeaderboardApp />;
}


