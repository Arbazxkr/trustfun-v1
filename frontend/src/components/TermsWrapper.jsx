'use client';

import React, { useState, useEffect } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import TermsModal from './TermsModal';
import { useTermsAcceptance } from '../hooks/useTermsAcceptance';

const TermsWrapper = ({ children }) => {
  const router = useRouter();
  const pathname = usePathname();
  const { hasAcceptedTerms, isLoading, acceptTerms } = useTermsAcceptance();
  const [showModal, setShowModal] = useState(false);

  useEffect(() => {
    if (!isLoading && !hasAcceptedTerms) {
      // Show modal after a short delay for better UX
      const timer = setTimeout(() => {
        setShowModal(true);
      }, 500);
      return () => clearTimeout(timer);
    }
  }, [hasAcceptedTerms, isLoading]);

  const handleAccept = () => {
    acceptTerms();
    setShowModal(false);
  };



  return (
    <>
      {children}
      <TermsModal
        isOpen={showModal}
        onAccept={handleAccept}
      />
    </>
  );
};

export default TermsWrapper;
