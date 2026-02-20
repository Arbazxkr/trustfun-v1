// IPFS Service for fetching metadata from decentralized storage using Pinata SDK
import { PinataSDK } from 'pinata';

class IPFSService {
  constructor() {
    // Initialize Pinata SDK with environment variables
    this.pinata = new PinataSDK({
      pinataJwt: process.env.NEXT_PUBLIC_PINATA_JWT || process.env.VITE_PINATA_JWT,
      pinataGateway: process.env.NEXT_PUBLIC_PINATA_GATEWAY || process.env.VITE_PINATA_GATEWAY || 'gateway.pinata.cloud',
    });

    this.isInitialized = !!(process.env.NEXT_PUBLIC_PINATA_JWT || process.env.VITE_PINATA_JWT);

    if (!this.isInitialized) {
      console.warn('⚠️ Pinata JWT not found in environment variables. IPFS features will be limited.');
    }
  }

  /**
   * Fetch metadata from IPFS URI using Pinata SDK
   * @param {string} metadataUri - IPFS URI (ipfs://hash or gateway URL)
   * @returns {Promise<Object>} - Token metadata
   */
  async fetchMetadata(metadataUri) {
    try {
      let hash = metadataUri;

      // Convert ipfs:// URI to hash
      if (metadataUri.startsWith('ipfs://')) {
        hash = metadataUri.replace('ipfs://', '');
      } else if (metadataUri.includes('/ipfs/')) {
        // Extract hash from gateway URL
        const match = metadataUri.match(/\/ipfs\/([a-zA-Z0-9]+)/);
        if (match) {
          hash = match[1];
        }
      }

      console.log('🔍 IPFS: Fetching metadata for hash:', hash);

      // Simple direct fetch from Pinata gateway
      const gatewayUrl = `https://gateway.pinata.cloud/ipfs/${hash}`;
      console.log('🔍 IPFS: Fetching from:', gatewayUrl);

      const response = await fetch(gatewayUrl, {
        method: 'GET',
        headers: {
          'Accept': 'application/json',
          'User-Agent': 'Trustfun-IPFS-Client/1.0'
        }
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      const data = await response.json();
      console.log('✅ IPFS: Metadata fetched successfully:', data);

      return {
        success: true,
        data: data,
        source: 'ipfs-pinata'
      };

    } catch (error) {


      // Fallback to backend proxy
      return await this.fetchMetadataFallback(metadataUri);
    }
  }

  /**
   * Fallback method for fetching metadata directly from gateways
   * @param {string} metadataUri - IPFS URI
   * @returns {Promise<Object>} - Token metadata
   */
  async fetchMetadataFallback(metadataUri) {
    try {
      let hash = metadataUri;

      // Convert ipfs:// URI to hash
      if (metadataUri.startsWith('ipfs://')) {
        hash = metadataUri.replace('ipfs://', '');
      } else if (metadataUri.includes('/ipfs/')) {
        // Extract hash from gateway URL
        const match = metadataUri.match(/\/ipfs\/([a-zA-Z0-9]+)/);
        if (match) {
          hash = match[1];
        }
      }

      if (process.env.NODE_ENV === "development") {
        console.log('🔄 Trying backend proxy for metadata:', hash);
      }

      // Use our backend proxy to avoid CORS issues
      const backendUrl = process.env.NEXT_PUBLIC_BACKEND_URL || 'https://api.Trustfun.xyz';
      const response = await fetch(`${backendUrl}/api/ipfs/metadata/${hash}`, {
        method: 'GET',
        headers: {
          'Accept': 'application/json'
        }
      });

      if (response.ok) {
        const result = await response.json();
        if (process.env.NODE_ENV === "development") {
          console.log('✅ Metadata fetched via backend proxy:', result);
        }
        return {
          success: true,
          data: result.data,
          source: 'backend-proxy'
        };
      } else {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

    } catch (error) {
      if (process.env.NODE_ENV === "development") {
        console.error('❌ Backend proxy metadata fetch failed:', error);
      }
      return {
        success: false,
        error: error.message,
        source: 'failed'
      };
    }
  }

  /**
   * Fetch image from IPFS using Pinata SDK
   * @param {string} imageUri - IPFS image URI
   * @returns {Promise<string>} - Image URL
   */
  async fetchImage(imageUri) {
    try {
      let hash = imageUri;

      // Convert ipfs:// URI to hash
      if (imageUri.startsWith('ipfs://')) {
        hash = imageUri.replace('ipfs://', '');
      } else if (imageUri.includes('/ipfs/')) {
        // Extract hash from gateway URL
        const match = imageUri.match(/\/ipfs\/([a-zA-Z0-9]+)/);
        if (match) {
          hash = match[1];
        }
      }

      if (process.env.NODE_ENV === "development") {
        console.log('🖼️ Processing IPFS image via backend proxy:', hash);
      }

      // Use our backend proxy to avoid CORS issues
      const backendUrl = process.env.NEXT_PUBLIC_BACKEND_URL || 'https://api.Trustfun.xyz';
      const url = `${backendUrl}/api/ipfs/image/${hash}`;
      if (process.env.NODE_ENV === "development") {
        console.log('✅ Image URL via backend proxy:', url);
      }
      return url;

    } catch (error) {
      if (process.env.NODE_ENV === "development") {
        console.error('❌ Failed to process IPFS image:', error);
      }
      return null;
    }
  }

  /**
   * Validate IPFS metadata format
   * @param {Object} metadata - Metadata object
   * @returns {boolean} - Is valid
   */
  validateMetadata(metadata) {
    if (!metadata || typeof metadata !== 'object') {
      return false;
    }

    // Check for required fields
    const requiredFields = ['name', 'symbol'];
    for (const field of requiredFields) {
      if (!metadata[field] || typeof metadata[field] !== 'string') {
        return false;
      }
    }

    return true;
  }

  /**
   * Test if the service is properly initialized
   * @returns {boolean} - Is initialized
   */
  isAvailable() {
    return this.isInitialized;
  }
}

// Export singleton instance
const ipfsService = new IPFSService();
export default ipfsService; 