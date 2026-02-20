/**
 * Hook to fetch creator username from backend
 */

import { useState, useEffect } from 'react';
import { UserService } from '../services/apiService';

/**
 * Fetch creator username by wallet address
 * @param {string} creatorWallet - Creator wallet address
 * @returns {Object} { username, isLoading, error }
 */
export function useCreatorInfo(creatorWallet) {
  const [username, setUsername] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!creatorWallet) {
      setUsername(null);
      return;
    }

    let isMounted = true;

    const fetchUsername = async () => {
      setIsLoading(true);
      setError(null);

      try {
        // Use the same endpoint as header: GET /user/:wallet
        const response = await UserService.getUser(creatorWallet);
        
        // Extract username from nested response structure
        const userData = response?.data?.user || response?.user || response?.data || response;
        const fetchedUsername = userData?.username || userData?.displayName || 'Anonymous';
        
        if (isMounted) {
          setUsername(fetchedUsername);
          setIsLoading(false);
        }
      } catch (err) {
        if (isMounted) {
          console.error('Failed to fetch creator username:', err);
          setUsername('Anonymous');
          setError(err);
          setIsLoading(false);
        }
      }
    };

    fetchUsername();

    return () => {
      isMounted = false;
    };
  }, [creatorWallet]);

  return {
    username,
    isLoading,
    error
  };
}

