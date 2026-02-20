/**
 * MIME Type Handler for Trustfun
 * Handles file validation, uploads, and MIME type processing
 * Based on Pump.fun's approach to avoid MIME type errors
 */

// === MIME TYPE CONSTANTS ===
export const MIME_TYPES = {
  // Image types
  IMAGES: {
    'image/jpeg': ['.jpg', '.jpeg'],
    'image/png': ['.png'],
    'image/gif': ['.gif'],
    'image/webp': ['.webp'],
    'image/svg+xml': ['.svg'],
    'image/bmp': ['.bmp'],
    'image/tiff': ['.tiff', '.tif']
  },

  // Video types (for future use)
  VIDEOS: {
    'video/mp4': ['.mp4'],
    'video/webm': ['.webm'],
    'video/ogg': ['.ogv']
  },

  // Document types (for metadata)
  DOCUMENTS: {
    'application/json': ['.json'],
    'text/plain': ['.txt'],
    'application/pdf': ['.pdf']
  }
};

// === FILE VALIDATION ===
export const FILE_LIMITS = {
  IMAGE: {
    MAX_SIZE: 5 * 1024 * 1024, // 5MB
    ALLOWED_TYPES: Object.keys(MIME_TYPES.IMAGES),
    ALLOWED_EXTENSIONS: Object.values(MIME_TYPES.IMAGES).flat()
  },
  METADATA: {
    MAX_SIZE: 1 * 1024 * 1024, // 1MB
    ALLOWED_TYPES: Object.keys(MIME_TYPES.DOCUMENTS),
    ALLOWED_EXTENSIONS: Object.values(MIME_TYPES.DOCUMENTS).flat()
  }
};

// === VALIDATION FUNCTIONS ===
export class MimeTypeValidator {
  /**
   * Validate file type and size
   */
  static validateFile(file, type = 'IMAGE') {
    const limits = FILE_LIMITS[type];
    const errors = [];

    // Check file size
    if (file.size > limits.MAX_SIZE) {
      errors.push(`File size exceeds ${limits.MAX_SIZE / (1024 * 1024)}MB limit`);
    }

    // Check MIME type
    if (!limits.ALLOWED_TYPES.includes(file.type)) {
      errors.push(`File type ${file.type} is not allowed`);
    }

    // Check file extension
    const extension = this.getFileExtension(file.name);
    if (!limits.ALLOWED_EXTENSIONS.includes(extension.toLowerCase())) {
      errors.push(`File extension ${extension} is not allowed`);
    }

    return {
      isValid: errors.length === 0,
      errors,
      fileType: file.type,
      extension,
      size: file.size
    };
  }

  /**
   * Get file extension from filename
   */
  static getFileExtension(filename) {
    if (!filename) return '';
    const parts = filename.split('.');
    return parts.length > 1 ? `.${parts[parts.length - 1]}` : '';
  }

  /**
   * Get MIME type from file extension
   */
  static getMimeTypeFromExtension(extension) {
    const ext = extension.toLowerCase();

    for (const [mimeType, extensions] of Object.entries(MIME_TYPES.IMAGES)) {
      if (extensions.includes(ext)) {
        return mimeType;
      }
    }

    return 'application/octet-stream'; // Default fallback
  }

  /**
   * Validate image file specifically
   */
  static validateImageFile(file) {
    return this.validateFile(file, 'IMAGE');
  }

  /**
   * Check if file is an image
   */
  static isImageFile(file) {
    return file.type.startsWith('image/');
  }

  /**
   * Get image dimensions from file
   */
  static getImageDimensions(file) {
    return new Promise((resolve, reject) => {
      if (!this.isImageFile(file)) {
        reject(new Error('File is not an image'));
        return;
      }

      const img = new Image();
      const url = URL.createObjectURL(file);

      img.onload = () => {
        URL.revokeObjectURL(url);
        resolve({
          width: img.naturalWidth,
          height: img.naturalHeight,
          aspectRatio: img.naturalWidth / img.naturalHeight
        });
      };

      img.onerror = () => {
        URL.revokeObjectURL(url);
        reject(new Error('Failed to load image'));
      };

      img.src = url;
    });
  }
}

// === FILE UPLOAD HANDLER ===
export class FileUploadHandler {
  /**
   * Create FormData for file upload
   */
  static createFormData(files, additionalData = {}) {
    const formData = new FormData();

    // Add files
    if (Array.isArray(files)) {
      files.forEach((file, index) => {
        formData.append(`file_${index}`, file);
      });
    } else {
      formData.append('file', files);
    }

    // Add additional data
    Object.entries(additionalData).forEach(([key, value]) => {
      if (typeof value === 'object') {
        formData.append(key, JSON.stringify(value));
      } else {
        formData.append(key, value);
      }
    });

    return formData;
  }

  /**
   * Upload file with proper MIME type handling
   */
  static async uploadFile(file, endpoint, options = {}) {
    // Validate file first
    const validation = MimeTypeValidator.validateImageFile(file);
    if (!validation.isValid) {
      throw new Error(`File validation failed: ${validation.errors.join(', ')}`);
    }

    // Create FormData
    const formData = this.createFormData(file, options.additionalData);

    // Upload with proper headers
    const response = await fetch(endpoint, {
      method: 'POST',
      body: formData,
      headers: {
        // Don't set Content-Type - let browser set it with boundary
        ...options.headers
      },
      ...options
    });

    if (!response.ok) {
      throw new Error(`Upload failed: ${response.status} ${response.statusText}`);
    }

    return await response.json();
  }

  /**
   * Upload multiple files
   */
  static async uploadMultipleFiles(files, endpoint, options = {}) {
    // Validate all files
    const validations = files.map(file => MimeTypeValidator.validateImageFile(file));
    const invalidFiles = validations.filter(v => !v.isValid);

    if (invalidFiles.length > 0) {
      throw new Error(`Some files are invalid: ${invalidFiles.map(v => v.errors.join(', ')).join('; ')}`);
    }

    const formData = this.createFormData(files, options.additionalData);

    const response = await fetch(endpoint, {
      method: 'POST',
      body: formData,
      headers: {
        ...options.headers
      },
      ...options
    });

    if (!response.ok) {
      throw new Error(`Upload failed: ${response.status} ${response.statusText}`);
    }

    return await response.json();
  }
}

// === IMAGE PROCESSING ===
export class ImageProcessor {
  /**
   * Resize image to specified dimensions
   */
  static resizeImage(file, maxWidth, maxHeight, quality = 0.8) {
    return new Promise((resolve, reject) => {
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      const img = new Image();

      img.onload = () => {
        // Calculate new dimensions
        let { width, height } = img;

        if (width > maxWidth) {
          height = (height * maxWidth) / width;
          width = maxWidth;
        }

        if (height > maxHeight) {
          width = (width * maxHeight) / height;
          height = maxHeight;
        }

        // Set canvas dimensions
        canvas.width = width;
        canvas.height = height;

        // Draw resized image
        ctx.drawImage(img, 0, 0, width, height);

        // Convert to blob
        canvas.toBlob(
          (blob) => {
            if (blob) {
              // Create new file with proper MIME type
              const resizedFile = new File([blob], file.name, {
                type: file.type,
                lastModified: Date.now()
              });
              resolve(resizedFile);
            } else {
              reject(new Error('Failed to resize image'));
            }
          },
          file.type,
          quality
        );
      };

      img.onerror = () => reject(new Error('Failed to load image'));
      img.src = URL.createObjectURL(file);
    });
  }

  /**
   * Convert image to different format
   */
  static convertImageFormat(file, targetFormat = 'image/jpeg', quality = 0.8) {
    return new Promise((resolve, reject) => {
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      const img = new Image();

      img.onload = () => {
        canvas.width = img.naturalWidth;
        canvas.height = img.naturalHeight;
        ctx.drawImage(img, 0, 0);

        canvas.toBlob(
          (blob) => {
            if (blob) {
              const extension = MIME_TYPES.IMAGES[targetFormat]?.[0] || '.jpg';
              const newName = file.name.replace(/\.[^/.]+$/, extension);

              const convertedFile = new File([blob], newName, {
                type: targetFormat,
                lastModified: Date.now()
              });
              resolve(convertedFile);
            } else {
              reject(new Error('Failed to convert image'));
            }
          },
          targetFormat,
          quality
        );
      };

      img.onerror = () => reject(new Error('Failed to load image'));
      img.src = URL.createObjectURL(file);
    });
  }
}

// === ERROR HANDLING ===
export class MimeTypeError extends Error {
  constructor(message, code, details = {}) {
    super(message);
    this.name = 'MimeTypeError';
    this.code = code;
    this.details = details;
  }
}

// === UTILITY FUNCTIONS ===
export const mimeTypeUtils = {
  /**
   * Get file info
   */
  getFileInfo(file) {
    return {
      name: file.name,
      size: file.size,
      type: file.type,
      extension: MimeTypeValidator.getFileExtension(file.name),
      lastModified: file.lastModified
    };
  },

  /**
   * Format file size
   */
  formatFileSize(bytes) {
    if (bytes === 0) return '0 Bytes';

    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));

    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  },

  /**
   * Check if browser supports file upload
   */
  isFileUploadSupported() {
    return !!(window.FileReader && window.File && window.FileList && window.FormData);
  },

  /**
   * Generate unique filename
   */
  generateUniqueFilename(originalName, prefix = '') {
    const timestamp = Date.now();
    const random = Math.random().toString(36).substring(2, 8);
    const extension = MimeTypeValidator.getFileExtension(originalName);
    const name = originalName.replace(/\.[^/.]+$/, '');

    return `${prefix}${name}_${timestamp}_${random}${extension}`;
  }
};

export default {
  MimeTypeValidator,
  FileUploadHandler,
  ImageProcessor,
  MimeTypeError,
  mimeTypeUtils,
  MIME_TYPES,
  FILE_LIMITS
};
