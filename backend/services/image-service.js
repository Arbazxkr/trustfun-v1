import ImageBackup from '../models/ImageBackup.js';
import sharp from 'sharp';
import axios from 'axios';
import { PinataSDK } from 'pinata';

/**
 * Consolidated Image Service
 * Unified service for all image operations:
 * - IPFS backup and retrieval (MongoDB)
 * - Image processing and optimization (Sharp)
 * - IPFS pinning and storage (Pinata)
 */
class ConsolidatedImageService {
  constructor() {
    this.initialized = false;
    this.pinata = null;
    this.pinataJWT = null;
    this.pinataGateway = null;
    this.pinataPrivateGateway = null;
    this.sharpAvailable = false;

    // Statistics
    this.stats = {
      uploads: 0,
      downloads: 0,
      optimizations: 0,
      backups: 0,
      errors: 0,
      lastActivity: null
    };
  }

  /**
   * Initialize all image service components
   */
  async init() {
    if (this.initialized) return;

    try {

      // Test database connection for backup service
      await ImageBackup.findOne().limit(1);

      // Initialize Sharp for image processing
      try {
        await sharp(Buffer.from([0xFF, 0xD8, 0xFF, 0xE0])).metadata();
        this.sharpAvailable = true;
      } catch (error) {
        console.warn('⚠️ Image optimizer (Sharp) not available:', error.message);
        this.sharpAvailable = false;
      }

      // Initialize Pinata for IPFS pinning
      await this._initPinata();

      this.initialized = true;
      this._updateStats();

    } catch (error) {
      console.error('❌ Consolidated Image Service initialization failed:', error.message);
      throw error;
    }
  }

  /**
   * Initialize Pinata service
   */
  async _initPinata() {
    try {
      // Get Pinata credentials from environment
      this.pinataJWT = process.env.PINATA_JWT;
      this.pinataGateway = process.env.PINATA_GATEWAY || "gateway.pinata.cloud";
      this.pinataPrivateGateway = process.env.PINATA_PRIVATE_GATEWAY || "red-abstract-kiwi-996.mypinata.cloud";

      if (!this.pinataJWT) {
        console.warn('⚠️ Pinata JWT token not found in environment variables. IPFS pinning unavailable.');
        return;
      }


      // Initialize Pinata SDK
      this.pinata = new PinataSDK({
        pinataJwt: this.pinataJWT,
        pinataGateway: this.pinataGateway,
      });

      // Test authentication using direct API
      try {
        const FormData = (await import('form-data')).default;

        const formData = new FormData();
        formData.append('file', Buffer.from('test'), {
          filename: 'test.txt',
          contentType: 'text/plain'
        });

        const response = await axios.post('https://uploads.pinata.cloud/v3/files', formData, {
          headers: {
            'Authorization': `Bearer ${this.pinataJWT}`,
            ...formData.getHeaders()
          }
        });

        if (response.status === 200) {
          // Authentication successful
        }
      } catch (authError) {
        console.warn('⚠️ Pinata authentication test failed:', authError.message);
        // Don't throw - Pinata might still work for some operations
      }

    } catch (error) {
      console.warn('⚠️ Pinata initialization failed:', error.message);
      this.pinata = null;
    }
  }

  /**
   * Update service statistics
   */
  _updateStats() {
    this.stats.lastActivity = new Date();
  }

  // ===== IPFS BACKUP METHODS (from imageBackupService.js) =====

  /**
   * Get image by IPFS hash with fallback to MongoDB
   */
  async getImageByIPFSHash(ipfsHash) {
    try {
      await this.init();


      // First, try to get from MongoDB backup
      const backup = await ImageBackup.findByIPFSHash(ipfsHash);

      if (backup) {

        // Update access count
        backup.accessCount += 1;
        backup.lastAccessed = new Date();
        await backup.save();

        this.stats.downloads++;
        this._updateStats();

        return {
          success: true,
          source: 'mongodb_backup',
          dataUrl: backup.base64Data,
          mimeType: backup.mimeType,
          originalName: backup.originalName,
          fileSize: backup.fileSize,
          ipfsUrl: backup.ipfsUrl,
          ipfsHash: backup.ipfsHash
        };
      }

      // If not in backup, try to fetch from IPFS directly

      const gateways = [
        `https://gateway.pinata.cloud/ipfs/${ipfsHash}`,
        `https://ipfs.io/ipfs/${ipfsHash}`,
        `https://cloudflare-ipfs.com/ipfs/${ipfsHash}`,
        `https://${this.pinataPrivateGateway}/ipfs/${ipfsHash}`
      ];

      for (const gatewayUrl of gateways) {
        try {

          const response = await axios.get(gatewayUrl, {
            responseType: 'arraybuffer',
            timeout: 10000,
            headers: {
              'User-Agent': 'TrustFUN-Image-Backup/1.0'
            }
          });

          if (response.status === 200) {

            // Convert to base64 for storage
            const buffer = Buffer.from(response.data);
            const base64Data = buffer.toString('base64');
            const mimeType = response.headers['content-type'] || 'image/jpeg';

            // Save to backup automatically
            await this.saveImageBackup({
              ipfsHash,
              base64Data,
              mimeType,
              ipfsUrl: gatewayUrl,
              source: 'ipfs_gateway'
            });

            this.stats.downloads++;
            this._updateStats();

            return {
              success: true,
              source: 'ipfs_gateway',
              dataUrl: `data:${mimeType};base64,${base64Data}`,
              mimeType,
              fileSize: buffer.length,
              ipfsUrl: gatewayUrl,
              ipfsHash
            };
          }
        } catch (gatewayError) {
          continue;
        }
      }

      return {
        success: false,
        error: 'Image not found in backup or IPFS',
        ipfsHash
      };

    } catch (error) {
      console.error('❌ ImageBackup - Error:', error);
      this.stats.errors++;
      this._updateStats();

      return {
        success: false,
        error: error.message,
        ipfsHash
      };
    }
  }

  /**
   * Get image by token ID
   */
  async getImageByToken(tokenId) {
    try {
      await this.init();


      const backup = await ImageBackup.findOne({ tokenId });

      if (backup) {

        // Update access count
        backup.accessCount += 1;
        backup.lastAccessed = new Date();
        await backup.save();

        this.stats.downloads++;
        this._updateStats();

        return {
          success: true,
          source: 'mongodb_backup',
          dataUrl: backup.base64Data,
          mimeType: backup.mimeType,
          originalName: backup.originalName,
          fileSize: backup.fileSize,
          ipfsUrl: backup.ipfsUrl,
          ipfsHash: backup.ipfsHash,
          tokenId: backup.tokenId
        };
      }

      return {
        success: false,
        error: 'Token image not found in backup',
        tokenId
      };

    } catch (error) {
      console.error('❌ ImageBackup - Token lookup error:', error);
      this.stats.errors++;
      this._updateStats();

      return {
        success: false,
        error: error.message,
        tokenId
      };
    }
  }

  /**
   * Save image backup to MongoDB
   */
  async saveImageBackup(imageData) {
    try {
      await this.init();

      const backup = new ImageBackup({
        ipfsHash: imageData.ipfsHash,
        base64Data: imageData.base64Data,
        mimeType: imageData.mimeType || 'image/jpeg',
        originalName: imageData.originalName || 'image.jpg',
        fileSize: imageData.fileSize || 0,
        ipfsUrl: imageData.ipfsUrl,
        tokenId: imageData.tokenId,
        source: imageData.source || 'upload',
        accessCount: 0,
        uploadedAt: new Date(),
        lastAccessed: new Date()
      });

      await backup.save();

      this.stats.backups++;
      this._updateStats();

      return {
        success: true,
        backupId: backup._id,
        ipfsHash: imageData.ipfsHash
      };

    } catch (error) {
      console.error('❌ ImageBackup - Save error:', error);
      this.stats.errors++;
      this._updateStats();

      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Get recent uploads
   */
  async getRecentUploads(limit = 10) {
    try {
      await this.init();

      const recent = await ImageBackup.find()
        .sort({ uploadedAt: -1 })
        .limit(limit)
        .select('ipfsHash originalName fileSize uploadedAt accessCount tokenId');

      return {
        success: true,
        uploads: recent
      };

    } catch (error) {
      console.error('❌ ImageBackup - Recent uploads error:', error);
      this.stats.errors++;
      this._updateStats();

      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Check IPFS accessibility
   */
  async checkIPFSAccessibility() {
    try {
      await this.init();

      const testHash = 'QmYwAPJzv5CZsnAztxGfJcrrE8fWkH8XCR9KqFxv8HqAk'; // Known test hash
      const gateways = [
        `https://gateway.pinata.cloud/ipfs/${testHash}`,
        `https://ipfs.io/ipfs/${testHash}`,
        `https://${this.pinataPrivateGateway}/ipfs/${testHash}`
      ];

      const results = {};

      for (const gateway of gateways) {
        try {
          const response = await axios.get(gateway, {
            timeout: 5000,
            headers: { 'User-Agent': 'TrustFUN-Connectivity-Test/1.0' }
          });

          results[gateway] = {
            accessible: response.status === 200,
            responseTime: response.headers['x-response-time'] || 'unknown'
          };
        } catch (error) {
          results[gateway] = {
            accessible: false,
            error: error.message
          };
        }
      }

      return {
        success: true,
        accessibility: results
      };

    } catch (error) {
      console.error('❌ IPFS accessibility check error:', error);
      this.stats.errors++;
      this._updateStats();

      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Cleanup old backups
   */
  async cleanupOldBackups(daysOld = 30) {
    try {
      await this.init();

      const cutoffDate = new Date();
      cutoffDate.setDate(cutoffDate.getDate() - daysOld);

      const result = await ImageBackup.deleteMany({
        lastAccessed: { $lt: cutoffDate },
        accessCount: { $lt: 5 } // Only delete rarely accessed images
      });


      return {
        success: true,
        deletedCount: result.deletedCount,
        cutoffDate
      };

    } catch (error) {
      console.error('❌ ImageBackup - Cleanup error:', error);
      this.stats.errors++;
      this._updateStats();

      return {
        success: false,
        error: error.message
      };
    }
  }

  // ===== IMAGE OPTIMIZATION METHODS (from imageOptimizer.js) =====

  /**
   * Convert progressive JPEG to baseline JPEG
   */
  async convertProgressiveToBaseline(imageBuffer) {
    if (!this.sharpAvailable) {
      console.warn('⚠️ Image optimizer not available, returning original buffer');
      return imageBuffer;
    }

    try {

      // Ensure we have a proper buffer
      const buffer = Buffer.isBuffer(imageBuffer) ? imageBuffer : Buffer.from(imageBuffer);

      // Use sharp to convert progressive JPEG to baseline
      const optimizedBuffer = await sharp(buffer)
        .jpeg({
          progressive: false,  // Convert to baseline
          quality: 85,         // Good quality
          mozjpeg: true        // Use mozjpeg for better compression
        })
        .toBuffer();


      this.stats.optimizations++;
      this._updateStats();

      return optimizedBuffer;

    } catch (error) {
      console.error('❌ Progressive to baseline conversion failed:', error);
      this.stats.errors++;
      this._updateStats();

      // Return original buffer if conversion fails
      return imageBuffer;
    }
  }

  /**
   * Optimize image for web delivery
   */
  async optimizeForWeb(imageBuffer, options = {}) {
    if (!this.sharpAvailable) {
      console.warn('⚠️ Image optimizer not available, returning original buffer');
      return imageBuffer;
    }

    try {

      const buffer = Buffer.isBuffer(imageBuffer) ? imageBuffer : Buffer.from(imageBuffer);

      // Default optimization options
      const defaultOptions = {
        width: null,      // Maintain aspect ratio
        height: null,     // Maintain aspect ratio
        quality: 85,      // Good quality/compression balance
        format: 'jpeg',   // Default to JPEG
        progressive: false // Use baseline for better compatibility
      };

      const opts = { ...defaultOptions, ...options };

      let sharpInstance = sharp(buffer);

      // Resize if dimensions specified
      if (opts.width || opts.height) {
        sharpInstance = sharpInstance.resize(opts.width, opts.height, {
          fit: 'inside',
          withoutEnlargement: true
        });
      }

      // Apply format-specific optimizations
      switch (opts.format.toLowerCase()) {
        case 'jpeg':
        case 'jpg':
          sharpInstance = sharpInstance.jpeg({
            quality: opts.quality,
            progressive: opts.progressive,
            mozjpeg: true
          });
          break;

        case 'png':
          sharpInstance = sharpInstance.png({
            quality: opts.quality,
            progressive: opts.progressive
          });
          break;

        case 'webp':
          sharpInstance = sharpInstance.webp({
            quality: opts.quality
          });
          break;

        default:
          // Default to JPEG
          sharpInstance = sharpInstance.jpeg({
            quality: opts.quality,
            progressive: opts.progressive,
            mozjpeg: true
          });
      }

      const optimizedBuffer = await sharpInstance.toBuffer();


      this.stats.optimizations++;
      this._updateStats();

      return optimizedBuffer;

    } catch (error) {
      console.error('❌ Image optimization failed:', error);
      this.stats.errors++;
      this._updateStats();

      // Return original buffer if optimization fails
      return imageBuffer;
    }
  }

  /**
   * Get image metadata
   */
  async getMetadata(imageBuffer) {
    if (!this.sharpAvailable) {
      console.warn('⚠️ Image optimizer not available for metadata extraction');
      return {
        width: 0,
        height: 0,
        format: 'unknown',
        size: imageBuffer.length
      };
    }

    try {
      const buffer = Buffer.isBuffer(imageBuffer) ? imageBuffer : Buffer.from(imageBuffer);
      const metadata = await sharp(buffer).metadata();

      return {
        width: metadata.width || 0,
        height: metadata.height || 0,
        format: metadata.format || 'unknown',
        size: buffer.length,
        hasAlpha: metadata.hasAlpha || false,
        orientation: metadata.orientation || 1,
        space: metadata.space || 'unknown'
      };

    } catch (error) {
      console.error('❌ Image metadata extraction failed:', error);
      this.stats.errors++;
      this._updateStats();

      return {
        width: 0,
        height: 0,
        format: 'unknown',
        size: imageBuffer.length,
        error: error.message
      };
    }
  }

  // ===== IPFS PINNING METHODS (from pinataService.js) =====

  /**
   * Upload file to IPFS via Pinata
   */
  async uploadFile(file, name = 'file', options = {}) {
    try {
      await this.init();

      if (!this.pinata) {
        throw new Error('Pinata service not initialized');
      }

      // Handle Buffer input by using direct HTTP upload (bypass SDK issues)
      if (Buffer.isBuffer(file)) {
        console.log('🔄 Uploading Buffer directly to Pinata via HTTP...');

        // Use direct HTTP upload to Pinata API (more reliable than SDK for Node.js Buffers)
        const FormData = (await import('form-data')).default;
        const axios = (await import('axios')).default;

        const formData = new FormData();
        formData.append('file', file, {
          filename: name,
          contentType: 'application/octet-stream'
        });

        // Add metadata
        if (options.metadata) {
          formData.append('pinataMetadata', JSON.stringify({
            name: name,
            keyvalues: options.metadata
          }));
        }

        // Add pinata options
        formData.append('pinataOptions', JSON.stringify({
          cidVersion: 1,
          wrapWithDirectory: false,
          ...options.pinataOptions
        }));

        try {
          const response = await axios.post('https://api.pinata.cloud/pinning/pinFileToIPFS', formData, {
            headers: {
              'Authorization': `Bearer ${this.pinataJWT}`,
              ...formData.getHeaders()
            },
            maxContentLength: Infinity,
            maxBodyLength: Infinity,
            timeout: 30000
          });

          if (response.data && response.data.IpfsHash) {
            console.log('✅ Direct Pinata upload successful:', response.data.IpfsHash);

            this.stats.uploads++;
            this._updateStats();

            return {
              success: true,
              ipfsHash: response.data.IpfsHash,
              ipfsUrl: `https://gateway.pinata.cloud/ipfs/${response.data.IpfsHash}`,
              pinataUrl: `https://gateway.pinata.cloud/ipfs/${response.data.IpfsHash}`,
              size: file.length
            };
          } else {
            throw new Error('Invalid response from Pinata API');
          }
        } catch (httpError) {
          console.error('❌ Direct Pinata upload failed:', httpError.message);
          throw new Error(`Direct upload failed: ${httpError.message}`);
        }
      }

      const uploadOptions = {
        pinataMetadata: {
          name: name,
          keyvalues: options.metadata || {}
        },
        pinataOptions: {
          cidVersion: 1,
          wrapWithDirectory: false,
          ...options.pinataOptions
        }
      };

      console.log('📤 Starting Pinata upload with Blob size:', fileToUpload.size);
      const result = await this.pinata.upload.public.file(fileToUpload, uploadOptions);
      console.log('✅ Pinata upload successful:', result.IpfsHash);


      this.stats.uploads++;
      this._updateStats();

      return {
        success: true,
        ipfsHash: result.IpfsHash,
        ipfsUrl: `https://gateway.pinata.cloud/ipfs/${result.IpfsHash}`,
        pinSize: result.PinSize,
        timestamp: result.Timestamp
      };

    } catch (error) {
      console.error('❌ IPFS file upload failed:', error);
      this.stats.errors++;
      this._updateStats();

      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Unpin file from IPFS
   */
  async unpin(cid) {
    try {
      await this.init();

      if (!this.pinata) {
        throw new Error('Pinata service not initialized');
      }


      await this.pinata.unpin([cid]);


      return {
        success: true,
        cid
      };

    } catch (error) {
      console.error('❌ IPFS unpin failed:', error);
      this.stats.errors++;
      this._updateStats();

      return {
        success: false,
        error: error.message,
        cid
      };
    }
  }

  /**
   * Upload base64 image to IPFS
   */
  async uploadBase64Image(base64Data, name = 'image', options = {}) {
    try {
      await this.init();

      if (!this.pinata) {
        throw new Error('Pinata service not initialized');
      }


      // Convert base64 to buffer
      const buffer = Buffer.from(base64Data, 'base64');

      const uploadOptions = {
        pinataMetadata: {
          name: name,
          keyvalues: {
            type: 'image',
            ...options.metadata
          }
        },
        pinataOptions: {
          cidVersion: 1,
          wrapWithDirectory: false,
          ...options.pinataOptions
        }
      };

      const result = await this.pinata.upload.public.file(buffer, uploadOptions);


      this.stats.uploads++;
      this._updateStats();

      return {
        success: true,
        ipfsHash: result.IpfsHash,
        ipfsUrl: `https://gateway.pinata.cloud/ipfs/${result.IpfsHash}`,
        pinSize: result.PinSize,
        timestamp: result.Timestamp
      };

    } catch (error) {
      console.error('❌ Base64 image upload failed:', error);
      this.stats.errors++;
      this._updateStats();

      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Upload file from path to IPFS
   */
  async uploadFileFromPath(filePath, fileName = 'image', options = {}) {
    try {
      await this.init();

      if (!this.pinata) {
        throw new Error('Pinata service not initialized');
      }

      const fs = await import('fs');
      const path = await import('path');


      const fileBuffer = fs.readFileSync(filePath);
      const actualFileName = options.customName || fileName || path.basename(filePath);

      console.log('🔄 Uploading file from path directly to Pinata via HTTP...');

      // Use direct HTTP upload for file buffers
      const FormData = (await import('form-data')).default;
      const axios = (await import('axios')).default;

      const formData = new FormData();
      formData.append('file', fileBuffer, {
        filename: actualFileName,
        contentType: 'application/octet-stream'
      });

      // Add metadata
      if (options.metadata) {
        formData.append('pinataMetadata', JSON.stringify({
          name: actualFileName,
          keyvalues: options.metadata
        }));
      }

      // Add pinata options
      formData.append('pinataOptions', JSON.stringify({
        cidVersion: 1,
        wrapWithDirectory: false,
        ...options.pinataOptions
      }));

      try {
        const response = await axios.post('https://api.pinata.cloud/pinning/pinFileToIPFS', formData, {
          headers: {
            'Authorization': `Bearer ${this.pinataJWT}`,
            ...formData.getHeaders()
          },
          maxContentLength: Infinity,
          maxBodyLength: Infinity,
          timeout: 30000
        });

        if (response.data && response.data.IpfsHash) {
          console.log('✅ Direct Pinata upload from path successful:', response.data.IpfsHash);

          this.stats.uploads++;
          this._updateStats();

          return {
            success: true,
            ipfsHash: response.data.IpfsHash,
            ipfsUrl: `https://gateway.pinata.cloud/ipfs/${response.data.IpfsHash}`,
            pinataUrl: `https://gateway.pinata.cloud/ipfs/${response.data.IpfsHash}`,
            size: fileBuffer.length
          };
        } else {
          throw new Error('Invalid response from Pinata API');
        }
      } catch (httpError) {
        console.error('❌ Direct Pinata upload from path failed:', httpError.message);
        throw new Error(`Direct upload failed: ${httpError.message}`);
      }

    } catch (error) {
      console.error('❌ File upload from path failed:', error);
      this.stats.errors++;
      this._updateStats();

      return {
        success: false,
        error: error.message,
        filePath
      };
    }
  }

  /**
   * Upload token metadata to IPFS
   */
  async uploadTokenMetadata(metadata, tokenName = 'token') {
    try {
      await this.init();

      if (!this.pinata) {
        throw new Error('Pinata service not initialized');
      }

      // Convert metadata object to JSON buffer
      const metadataBuffer = Buffer.from(JSON.stringify(metadata, null, 2));

      console.log('🔄 Uploading token metadata directly to Pinata via HTTP...');

      // Use direct HTTP upload for metadata
      const FormData = (await import('form-data')).default;
      const axios = (await import('axios')).default;

      const formData = new FormData();
      formData.append('file', metadataBuffer, {
        filename: `${tokenName}-metadata.json`,
        contentType: 'application/json'
      });

      // Add metadata
      formData.append('pinataMetadata', JSON.stringify({
        name: `${tokenName}-metadata.json`,
        keyvalues: {
          type: 'metadata',
          token: tokenName
        }
      }));

      // Add pinata options
      formData.append('pinataOptions', JSON.stringify({
        cidVersion: 1,
        wrapWithDirectory: false
      }));

      try {
        const response = await axios.post('https://api.pinata.cloud/pinning/pinFileToIPFS', formData, {
          headers: {
            'Authorization': `Bearer ${this.pinataJWT}`,
            ...formData.getHeaders()
          },
          maxContentLength: Infinity,
          maxBodyLength: Infinity,
          timeout: 30000
        });

        if (response.data && response.data.IpfsHash) {
          console.log('✅ Token metadata upload successful:', response.data.IpfsHash);

          this.stats.uploads++;
          this._updateStats();

          return {
            success: true,
            ipfsHash: response.data.IpfsHash,
            ipfsUrl: `https://gateway.pinata.cloud/ipfs/${response.data.IpfsHash}`,
            metadataUri: `ipfs://${response.data.IpfsHash}`,
            pinSize: response.data.PinSize,
            timestamp: response.data.Timestamp
          };
        } else {
          throw new Error('Invalid response from Pinata API');
        }
      } catch (httpError) {
        console.error('❌ Direct token metadata upload failed:', httpError.message);
        throw new Error(`Direct upload failed: ${httpError.message}`);
      }

    } catch (error) {
      console.error('❌ Token metadata upload failed:', error);
      this.stats.errors++;
      this._updateStats();

      return {
        success: false,
        error: error.message,
        tokenName
      };
    }
  }

  /**
   * Test metadata URI accessibility
   */
  async testMetadataUri(metadataUri) {
    try {
      await this.init();


      let ipfsHash = metadataUri;

      // Extract IPFS hash if it's a full URI
      if (metadataUri.startsWith('ipfs://')) {
        ipfsHash = metadataUri.replace('ipfs://', '');
      } else if (metadataUri.includes('ipfs/')) {
        const match = metadataUri.match(/ipfs\/([a-zA-Z0-9]+)/);
        if (match) {
          ipfsHash = match[1];
        }
      }

      // Test multiple gateways
      const gateways = [
        `https://gateway.pinata.cloud/ipfs/${ipfsHash}`,
        `https://ipfs.io/ipfs/${ipfsHash}`,
        `https://${this.pinataPrivateGateway}/ipfs/${ipfsHash}`
      ];

      const results = {};

      for (const gateway of gateways) {
        try {
          const response = await axios.get(gateway, {
            timeout: 5000,
            headers: { 'User-Agent': 'TrustFUN-Metadata-Test/1.0' }
          });

          results[gateway] = {
            accessible: response.status === 200,
            contentType: response.headers['content-type'],
            size: response.data ? response.data.length : 0
          };
        } catch (error) {
          results[gateway] = {
            accessible: false,
            error: error.message
          };
        }
      }

      const anyAccessible = Object.values(results).some(r => r.accessible);

      return {
        success: true,
        metadataUri,
        ipfsHash,
        accessible: anyAccessible,
        gatewayResults: results
      };

    } catch (error) {
      console.error('❌ Metadata URI test failed:', error);
      this.stats.errors++;
      this._updateStats();

      return {
        success: false,
        error: error.message,
        metadataUri
      };
    }
  }

  // ===== SERVICE STATISTICS =====

  /**
   * Get service statistics
   */
  getStats() {
    return {
      ...this.stats,
      initialized: this.initialized,
      sharpAvailable: this.sharpAvailable,
      pinataAvailable: !!this.pinata,
      services: {
        backup: true,      // MongoDB backup always available
        optimization: this.sharpAvailable,
        pinning: !!this.pinata
      }
    };
  }

  /**
   * Reset statistics
   */
  resetStats() {
    this.stats = {
      uploads: 0,
      downloads: 0,
      optimizations: 0,
      backups: 0,
      errors: 0,
      lastActivity: null
    };
    this._updateStats();
  }

  /**
   * Check if image is progressive JPEG (from imageOptimizer.js)
   * @param {Buffer} imageBuffer - Input image buffer
   * @returns {boolean} - True if progressive JPEG
   */
  isProgressiveJPEG(imageBuffer) {
    try {
      // Check for progressive JPEG markers
      const buffer = Buffer.from(imageBuffer);

      // Look for progressive JPEG markers (SOS markers with progressive data)
      for (let i = 0; i < buffer.length - 2; i++) {
        if (buffer[i] === 0xFF && buffer[i + 1] === 0xC2) {
          return true; // Found progressive marker
        }
      }

      return false;
    } catch (error) {
      console.error('❌ Error checking JPEG type:', error.message);
      return false;
    }
  }

  /**
   * Validate a metadata URI format (from pinataService.js)
   * @param {string} metadataUri - The metadata URI to validate
   * @returns {boolean} - Whether the URI is valid
   */
  validateMetadataUri(metadataUri) {
    if (!metadataUri || typeof metadataUri !== 'string') {
      return false;
    }

    // Check if it's a valid IPFS URI
    if (metadataUri.startsWith('ipfs://')) {
      const hash = metadataUri.replace('ipfs://', '');
      // Basic IPFS hash validation (should be 46 characters for CIDv0 or start with 'bafy' for CIDv1)
      return hash.length >= 44 && (hash.length === 46 || hash.startsWith('bafy'));
    }

    return false;
  }

  /**
   * Check if Pinata service is available (from pinataService.js)
   * @returns {boolean} - Whether the service is available
   */
  isAvailable() {
    return this.isInitialized && this.pinata !== null;
  }
}

// Create singleton instance
const imageService = new ConsolidatedImageService();

export default imageService;
