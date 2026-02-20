'use client';

import { useEffect } from 'react';

export default function ChunkErrorHandler() {
    useEffect(() => {
        const handleError = (e) => {
            if (
                e?.message?.includes("ChunkLoadError") ||
                e?.message?.includes("Loading chunk")
            ) {
                window.location.reload();
            }
        };

        window.addEventListener("error", handleError);

        return () => {
            window.removeEventListener("error", handleError);
        };
    }, []);

    return null;
}
