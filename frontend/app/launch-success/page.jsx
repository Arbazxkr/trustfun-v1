"use client";

import dynamic from 'next/dynamic';

const LaunchSuccess = dynamic(() => import('../../src/legacy-pages/LaunchSuccess.jsx'), { ssr: false });

export default function Page() {
  return <LaunchSuccess />;
}


