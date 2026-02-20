"use client";

import { useEffect } from 'react';
import { useSearchParams, usePathname } from 'next/navigation';

/**
 * Global Referrer Tracker Component
 * 
 * Reads ?ref= from URL on any page, resolves username to wallet address,
 * and stores the WALLET in localStorage (wallet never changes even if username does).
 * The ?ref= stays in the URL until the user connects their wallet.
 */
export default function GlobalReferrerTracker() {
  const searchParams = useSearchParams();
  const pathname = usePathname();

  useEffect(() => {
    let refParam = searchParams.get('ref');

    // Support /@username referral links
    if (!refParam && pathname && pathname.startsWith('/@')) {
      // Extract username from /@username
      const pathParts = pathname.split('/'); // ["", "@username"]
      if (pathParts[1] && pathParts[1].startsWith('@')) {
        refParam = pathParts[1].substring(1);
      }
    }

    if (!refParam) return;

    // Store the original ref code (username or wallet)
    try {
      localStorage.setItem('Trustfun_referrer', refParam);
    } catch { }

    // Resolve username → wallet address and store wallet (permanent, survives username changes)
    fetch(`/api/creator-royalties/resolve/${encodeURIComponent(refParam)}`)
      .then(res => res.ok ? res.json() : null)
      .then(data => {
        if (data?.success && data.wallet) {
          try {
            localStorage.setItem('Trustfun_referrer_wallet', data.wallet);
          } catch { }
        }
      })
      .catch(() => { }); // Silent fail

    // URL is NOT cleaned here — stays visible until wallet connects
  }, [searchParams, pathname]);

  return null;
}
