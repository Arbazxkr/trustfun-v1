"use client";

import dynamic from 'next/dynamic';

const Fees = dynamic(() => import('./FeesApp'), { ssr: false });

export default function Page() {
    return <Fees />;
}


