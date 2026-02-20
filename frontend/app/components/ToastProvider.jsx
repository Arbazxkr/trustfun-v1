"use client";

import { createPortal } from 'react-dom';
import { Toaster } from 'react-hot-toast';
import { useEffect, useState } from 'react';

export default function ToastProvider() {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) {
    return null;
  }

  const toastRoot = document.getElementById('toast-root');

  if (!toastRoot) {
    return null;
  }

  return createPortal(
    <Toaster
      position="top-right"
      containerStyle={{
        zIndex: 2147483647,
        position: 'fixed',
        top: '80px', // Position below header (assuming header is ~60px)
        right: '20px',
      }}
      toastOptions={{
        duration: 4000,
        style: {
          background: '#101112',
          color: '#EAB308',
          border: '1px solid #EAB308',
          borderRadius: '12px',
          fontSize: '14px',
          fontWeight: '500',
          zIndex: 2147483647,
          position: 'relative',
          pointerEvents: 'auto',
          boxShadow: '0 10px 25px rgba(0, 0, 0, 0.5)',
        },
        success: {
          style: {
            background: '#101112',
            color: '#EAB308',
            border: '1px solid #EAB308',
            zIndex: 2147483647,
            position: 'relative',
            pointerEvents: 'auto',
            boxShadow: '0 10px 25px rgba(0, 0, 0, 0.5)',
          },
          iconTheme: {
            primary: '#EAB308',
            secondary: '#000',
          },
        },
        error: {
          style: {
            background: '#101112',
            color: '#FF6B6B',
            border: '1px solid #FF6B6B',
            zIndex: 2147483647,
            position: 'relative',
            pointerEvents: 'auto',
            boxShadow: '0 10px 25px rgba(0, 0, 0, 0.5)',
          },
          iconTheme: {
            primary: '#FF6B6B',
            secondary: '#000',
          },
        },
      }}
    />,
    toastRoot
  );
}
