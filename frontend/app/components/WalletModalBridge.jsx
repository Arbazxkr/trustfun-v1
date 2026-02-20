"use client";

import { useEffect } from 'react';
import { useWalletModal } from '@solana/wallet-adapter-react-ui';

/**
 * WalletModalBridge - Bridges custom events to the official Solana Wallet Adapter modal
 * 
 * This component listens for the 'tf-open-login-modal' custom event and opens
 * the official wallet adapter modal when triggered. This allows components that
 * can't use hooks to still trigger the wallet modal via events.
 */
export default function WalletModalBridge() {
    const { setVisible } = useWalletModal();

    useEffect(() => {
        const openHandler = () => {
            console.log('📢 tf-open-login-modal event received, opening wallet adapter modal');
            setVisible(true);
        };

        window.addEventListener('tf-open-login-modal', openHandler);

        return () => {
            window.removeEventListener('tf-open-login-modal', openHandler);
        };
    }, [setVisible]);

    // This component doesn't render anything
    return null;
}
