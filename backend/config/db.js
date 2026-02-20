// In production, MONGODB_URI must be set
// In development, fallback to localhost for convenience
const MONGO_URI = process.env.MONGODB_URI ||
  (process.env.NODE_ENV === 'production'
    ? null
    : 'mongodb://localhost:27017/trustfun');

// Database connection configuration
export const DB_CONFIG = {
  // Connection pooling settings
  maxPoolSize: parseInt(process.env.MONGODB_MAX_POOL_SIZE) || 10,
  minPoolSize: parseInt(process.env.MONGODB_MIN_POOL_SIZE) || 2,
  socketTimeoutMS: parseInt(process.env.MONGODB_SOCKET_TIMEOUT_MS) || 45000,
  connectTimeoutMS: parseInt(process.env.MONGODB_CONNECT_TIMEOUT_MS) || 10000,

  // Mongoose specific settings
  bufferCommands: false, // Disable mongoose buffering

  // Write concern settings
  writeConcern: {
    w: 'majority',
    j: true,
    wtimeout: 10000
  },

  // Read preference
  readPreference: 'primary',

  // Retry settings
  retryWrites: true,
  retryReads: true,

  // Application name for monitoring
  appName: 'trustfun-backend'
};

// Clean MongoDB URI function - Robustly handles duplicate parameters
export const cleanMongoUri = (uri) => {
  if (!uri || typeof uri !== 'string') return uri;

  try {
    const [baseUrl, query] = uri.split('?');
    if (!query) return uri;

    const params = new URLSearchParams(query);
    const uniqueParams = new URLSearchParams();

    // Deduplicate: keep only the first occurrence of each key
    for (const [key, value] of params.entries()) {
      if (!uniqueParams.has(key)) {
        uniqueParams.append(key, value);
      }
    }

    return `${baseUrl}?${uniqueParams.toString()}`;
  } catch (e) {
    console.error('Failed to parse MongoDB URI for cleaning:', e.message);
    return uri; // Return as-is if parsing fails
  }
};

// Get complete MongoDB connection options - SIMPLIFIED
export const getMongoConnectionOptions = () => {
  if (!MONGO_URI) return { uri: null, options: {} };

  const cleanedUri = cleanMongoUri(MONGO_URI);

  return {
    uri: cleanedUri,
    options: {
      maxPoolSize: DB_CONFIG.maxPoolSize,
      minPoolSize: DB_CONFIG.minPoolSize,
      socketTimeoutMS: DB_CONFIG.socketTimeoutMS,
      connectTimeoutMS: DB_CONFIG.connectTimeoutMS,
      bufferCommands: DB_CONFIG.bufferCommands,
      writeConcern: DB_CONFIG.writeConcern,
      readPreference: DB_CONFIG.readPreference,
      retryWrites: DB_CONFIG.retryWrites,
      retryReads: DB_CONFIG.retryReads,
      appName: DB_CONFIG.appName
    }
  };
};

export { MONGO_URI };
