class PinataService {
  constructor() {
    this.isInitialized = false;
    this.pinataJwt = process.env.NEXT_PUBLIC_PINATA_JWT || process.env.VITE_PINATA_JWT;
    this.pinataGateway = process.env.NEXT_PUBLIC_PINATA_GATEWAY || process.env.VITE_PINATA_GATEWAY || "gateway.pinata.cloud";
    this.init();
  }

  async init() {
    if (!this.pinataJwt) {

      return;
    }
    this.isInitialized = true;

  }

  async uploadImage(file, name = 'image') {
    if (!this.isInitialized) {
      throw new Error('Pinata service not initialized');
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

      console.log('✅ Image uploaded to IPFS:', result.IpfsHash);

      return {
        success: true,
        ipfsHash: result.IpfsHash,
        gatewayUrl: `https://${this.pinataGateway}/ipfs/${result.IpfsHash}`,
        size: result.PinSize,
        timestamp: result.Timestamp
      };
    } catch (error) {

      throw new Error(`Failed to upload image: ${error.message}`);
    }
  }

  async uploadFromBase64(base64Data, name = 'image') {
    if (!this.isInitialized) {
      throw new Error('Pinata service not initialized');
    }

    try {
      // Convert base64 to blob
      const response = await fetch(base64Data);
      const blob = await response.blob();

      return await this.uploadImage(blob, name);
    } catch (error) {

      throw new Error(`Failed to upload base64 image: ${error.message}`);
    }
  }

  async uploadFromUrl(url, name = 'image') {
    if (!this.isInitialized) {
      throw new Error('Pinata service not initialized');
    }

    try {
      // Fetch image from URL
      const response = await fetch(url);
      const blob = await response.blob();

      return await this.uploadImage(blob, name);
    } catch (error) {

      throw new Error(`Failed to upload URL image: ${error.message}`);
    }
  }

  isAvailable() {
    return this.isInitialized;
  }

  // Fallback method to convert image to base64
  async imageToBase64(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  }
}

const pinataService = new PinataService();
export default pinataService; 