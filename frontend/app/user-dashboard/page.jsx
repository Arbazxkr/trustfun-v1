import dynamic from 'next/dynamic';

// This mirrors the Vite route target (CreatorDashboard is rendered when eligible)
const CreatorDashboard = dynamic(() => import('../../src/legacy-pages/CreatorDashboard.jsx'), { ssr: false });

// Generate metadata for the user dashboard page
export async function generateMetadata() {
  return {
    title: 'User Dashboard',
    description: 'Launch and trade meme coins on Trustfun.',
    keywords: ['dashboard', 'user profile', 'token management', 'trading history', 'portfolio', 'solana', 'USD1'],
    openGraph: {
      type: 'website',
      url: 'https://Trustfun.xyz/user-dashboard',
      title: 'User Dashboard',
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
      url: 'https://Trustfun.xyz/user-dashboard',
      title: 'User Dashboard',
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
      canonical: '/user-dashboard',
    },
  };
}

// Client component for wallet logic
const UserDashboardClient = dynamic(() => import('./UserDashboardClient'), { ssr: false });

export default function Page() {
  return <UserDashboardClient />;
}


