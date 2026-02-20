import { create } from 'ipfs-http-client';

// Lazy IPFS client creation - only create when needed
let ipfs = null;

function getIpfsClient() {
  if (!ipfs) {
    const ipfsUrl = process.env.IPFS_API_URL || 'https://ipfs.infura.io:5001/api/v0';
    try {
      ipfs = create({ url: ipfsUrl });
    } catch (error) {
      console.error('❌ Failed to initialize IPFS client:', error);
      return null;
    }
  }
  return ipfs;
}

/**
 * Upload token metadata to IPFS
 * @param {Object} metadata - { name, symbol, uri }
 * @returns {Promise<string>} - IPFS CID (hash)
 */
async function uploadTokenMetadata(metadata) {
  try {
    const ipfsClient = getIpfsClient();
    if (!ipfsClient) {
      throw new Error('IPFS client not available - check IPFS_API_URL configuration');
    }
    
    const data = JSON.stringify(metadata);
    const { cid } = await ipfsClient.add(data);
    return cid.toString();
  } catch (error) {
    console.error('❌ Error uploading metadata to IPFS:', error);
    throw error;
  }
}

/**
 * Upload metadata to IPFS and return CID
 * @param {Object} metadata - Token metadata object
 * @returns {Promise<string>} - IPFS CID
 */
async function uploadMetadata(metadata) {
  return await uploadTokenMetadata(metadata);
}

/**
 * Upload file to IPFS
 * @param {Buffer|string} data - File data
 * @returns {Promise<string>} - IPFS CID
 */
async function uploadFile(data) {
  try {
    const ipfsClient = getIpfsClient();
    if (!ipfsClient) {
      throw new Error('IPFS client not available - check IPFS_API_URL configuration');
    }
    
    const { cid } = await ipfsClient.add(data);
    return cid.toString();
  } catch (error) {
    console.error('❌ Error uploading file to IPFS:', error);
    throw error;
  }
}

/**
 * Get IPFS gateway URL for a CID
 * @param {string} cid - IPFS CID
 * @param {string} gateway - IPFS gateway (default: Cloudflare)
 * @returns {string} - Gateway URL
 */
function getGatewayUrl(cid, gateway = 'https://cloudflare-ipfs.com/ipfs/') {
  return `${gateway}${cid}`;
}

export { 
  uploadTokenMetadata, 
  uploadMetadata, 
  uploadFile, 
  getGatewayUrl 
}; 