import toast from 'react-hot-toast';

/**
 * Copy text to clipboard with premium animated feedback
 * @param {string} text - Text to copy
 * @param {string} successMessage - Custom success message (default: "Copied!")
 * @returns {Promise<boolean>} - Success status
 */
export async function copyToClipboard(text, successMessage = 'Copied!') {
    if (!text) {
        toast.error('Nothing to copy', {
            duration: 2000,
            style: {
                background: 'rgba(0, 0, 0, 0.9)',
                backdropFilter: 'blur(20px)',
                color: '#ef4444',
                border: '1px solid rgba(239, 68, 68, 0.2)',
                borderRadius: '12px',
                fontSize: '14px',
                fontWeight: '600',
                padding: '12px 16px',
            },
        });
        return false;
    }

    try {
        // Check if clipboard API is available
        if (typeof navigator === 'undefined' || !navigator.clipboard) {
            throw new Error('Clipboard not available');
        }

        await navigator.clipboard.writeText(text);

        // Show success toast with checkmark animation
        toast.success(successMessage, {
            duration: 2000,
            style: {
                background: 'rgba(0, 0, 0, 0.9)',
                backdropFilter: 'blur(20px)',
                color: '#22c55e',
                border: '1px solid rgba(34, 197, 94, 0.2)',
                borderRadius: '12px',
                fontSize: '14px',
                fontWeight: '600',
                padding: '12px 16px',
                boxShadow: '0 4px 16px rgba(34, 197, 94, 0.15)',
            },
            iconTheme: {
                primary: '#22c55e',
                secondary: '#000',
            },
        });

        return true;
    } catch (error) {
        console.error('Copy failed:', error);

        // Fallback: Try legacy method
        try {
            const textArea = document.createElement('textarea');
            textArea.value = text;
            textArea.style.position = 'fixed';
            textArea.style.left = '-999999px';
            textArea.style.top = '-999999px';
            document.body.appendChild(textArea);
            textArea.focus();
            textArea.select();
            const successful = document.execCommand('copy');
            document.body.removeChild(textArea);

            if (successful) {
                toast.success(successMessage, {
                    duration: 2000,
                    style: {
                        background: 'rgba(0, 0, 0, 0.9)',
                        backdropFilter: 'blur(20px)',
                        color: '#22c55e',
                        border: '1px solid rgba(34, 197, 94, 0.2)',
                        borderRadius: '12px',
                        fontSize: '14px',
                        fontWeight: '600',
                        padding: '12px 16px',
                    },
                });
                return true;
            }
        } catch (fallbackError) {
            console.error('Fallback copy failed:', fallbackError);
        }

        toast.error('Failed to copy', {
            duration: 2000,
            style: {
                background: 'rgba(0, 0, 0, 0.9)',
                backdropFilter: 'blur(20px)',
                color: '#ef4444',
                border: '1px solid rgba(239, 68, 68, 0.2)',
                borderRadius: '12px',
                fontSize: '14px',
                fontWeight: '600',
                padding: '12px 16px',
            },
        });
        return false;
    }
}

/**
 * Copy address with "Address copied" message
 */
export async function copyAddress(address) {
    return copyToClipboard(address, 'Address copied');
}

/**
 * Copy link with "Link copied" message
 */
export async function copyLink(link) {
    return copyToClipboard(link, 'Link copied');
}

/**
 * Copy token ID with "Token ID copied" message
 */
export async function copyTokenId(tokenId) {
    return copyToClipboard(tokenId, 'Token ID copied');
}
