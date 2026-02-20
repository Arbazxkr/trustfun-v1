import { getConnection } from '../config/blockchain.js';

async function calculateRentCosts() {
  
  try {
    const connection = getConnection();
    
    // Account sizes from the optimized smart contract
    const GLOBAL_ACCOUNT_SIZE = 8 + 1 + 32 + 32 + 8 + 8 + 8 + 8 + 8 + 8 + 8 + 8 + 8 + 8 + 32 + 32 + 64; // 257 bytes
    const BONDING_CURVE_ACCOUNT_SIZE = 8 + 8 + 8 + 1 + 1 + 6 + 32; // 56 bytes (discriminator + real_token_reserves + real_sol_reserves + complete + bump + padding + creator)
    
    
    // Calculate rent exemption amounts
    const globalRentExemption = await connection.getMinimumBalanceForRentExemption(GLOBAL_ACCOUNT_SIZE);
    const bondingCurveRentExemption = await connection.getMinimumBalanceForRentExemption(BONDING_CURVE_ACCOUNT_SIZE);
    
    
    // Calculate costs for different volumes
    
    const volumes = [100, 1000, 10000, 100000];
    
    for (const volume of volumes) {
      const totalBondingCurveCost = bondingCurveRentExemption * volume;
      const totalCostSOL = totalBondingCurveCost / 1e9;
      const totalCostUSD = totalCostSOL * 20;
      
    }
    
    // Compare with old sizing (if we had used std::mem::size_of)
    const OLD_GLOBAL_SIZE = 8 + 1 + 32 + 32 + 8 + 8 + 8 + 8 + 8 + 8 + 8 + 8 + 8 + 8 + 32 + 32; // 193 bytes
    const OLD_BONDING_CURVE_SIZE = 8 + 8 + 8 + 8 + 8 + 1; // 41 bytes
    
    const oldGlobalRent = await connection.getMinimumBalanceForRentExemption(OLD_GLOBAL_SIZE);
    const oldBondingCurveRent = await connection.getMinimumBalanceForRentExemption(OLD_BONDING_CURVE_SIZE);
    
    
    
    // Calculate savings from avoiding resizing
    
    
  } catch (error) {
    console.error('❌ Failed to calculate rent costs:', error.message);
  }
}

calculateRentCosts().catch(console.error); 