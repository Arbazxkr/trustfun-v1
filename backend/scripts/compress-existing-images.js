import mongoose from 'mongoose';
import sharp from 'sharp';
import { Buffer } from 'buffer';
import dotenv from 'dotenv';
import { getMongoConnectionOptions } from '../config/db.js';

// Load environment variables
dotenv.config();

// Connect to MongoDB
const connectDB = async () => {
  try {
    const { uri, options } = getMongoConnectionOptions();
    await mongoose.connect(uri, options);
  } catch (error) {
    console.error('❌ MongoDB connection failed:', error);
    process.exit(1);
  }
};

// Import Token model
const Token = (await import('../models/Token.js')).default;

const compressImage = async (base64Data) => {
  try {
    // Extract base64 data
    const base64String = base64Data.split(',')[1];
    const imageBuffer = Buffer.from(base64String, 'base64');
    
    // Compress image using sharp
    const compressedBuffer = await sharp(imageBuffer)
      .resize(200, 200, { fit: 'inside', withoutEnlargement: true })
      .jpeg({ quality: 80 })
      .toBuffer();
    
    // Convert back to base64
    const compressedBase64 = compressedBuffer.toString('base64');
    return `data:image/jpeg;base64,${compressedBase64}`;
  } catch (error) {
    console.error('❌ Image compression failed:', error.message);
    return null;
  }
};

const migrateExistingImages = async () => {
  try {
    
    // Find all tokens with base64 images
    const tokens = await Token.find({
      image: { $regex: /^data:image\/.*;base64,/ }
    });
    
    
    let processed = 0;
    let compressed = 0;
    let failed = 0;
    
    for (const token of tokens) {
      try {
        
        // Compress the image
        const compressedImage = await compressImage(token.image);
        
        if (compressedImage) {
          // Update the token with compressed image
          await Token.findByIdAndUpdate(token._id, {
            image: compressedImage,
            updatedAt: new Date()
          });
          
          
          compressed++;
        } else {
          failed++;
        }
        
        processed++;
        
        // Add a small delay to prevent overwhelming the system
        await new Promise(resolve => setTimeout(resolve, 100));
        
      } catch (error) {
        console.error(`❌ Error processing token ${token.name}:`, error.message);
        failed++;
      }
    }
    
    
    if (compressed > 0) {
    } else {
    }
    
  } catch (error) {
    console.error('❌ Migration failed:', error);
  } finally {
    await mongoose.disconnect();
  }
};

// Run the migration
if (import.meta.url === `file://${process.argv[1]}`) {
  connectDB().then(() => {
    migrateExistingImages();
  });
}

export default migrateExistingImages; 