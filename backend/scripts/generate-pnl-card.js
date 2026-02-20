import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Embedded fallback of the TrustFUN SVG logo to guarantee rendering in prod
// (in case the asset is not present on the server filesystem)
const EMBEDDED_LOGO_SVG = `<?xml version="1.0" standalone="no"?>
<svg version="1.0" xmlns="http://www.w3.org/2000/svg" width="225.000000pt" height="242.000000pt" viewBox="0 0 225.000000 242.000000" preserveAspectRatio="xMidYMid meet">
<g transform="translate(0.000000,242.000000) scale(0.100000,-0.100000)" fill="#ffffff" stroke="none">
<path d="M1590 2259 c0 -4 -21 -12 -46 -19 -25 -7 -48 -19 -51 -27 -3 -7 -11-13 -18 -13 -8 0 -21 -7 -29 -16 -9 -8 -16 -13 -16 -9 0 4 -18 -11 -39 -32 -70 -67 -66 -65 -105 -43 -20 11 -43 17 -51 14 -8 -4 -15 -2 -15 3 0 12 -39 29 -60 28 -8 0 -17 2 -20 6 -9 13 -115 13 -113 1 2 -6 -3 -9 -11 -6 -7 3 -23-6 -34 -20 -11 -14 -27 -26 -37 -26 -9 0 -13 -5 -10 -10 3 -6 -7 -31 -24 -56 -17 -25 -31 -52 -31 -60 0 -7 -4 -14 -8 -14 -5 0 -21 -21 -36 -47 -36 -65 -49 -85 -63 -101 -7 -7 -13 -20 -13 -28 0 -8 -4 -14 -10 -14 -5 0 -10 -5 -10 -12 0 -6 -11 -26 -25 -44 -14 -18 -25 -37 -25 -43 0 -6 -4 -11 -9 -11 -5 0 -12 -7 -15 -16 -4 -10 -2 -13 7 -8 8 5 8 2 -2 -9 -7 -9 -17 -14 -22 -11 -5 3 -6 -2 -3 -10 4 -9 -1 -18 -10 -22 -9 -3 -13 -11 -9 -17 3 -5 -2 -16 -12 -24 -11 -7 -15 -13 -11 -13 4 0 -4 -15 -17 -32 -13 -18 -32 -50 -42 -70 -13 -25 -22 -33 -27 -25 -5 8 -8 4 -8 -10 0 -12 -5 -25 -10 -28 -6 -3 -10 -15 -10 -25 0 -10 -8 -24 -17 -29 -10 -6 -15 -11 -11 -11 6 0 -53 -101 -79 -135 -5 -5 -14 -22 -22 -37 -8 -15 -18 -25 -22 -22 -4 2 -6 -5 -4 -16 3 -13 -4 -26 -20 -36 -14 -9 -22 -21 -19 -26 4 -6 1 -14 -5 -18 -7 -4 -13 -16 -14 -28 0 -11 -5 -18 -9 -16 -4 3 -9 0 -9 -5 -3 -20 -5 -26 -17 -49 -10 -17 -10 -32 -1 -65 6 -23 12 -51 13 -62 2 -11 9 -31 17 -45 14 -23 21 -33 46 -64 6 -7 9 -17 6 -20 -4 -3 1 -6 10 -6 10 0 17 -7 17 -15 0 -8 5 -15 11 -15 5 0 7 -4 4 -10 -3 -6 1 -10 10 -10 8 0 18 -7 21 -15 4 -8 10 -12 15 -9 5 3 24 -9 41 -28 17 -18 28 -27 23 -19 -5 8 7 3 26 -11 19 -14 44 -29 57 -33 12 -3 20 -10 17 -15 -3 -5 6 -7 21 -4 16 3 23 1 19 -6 -5 -9 9 -15 18 -7 2 1 10 -3 18 -9 8 -5 21 -10 29 -9 8 0 18 -4 22 -9 8 -12 27 -15 108 -17 70 -2 125 16 161 52 11 11 24 17 30 14 5 -4 8 -1 7 7 -2 7 2 12 8 11 6 -1 10 8 10 20 -1 12 4 21 10 20 6 -1 16 14 23 33 7 20 19 34 29 34 15 0 15 2 2 10 -12 8 -12 10 -1 10 8 0 11 3 8 7 -10 9 14 34 26 26 6 -4 8 0 4 10 -3 9 -2 19 3 22 5 3 27 39 50 80 23 41 46 75 51 75 6 0 7 5 4 10 -3 6 -1 10 5 10 6 0 9 4 5 9 -3 5 2 16 10 24 8 9 15 21 15 27 0 6 5 8 10 5 6 -3 10 3 10 13 0 11 7 25 16 33 8 7 26 33 39 58 13 25 33 56 45 69 13 14 16 22 8 22 -8 0 -9 3 -3 8 6 4 17 16 25 26 13 18 13 19 0 11 -8 -4 -3 5 11 21 15 16 30 40 34 53 8 25 17 39 47 69 9 9 20 30 23 45 4 16 14 31 21 34 8 3 12 8 9 12 -2 4 7 19 21 34 14 15 22 27 19 27 -3 0 5 15 19 33 13 17 26 38 28 46 2 8 9 22 16 31 8 9 24 43 37 74 19 47 21 58 9 63 -8 3 -14 12 -14 20 0 8 4 12 9 9 5 -4 7 3 4 14 -3 11 -9 20 -14 20 -5 0 -9 4 -9 9 0 24 -126 151 -150 151 -22 0 -8 41 21 62 17 13 35 24 40 24 5 1 11 3 14 4 8 4 24 7 39 9 8 0 17 9 19 19 4 14 5 14 6 -3 1 -14 4 -16 9 -7 7 10 15 10 37 2 16 -6 34 -9 41 -6 7 3 22 -6 32 -19 11 -13 21 -22 24 -20 5 5 49 -76 56 -103 5 -20 5 -118 0 -147 -7 -41 -32 -95 -44 -95 -7 0 -10 -8 -8 -17 3 -11 -8 -32 -26 -50 -17 -18 -28 -33 -24 -33 4 0 -1 -7 -12 -16 -10 -8 -12 -13 -4 -9 11 5 10 2 -2 -7 -9 -8 -18 -21 -20 -29 -2 -8 -13 -24 -26 -36 -12 -12 -22 -24 -21 -25 1 -2 -8 -23 -19 -48 -26 -57 -37 -92 -34 -107 2 -7 -1 -13 -5 -13 -12 0 -11 -104 1 -112 8 -5 7 -8 -1 -8 -7 0 -22 9 -32 19 -14 14 -21 16 -25 8 -5 -9 -7 -9 -12 1 -3 6 -11 9 -17 5 -7 -4 -18 -8 -26 -8 -29 0 -36 -32 -15 -72 10 -21 22 -39 26 -41 4 -2 4 -10 1 -18 -3 -8 0 -14 6 -14 15 0 14 -27 -1 -36 -7 -5 -8 -3 -3 6 6 10 4 11 -6 4 -8 -5 -24 -9 -35 -9 -12 0 -30 -7 -40 -15 -10 -9 -15 -10 -10 -3 5 9 2 11 -8 7 -18 -7 -27 -31 -21 -59 2 -11 4 -23 4 -26 1 -4 8 -10 17 -13 10 -4 13 -1 9 7 -3 6 2 2 11 -11 9 -12 22 -22 30 -22 7 0 19 -9 27 -20 8 -11 17 -17 20 -13 4 3 7 1 7 -5 0 -6 -7 -17 -15 -26 -8 -8 -15 -17 -15 -21 0 -7 -16 -27 -44 -55 -10 -11 -15 -24 -11 -31 5 -8 4 -10 -3 -5 -15 9 -35 -40 -27 -65 6 -17 23 -24 48 -20 4 0 7 -4 7 -10 0 -6 7 -3 16 5 8 9 24 16 34 16 10 0 22 5 25 10 4 6 15 8 26 5 12 -4 19 -2 19 6 0 7 3 9 6 6 11 -10 11 -136 0 -130 -5 3 -6 1 -2 -5 4 -7 13 -12 21 -12 8 0 12 -8 10 -19 -2 -13 2 -18 13 -16 9 1 20 -3 24 -9 5 -7 8 -6 8 4 0 9 9 22 20 30 11 8 20 18 20 22 0 5 12 27 27 51 15 23 26 46 25 50 -4 15 25 -7 51 -38 25 -30 93 -72 102 -64 2 3 11 22 20 42 12 29 12 37 2 37 -9 0 -11 12 -9 39 4 38 6 39 37 38 18 -1 31 -5 29 -8 -2 -3 12 -11 31 -17 26 -7 33 -7 28 1 -4 8 -1 7 9 -1 12 -10 18 -9 28 3 7 8 15 13 19 11 16 -10 7 50 -10 65 -10 9 -19 20 -19 25 0 5 -16 24 -35 43 -19 19 -32 38 -29 43 3 4 -1 8 -8 8 -10 0 -9 3 2 9 8 6 18 7 22 5 4 -3 8 -1 8 5 0 5 10 13 22 16 21 7 88 63 88 74 0 11 -58 41 -72 38 -7 -2 -10 -2 -5 0 17 10 5 21 -19 17 -57 -10 -68 5 -43 61 12 29 27 69 26 75 0 3 5 14 11 26 9 17 7 22 -11 34 -32 20 -49 21 -69 3 -10 -9 -21 -14 -24 -10 -3 3 -20 -10 -37 -30 -27 -31 -32 -33 -42 -19 -7 9 -16 12 -20 8 -5 -4 -5 -1 0 7 4 7 9 34 11 60 3 25 5 57 7 71 1 14 10 34 20 44 9 11 17 25 17 31 0 7 9 20 20 30 12 10 18 25 16 32 -3 7 3 18 14 26 19 13 121 172 118 185 -1 7 18 57 29 75 4 6 1 7 -7 2 -10 -6 -11 -4 -4 6 4 8 10 21 12 29 6 29 4 155 -3 175 -3 11 -12 36 -20 57 -7 20 -10 40 -6 45 3 4 4 7 2 6 -6 -4 -45 61 -43 70 1 5 -2 6 -8 2 -5 -3 -10 2 -10 11 0 17 -56 74 -72 74 -5 0 -6 5 -3 10 3 6 0 10 -8 10 -8 0 -22 9 -32 20 -9 10 -20 18 -24 17 -3 0 -16 4 -29 11 -12 7 -27 10 -32 7 -5 -3 -12 0 -15 6 -4 5 -13 8 -21 5 -8 -3 -14 -2 -14 3 0 4 -40 7 -90 7 -49 -1 -90 -4 -90 -7z"/>
</g></svg>`;

function sanitizeSvgMarkup(raw, options = {}) {
  const { replaceBlackWith } = options;
  // Strip XML/DOCTYPE; otherwise preserve original
  let out = raw.replace(/<\?xml[^>]*>\s*/i, '').replace(/<!DOCTYPE[^>]*>\s*/i, '');
  if (replaceBlackWith) {
    // Replace pure black fills with provided color to ensure visibility on dark bg
    out = out.replace(/fill\s*=\s*"#000000"/gi, `fill="${replaceBlackWith}"`)
             .replace(/fill\s*=\s*"#000"/gi, `fill="${replaceBlackWith}"`);
  }
  return out;
}

async function getLogoDataUri(Resvg) {
  try {
    // 1) Prefer remote TrustFUN logo provided by user (Pinata)
    const remoteLogoUrl = 'https://gateway.pinata.cloud/ipfs/bafkreigiw2klh4vva3fyco43zi4amplg3ah4zaphdtlpaowfz2btxp7nli';
    try {
      const fetchImpl = typeof fetch === 'function' ? fetch : (await import('node-fetch')).default;
      const controller = new AbortController();
      const t = setTimeout(() => controller.abort(), 7000);
      const res = await fetchImpl(remoteLogoUrl, { method: 'GET', signal: controller.signal });
      if (res.ok) {
        const buf = Buffer.from(await res.arrayBuffer());
        let ct = res.headers.get('content-type') || 'image/png';
        if (!/^image\//i.test(ct)) ct = 'image/png';
        clearTimeout(t);
        // cache to disk so subsequent renders do not need network
        try {
          const cacheDir = path.join(__dirname, '../public/assets');
          if (!fs.existsSync(cacheDir)) fs.mkdirSync(cacheDir, { recursive: true });
          fs.writeFileSync(path.join(cacheDir, 'trustfun-logo.png'), buf);
        } catch {}
        return `data:${ct};base64,${buf.toString('base64')}`;
      }
      clearTimeout(t);
    } catch (e) {
      console.warn('[pnl-card] Remote logo fetch failed, falling back to local assets:', e.message);
    }

    // 2) Use cached PNG if available
    const cachePng = path.join(__dirname, '../public/assets/trustfun-logo.png');
    if (fs.existsSync(cachePng)) {
      try {
        const bin = fs.readFileSync(cachePng);
        return `data:image/png;base64,${bin.toString('base64')}`;
      } catch {}
    }

    // 3) Final fallback: rasterize embedded SVG glyph
    try {
      const sanitized = sanitizeSvgMarkup(EMBEDDED_LOGO_SVG);
      const raster = new Resvg(sanitized, { fitTo: { mode: 'width', value: 256 }, font: { loadSystemFonts: true } });
      const png = raster.render().asPng();
      return `data:image/png;base64,${Buffer.from(png).toString('base64')}`;
    } catch (e) {
      console.warn('[pnl-card] Failed to rasterize embedded SVG fallback:', e.message);
    }
  } catch (e) {
    console.warn('[pnl-card] Error while loading logo asset:', e.message);
  }
  return '';
}

async function getTokenImageDataUri(tokenImage) {
  try {
    if (!tokenImage) return '';
    // Normalize IPFS URIs to HTTP gateways
    const gateways = [
      'https://gateway.pinata.cloud/ipfs/',
      'https://cloudflare-ipfs.com/ipfs/',
      'https://ipfs.io/ipfs/',
    ];
    let candidateUrls = [];
    const ipfsMatch = String(tokenImage).match(/^ipfs:\/\/(.+)$/i);
    if (ipfsMatch) {
      const pathPart = ipfsMatch[1].replace(/^ipfs\//i, '');
      candidateUrls = gateways.map(g => g + pathPart);
    } else if (/^(bafy|Qm)[a-zA-Z0-9]/.test(String(tokenImage))) {
      // Bare CID
      candidateUrls = gateways.map(g => g + String(tokenImage));
    }

    // If absolute URL, fetch and convert to base64
    const urlCandidates = [/^https?:\/\//i.test(tokenImage) ? [tokenImage] : [], ...[candidateUrls]]
      .flat()
      .filter(Boolean);
    if (urlCandidates.length) {
      const fetchImpl = typeof fetch === 'function' ? fetch : (await import('node-fetch')).default;
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 8000);
      for (const url of urlCandidates) {
        try {
          const res = await fetchImpl(url, { signal: controller.signal });
          if (res.ok) {
            const buf = Buffer.from(await res.arrayBuffer());
            let contentType = res.headers.get('content-type') || 'image/png';
            if (!/^image\//i.test(contentType)) contentType = 'image/png';
            clearTimeout(timeout);
            return `data:${contentType};base64,${buf.toString('base64')}`;
          }
        } catch {}
      }
      clearTimeout(timeout);
    }
    // If local path
    const localPath = path.isAbsolute(tokenImage)
      ? tokenImage
      : path.join(__dirname, '../../', tokenImage.replace(/^\/*/, ''));
    if (fs.existsSync(localPath)) {
      const stat = fs.statSync(localPath);
      if (stat && stat.size > 0) {
        const ext = (path.extname(localPath) || '').toLowerCase();
        if (ext === '.svg') {
          // Rasterize SVG to PNG for consistent rendering
          const { Resvg } = await import('@resvg/resvg-js');
          const svgRaw = fs.readFileSync(localPath, 'utf8');
          const raster = new Resvg(sanitizeSvgMarkup(svgRaw), { fitTo: { mode: 'width', value: 160 }, font: { loadSystemFonts: true } });
          const png = raster.render().asPng();
          return `data:image/png;base64,${Buffer.from(png).toString('base64')}`;
        }
        const mime = ext === '.jpg' || ext === '.jpeg' ? 'image/jpeg' : 'image/png';
        return `data:${mime};base64,${fs.readFileSync(localPath).toString('base64')}`;
      }
    }
  } catch {}
  return '';
}

const svgTemplate = ({
  percentChange = '+0%',
  pnlValue = '+0',
  invested = '$0',
  sold = '$0',
  totalProfit = '+$0',
  updatedText = 'Just now',
  logoHref = '',
  tokenImageHref = '',
  tokenName = 'Token',
  tokenSymbol = 'SYM',
} = {}) => `
<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="1152" height="768" viewBox="0 0 1152 768">
  <defs>
    <linearGradient id="neonEdge" x1="0" x2="1">
      <stop offset="0" stop-color="#00f0ff"/>
      <stop offset="0.5" stop-color="#a200ff"/>
      <stop offset="1" stop-color="#ff2d9c"/>
    </linearGradient>
    <linearGradient id="cardFill" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#070710" stop-opacity="0.9"/>
      <stop offset="1" stop-color="#03030a" stop-opacity="0.75"/>
    </linearGradient>
    <linearGradient id="glassHighlight" x1="0" x2="0">
      <stop offset="0" stop-color="#ffffff" stop-opacity="0.07"/>
      <stop offset="0.4" stop-color="#ffffff" stop-opacity="0.02"/>
      <stop offset="1" stop-color="#ffffff" stop-opacity="0"/>
    </linearGradient>
    <filter id="glow" x="-50%" y="-50%" width="200%" height="200%">
      <feGaussianBlur stdDeviation="10" result="blur"/>
      <feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge>
    </filter>
    <filter id="strongGlow" x="-60%" y="-60%" width="220%" height="220%">
      <feGaussianBlur stdDeviation="18" result="gblur"/>
      <feMerge><feMergeNode in="gblur"/><feMergeNode in="SourceGraphic"/></feMerge>
    </filter>
    <!-- Promo-style grid: white lines, lighter density -->
    <pattern id="grid" width="28" height="28" patternUnits="userSpaceOnUse">
      <path d="M 28 0 L 0 0 0 28" fill="none" stroke="#ffffff" stroke-width="0.6" opacity="0.12" />
    </pattern>

    <!-- Elegant gradient edge for inner card -->
    <linearGradient id="edgeGrad" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#7AFDFF" stop-opacity="0.7"/>
      <stop offset="50%" stop-color="#B388FF" stop-opacity="0.5"/>
      <stop offset="100%" stop-color="#FF59C7" stop-opacity="0.7"/>
    </linearGradient>

    <!-- Soft drop shadow for inner card -->
    <filter id="softDrop" x="-20%" y="-20%" width="140%" height="140%">
      <feGaussianBlur in="SourceAlpha" stdDeviation="8" result="blur"/>
      <feOffset dx="0" dy="6" result="offset"/>
      <feMerge>
        <feMergeNode in="offset"/>
        <feMergeNode in="SourceGraphic"/>
      </feMerge>
    </filter>

    <!-- Vignette overlay -->
    <radialGradient id="vignetteGrad" cx="50%" cy="50%" r="70%">
      <stop offset="60%" stop-color="#000000" stop-opacity="0"/>
      <stop offset="100%" stop-color="#000000" stop-opacity="0.25"/>
    </radialGradient>

    <!-- Subtle top glass bar -->
    <linearGradient id="glassBar" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#FFFFFF" stop-opacity="0.10"/>
      <stop offset="100%" stop-color="#FFFFFF" stop-opacity="0.00"/>
    </linearGradient>
    <linearGradient id="sparkGrad" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="#00f0ff"/>
      <stop offset="1" stop-color="#55ff8a"/>
    </linearGradient>
    <clipPath id="avatarClip" clipPathUnits="userSpaceOnUse">
      <rect x="0" y="0" width="160" height="160" rx="24" ry="24" />
    </clipPath>
  </defs>

  <rect width="100%" height="100%" fill="#040818"/>
  <!-- Inner card body with soft glow and gradient edge -->
  <rect x="84" y="84" rx="28" ry="28" width="984" height="600" fill="#040818" stroke="url(#edgeGrad)" stroke-width="2" filter="url(#softDrop)"/>
  <rect x="84" y="84" rx="28" ry="28" width="984" height="600" fill="url(#grid)" opacity="0.18"/>
  <rect x="84" y="84" rx="28" ry="28" width="984" height="120" fill="url(#glassBar)"/>
  <rect x="84" y="84" rx="28" ry="28" width="984" height="600" fill="url(#vignetteGrad)"/>

  <!-- Header: logo image + brand -->
  ${logoHref ? `<image href="${logoHref}" xlink:href="${logoHref}" x="120" y="120" width="140" height="140" preserveAspectRatio="xMidYMid meet"/>` : ''}
  <text x="260" y="205" font-family="Arial, sans-serif" font-weight="800" font-size="58" fill="#eef2ff" letter-spacing="1">TrustFUN</text>

  <!-- Left column: token image + name(symbol) -->
  <g transform="translate(140,276)">
    <g transform="translate(0,0)">
      ${tokenImageHref ? `<g clip-path=\"url(#avatarClip)\"><image href=\"${tokenImageHref}\" x=\"0\" y=\"0\" width=\"160\" height=\"160\" preserveAspectRatio=\"xMidYMid slice\"/></g><rect x=\"0\" y=\"0\" width=\"160\" height=\"160\" rx=\"24\" ry=\"24\" fill=\"none\" stroke=\"#1a1a22\" stroke-width=\"2\"/>` : `<rect x=\"0\" y=\"0\" width=\"160\" height=\"160\" rx=\"24\" ry=\"24\" fill=\"#0b0f14\" stroke=\"#1a1a22\" stroke-width=\"2\"/>`}
    </g>
    <g transform="translate(200,44)">
      <text x="0" y="0" font-family="Arial, sans-serif" font-size="50" font-weight="900" fill="#f4f6ff">${tokenName}</text>
      <text x="0" y="34" font-family="Arial, sans-serif" font-size="26" font-weight="800" fill="#c8d1e3">(${tokenSymbol})</text>
    </g>
  </g>

  <!-- Right-side dotted box placement for PnL tag -->
  <g transform="translate(720,360)">
    <!-- anchor top-left of the dotted guide area -->
    <text x="260" y="0" font-family="Arial, sans-serif" font-size="112" font-weight="900" fill="#00FFF2" text-anchor="end">${pnlValue}</text>
    <text x="260" y="40" font-family="Arial, sans-serif" font-size="28" fill="#00FFF2" text-anchor="end">(${percentChange})</text>
  </g>

  

  <!-- Metrics row at bottom where chart was -->
  <g transform="translate(180,570)">
    <text x="0" y="0" font-family="Arial, sans-serif" font-size="24" fill="#9ca3af">Total Invested</text>
    <text x="0" y="36" font-family="Arial, sans-serif" font-size="34" fill="#ffffff" font-weight="900">${invested}</text>
    <text x="300" y="0" font-family="Arial, sans-serif" font-size="24" fill="#9ca3af">Total Sold</text>
    <text x="300" y="36" font-family="Arial, sans-serif" font-size="34" fill="#ffffff" font-weight="900">${sold}</text>
    <text x="600" y="0" font-family="Arial, sans-serif" font-size="24" fill="#9ca3af">Total Profit</text>
    <text x="600" y="36" font-family="Arial, sans-serif" font-size="34" fill="#ffffff" font-weight="900">${totalProfit}</text>
  </g>

  <!-- Chart removed as per request -->

  
</svg>`;

export async function generatePnlCard({ tokenSymbol = 'SOL', pnl = {}, outputPath = null }) {
  // Dynamically import Resvg to avoid bundling/require issues
  const { Resvg } = await import('@resvg/resvg-js');
  const logoHref = await getLogoDataUri(Resvg);
  const tokenImageHref = await getTokenImageDataUri(pnl.tokenImage || pnl.image || pnl.logo || pnl.tokenImg || pnl.icon);
  const svgCode = svgTemplate({
    percentChange: pnl.percentChange || pnl.change || '0%',
    pnlValue: pnl.pnlValue || pnl.profit || '+$0',
    invested: pnl.invested || '$0',
    sold: pnl.sold || '$0',
    totalProfit: pnl.totalProfit || pnl.profit || '+$0',
    updatedText: pnl.updatedText || 'Just now',
    logoHref,
    tokenImageHref,
    tokenName: pnl.tokenName || pnl.name || tokenSymbol,
    tokenSymbol: pnl.tokenSymbol || tokenSymbol,
  });

  const resvg = new Resvg(svgCode, {
    fitTo: { mode: 'width', value: 900 },
    font: { loadSystemFonts: true }
  });

  const pngData = resvg.render().asPng();

  const cardsDir = path.join(__dirname, 'cards');
  if (!fs.existsSync(cardsDir)) fs.mkdirSync(cardsDir, { recursive: true });
  if (!outputPath) {
    const safe = (tokenSymbol || 'token').toLowerCase().replace(/[^a-z0-9]/g, '');
    outputPath = path.join(cardsDir, `${safe}-pnl.png`);
  }
  fs.writeFileSync(outputPath, pngData);
  return outputPath;
}