"use client";

import React, { useMemo } from 'react';
import LinkNext from 'next/link';
import { useRouter, usePathname, useSearchParams } from 'next/navigation';

export function useNavigate() {
  const router = useRouter();
  return (to, options = {}) => {
    if (typeof to === 'number') {
      if (to < 0) router.back();
      else router.forward && router.forward();
      return;
    }
    const href = typeof to === 'string' ? to : to?.pathname || '/';
    if (options?.replace) router.replace(href);
    else router.push(href);
  };
}

export function useLocation() {
  const pathname = usePathname() || '';
  const sp = useSearchParams();
  const search = sp && typeof sp.toString === 'function' && sp.toString() ? `?${sp.toString()}` : '';
  const hash = typeof window !== 'undefined' ? window.location.hash : '';
  return useMemo(() => ({ pathname, search, hash }), [pathname, search, hash]);
}

export function useParams() {
  const pathname = usePathname() || '';
  const segments = pathname.split('/').filter(Boolean);
  const params = {};
  if (segments[0] === 'trade' && segments[1]) params.address = segments.slice(1).join('/');
  if (segments[0] === 'token' && segments[1]) params.id = segments[1];
  if (segments[0] === 'admin' && segments[1]) params.wallet = segments[1];
  if (segments[0] === 'buy-sell' && segments[1]) params.id = segments[1];
  return params;
}

export function NavLink({ to, children, className, activeClassName }) {
  const pathname = usePathname() || '';
  const isActive = pathname === to;
  const classNames = `${className || ''} ${isActive ? (activeClassName || '') : ''}`.trim();
  return (
    <LinkNext href={to} className={classNames}>
      {children}
    </LinkNext>
  );
}

export const Link = LinkNext;

export function BrowserRouter({ children }) {
  return <>{children}</>;
}

export const Routes = ({ children }) => <>{children}</>;
export const Route = ({ element }) => element || null;


