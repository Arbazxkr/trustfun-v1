import { useEffect } from 'react';
import { Subject } from 'rxjs';
import { useConnection } from '@solana/wallet-adapter-react';
import { toast } from 'react-hot-toast';

// Simple subject for transaction status updates
export const txStatusSubject = new Subject();

// Helper to set transaction record (placeholder)
const setTxRecord = (record) => {
  console.log('📝 Transaction Record:', record);
};


const toastStyles = {
  success: {
    style: {
      background: 'rgba(0, 0, 0, 0.9)',
      backdropFilter: 'blur(20px)',
      color: '#22c55e',
      border: '1px solid rgba(34, 197, 94, 0.2)',
      borderRadius: '12px',
      fontSize: '14px',
      fontWeight: '600',
      padding: '12px 16px',
      boxShadow: '0 4px 16px rgba(34, 197, 94, 0.15)',
    },
    iconTheme: {
      primary: '#22c55e',
      secondary: '#000',
    },
  },
  error: {
    style: {
      background: 'rgba(0, 0, 0, 0.9)',
      backdropFilter: 'blur(20px)',
      color: '#ef4444',
      border: '1px solid rgba(239, 68, 68, 0.2)',
      borderRadius: '12px',
      fontSize: '14px',
      fontWeight: '600',
      padding: '12px 16px',
      boxShadow: '0 4px 16px rgba(239, 68, 68, 0.15)',
    },
    iconTheme: {
      primary: '#ef4444',
      secondary: '#000',
    },
  },
  loading: {
    style: {
      background: 'rgba(0, 0, 0, 0.9)',
      backdropFilter: 'blur(20px)',
      color: '#facc15',
      border: '1px solid rgba(250, 204, 21, 0.2)',
      borderRadius: '12px',
      fontSize: '14px',
      fontWeight: '600',
      padding: '12px 16px',
      boxShadow: '0 4px 16px rgba(250, 204, 21, 0.15)',
    },
    iconTheme: {
      primary: '#facc15',
      secondary: '#000',
    },
  },
};

export default function useTxStatus() {
  const { connection } = useConnection();

  useEffect(() => {
    const subscription = txStatusSubject.subscribe({
      next: (data: any) => {
        console.log('📡 Transaction Status Update:', data);
        const { title, description, status, txId } = data;

        // Show toast based on status
        if (status === 'success') {
          toast.success(`${title || 'Transaction Confirmed'}: ${description || txId?.slice(0, 8)}`, toastStyles.success);
        } else if (status === 'error') {
          toast.error(`${title || 'Transaction Failed'}: ${description || 'Unknown error'}`, toastStyles.error);
        } else if (status === 'pending' || status === 'info') {
          toast.loading(`${title || 'Processing'}: ${description || 'Please wait...'}`, { id: txId, ...toastStyles.loading });
        }
      },
      error: (err) => console.error('Transaction Status Error:', err)
    });

    return () => subscription.unsubscribe();
  }, [connection]);

  // Return a dummy object to satisfy usage like: const { currentTx } = useTxStatus();
  return { currentTx: null };
}
