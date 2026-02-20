import { Keypair } from '@solana/web3.js';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);


// Generate new keypair
const metadataAuthority = Keypair.generate();

// Prepare keypair data
const keypairData = {
  publicKey: metadataAuthority.publicKey.toString(),
  secretKey: Array.from(metadataAuthority.secretKey),
  createdAt: new Date().toISOString(),
  purpose: 'TrustFun Metadata Authority - Controls all token metadata updates'
};

// Create scripts directory if it doesn't exist
const scriptsDir = path.join(__dirname);
if (!fs.existsSync(scriptsDir)) {
  fs.mkdirSync(scriptsDir, { recursive: true });
}

// Save to file
const keypairPath = path.join(scriptsDir, 'trustfun-metadata-authority.json');
fs.writeFileSync(keypairPath, JSON.stringify(keypairData, null, 2));

