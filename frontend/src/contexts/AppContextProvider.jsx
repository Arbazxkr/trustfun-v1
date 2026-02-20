import React from 'react';
import { MainProvider } from './MainContext';
import { HoldersProvider } from './HoldersContext';
import { TradingProvider } from './TradingContext';
import { NatsProvider } from './NatsContext';
import { SolanaConnectionProvider } from './SolanaConnectionContext';

/**
 * Combined context provider that wraps all application contexts
 * This follows the pump.fun pattern of using React Context + Hooks
 * with proper domain separation:
 * 
 * - MainContext: Global UI flags, theme, auth session
 * - HoldersContext: User's wallet, token holdings, balances
 * - TradingContext: Live order book, trades, charts
 * - NATSContext: WebSocket/NATS connection status & messages
 */
export function AppContextProvider({ children }) {
  return (
    <SolanaConnectionProvider>
      <MainProvider>
        <HoldersProvider>
          <TradingProvider>
            <NatsProvider>
              {children}
            </NatsProvider>
          </TradingProvider>
        </HoldersProvider>
      </MainProvider>
    </SolanaConnectionProvider>
  );
}

export default AppContextProvider;
