import { Inter } from 'next/font/google';
import './globals.css';
import { Providers } from './providers';
import ClientFrame from './ClientFrame';
import ToastProvider from './components/ToastProvider';
import GlobalReferrerTracker from '../src/components/GlobalReferrerTracker';
import ServiceWorkerRegistration from './components/ServiceWorkerRegistration';
import TermsWrapper from '../src/components/TermsWrapper';
import GlobalErrorBoundary from '../src/components/GlobalErrorBoundary';
import ConsoleWarning from '../src/components/ConsoleWarning';
import { Suspense } from 'react';
import Script from 'next/script';
import StructuredData from './components/StructuredData';
import NextTopLoader from 'nextjs-toploader';

const inter = Inter({ subsets: ['latin'] });

export function generateMetadata() {
  return {
    title: {
      default: 'Trustfun',
      template: '%s | Trustfun'
    },
    description: 'Launch and trade meme coins on Trustfun.',
    keywords: ['meme coins', 'solana', 'cryptocurrency', 'token launch', 'trading', 'Trustfun', 'USD1'],
    authors: [{ name: 'Trustfun' }],
    creator: 'Trustfun',
    publisher: 'Trustfun',
    formatDetection: {
      email: false,
      address: false,
      telephone: false,
    },
    metadataBase: new URL('https://Trustfun.xyz'),
    alternates: {
      canonical: '/',
    },
    icons: {
      icon: [
        { url: '/logov1.png', sizes: 'any' },
        { url: '/logov1.png', sizes: '16x16' },
        { url: '/logov1.png', sizes: '32x32' },
        { url: '/logov1.png', sizes: '48x48' },
        { url: '/logov1.png', sizes: '64x64' },
        { url: '/logov1.png', sizes: '96x96' },
        { url: '/logov1.png', sizes: '128x128' },
        { url: '/logov1.png', sizes: '192x192' },
        { url: '/logov1.png', sizes: '256x256' },
      ],
      shortcut: '/logov1.png',
      apple: [
        { url: '/trust.jpeg', sizes: '180x180' },
        { url: '/trust.jpeg', sizes: '152x152' },
        { url: '/trust.jpeg', sizes: '144x144' },
        { url: '/trust.jpeg', sizes: '120x120' },
        { url: '/trust.jpeg', sizes: '114x114' },
        { url: '/trust.jpeg', sizes: '76x76' },
        { url: '/trust.jpeg', sizes: '72x72' },
        { url: '/trust.jpeg', sizes: '60x60' },
        { url: '/trust.jpeg', sizes: '57x57' },
      ],
    },
    manifest: '/manifest.json',
    themeColor: '#000000',
    appleWebApp: {
      capable: true,
      statusBarStyle: 'black',
      title: 'Trustfun',
    },
    other: {
      'msapplication-TileColor': '#000000',
      'msapplication-TileImage': '/trust.jpeg?v=1',
      'msapplication-config': '/browserconfig.xml',
      'msapplication-navbutton-color': '#000000',
    },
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
    robots: {
      index: true,
      follow: true,
      googleBot: {
        index: true,
        follow: true,
        'max-video-preview': -1,
        'max-image-preview': 'large',
        'max-snippet': -1,
      },
    },
    verification: {
      google: 'your-google-verification-code',
    },
    other: {
      // Additional Meta Tags
      image: 'https://Trustfun.xyz/trust.jpeg?v=1',
      thumbnail: 'https://Trustfun.xyz/trust.jpeg?v=1',

      // Telegram Specific Meta Tags
      'og:image:secure_url': 'https://Trustfun.xyz/trust.jpeg?v=1',
      'og:image:url': 'https://Trustfun.xyz/trust.jpeg?v=1',
      'og:image:type': 'image/jpeg',
      'og:image:width': '1024',
      'og:image:height': '1024',
      'og:image:alt': 'Trustfun',

      // WhatsApp Specific Meta Tags
      'og:image:secure_url': 'https://Trustfun.xyz/trust.jpeg?v=1',
      'og:image:width': '1200',
      'og:image:height': '630',
      'og:image:type': 'image/jpg',
      'og:image:alt': 'Trustfun',
      'og:locale': 'en_US',
      'og:updated_time': '2024-01-01T00:00:00+00:00',

      // Additional WhatsApp Meta Tags
      'twitter:image:width': '1200',
      'twitter:image:height': '630'
    },
  };
}

export default function RootLayout({ children }) {
  return (
    <html lang="en" className="dark">
      <head>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
      </head>
      <body className={`${inter.className} antialiased`}>
        <NextTopLoader
          color="#FACC15" // yellow-400
          initialPosition={0.08}
          crawlSpeed={200}
          height={3}
          crawl={true}
          showSpinner={false}
          easing="ease"
          speed={200}
          shadow="0 0 10px #FACC15,0 0 5px #FACC15"
          zIndex={99999999}
        />
        <StructuredData />
        <Providers>
          <Suspense fallback={null}>
            <GlobalReferrerTracker />
            <ServiceWorkerRegistration />
          </Suspense>
          <TermsWrapper>
            <ClientFrame>
              {children}
            </ClientFrame>
          </TermsWrapper>
        </Providers>
        <div id="toast-root"></div>
        <ToastProvider />
        <ConsoleWarning />
      </body>
    </html>
  );
}
