'use client';

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState, useRef } from 'react';
import { PublicKey } from '@solana/web3.js';
import { useConnection } from '@solana/wallet-adapter-react';
import useSWR from 'swr';

const SolanaConnectionContext = createContext(null);

// Client-side subscription tracking
const activeSubscriptions = typeof window !== 'undefined' ? new Map() : null;

export function SolanaConnectionProvider({ children }) {
  const { connection } = useConnection();
  const [status, setStatus] = useState('idle');
  const [error, setError] = useState(null);

  const subscribeToAccount = useCallback(
    async (account, callback, commitment = 'confirmed') => {
      // Don't create subscriptions during server-side rendering or if no global tracking
      if (typeof window === 'undefined' || !activeSubscriptions) {
        return undefined;
      }

      if (!connection || !account || typeof callback !== 'function') return undefined;

      try {
        const publicKey = typeof account === 'string' ? new PublicKey(account) : account;
        const accountAddress = publicKey.toBase58();

        // Check if we already have a subscription for this account
        const existingSubscription = activeSubscriptions.get(accountAddress);

        if (existingSubscription) {
          // Add callback to existing subscription
          existingSubscription.callbacks.add(callback);
          existingSubscription.refCount++;


          // Return cleanup function that removes this callback
          return async () => {
            const sub = activeSubscriptions.get(accountAddress);
            if (sub) {
              sub.callbacks.delete(callback);
              sub.refCount--;

              // If no more callbacks, clean up the subscription
              if (sub.refCount === 0) {
                try {
                  await connection.removeAccountChangeListener(sub.subscriptionId);
                  activeSubscriptions.delete(accountAddress);
                } catch (removeError) {
                  console.warn('Failed to remove Solana account listener', removeError);
                }
              }
            }
          };
        } else {
          // Create new subscription
          const subscriptionId = await connection.onAccountChange(publicKey, (accountInfo) => {
            // Broadcast to all registered callbacks
            const sub = activeSubscriptions.get(accountAddress);
            if (sub) {
              sub.callbacks.forEach((cb) => {
                try {
                  cb(accountInfo);
                } catch (error) {
                  console.error(`❌ [SolanaConnection] Error in subscription callback:`, error);
                }
              });
            } else {
              // No subscription found
            }
          }, commitment);

          // Track the subscription
          activeSubscriptions.set(accountAddress, {
            subscriptionId,
            callbacks: new Set([callback]),
            refCount: 1
          });


          // Return cleanup function
          return async () => {
            const sub = activeSubscriptions.get(accountAddress);
            if (sub) {
              sub.callbacks.delete(callback);
              sub.refCount--;

              // If no more callbacks, clean up the subscription
              if (sub.refCount === 0) {
                try {
                  await connection.removeAccountChangeListener(sub.subscriptionId);
                  activeSubscriptions.delete(accountAddress);
                } catch (removeError) {
                  console.warn('Failed to remove Solana account listener', removeError);
                }
              }
            }
          };
        }
      } catch (subscribeError) {
        console.error('Failed to subscribe to Solana account changes', subscribeError);
        setError(subscribeError);
        return undefined;
      }
    },
    [connection]
  );

  const getAccountInfo = useCallback(
    async (account, commitment = 'confirmed') => {
      if (!connection || !account) return null;
      try {
        const publicKey = typeof account === 'string' ? new PublicKey(account) : account;
        return await connection.getAccountInfo(publicKey, commitment);
      } catch (accountError) {
        console.warn('Failed to fetch Solana account info', accountError);
        setError(accountError);
        return null;
      }
    },
    [connection]
  );

  // Raydium-style GLOBAL RPC caching proxy (PREVENTS ALL 429 ERRORS)
  const rpcCache = useRef(new Map());

  // Global RPC cache with TTL
  const getCachedRpcResult = useCallback((cacheKey, fetcher, ttl = 5000) => {
    const cached = rpcCache.current.get(cacheKey);
    if (cached && Date.now() - cached.timestamp < ttl) {
      return cached.data;
    }

    return fetcher().then(data => {
      rpcCache.current.set(cacheKey, {
        data,
        timestamp: Date.now()
      });
      return data;
    }).catch(err => {
      console.warn(`Failed to fetch RPC result for ${cacheKey}`, err);
      throw err;
    });
  }, []);

  // Cached account info (legacy method for compatibility)
  const getCachedAccountInfo = useCallback(async (account, ttl = 5000) => {
    if (!connection || !account) return null;

    const publicKey = typeof account === 'string' ? new PublicKey(account) : account;
    const cacheKey = `accountInfo:${publicKey.toBase58()}`;

    return getCachedRpcResult(cacheKey, async () => {
      return await connection.getAccountInfo(publicKey, 'confirmed');
    }, ttl);
  }, [connection, getCachedRpcResult]);

  // Create cached connection proxy that intercepts ALL RPC calls
  const cachedConnection = useMemo(() => {
    if (!connection) return connection;

    return new Proxy(connection, {
      get(target, prop) {
        const originalMethod = target[prop];

        // Intercept RPC methods that cause 429 errors
        if (typeof originalMethod === 'function') {
          if (prop === 'getAccountInfo') {
            return async (publicKey, commitment = 'confirmed') => {
              const cacheKey = `getAccountInfo:${publicKey.toString()}:${commitment}`;
              return getCachedRpcResult(cacheKey, async () => {
                return await originalMethod.call(target, publicKey, commitment);
              }, 5000); // 5 second TTL
            };
          }

          if (prop === 'getTokenAccountsByOwner') {
            return async (owner, config) => {
              const cacheKey = `getTokenAccountsByOwner:${owner.toString()}:${JSON.stringify(config)}`;
              return getCachedRpcResult(cacheKey, async () => {
                return await originalMethod.call(target, owner, config);
              }, 10000); // 10 second TTL for token accounts
            };
          }

          if (prop === 'getProgramAccounts') {
            return async (programId, config) => {
              const cacheKey = `getProgramAccounts:${programId.toString()}:${JSON.stringify(config)}`;
              return getCachedRpcResult(cacheKey, async () => {
                return await originalMethod.call(target, programId, config);
              }, 15000); // 15 second TTL for program accounts
            };
          }

          if (prop === 'getBalance') {
            return async (publicKey, commitment) => {
              const cacheKey = `getBalance:${publicKey.toString()}:${commitment || 'confirmed'}`;
              return getCachedRpcResult(cacheKey, async () => {
                return await originalMethod.call(target, publicKey, commitment);
              }, 3000); // 3 second TTL for balance
            };
          }
        }

        return originalMethod;
      }
    });
  }, [connection, getCachedRpcResult]);

  // Monkey-patch the wallet adapter connection with caching proxy (GLOBAL INTERCEPTION)
  useEffect(() => {
    if (!connection) {
      setStatus('idle');
      return;
    }

    // Apply caching proxy to the wallet adapter connection globally
    const originalGetAccountInfo = connection.getAccountInfo;
    const originalGetTokenAccountsByOwner = connection.getTokenAccountsByOwner;
    const originalGetProgramAccounts = connection.getProgramAccounts;
    const originalGetBalance = connection.getBalance;
    const originalGetSignaturesForAddress = connection.getSignaturesForAddress;
    const originalGetTransaction = connection.getTransaction;

    // Override getAccountInfo with caching
    connection.getAccountInfo = async (publicKey, commitment = 'confirmed') => {
      const cacheKey = `getAccountInfo:${publicKey.toString()}:${commitment}`;
      return getCachedRpcResult(cacheKey, async () => {
        return await originalGetAccountInfo.call(connection, publicKey, commitment);
      }, 5000);
    };

    // Override getTokenAccountsByOwner with caching
    connection.getTokenAccountsByOwner = async (owner, config) => {
      const cacheKey = `getTokenAccountsByOwner:${owner.toString()}:${JSON.stringify(config)}`;
      return getCachedRpcResult(cacheKey, async () => {
        return await originalGetTokenAccountsByOwner.call(connection, owner, config);
      }, 10000);
    };

    // Override getProgramAccounts with caching
    connection.getProgramAccounts = async (programId, config) => {
      const cacheKey = `getProgramAccounts:${programId.toString()}:${JSON.stringify(config)}`;
      return getCachedRpcResult(cacheKey, async () => {
        return await originalGetProgramAccounts.call(connection, programId, config);
      }, 15000);
    };

    // Override getBalance with caching
    connection.getBalance = async (publicKey, commitment) => {
      const cacheKey = `getBalance:${publicKey.toString()}:${commitment || 'confirmed'}`;
      return getCachedRpcResult(cacheKey, async () => {
        return await originalGetBalance.call(connection, publicKey, commitment);
      }, 3000);
    };

    // Override getSignaturesForAddress with caching (PREVENTS 429 ERRORS IN BLOCKCHAIN TRADES!)
    connection.getSignaturesForAddress = async (address, options) => {
      const cacheKey = `getSignaturesForAddress:${address.toString()}:${JSON.stringify(options)}`;
      return getCachedRpcResult(cacheKey, async () => {
        return await originalGetSignaturesForAddress.call(connection, address, options);
      }, 10000); // 10 second TTL for signatures
    };

    // Override getTransaction with caching (PREVENTS 429 ERRORS IN BLOCKCHAIN TRADES!)
    connection.getTransaction = async (signature, options) => {
      const cacheKey = `getTransaction:${signature}:${JSON.stringify(options)}`;
      return getCachedRpcResult(cacheKey, async () => {
        return await originalGetTransaction.call(connection, signature, options);
      }, 30000); // 30 second TTL for transactions
    };

    setStatus('connected');
    setError(null);

    // Cleanup function to restore original methods
    return () => {
      if (connection) {
        connection.getAccountInfo = originalGetAccountInfo;
        connection.getTokenAccountsByOwner = originalGetTokenAccountsByOwner;
        connection.getProgramAccounts = originalGetProgramAccounts;
        connection.getBalance = originalGetBalance;
        connection.getSignaturesForAddress = originalGetSignaturesForAddress;
        connection.getTransaction = originalGetTransaction;
      }
    };
  }, [connection, getCachedRpcResult]);

  const value = useMemo(
    () => ({
      connection: cachedConnection, // Use cached connection that intercepts ALL RPC calls
      rawConnection: connection,    // Raw connection for cases that need it
      status,
      error,
      subscribeToAccount,
      getAccountInfo,
      getCachedAccountInfo,
    }),
    [connection, cachedConnection, error, status, subscribeToAccount, getAccountInfo, getCachedAccountInfo]
  );

  return <SolanaConnectionContext.Provider value={value}>{children}</SolanaConnectionContext.Provider>;
}

export function useSolanaConnection() {
  const context = useContext(SolanaConnectionContext);
  if (!context) {
    throw new Error('useSolanaConnection must be used within a SolanaConnectionProvider');
  }
  return context;
}
