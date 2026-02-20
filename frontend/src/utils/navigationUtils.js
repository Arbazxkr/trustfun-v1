/**
 * Simple navigation utilities
 */

// Simple navigation function - DEPRECATED: Use Next.js Link or router.push directly
export const navigateTo = (href) => {
  if (typeof window === 'undefined') return;

  // Use Next.js router if available
  if (window.next && window.next.router) {
    window.next.router.push(href);
    return;
  }

  // Fallback - only for external links
  if (href.startsWith('http') || href.startsWith('//') || href.startsWith('mailto:')) {
    window.location.href = href;
  }
};

// Check if URL is internal
export const isInternalUrl = (url) => {
  if (!url || typeof url !== 'string') return false;
  return !url.startsWith('http') && !url.startsWith('//') && !url.startsWith('mailto:');
};

export default { navigateTo, isInternalUrl };
