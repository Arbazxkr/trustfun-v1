export default async function sitemap() {
    const baseUrl = 'https://Trustfun.xyz';

    // Static pages
    const staticPages = [
        {
            url: baseUrl,
            lastModified: new Date(),
            changeFrequency: 'daily',
            priority: 1,
        },
        {
            url: `${baseUrl}/explorer`,
            lastModified: new Date(),
            changeFrequency: 'hourly',
            priority: 0.9,
        },
        {
            url: `${baseUrl}/launch-token`,
            lastModified: new Date(),
            changeFrequency: 'weekly',
            priority: 0.8,
        },
        {
            url: `${baseUrl}/how-it-works`,
            lastModified: new Date(),
            changeFrequency: 'monthly',
            priority: 0.7,
        },
        {
            url: `${baseUrl}/fees`,
            lastModified: new Date(),
            changeFrequency: 'monthly',
            priority: 0.6,
        },
        {
            url: `${baseUrl}/privacy-policy`,
            lastModified: new Date(),
            changeFrequency: 'monthly',
            priority: 0.3,
        },
        {
            url: `${baseUrl}/terms-conditions`,
            lastModified: new Date(),
            changeFrequency: 'monthly',
            priority: 0.3,
        },
    ];

    // Fetch recent tokens from Raydium API for dynamic pages
    let tokenPages = [];
    try {
        const response = await fetch(
            'https://launch-history-v1.raydium.io/get/by/config?configId=6s1xP3hpbAfFoNtUNF8mfHsjr2Bd97JxFJRWLbL6aHuX&pageSize=100&page=1',
            { next: { revalidate: 3600 } } // Revalidate every hour
        );

        if (response.ok) {
            const data = await response.json();
            const tokens = data?.data?.rows || [];

            tokenPages = tokens.map(token => ({
                url: `${baseUrl}/trade/${token.mint}`,
                lastModified: new Date(token.createAt || Date.now()),
                changeFrequency: 'hourly',
                priority: 0.7,
            }));
        }
    } catch (error) {
        console.error('Failed to fetch tokens for sitemap:', error);
    }

    return [...staticPages, ...tokenPages];
}
