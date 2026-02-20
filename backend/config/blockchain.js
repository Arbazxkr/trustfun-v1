import { Connection } from '@solana/web3.js';

// Solana RPC endpoints
const RPC_ENDPOINTS = {
  devnet: 'https://api.devnet.solana.com',
  mainnet: 'https://api.devnet.solana.com',
  // Add your preferred RPC endpoint here - default to devnet
  custom: process.env.SOLANA_RPC_URL || 'https://api.devnet.solana.com'
};

// Get the current environment
const getEnvironment = () => {
  // Force devnet for now to ensure wallet balance validation works
  // TODO: Switch to mainnet when ready for production
  return 'devnet';
  // return process.env.NODE_ENV === 'production' ? 'mainnet' : 'devnet';
};

// Create connection instance
let connection = null;

export const getConnection = () => {
  if (!connection) {
    const env = getEnvironment();
    const endpoint = RPC_ENDPOINTS[env] || RPC_ENDPOINTS.custom;
    
    connection = new Connection(endpoint, {
      commitment: 'confirmed',
      confirmTransactionInitialTimeout: 60000
    });
    
  }
  
  return connection;
};

// Export connection for direct use
export { connection };

import { PublicKey } from '@solana/web3.js';

// TrustFun Program ID
export const TRUSTFUN_PROGRAM_ID = new PublicKey("2vxgwXFWX623e4TimDmpiNm87BYZs5deQEhRzoZPHVrc");

// Export environment info
export const getEnvironmentInfo = () => {
  return {
    environment: getEnvironment(),
    endpoint: RPC_ENDPOINTS[getEnvironment()],
    customEndpoint: RPC_ENDPOINTS.custom
  };
};
