export const metadata = {
    title: 'How It Works',
    description: 'Learn how to launch and trade meme coins on Trustfun in seconds.',
    openGraph: {
        title: 'How Trustfun Works',
        description: 'Turn ideas into assets in seconds. Simple, fast, and built for everyone.',
        images: [
            {
                url: 'https://trustfun.xyz/images/how-it-works-card.jpg',
                width: 1200,
                height: 800,
                alt: 'How Trustfun Works',
                type: 'image/jpeg',
            },
        ],
    },
    twitter: {
        card: 'summary_large_image',
        title: 'How Trustfun Works',
        description: 'Turn ideas into assets in seconds.',
        images: ['https://trustfun.xyz/images/how-it-works-card.jpg'],
    },
};

export default function HowItWorksLayout({ children }) {
    return <>{children}</>;
}
