'use client';

import { useEffect } from 'react';

export default function ConsoleWarning() {
    useEffect(() => {
        // Styling for the warning message
        const titleStyle = [
            'color: #ef4444', // Red color
            'font-size: 40px',
            'font-weight: bold',
            'text-shadow: 2px 2px black',
            'padding: 10px',
        ].join(';');

        const bodyStyle = [
            'font-size: 16px',
            'font-family: sans-serif',
            'line-height: 1.4',
        ].join(';');

        // Clear console first (optional, but cleaner)
        // console.clear(); 

        // Log the message
        console.log('%cWarning!', titleStyle);
        console.log(
            '%cYou are reading this message because you opened the browser console, a developer tool.\n\nDo not enter or paste code you do not understand.\n\nNever share your tokens or any other info with anyone.\n\nIf someone told you to do this, it is very likely a scam.',
            bodyStyle
        );
    }, []);

    return null;
}
