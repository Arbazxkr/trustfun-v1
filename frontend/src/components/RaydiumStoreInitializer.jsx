'use client';

import { useEffect } from 'react';
import { useAppStore } from '../store/useAppStore';
import { Connection } from '@solana/web3.js';

/**
 * Initializes the Raydium store with RPC connection
 * This should be mounted once at the app root level
 */
export default function RaydiumStoreInitializer() {
    const initRaydiumAct = useAppStore((s) => s.initRaydiumAct);
    const fetchRpcsAct = useAppStore((s) => s.fetchRpcsAct);
    const setRpcUrlAct = useAppStore((s) => s.setRpcUrlAct);

    useEffect(() => {
        const initializeStore = async () => {
            try {


                // Use Helius RPC (same as your app uses)
                const rpcUrl = process.env.NEXT_PUBLIC_RPC_ENDPOINT ||
                    'https://mainnet.helius-rpc.com/?api-key=27c7be83-a1d6-4853-aea0-84780643f593';

                const wsUrl = 'wss://mainnet.helius-rpc.com/?api-key=27c7be83-a1d6-4853-aea0-84780643f593';

                // Step 1: Set RPC URL
                await setRpcUrlAct(rpcUrl, true); // skipToast = true

                // Step 2: Initialize Raydium SDK with Helius connection
                const connection = new Connection(rpcUrl, {
                    commitment: 'confirmed',
                    wsEndpoint: wsUrl
                });

                await initRaydiumAct({
                    connection,
                    // owner: undefined, // Will be set when wallet connects
                    // signAllTransactions: undefined,
                });


            } catch (error) {
                console.error('❌ Failed to initialize Raydium store:', error);
            }
        };

        initializeStore();
    }, []); // Run once on mount

    return null; // This component doesn't render anything
}
