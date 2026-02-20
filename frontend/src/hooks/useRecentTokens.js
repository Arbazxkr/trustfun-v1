import { useCallback, useEffect, useMemo, useState } from 'react';

const STORAGE_KEY = 'Trustfun_recent_tokens';
const MAX_ITEMS = 12;

function safeRead() {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function safeWrite(list) {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(list.slice(0, MAX_ITEMS)));
  } catch { }
}

export function useRecentTokens() {
  const [items, setItems] = useState(() => safeRead());

  useEffect(() => {
    setItems(safeRead());
  }, []);

  const add = useCallback((token) => {
    if (!token) return;
    const address = token.address || token.mint || token.contractAddress;
    if (!address) return;
    const entry = {
      address,
      symbol: token.symbol || '',
      name: token.name || '',
      image: token.imgUrl || token.image || token.logo || token.icon || '',
      updatedAt: Date.now(),
    };
    setItems((prev) => {
      const filtered = (prev || []).filter((t) => t.address !== address);
      const next = [entry, ...filtered].slice(0, MAX_ITEMS);
      safeWrite(next);
      return next;
    });
  }, []);

  const remove = useCallback((address) => {
    setItems((prev) => {
      const next = (prev || []).filter((t) => t.address !== address);
      safeWrite(next);
      return next;
    });
  }, []);

  const clear = useCallback(() => {
    setItems([]);
    safeWrite([]);
  }, []);

  return useMemo(() => ({ items, add, remove, clear }), [items, add, remove, clear]);
}


