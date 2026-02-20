//done
import { PublicKey } from '@solana/web3.js';
import { getConnection } from '../config/blockchain.js';
import priceService from '../services/price-service.js';

async function calculateMetadataCosts() {
  
  try {
    const connection = getConnection();
    
    // Get current rent rates
    const rentExemptionAmount = await connection.getMinimumBalanceForRentExemption(679); // Metadata account size
    const slot = await connection.getSlot();
    const blockhash = await connection.getLatestBlockhash();
    
    
    // Calculate costs based on our actual transaction data
    const computeUnitsUsed = 12000; // From our test logs
    const computeUnitPrice = 5000; // Default micro-lamports per compute unit
    const computeCost = (computeUnitsUsed * computeUnitPrice) / 1e9;
    
    
    // Transaction fee (base fee)
    const baseTransactionFee = 5000; // 5000 lamports
    const transactionFee = baseTransactionFee / 1e9;
    
    
    // Total cost
    const totalCost = computeCost + transactionFee + (rentExemptionAmount / 1e9);
    
    
    // Convert to USD (fetch current SOL price from oracle)
    let solPriceUSD;
    try {
      const solPriceResult = await priceService.getSolPrice();
      if (solPriceResult.success) {
        solPriceUSD = solPriceResult.price;
      } else {
        throw new Error(`Oracle failed: ${solPriceResult.error || 'Unknown error'}`);
      }
    } catch (error) {
      console.warn(`⚠️ Failed to fetch SOL price: ${error.message}`);
      throw new Error('Unable to fetch SOL price - no fallback available');
    }
    
    const totalCostUSD = totalCost * solPriceUSD;
    
    
    // Calculate for different volumes
    
    // Check your current balance
    const metadataAuthority = '7wRfe8AYRH8Spg7rwMBdkSPcqodgp23zC1qGDoo6deQW';
    const balance = await connection.getBalance(new PublicKey(metadataAuthority));
    const balanceSOL = balance / 1e9;
    
    
  } catch (error) {
    console.error('❌ Failed to calculate costs:', error.message);
  }
}

calculateMetadataCosts().catch(console.error); 