'use client';

import { useEffect } from 'react';
import { useParams } from 'next/navigation';

export default function OGImagePrewarmer() {
    const params = useParams();
    const address = params?.address;

    useEffect(() => {
        if (!address) return;

        // Silently fetch the OG image to warm up the cache
        // This runs in the background when the user visits the trade page
        // By the time they share, the image is already cached on Vercel's CDN
        const imageUrl = `/trade/${address}/opengraph-image`;

        // Use a hidden Image element to trigger the fetch
        const img = new Image();
        img.src = imageUrl;

        // Optional: Also use link preload for better browser caching
        const link = document.createElement('link');
        link.rel = 'preload';
        link.as = 'image';
        link.href = imageUrl;
        document.head.appendChild(link);

        return () => {
            // Cleanup
            if (link.parentNode) {
                link.parentNode.removeChild(link);
            }
        };
    }, [address]);

    return null; // This component renders nothing
}
