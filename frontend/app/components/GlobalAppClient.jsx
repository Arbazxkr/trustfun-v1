"use client";

import { useEffect } from 'react';

export default function GlobalAppClient() {
  useEffect(() => {
    let cancel = false;
    let timeoutId;
    let tokenPreloadTimeoutId;

    (async () => {
      try {
        // Initialize socket service
        const svc = await import('../../src/services/socketService.js');
        const socket = svc?.default || svc;
        timeoutId = setTimeout(() => {
          if (cancel) return;
          try { socket?.connect && socket.connect(); } catch { }
        }, 0);

        // Token pre-loading removed to eliminate backend calls


      } catch { }
    })();

    return () => {
      cancel = true;
      if (timeoutId) clearTimeout(timeoutId);
      if (tokenPreloadTimeoutId) clearTimeout(tokenPreloadTimeoutId);

      (async () => {
        try {
          const svc = await import('../../src/services/socketService.js');
          const socket = svc?.default || svc;
          socket?.disconnect && socket.disconnect();
        } catch { }
      })();
    };
  }, []);

  return null;
}


