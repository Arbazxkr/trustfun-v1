import mongoose from 'mongoose';
import '../config/db.js';

/**
 * Database Index Optimization for High-Frequency Token Creation
 * 
 * This script creates optimized indexes for handling lakhs of users
 * creating tokens every second without performance degradation.
 */

async function optimizeTokenIndexes() {
  try {
    
    const db = mongoose.connection;
    
    // Get the tokens collection
    const tokensCollection = db.collection('tokens');
    
    // Drop existing indexes to recreate optimized ones
    await tokensCollection.dropIndexes();
    
    // Create optimized indexes for high-frequency scenarios
    
    // 1. Primary index for recent tokens (most common query)
    await tokensCollection.createIndex(
      { createdAt: -1 },
      { 
        name: 'createdAt_desc',
        background: true,
        expireAfterSeconds: null // No TTL for tokens
      }
    );
    
    // 2. Compound index for trending tokens
    await tokensCollection.createIndex(
      { volumeTotal: -1, createdAt: -1 },
      { 
        name: 'trending_compound',
        background: true
      }
    );
    
    // 3. Market cap index
    await tokensCollection.createIndex(
      { marketCap: -1 },
      { 
        name: 'marketCap_desc',
        background: true
      }
    );
    
    // 4. Search index for name/symbol/address
    await tokensCollection.createIndex(
      { 
        name: 'text', 
        symbol: 'text',
        contractAddress: 'text',
        placeholderTokenAddress: 'text'
      },
      { 
        name: 'search_text',
        background: true,
        weights: {
          name: 10,
          symbol: 8,
          contractAddress: 5,
          placeholderTokenAddress: 5
        }
      }
    );
    
    // 5. Status index for filtering
    await tokensCollection.createIndex(
      { status: 1, createdAt: -1 },
      { 
        name: 'status_createdAt',
        background: true
      }
    );
    
    // 6. Owner index for user-specific queries
    await tokensCollection.createIndex(
      { owner: 1, createdAt: -1 },
      { 
        name: 'owner_createdAt',
        background: true
      }
    );
    
    // 7. Contract address index for unique lookups
    await tokensCollection.createIndex(
      { contractAddress: 1 },
      { 
        name: 'contractAddress_unique',
        background: true,
        unique: true,
        sparse: true // Allow null values
      }
    );
    
    // 8. Placeholder address index
    await tokensCollection.createIndex(
      { placeholderTokenAddress: 1 },
      { 
        name: 'placeholderAddress_unique',
        background: true,
        unique: true,
        sparse: true
      }
    );
    
    // Get index statistics
    const indexes = await tokensCollection.indexes();
    
    // Display index details
    indexes.forEach((index, i) => {
    });
    
    
  } catch (error) {
    console.error('❌ Error optimizing indexes:', error);
    throw error;
  }
}

// Run the optimization
if (import.meta.url === `file://${process.argv[1]}`) {
  optimizeTokenIndexes()
    .then(() => {
      process.exit(0);
    })
    .catch((error) => {
      console.error('❌ Index optimization failed:', error);
      process.exit(1);
    });
}

export default optimizeTokenIndexes; 