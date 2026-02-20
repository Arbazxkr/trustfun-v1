import Script from 'next/script'

export default function StructuredData() {
    const jsonLd = {
        '@context': 'https://schema.org',
        '@type': 'WebSite',
        name: 'Trustfun',
        url: 'https://Trustfun.xyz',
        potentialAction: {
            '@type': 'SearchAction',
            target: 'https://Trustfun.xyz/explorer?search={search_term_string}',
            'query-input': 'required name=search_term_string'
        },
        description: 'The best place to launch and trade meme coins on Solana.',
        sameAs: [
            'https://twitter.com/Trustfun'
        ]
    }

    return (
        <Script
            id="structured-data"
            type="application/ld+json"
            dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
    )
}
