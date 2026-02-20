import satori from 'satori';
import { Resvg } from '@resvg/resvg-js';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Ensure cards directory exists
const cardsDir = path.join(__dirname, 'cards');
if (!fs.existsSync(cardsDir)) {
  fs.mkdirSync(cardsDir, { recursive: true });
}

// Load fonts
async function loadFonts() {
  // Use system fonts instead of external files
  return {
    inter: null,
    orbitron: null
  };
}

// Function to get base64 encoded logo
function getBase64Logo() {
  try {
    // Try JPEG first, then PNG as fallback
    const jpegPath = path.join(__dirname, '../../frontend/src/assets/Trustfunxyz.JPEG');
    const pngPath = path.join(__dirname, '../../frontend/src/assets/Trustfunxyz.PNG');
    
    if (fs.existsSync(jpegPath)) {
      const logoBuffer = fs.readFileSync(jpegPath);
      return `data:image/jpeg;base64,${logoBuffer.toString('base64')}`;
    } else if (fs.existsSync(pngPath)) {
      const logoBuffer = fs.readFileSync(pngPath);
      return `data:image/png;base64,${logoBuffer.toString('base64')}`;
    } else {
      console.error('Logo files not found at:', jpegPath, 'or', pngPath);
      return '';
    }
  } catch (error) {
    console.error('Error loading logo:', error);
    return '';
  }
}

// Function to get base64 encoded Solana favicon
function getSolanaFavicon() {
  try {
    const faviconPath = path.join(__dirname, '../../frontend/public/favicon.png');
    if (fs.existsSync(faviconPath)) {
      const faviconBuffer = fs.readFileSync(faviconPath);
      return `data:image/png;base64,${faviconBuffer.toString('base64')}`;
    } else {
      console.error('Favicon not found at:', faviconPath);
      return '';
    }
  } catch (error) {
    console.error('Error loading favicon:', error);
    return '';
  }
}

// Generate SVG content
function generateSVG({
  tokenName,
  tokenAddress,
  marketCap,
  volume,
  holders
}) {
  const logoBase64 = getBase64Logo();

  return `
    <svg width="1200" height="630" viewBox="0 0 1200 630" xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" 
         style="shape-rendering: geometricPrecision; text-rendering: optimizeLegibility; image-rendering: optimizeQuality;">
      <defs>
        <!-- Background Gradients -->
        <linearGradient id="bgGradient" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" style="stop-color:#000000;stop-opacity:1" />
          <stop offset="100%" style="stop-color:#000000;stop-opacity:1" />
        </linearGradient>
        
        <!-- Platform Grid Pattern -->
        <pattern id="gridPattern" width="80" height="80" patternUnits="userSpaceOnUse">
          <path d="M 80 0 L 0 0 0 80" fill="none" stroke="#001E52" stroke-width="2" opacity="0.9"/>
        </pattern>
        
        <!-- Enhanced Neon Glow Effects -->
        <filter id="neonGlow" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="4" result="coloredBlur"/>
          <feFlood flood-color="#00FFFF" flood-opacity="0.6" result="flood"/>
          <feComposite in="flood" in2="coloredBlur" operator="in" result="glow"/>
          <feMerge> 
            <feMergeNode in="glow"/>
            <feMergeNode in="SourceGraphic"/>
          </feMerge>
        </filter>
        
        <filter id="cyanGlow" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="3" result="cyanBlur"/>
          <feFlood flood-color="#00FFFF" flood-opacity="0.5" result="flood"/>
          <feComposite in="flood" in2="cyanBlur" operator="in" result="glow"/>
          <feMerge> 
            <feMergeNode in="glow"/>
            <feMergeNode in="SourceGraphic"/>
          </feMerge>
        </filter>
        
        <!-- Enhanced Text Gradients -->
        <linearGradient id="titleGradient" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" style="stop-color:#FFFFFF" />
          <stop offset="25%" style="stop-color:#00FFFF" />
          <stop offset="50%" style="stop-color:#8B5CF6" />
          <stop offset="75%" style="stop-color:#EC4899" />
          <stop offset="100%" style="stop-color:#00FFFF" />
        </linearGradient>
        
        <linearGradient id="accentGradient" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" style="stop-color:#00FFFF" />
          <stop offset="50%" style="stop-color:#8B5CF6" />
          <stop offset="100%" style="stop-color:#EC4899" />
        </linearGradient>
        
        <!-- Enhanced Glow Effects -->
        <radialGradient id="glow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" style="stop-color:#00FFFF;stop-opacity:0.4" />
          <stop offset="70%" style="stop-color:#00FFFF;stop-opacity:0.2" />
          <stop offset="100%" style="stop-color:#00FFFF;stop-opacity:0" />
        </radialGradient>
      </defs>
      
      <!-- Background -->
      <rect width="1200" height="630" fill="url(#bgGradient)"/>
      
      <!-- Platform Grid Overlay -->
      <rect width="1200" height="630" fill="url(#gridPattern)"/>
      
      <!-- Main Content Container -->
      <g transform="translate(60, 60)">
        
        <!-- Header Section -->
        <g transform="translate(0, 0)">
          <!-- Title Section -->
          <g transform="translate(0, 0)">
            <text x="0" y="35" font-family="Arial" font-size="42" font-weight="bold" fill="url(#titleGradient)" filter="url(#cyanGlow)">TrustFUN.xyz</text>
            <text x="0" y="60" font-family="Arial" font-size="20" fill="#FFFFFF">Permissionless Token Launches</text>
          </g>
        </g>
        
        <!-- Token Info Section -->
        <g transform="translate(0, 120)">
          <text x="0" y="0" font-family="Arial" font-size="32" font-weight="bold" fill="url(#titleGradient)" filter="url(#cyanGlow)">Token: $${tokenName}</text>
          <text x="0" y="35" font-family="Arial" font-size="16" fill="#FFFFFF">Address: ${tokenAddress}</text>
        </g>
        
        <!-- Enhanced Stats Grid -->
        <g transform="translate(0, 200)">
          <!-- Background Card with Enhanced Glow -->
          <rect width="500" height="180" rx="20" fill="#000000" stroke="url(#accentGradient)" stroke-width="3" filter="url(#neonGlow)"/>
          
          <!-- Market Cap -->
          <g transform="translate(30, 40)">
            <text x="0" y="0" font-family="Arial" font-size="14" fill="#00FFFF" opacity="0.8">Market Cap</text>
            <text x="0" y="25" font-family="Arial" font-size="24" font-weight="bold" fill="#D4FFDA">${marketCap}</text>
          </g>
          
          <!-- Volume -->
          <g transform="translate(190, 40)">
            <text x="0" y="0" font-family="Arial" font-size="14" fill="#00FFFF" opacity="0.8">Volume</text>
            <text x="0" y="25" font-family="Arial" font-size="24" font-weight="bold" fill="#D4FFDA">${volume}</text>
          </g>
          
          <!-- Holders -->
          <g transform="translate(350, 40)">
            <text x="0" y="0" font-family="Arial" font-size="14" fill="#00FFFF" opacity="0.8">Holders</text>
            <text x="0" y="25" font-family="Arial" font-size="24" font-weight="bold" fill="#D4FFDA">${holders}</text>
          </g>
          
          <!-- Enhanced Progress Bar -->
          <g transform="translate(30, 120)">
            <text x="0" y="0" font-family="Arial" font-size="14" fill="#00FFFF" opacity="0.8">Bonding Curve Progress</text>
                                      <rect x="0" y="10" width="400" height="10" rx="5" fill="rgba(255,255,255,0.1)" stroke="url(#accentGradient)" stroke-width="2"/>
                          <rect x="2" y="12" width="200" height="6" rx="3" fill="url(#accentGradient)"/>
                          <text x="395" y="5" font-family="Arial" font-size="14" fill="url(#titleGradient)" font-weight="bold">50%</text>
          </g>
        </g>
        
        <!-- Decorative Elements (Floating Orbs and Lines) -->
        <g transform="translate(800, 100)">
          <!-- Orb 1 (Cyan) -->
          <circle cx="50" cy="50" r="30" fill="#00FFFF" opacity="0.2" filter="url(#neonGlow)" />
          <circle cx="50" cy="50" r="15" fill="#00FFFF" opacity="0.4" />
          
          <!-- Orb 2 (Purple) -->
          <circle cx="200" cy="150" r="25" fill="#8A2BE2" opacity="0.2" filter="url(#neonGlow)" />
          <circle cx="200" cy="150" r="12" fill="#8A2BE2" opacity="0.4" />
          
          <!-- Orb 3 (Pink) -->
          <circle cx="100" cy="250" r="35" fill="#FF1493" opacity="0.2" filter="url(#neonGlow)" />
          <circle cx="100" cy="250" r="18" fill="#FF1493" opacity="0.4" />

          <!-- Connection Lines -->
          <line x1="50" y1="50" x2="200" y2="150" stroke="#00FFFF" stroke-width="2" opacity="0.3" />
          <line x1="50" y1="50" x2="100" y2="250" stroke="#8A2BE2" stroke-width="2" opacity="0.3" />
          <line x1="200" y1="150" x2="100" y2="250" stroke="#FF1493" stroke-width="2" opacity="0.3" />
        </g>
      </g>
      
      <!-- Powered by SOLANA Section -->
      <g transform="translate(900, 580)">
        <!-- Text -->
        <g transform="translate(0, 15)">
          <text x="0" y="0" font-family="Arial" font-size="16" fill="#FFFFFF">Powered by </text>
          <g transform="translate(85, -2)">
            <path fill="url(#titleGradient)" filter="url(#cyanGlow)" d="M48.653 9.365H38.288V5.95h13.06V2.538H38.252a3.407 3.407 0 0 0-3.425 3.388v3.46a3.406 3.406 0 0 0 3.425 3.392h10.38v3.414H35.075v3.413h13.578a3.41 3.41 0 0 0 3.425-3.388v-3.46a3.406 3.406 0 0 0-3.425-3.392m20.08-6.827H58.33a3.407 3.407 0 0 0-3.434 3.388v10.291a3.405 3.405 0 0 0 3.434 3.389h10.405a3.407 3.407 0 0 0 3.425-3.389V5.926a3.4 3.4 0 0 0-2.12-3.136 3.4 3.4 0 0 0-1.305-.252Zm-.025 13.654H58.354V5.952h10.35zm36.468-13.654H95.028a3.407 3.407 0 0 0-3.425 3.388v13.68h3.46v-5.607h10.102v5.607h3.46V5.926a3.41 3.41 0 0 0-2.136-3.143 3.4 3.4 0 0 0-1.313-.246Zm-.025 8.047H95.049V5.951h10.102zm40.424-8.047h-10.149a3.406 3.406 0 0 0-3.425 3.388v13.68h3.46v-5.607h10.079v5.607H149V5.926a3.42 3.42 0 0 0-1.011-2.403 3.4 3.4 0 0 0-2.414-.985m-.035 8.047h-10.102V5.951h10.102zm-20.066 5.607h-1.384l-4.948-12.224a2.27 2.27 0 0 0-2.113-1.43h-3.07a2.27 2.27 0 0 0-2.283 2.26v14.808h3.46V5.95h1.384l4.945 12.225a2.285 2.285 0 0 0 2.122 1.42h3.07a2.27 2.27 0 0 0 2.283-2.26V2.538h-3.466zm-46.8-13.654h-3.46v13.68a3.405 3.405 0 0 0 3.438 3.388H89.03v-3.414H78.675z"/>
          </g>
        </g>
      </g>
    </svg>
  `;
}

async function generateTokenCard({
  tokenName,
  tokenAddress,
  marketCap,
  volume,
  holders,
  outputPath = null
}) {
  try {
    // Generate SVG content
    const svg = generateSVG({
      tokenName,
      tokenAddress,
      marketCap,
      volume,
      holders
    });

    // Load fonts
    const fonts = await loadFonts();
    
    // Convert SVG to PNG using Resvg with maximum quality
    const resvg = new Resvg(svg, {
      fontLoad: {
        loadSystemFonts: true,
        defaultFontFamily: 'Arial'
      },
      // Maximum quality settings for robust image generation
      fitTo: {
        mode: 'width',
        value: 2400
      },
      background: 'black',
      // Maximum quality rendering - prioritize quality over speed
      imageRenderingOptimizeQuality: true,
      shapeRenderingOptimizeQuality: true,
      textRenderingOptimizeQuality: true,
      imageRenderingOptimizeSpeed: false,
      shapeRenderingOptimizeSpeed: false,
      textRenderingOptimizeSpeed: false
    });
    
    const pngData = resvg.render();
    const pngBuffer = pngData.asPng();

    // Generate output path if not provided
    if (!outputPath) {
      const sanitizedName = tokenName.toLowerCase().replace(/[^a-z0-9]/g, '');
      outputPath = path.join(cardsDir, `${sanitizedName}-card.png`);
    }

    // Save the PNG file
    fs.writeFileSync(outputPath, pngBuffer);
    
    return outputPath;
    
  } catch (error) {
    console.error('❌ Error generating card:', error);
    throw error;
  }
}

// Export for use as module
export { generateTokenCard };

// Run if called directly
if (import.meta.url === `file://${process.argv[1]}`) {
  generateTokenCard({
    tokenName: 'TAPTAP',
    tokenAddress: 'nzaxiSKw2nVRyjwFP8zZRDdZP8uMWVEjEc8yCtromeme',
    marketCap: '$4.7k',
    volume: '$10k',
    holders: '58'
  }).then(result => {
  }).catch(error => {
    console.error('Failed to generate card:', error);
  });
} 