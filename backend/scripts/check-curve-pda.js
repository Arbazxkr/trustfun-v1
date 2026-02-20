import { Connection, PublicKey } from '@solana/web3.js';
import { getAccount, getAssociatedTokenAddress, getMint } from '@solana/spl-token';

async function checkCurvePDA() {
  
  try {
    // Connect to devnet
    const connection = new Connection('https://api.devnet.solana.com', 'confirmed');
    
    // Token mint address
    const mintAddress = '8pjMVfLkEhUbZ3NhnXpX71yPmASzdinDZAifHLUy7S9n';
    const mintPubkey = new PublicKey(mintAddress);
    
    // Bonding curve PDA
    const curvePDA = 'DzEGfuuFDTdAyg2jmKd5UDSFEsaPZsfHwxTbaM6F4wSV';
    const curvePubkey = new PublicKey(curvePDA);
    
    
    // 1. Check if the curve PDA account exists
    const curveAccountInfo = await connection.getAccountInfo(curvePubkey);
    
    if (!curveAccountInfo) {
      return;
    }
    
    
    // 2. Get mint info first to get decimals
    let mintDecimals = 6; // Default for TrustFun tokens
    
    try {
      const mintInfo = await getMint(connection, mintPubkey);
      
      mintDecimals = mintInfo.decimals;
      const totalSupply = Number(mintInfo.supply) / Math.pow(10, mintDecimals);
      
    } catch (error) {
    }
    
    // 3. Get the bonding curve ATA
    const curveATA = await getAssociatedTokenAddress(
      mintPubkey,
      curvePubkey,
      true // allowOwnerOffCurve
    );
    
    
    // 4. Check the token balance in the curve ATA
    try {
      const tokenAccountInfo = await getAccount(connection, curveATA);
      
      
      // Convert to human readable format using mint decimals
      const balanceInTokens = Number(tokenAccountInfo.amount) / Math.pow(10, mintDecimals);
      
      // Check if this matches our database expectation
      const expectedBalance = 800_000_000; // 800M tokens for trading
      const difference = expectedBalance - balanceInTokens;
      
      
      if (Math.abs(difference) < 1) {
      } else if (difference > 0) {
      } else {
      }
      
    } catch (error) {
    }
    
    // 5. Try to find all token accounts for this mint using getProgramAccounts
    try {
      const tokenAccounts = await connection.getProgramAccounts(
        new PublicKey('TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA'), // SPL Token Program
        {
          filters: [
            {
              dataSize: 165, // Token account size
            },
            {
              memcmp: {
                offset: 0,
                bytes: mintPubkey.toBase58(),
              },
            },
          ],
        }
      );
      
      
      for (let i = 0; i < tokenAccounts.length; i++) {
        const account = tokenAccounts[i];
        const accountInfo = await getAccount(connection, account.pubkey);
        
        const accountBalance = Number(accountInfo.amount) / Math.pow(10, mintDecimals);
        
        
        // Check if this is the curve account
        if (accountInfo.owner.toString() === curvePDA) {
        }
      }
      
    } catch (error) {
    }
    
  } catch (error) {
    console.error('❌ Error checking curve PDA:', error);
  }
}

// Run the check
checkCurvePDA().catch(console.error);
