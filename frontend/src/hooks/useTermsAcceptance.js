import { useState, useEffect } from 'react';

export const useTermsAcceptance = () => {
  const [hasAcceptedTerms, setHasAcceptedTerms] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // Check localStorage for terms acceptance
    const checkTermsAcceptance = () => {
      try {
        const accepted = localStorage.getItem('Trustfun-terms-accepted');
        setHasAcceptedTerms(accepted === 'true');
      } catch (error) {
        console.error('Error checking terms acceptance:', error);
        setHasAcceptedTerms(false);
      } finally {
        setIsLoading(false);
      }
    };

    checkTermsAcceptance();
  }, []);

  const acceptTerms = () => {
    try {
      localStorage.setItem('Trustfun-terms-accepted', 'true');
      setHasAcceptedTerms(true);
    } catch (error) {
      console.error('Error saving terms acceptance:', error);
    }
  };

  const declineTerms = () => {
    try {
      localStorage.setItem('Trustfun-terms-accepted', 'false');
      setHasAcceptedTerms(false);
    } catch (error) {
      console.error('Error saving terms decline:', error);
    }
  };

  const resetTermsAcceptance = () => {
    try {
      localStorage.removeItem('Trustfun-terms-accepted');
      setHasAcceptedTerms(false);
    } catch (error) {
      console.error('Error resetting terms acceptance:', error);
    }
  };

  return {
    hasAcceptedTerms,
    isLoading,
    acceptTerms,
    declineTerms,
    resetTermsAcceptance,
  };
};
