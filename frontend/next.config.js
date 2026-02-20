/** @type {import('next').NextConfig} */
const nextConfig = {
  // Optimize images for instant loading
  images: {
    unoptimized: true,
    domains: ['Trustfun.xyz', 'api.Trustfun.xyz'],
  },

  // Optimize routing for better client-side navigation
  trailingSlash: false,
  poweredByHeader: false,

  // Optimize client-side navigation
  onDemandEntries: {
    // Period (in ms) where the server will keep pages in the buffer
    maxInactiveAge: 25 * 1000,
    // Number of pages that should be kept simultaneously without being disposed
    pagesBufferLength: 2,
  },

  // Enable React strict mode for better development experience
  reactStrictMode: true,

  // Optimize build output for static hosting (Vercel/Netlify)
  // Note: Remove 'output: standalone' for Vercel deployments - Vercel handles this automatically

  // Enhanced client-side routing and experimental features
  experimental: {
    scrollRestoration: true,
    optimizeCss: true,
    optimizePackageImports: ['lucide-react'],
    // Optimize client-side navigation
    clientRouterFilter: true,
    outputFileTracingIncludes: {
      '/trade/[address]/opengraph-image': ['./public/og.svg'],
    },
  },


  // Disable source maps in production (Like Raydium: Hides source code in DevTools)
  productionBrowserSourceMaps: false,

  // Compiler optimizations
  compiler: {
    // Remove console logs in production (Like Raydium: cleaner output)
    removeConsole: false,
  },

  // Webpack optimizations for better bundle splitting
  webpack: (config, { dev, isServer }) => {
    // Set up path aliases like Raydium
    config.resolve.alias = {
      ...config.resolve.alias,
      '@': require('path').resolve('./src'),
      '@/charting_library': require('path').resolve('./charting_library'),
    };

    // Handle Node.js modules for browser compatibility
    if (!isServer) {
      config.resolve.fallback = {
        ...config.resolve.fallback,
        fs: false,
        net: false,
        tls: false,
        crypto: false,
        stream: false,
        url: false,
        zlib: false,
        http: false,
        https: false,
        assert: false,
        os: false,
        path: false,
        dns: false,
        'stream/web': false,
      };
    }

    // Optimize bundle splitting for better caching (client-side only)
    if (!isServer) {
      config.optimization.splitChunks = {
        chunks: 'all',
        cacheGroups: {
          vendor: {
            test: /[\\/]node_modules[\\/]/,
            name: 'vendors',
            chunks: 'all',
            priority: 10,
            enforce: true,
          },
          common: {
            name: 'common',
            minChunks: 2,
            chunks: 'all',
            enforce: true,
            priority: 5,
          },
          solana: {
            test: /[\\/]node_modules[\\/]@solana[\\/]/,
            name: 'solana-vendor',
            chunks: 'all',
            priority: 15,
            enforce: true,
          },
          wallet: {
            test: /[\\/]node_modules[\\/]@solana-wallet-adapter[\\/]/,
            name: 'wallet-adapter',
            chunks: 'all',
            priority: 20,
            enforce: true,
          },
        },
      };
    }

    return config;
  },

  // Headers for static hosting compatibility
  async headers() {
    return [
      {
        source: '/_next/static/(.*)',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=31536000, immutable',
          },
        ],
      },
      {
        source: '/(.*)',
        headers: [
          {
            key: 'X-Frame-Options',
            value: 'DENY',
          },
          {
            key: 'X-Content-Type-Options',
            value: 'nosniff',
          },
        ],
      },
    ];
  },
  // Force HTTPS redirect for mobile wallet browsers (Jupiter, Phantom, etc.)
  async redirects() {
    return [
      {
        source: '/:path*',
        has: [
          {
            type: 'header',
            key: 'x-forwarded-proto',
            value: 'http',
          },
        ],
        destination: 'https://Trustfun.xyz/:path*',
        permanent: true,
      },
    ];
  },
  // Rewrite default favicon.ico to our PNG to avoid 404s
  async rewrites() {
    return [
      {
        source: '/favicon.ico',
        destination: '/trustfavicon.png',
      },
    ];
  },
  eslint: {
    ignoreDuringBuilds: true,
  },
  typescript: {
    ignoreBuildErrors: true,
  },
};

module.exports = nextConfig;
