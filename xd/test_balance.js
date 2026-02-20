import { getTokenBalance } from './frontend/src/services/blockchain/solana.js';

async function testBalance() {
  const walletAddress = '8iG7Ca7ogX2xU6rCtrrEn77RsDEATK6xm1SZ92cviWQi';
  const mintAddress = 'dVx6CV4VffkQzKVLJdh3zgsvH7cK8LztJ7gGPyWGqdr';

  try {
    console.log('🔍 Testing balance fetch...');
    console.log('Wallet:', walletAddress);
    console.log('Mint:', mintAddress);

    const balance = await getTokenBalance(walletAddress, mintAddress);
    console.log('💰 Balance result:', balance);
    console.log('Type:', typeof balance);
    console.log('Is NaN?', isNaN(balance));

