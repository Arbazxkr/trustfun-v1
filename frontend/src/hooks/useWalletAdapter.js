/**
 * Wallet Adapter Hook - Proper @solana/wallet-adapter-react integration
 * Replaces direct window.solana usage with proper wallet adapter
 */

import { useWallet, useConnection } from '@solana/wallet-adapter-react';
import { useMemo, useCallback } from 'react';

export function useWalletAdapter() {
    const wallet = useWallet();
    const { connection } = useConnection();

    // Check if wallet is connected - with defensive check
    const isConnected = wallet?.connected ?? false;

    // Wallet public key as string
    const walletAddress = useMemo(() => {
        return wallet?.publicKey?.toBase58() || null;
    }, [wallet?.publicKey]);

    // Adapter for Raydium SDK - provides publicKey and signAllTransactions
    const raydiumWalletAdapter = useMemo(() => {
        // CRITICAL: Reject wallets without signing capabilities (view-only wallets)
        if (!wallet?.publicKey) {
            return null;
        }

        // Check for signing capabilities - wallet must have at least one signing method
        const hasSigningCapability = wallet?.signAllTransactions || wallet?.signTransaction;

        if (!hasSigningCapability) {
            console.error('❌ useWalletAdapter: Wallet does not support signing (view-only wallet detected)');
            return null;
        }

        return {
            publicKey: wallet.publicKey,
            signAllTransactions: wallet.signAllTransactions?.bind(wallet),
            // Optional: add other methods if needed
            signTransaction: wallet.signTransaction?.bind(wallet),
            signMessage: wallet.signMessage?.bind(wallet)
        };
    }, [wallet?.publicKey, wallet?.signAllTransactions, wallet?.signTransaction, wallet?.signMessage]);

    // Connect wallet (opens wallet modal)
    const connect = useCallback(async () => {
        if (!wallet?.wallet) {
            // No wallet selected, let the modal handle it
            await wallet?.select(null);
        }
        if (!wallet?.connected) {
            await wallet?.connect();
        }
    }, [wallet]);

    // Disconnect wallet
    const disconnect = useCallback(async () => {
        await wallet?.disconnect();
    }, [wallet]);

    // Sign and send transaction (recommended by Phantom)
    const signAndSendTransaction = useCallback(async (transaction) => {
        if (!wallet?.sendTransaction) {
            throw new Error('Wallet does not support sendTransaction');
        }

        // Let wallet handle blockhash and fee payer
        const signature = await wallet.sendTransaction(transaction, connection);
        return signature;
    }, [wallet, connection]);

    return {
        // Wallet state
        wallet: walletAddress,
        publicKey: wallet?.publicKey || null,
        isConnected,
        connecting: wallet?.connecting ?? false,
        disconnecting: wallet?.disconnecting ?? false,

        // Connection
        connection,

        // Wallet adapter for Raydium SDK
        raydiumWalletAdapter,

        // Methods
        connect,
        disconnect,
        signAndSendTransaction,

        // Raw wallet adapter (for advanced use)
        walletAdapter: wallet,

        // Wallet info
        walletName: wallet?.wallet?.adapter?.name || null,
        walletIcon: wallet?.wallet?.adapter?.icon || null
    };
}
