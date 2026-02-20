
import {
    Facebook,
    Twitter,
    Linkedin,
    Share2,
    Link as LinkIcon,
    Send,
    MessageCircle
} from 'lucide-react';
import toast from 'react-hot-toast';

export const shareToSocial = (platform, url, text) => {
    const encodedUrl = encodeURIComponent(url);
    const encodedText = encodeURIComponent(text);

    let shareUrl = '';

    switch (platform) {
        case 'twitter':
        case 'x':
            shareUrl = `https://twitter.com/intent/tweet?text=${encodedText}`;
            break;
        case 'facebook':
            shareUrl = `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`;
            break;
        case 'linkedin':
            shareUrl = `https://www.linkedin.com/sharing/share-offsite/?url=${encodedUrl}`;
            break;
        case 'whatsapp':
            shareUrl = `https://wa.me/?text=${encodedText}`;
            break;
        case 'telegram':
            shareUrl = `https://t.me/share/url?url=${encodedUrl}&text=${encodedText}`;
            break;
        case 'reddit':
            shareUrl = `https://www.reddit.com/submit?url=${encodedUrl}&title=${encodedText}`;
            break;
        case 'copy':
            navigator.clipboard.writeText(url)
                .then(() => toast.success('Link copied to clipboard!'))
                .catch(() => toast.error('Failed to copy link'));
            return;
        default:
            return;
    }

    if (shareUrl) {
        window.open(shareUrl, '_blank', 'width=600,height=400');
    }
};

export const SocialIcons = {
    Twitter,
    Facebook,
    Linkedin,
    Whatsapp: MessageCircle,
    Telegram: Send,
    Reddit: Share2, // Placeholder for Reddit
    Copy: LinkIcon
};
