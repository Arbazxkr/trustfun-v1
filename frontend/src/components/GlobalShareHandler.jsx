
"use client";
import React, { useState, useEffect } from 'react';
import ShareTokenModal from './ShareTokenModal';

export default function GlobalShareHandler() {
    const [modalOpen, setModalOpen] = useState(false);
    const [shareData, setShareData] = useState(null);

    useEffect(() => {
        const handleOpenShare = (event) => {
            if (event.detail) {
                setShareData({
                    address: event.detail.token.address || event.detail.token.mint,
                    symbol: event.detail.token.symbol
                });
                setModalOpen(true);
            }
        };

        window.addEventListener('open-share-modal', handleOpenShare);
        return () => window.removeEventListener('open-share-modal', handleOpenShare);
    }, []);

    return (
        <ShareTokenModal
            isOpen={modalOpen}
            onClose={() => setModalOpen(false)}
            tokenAddress={shareData?.address}
            tokenSymbol={shareData?.symbol}
        />
    );
}
