import { ImageResponse } from 'next/og';
import { join } from 'path';
import { readFileSync } from 'fs';

// Image metadata
export const alt = 'Trustfun';
export const size = {
    width: 1200,
    height: 630,
};
export const contentType = 'image/png';
export const runtime = 'nodejs'; // Force Node.js runtime for FS access

// Revalidate every 60 seconds
export const revalidate = 60;



// Background loader - Local File
// Background loader - Fixed for Lambda
function loadBackground() {
    try {
        // Lambda-compatible path resolution
        const basePath = process.env.LAMBDA_TASK_ROOT || process.cwd();

        // Try multiple possible locations
        const possiblePaths = [
            join(basePath, 'public', 'og.svg'),
            join(basePath, '.next', 'standalone', 'public', 'og.svg'),
            join(basePath, '.next', 'server', 'public', 'og.svg'),
            join(process.cwd(), 'public', 'og.svg'),
        ];

        console.log('Searching for og.svg in paths:', possiblePaths);

        for (const filePath of possiblePaths) {
            try {
                console.log(`Trying: ${filePath}`);
                const fileBuffer = readFileSync(filePath);
                console.log(`✓ Background loaded successfully from: ${filePath}`);
                return `data:image/svg+xml;base64,${fileBuffer.toString('base64')}`;
            } catch (err) {
                console.log(`✗ Not found at: ${filePath}`);
                continue;
            }
        }

        throw new Error('og.svg not found in any expected location');
    } catch (error) {
        console.error('Background loading failed:', error);
        console.error('Current working directory:', process.cwd());
        console.error('LAMBDA_TASK_ROOT:', process.env.LAMBDA_TASK_ROOT);
        return null;
    }
}

// Helper for formatting currency
// Helper for formatting currency in INR style (Lakhs/Crores) but with $ symbol
const formatCurrencyHybrid = (value) => {
    if (!value) return '$0.00';
    if (value >= 10000000) { // 1 Crore
        return `$${(value / 10000000).toFixed(2)}Cr`;
    }
    if (value >= 100000) { // 1 Lakh
        return `$${(value / 100000).toFixed(2)}L`;
    }
    // Use en-IN for commas (1,00,000) but correct decimals
    const formatted = new Intl.NumberFormat('en-IN', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    }).format(value);

    return `$${formatted}`;
};

export default async function Image({ params }) {
    console.log('=== OG Image Generation Started ===');
    const { address } = params;
    console.log('Token address:', address);

    // Load resources

    console.log('Loading background image...');
    const backgroundSrc = loadBackground();
    if (backgroundSrc) {
        console.log('Background image loaded successfully');
    } else {
        console.warn('Background image failed to load, will use fallback.');
    }


    // Fetch token data from Raydium Launchpad API
    let token = null;
    try {
        console.log('Fetching token data from Raydium Launchpad API...');
        const raydiumUrl = `https://launch-mint-v1.raydium.io/get/by/mints?ids=${address}`;
        const response = await fetch(raydiumUrl, {
            next: { revalidate: 60 }
        });

        if (response.ok) {
            const data = await response.json();
            console.log('Raydium API response:', data);
            if (data?.success && data?.data?.rows && data.data.rows.length > 0) {
                const tokenData = data.data.rows[0];
                token = {
                    name: tokenData.name,
                    symbol: tokenData.symbol,
                    logoURI: tokenData.image || tokenData.imgUrl,
                    marketCap: tokenData.marketCap || 0
                };
                console.log('Token found:', token);
            }
        }
    } catch (error) {
        console.error('Failed to fetch token data from Raydium:', error);
    }

    // Fallback data
    const name = token?.name || 'Trustfun Token';
    const symbol = token?.symbol || 'TOKEN';
    const marketCapUSD = token?.marketCap || 0;

    // Fetch INR Rate
    let usdToInr = 87.5; // Default fallback
    try {
        const rateRes = await fetch('https://api.exchangerate-api.com/v4/latest/USD', { next: { revalidate: 3600 } });
        if (rateRes.ok) {
            const rateData = await rateRes.json();
            if (rateData?.rates?.INR) {
                usdToInr = rateData.rates.INR;
            }
        }
    } catch (e) {
        console.error('Failed to fetch INR rate for OG image:', e);
    }

    const marketCapINR = marketCapUSD * usdToInr;

    const rawImage = token?.logoURI || 'https://Trustfun.xyz/Trustfunxyz.JPEG';
    console.log('Using data:', { name, symbol, marketCapUSD, rawImage });

    // Process image URL (handle IPFS with faster gateway)
    let imageSrc = rawImage;
    if (imageSrc && imageSrc.includes('ipfs://')) {
        // Use Pinata gateway (our own IPFS pinning service)
        imageSrc = imageSrc.replace('ipfs://', 'https://gateway.pinata.cloud/ipfs/');
        console.log('Converted IPFS URL to Pinata:', imageSrc);
    } else if (imageSrc && (imageSrc.includes('ipfs.io') || imageSrc.includes('cloudflare-ipfs.com'))) {
        // Replace any public IPFS gateway with Pinata
        imageSrc = imageSrc.replace(/https?:\/\/[^\/]+\/ipfs\//, 'https://gateway.pinata.cloud/ipfs/');
        console.log('Switched to Pinata gateway:', imageSrc);
    }

    // Validate image URL - use fallback if invalid or unreachable
    if (!imageSrc || !imageSrc.startsWith('http')) {
        console.log('Invalid image URL, using fallback');
        imageSrc = 'https://Trustfun.xyz/Trustfunxyz.JPEG';
    } else {
        console.log('Using direct image URL:', imageSrc);
    }






    console.log('Generating ImageResponse with:', {
        hasFont: true,
        name,
        symbol,
        imageSrc: imageSrc.substring(0, 100) + '...'
    });

    try {
        return new ImageResponse(
            (
                <div
                    style={{
                        height: '100%',
                        width: '100%',
                        display: 'flex',
                        flexDirection: 'row',
                        alignItems: 'center',
                        justifyContent: 'center', // Changed from 'space-between'
                        backgroundColor: '#050505',
                        fontFamily: 'Noto Sans',
                        position: 'relative',
                        overflow: 'hidden',
                    }}
                >
                    {/* Background Image */}
                    {backgroundSrc && (
                        <img
                            src={backgroundSrc}
                            style={{
                                position: 'absolute',
                                inset: 0,
                                width: '100%',
                                height: '100%',
                                objectFit: 'cover',
                                objectPosition: 'center',
                                opacity: 0.25,
                            }}
                        />
                    )}

                    {/* Dark Overlay */}
                    <div
                        style={{
                            position: 'absolute',
                            inset: 0,
                            background: 'rgba(0, 0, 0, 0.7)',
                        }}
                    />

                    {/* Decorative Lines */}
                    <div
                        style={{
                            position: 'absolute',
                            top: '20%',
                            left: '10%',
                            width: '300px',
                            height: '1px',
                            background: 'rgba(234, 179, 8, 0.2)',
                            transform: 'rotate(-15deg)',
                            zIndex: 2,
                        }}
                    />
                    <div
                        style={{
                            position: 'absolute',
                            top: '60%',
                            right: '15%',
                            width: '250px',
                            height: '1px',
                            background: 'rgba(234, 179, 8, 0.2)',
                            transform: 'rotate(15deg)',
                            zIndex: 2,
                        }}
                    />
                    <div
                        style={{
                            position: 'absolute',
                            bottom: '25%',
                            left: '20%',
                            width: '200px',
                            height: '1px',
                            background: 'rgba(234, 179, 8, 0.15)',
                            transform: 'rotate(-10deg)',
                            zIndex: 2,
                        }}
                    />

                    {/* Simple Yellow Glow Overlay */}
                    <div
                        style={{
                            position: 'absolute',
                            inset: 0,
                            background: 'rgba(234, 179, 8, 0.08)',
                            zIndex: 1,
                        }}
                    />

                    {/* Simple Orange Accent */}
                    <div
                        style={{
                            position: 'absolute',
                            inset: 0,
                            background: 'linear-gradient(135deg, transparent 0%, rgba(249, 115, 22, 0.05) 100%)',
                            zIndex: 1,
                        }}
                    />

                    {/* Content Container */}
                    <div
                        style={{
                            display: 'flex',
                            flexDirection: 'row',
                            width: '100%',
                            height: '100%',
                            padding: '60px 80px',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            zIndex: 10,
                        }}
                    >
                        {/* Left Side: Text Info */}
                        <div
                            style={{
                                display: 'flex',
                                flexDirection: 'column',
                                justifyContent: 'center',
                                maxWidth: '65%',
                            }}
                        >
                            {/* Symbol */}
                            <div
                                style={{
                                    fontSize: 92,
                                    fontWeight: 700,
                                    color: '#ffffff',
                                    lineHeight: 1,
                                    marginBottom: 20,
                                    letterSpacing: '-2px',
                                    textTransform: 'uppercase',
                                    display: 'flex',
                                    alignItems: 'center',
                                }}
                            >
                                <span style={{ color: '#EAB308', marginRight: '4px' }}>$</span>
                                {symbol}
                            </div>

                            {/* Name */}
                            <div
                                style={{
                                    fontSize: 36,
                                    fontWeight: 400,
                                    color: '#D1D5DB',
                                    marginBottom: 16,
                                }}
                            >
                                {name}
                            </div>

                            {/* Market Cap */}
                            <div
                                style={{
                                    fontSize: 32,
                                    fontWeight: 600,
                                    color: '#EAB308',
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '12px',
                                    marginBottom: 40,
                                    textShadow: '0 4px 12px rgba(0,0,0,0.5)',
                                }}
                            >
                                <span style={{ color: '#9CA3AF', fontSize: 24, fontWeight: 700 }}>MCAP:</span>
                                {formatCurrencyHybrid(marketCapINR)}
                            </div>

                            {/* Footer Branding */}
                            <div
                                style={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    marginTop: 'auto',
                                }}
                            >
                                <img
                                    src="https://Trustfun.xyz/Trustfunxyz.JPEG"
                                    width="32"
                                    height="32"
                                    style={{ borderRadius: '50%', marginRight: 12 }}
                                />
                                <div
                                    style={{
                                        fontSize: 24,
                                        color: 'white',
                                        fontWeight: 600,
                                    }}
                                >
                                    Trustfun
                                </div>
                                <div
                                    style={{
                                        width: '1px',
                                        height: '20px',
                                        background: '#333',
                                        margin: '0 16px',
                                    }}
                                />
                                <div
                                    style={{
                                        display: 'flex',
                                        alignItems: 'center',
                                        background: 'linear-gradient(135deg, #EAB308 0%, #F59E0B 100%)',
                                        padding: '8px 20px',
                                        borderRadius: '20px',
                                        fontSize: 18,
                                        fontWeight: 700,
                                        color: '#000',
                                    }}
                                >
                                    Buy Now
                                </div>
                            </div>
                        </div>

                        {/* Right Side: Token Image Frame */}
                        <div
                            style={{
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                position: 'relative',
                            }}
                        >
                            {/* Glass Container */}
                            <div
                                style={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    width: '320px',
                                    height: '320px',
                                    borderRadius: '40px',
                                    background: 'rgba(255, 255, 255, 0.05)',
                                    border: '2px solid rgba(255, 255, 255, 0.1)',
                                    boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.5)',
                                    position: 'relative',
                                    overflow: 'hidden',
                                }}
                            >
                                {/* Inner Glow */}
                                <div
                                    style={{
                                        position: 'absolute',
                                        inset: 0,
                                        borderRadius: '40px',
                                        background: 'linear-gradient(145deg, rgba(255,255,255,0.1) 0%, rgba(255,255,255,0) 100%)',
                                        zIndex: 2,
                                    }}
                                />

                                {/* Token Image with error handling */}
                                <img
                                    src={imageSrc}
                                    alt={name}
                                    width="240"
                                    height="240"
                                    style={{
                                        borderRadius: '24px',
                                        objectFit: 'cover',
                                        zIndex: 1,
                                    }}
                                    onError={(e) => {
                                        // Fallback to Trustfun logo if token image fails
                                        e.currentTarget.src = 'https://Trustfun.xyz/Trustfunxyz.JPEG';
                                    }}
                                />
                            </div>
                        </div>
                    </div>
                </div>

            ),
            {
                ...size,
            }
        );
    } catch (error) {
        console.error('=== ImageResponse generation failed ===');
        console.error('Error:', error);
        console.error('Stack:', error.stack);
        throw error;
    }
}
