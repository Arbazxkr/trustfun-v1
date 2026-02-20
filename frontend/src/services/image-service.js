/**
 * Consolidated Image Service (Frontend)
 *
 * Provides unified interface for all image operations.
 * This is a frontend wrapper around the consolidated backend image service.
 */

class ImageService {
  constructor() {
    this.isInitialized = false;
    this.pinataJwt = process.env.NEXT_PUBLIC_PINATA_JWT || process.env.VITE_PINATA_JWT;
    this.pinataGateway = process.env.NEXT_PUBLIC_PINATA_GATEWAY || process.env.VITE_PINATA_GATEWAY || "gateway.pinata.cloud";

    // Multiple IPFS gateways for fallback (ordered by reliability)
    this.ipfsGateways = [
      'ipfs.io',
      'cloudflare-ipfs.com',
      'dweb.link',
      'gateway.pinata.cloud'
    ];

    this.init();
  }

  async init() {
    if (!this.pinataJwt) {
      console.warn('⚠️ Pinata JWT not found in environment variables');
      return;
    }
    this.isInitialized = true;
  }

  /**
   * Get best IPFS gateway URL for a hash
   */
  getIpfsUrl(ipfsHash, preferredGateway = 0) {
    const gateway = this.ipfsGateways[preferredGateway] || this.ipfsGateways[0];
    return `https://${gateway}/ipfs/${ipfsHash}`;
  }

  /**
   * Upload image to IPFS (maintains compatibility with old pinataService interface)
   */
  async uploadImage(file, name = 'image') {
    if (!this.isInitialized) {
      throw new Error('Image service not initialized');
    }

    try {
      const formData = new FormData();
      formData.append('file', file);

      const metadata = JSON.stringify({
        name: name,
        keyvalues: {
          platform: 'Trustfun',
          timestamp: new Date().toISOString()
        }
      });
      formData.append('pinataMetadata', metadata);

      const response = await fetch('https://api.pinata.cloud/pinning/pinFileToIPFS', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${this.pinataJwt}`
        },
        body: formData
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const result = await response.json();

      // Return URL using the most reliable gateway (ipfs.io)
      return {
        success: true,
        ipfsHash: result.IpfsHash,
        gatewayUrl: this.getIpfsUrl(result.IpfsHash, 0), // Use ipfs.io as primary
        alternateUrls: this.ipfsGateways.map(gw => `https://${gw}/ipfs/${result.IpfsHash}`),
        size: result.PinSize,
        timestamp: result.Timestamp
      };
    } catch (error) {
      console.error('❌ Failed to upload image:', error);
      throw new Error(`Failed to upload image: ${error.message}`);
    }
  }

  /**
   * Upload base64 image to IPFS
   */
  async uploadFromBase64(base64Data, name = 'image') {
    if (!this.isInitialized) {
      throw new Error('Image service not initialized');
    }

    try {
      // Convert base64 to blob
      const response = await fetch(base64Data);
      const blob = await response.blob();

      return await this.uploadImage(blob, name);
    } catch (error) {
      console.error('❌ Failed to upload base64 image:', error);
      throw new Error(`Failed to upload base64 image: ${error.message}`);
    }
  }

  /**
   * Upload image from URL to IPFS
   */
  async uploadFromUrl(url, name = 'image') {
    if (!this.isInitialized) {
      throw new Error('Image service not initialized');
    }

    try {
      // Fetch image from URL
      const response = await fetch(url);
      const blob = await response.blob();

      return await this.uploadImage(blob, name);
    } catch (error) {
      console.error('❌ Failed to upload URL image:', error);
      throw new Error(`Failed to upload URL image: ${error.message}`);
    }
  }
}

// Create singleton instance
const imageService = new ImageService();

export default imageService;
