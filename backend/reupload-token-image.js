const axios = require('axios');
const FormData = require('form-data');
const fs = require('fs');
const path = require('path');

// Pinata configuration
const PINATA_API_KEY = process.env.PINATA_API_KEY;
const PINATA_SECRET_KEY = process.env.PINATA_SECRET_KEY;
const PINATA_JWT = process.env.PINATA_JWT;

async function uploadImageToPinata(imagePath) {
  try {
    
    // Validate image file exists
    if (!fs.existsSync(imagePath)) {
      throw new Error(`Image file not found: ${imagePath}`);
    }

    // Check file size
    const stats = fs.statSync(imagePath);
    const fileSizeInMB = stats.size / (1024 * 1024);

    if (fileSizeInMB > 10) {
      throw new Error('File size too large (max 10MB)');
    }

    // Validate image format
    const ext = path.extname(imagePath).toLowerCase();
    if (!['.jpg', '.jpeg', '.png', '.gif', '.webp'].includes(ext)) {
      throw new Error('Invalid image format. Supported: JPG, PNG, GIF, WebP');
    }

    // Create form data
    const formData = new FormData();
    formData.append('file', fs.createReadStream(imagePath));

    // Add metadata
    const metadata = {
      name: `Token Image - ${Date.now()}`,
      description: 'Token image uploaded via TrustFun',
      attributes: {
        source: 'trustfun',
        timestamp: new Date().toISOString()
      }
    };
    formData.append('pinataMetadata', JSON.stringify(metadata));


    // Upload to Pinata
    const response = await axios.post('https://api.pinata.cloud/pinning/pinFileToIPFS', formData, {
      headers: {
        'Authorization': `Bearer ${PINATA_JWT}`,
        ...formData.getHeaders()
      },
      maxContentLength: Infinity,
      maxBodyLength: Infinity
    });

    if (response.data && response.data.IpfsHash) {
      const ipfsHash = response.data.IpfsHash;
      const gatewayUrl = `https://gateway.pinata.cloud/ipfs/${ipfsHash}`;
      
      
      // Test the uploaded image
      const testResponse = await axios.get(gatewayUrl, { responseType: 'arraybuffer' });
      
      return {
        success: true,
        ipfsHash,
        gatewayUrl,
        size: testResponse.data.length
      };
    } else {
      throw new Error('Upload failed - no IPFS hash returned');
    }

  } catch (error) {
    console.error('❌ Upload failed:', error.message);
    if (error.response) {
      console.error('📋 Response:', error.response.data);
    }
    return {
      success: false,
      error: error.message
    };
  }
}

async function updateTokenImage(tokenId, ipfsHash) {
  try {
    
    const response = await axios.patch(`${process.env.API_BASE_URL || 'https://trustfun-2euf.onrender.com/api'}/tokens/${tokenId}`, {
      image: ipfsHash
    }, {
      headers: {
        'Content-Type': 'application/json'
      }
    });

    if (response.data && response.data.success) {
      return true;
    } else {
      throw new Error('Failed to update token');
    }

  } catch (error) {
    console.error('❌ Failed to update token:', error.message);
    return false;
  }
}

// Main function
async function main() {
  const args = process.argv.slice(2);
  
  if (args.length < 1) {
    return;
  }

  const imagePath = args[0];
  const tokenId = args[1];

  if (tokenId) {
  }

  // Check environment variables
  if (!PINATA_JWT) {
    console.error('❌ PINATA_JWT environment variable is required');
    process.exit(1);
  }

  // Upload image
  const uploadResult = await uploadImageToPinata(imagePath);
  
  if (uploadResult.success) {
    
    // Update token if ID provided
    if (tokenId) {
      const updateResult = await updateTokenImage(tokenId, uploadResult.ipfsHash);
      if (updateResult) {
      } else {
      }
    } else {
    }
  } else {
    console.error('❌ Upload failed');
    process.exit(1);
  }
}

// Run if called directly
if (require.main === module) {
  main().catch(console.error);
}

module.exports = { uploadImageToPinata, updateTokenImage }; 