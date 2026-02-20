import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Share } from 'lucide-react';
import { SafeText } from '../utils/sanitize.jsx';
import { handleImageError, getBestImageSource } from '../utils/imageUtils';
import { useMainContext } from '../contexts/MainContext';

// Utility function to format token age
const formatTokenAge = (createdAt) => {
    if (!createdAt) return '';

    const now = new Date();
    const created = new Date(createdAt);
    const diffInMs = now - created;
    const diffInHours = Math.floor(diffInMs / (1000 * 60 * 60));
    const diffInDays = Math.floor(diffInHours / 24);

    if (diffInHours < 1) {
        const diffInMinutes = Math.floor(diffInMs / (1000 * 60));
        return `${diffInMinutes}m ago`;
    } else if (diffInHours < 24) {
        return `${diffInHours}h ago`;
    } else if (diffInDays < 7) {
        return `${diffInDays}d ago`;
    } else {
        const diffInWeeks = Math.floor(diffInDays / 7);
        if (diffInWeeks < 4) {
            return `${diffInWeeks}w ago`;
        } else {
            const diffInMonths = Math.floor(diffInDays / 30);
            return `${diffInMonths}mo ago`;
        }
    }
};

import { formatLargeNumber, formatLargeNumberINR, formatPriceDecimal } from '../utils/formatters.js';

// Custom Tooltip Component for instant appearance
const InstantTooltip = ({ children, content }) => {
    const [isVisible, setIsVisible] = useState(false);
    const [position, setPosition] = useState({ top: 0, left: 0 });
    const triggerRef = useRef(null);

    const updatePosition = () => {
        if (triggerRef.current) {
            const rect = triggerRef.current.getBoundingClientRect();
            setPosition({
                top: rect.top - 8, // 8px above the element
                left: rect.left + rect.width / 2
            });
        }
    };

    useEffect(() => {
        if (isVisible) {
            updatePosition();
            const handleUpdate = () => updatePosition();
            window.addEventListener('scroll', handleUpdate);
            window.addEventListener('resize', handleUpdate);
            return () => {
                window.removeEventListener('scroll', handleUpdate);
                window.removeEventListener('resize', handleUpdate);
            };
        }
    }, [isVisible]);

    return (
        <>
            <div
                ref={triggerRef}
                className="w-full relative" // Added w-full for progress bar context
                onMouseEnter={() => setIsVisible(true)}
                onMouseLeave={() => setIsVisible(false)}
            >
                {children}
            </div>
            {isVisible && typeof window !== 'undefined' && content && createPortal(
                <div
                    className="fixed px-3 py-2 bg-black/90 backdrop-blur-md text-yellow-400 text-xs rounded-lg border border-yellow-500/60 whitespace-nowrap z-[2147483647] pointer-events-none shadow-lg font-mono font-bold tracking-wider"
                    style={{
                        top: `${position.top}px`,
                        left: `${position.left}px`,
                        transform: 'translateX(-50%) translateY(-100%)'
                    }}
                >
                    {content}
                    <div className="absolute top-full left-1/2 transform -translate-x-1/2 w-0 h-0 border-l-[6px] border-r-[6px] border-t-[6px] border-transparent border-t-black/90"></div>
                </div>,
                document.body
            )}
        </>
    );
};

const TokenCard = ({ token, onClick, isUpdating = false, showPrice = true, isNewKing = false }) => {
    const router = useRouter();
    const cardRef = useRef(null);
    const [isHovered, setIsHovered] = useState(false);

    // Early return if token is undefined or invalid
    if (!token || typeof token !== 'object') {
        return null;
    }

    const tokenId = token.address || token.contractAddress || token.placeholderTokenAddress;

    const { usdToInr } = useMainContext();

    // Get market cap directly from props
    const getMarketCap = () => {
        if (token.address === 'Preview') {
            return '₹4.3L';
        }
        if (token.marketCap) {
            // Use real-time rate from context
            if (!usdToInr) return '...';
            const inrValue = token.marketCap * usdToInr;
            return formatLargeNumberINR(inrValue, { showCurrency: true, decimals: 1 });
        }
        return '₹0';
    };

    // Progress calculation directly from props
    const getBondingCurveProgress = () => {
        if (typeof token.progress === 'number') {
            return Math.round(Math.min(Math.max(token.progress, 0), 100));
        }
        // Fallback or bondingCurvePercent
        if (typeof token.bondingCurvePercent === 'number') {
            return Math.round(Math.min(Math.max(token.bondingCurvePercent, 0), 100));
        }
        return 0;
    };

    // Prefetch trade route on hover
    const handleCardHover = () => {
        setIsHovered(true);
        if (tokenId && tokenId !== 'Preview') {
            router.prefetch(`/trade/${tokenId}`);
        }
    };

    const handleShare = (e) => {
        e.preventDefault();
        e.stopPropagation();
        e.nativeEvent.stopImmediatePropagation();
        const shareUrl = `https://Trustfun.xyz/trade/${tokenId}`;
        const text = `Check out $${token.symbol} on Trustfun! 🚀\n\n${shareUrl}`;
        window.open(`https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}`, '_blank');
        return false;
    };

    const tradePath = `/trade/${tokenId}`;

    const cardContent = (
        <div
            key={tokenId || 'preview'}
            ref={cardRef}
            className={`group relative w-full h-full rounded-2xl cursor-pointer transition-all duration-300 ease-out overflow-hidden ${isNewKing ? 'animate-shake' : ''}`}
            style={{
                background: 'rgb(12, 12, 12)',
                border: '1px solid rgba(255, 255, 255, 0.06)'
            }}
            onMouseEnter={handleCardHover}
            onMouseLeave={() => setIsHovered(false)}
        >
            {/* Hover glow effect */}
            <div
                className="absolute inset-0 rounded-2xl opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none"
                style={{ boxShadow: 'rgba(234, 179, 8, 0.15) 0px 0px 0px 1px inset, rgba(234, 179, 8, 0.05) 0px 0px 20px' }}
            />

            {/* King of the Hill Flash Overlay */}
            {isNewKing && (
                <div className="absolute inset-0 z-50 pointer-events-none rounded-2xl animate-flash" />
            )}

            {/* USD1 pill - top right */}
            {((token.mintB === 'USD1ttGY1N17NEEHLmELoaybftRBUSErhqYiQzvEmuB' ||
                token.mintB?.address === 'USD1ttGY1N17NEEHLmELoaybftRBUSErhqYiQzvEmuB' ||
                token.quoteMint === 'USD1ttGY1N17NEEHLmELoaybftRBUSErhqYiQzvEmuB' ||
                token.configInfo?.mintB === 'USD1ttGY1N17NEEHLmELoaybftRBUSErhqYiQzvEmuB')) && (
                    <div className="absolute top-2 right-2 z-20">
                        <div className="flex items-center gap-1 px-1.5 py-0.5 text-[10px] tracking-widest font-extrabold text-black bg-gradient-to-r from-yellow-300 to-yellow-500 rounded-full border border-yellow-200/50 backdrop-blur-md">
                            <img src="/USD1ttGY1N17NEEHLmELoaybftRBUSErhqYiQzvEmuB.webp" className="w-3 h-3 object-contain" alt="USD1" />
                            USD1
                        </div>
                    </div>
                )}

            {/* ===== MOBILE LAYOUT (Vertical Card) ===== */}
            <div className="md:hidden">
                {/* Image - Square aspect with gradient fade */}
                <div className="relative w-full aspect-square overflow-hidden">
                    <img
                        src={getBestImageSource(token)}
                        alt={token.name}
                        className="w-full h-full object-cover transition-all duration-500 group-hover:scale-105"
                        style={{ display: 'block' }}
                        onError={(e) => handleImageError(e, token)}
                    />
                    <div className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-[#0c0c0c] to-transparent" />
                    {/* Share button overlay */}
                    <button
                        onClick={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            e.nativeEvent.stopImmediatePropagation();
                            window.dispatchEvent(new CustomEvent('open-share-modal', {
                                detail: { token, url: `https://Trustfun.xyz/trade/${tokenId}` }
                            }));
                        }}
                        className="absolute top-3 left-3 z-20 w-7 h-7 flex items-center justify-center rounded-full bg-black/50 backdrop-blur-sm border border-white/10 text-gray-400 hover:text-white hover:border-white/30 transition-all duration-200 opacity-0 group-hover:opacity-100"
                        title="Share"
                    >
                        <Share size={12} />
                    </button>
                </div>

                {/* Details below image */}
                <div className="px-3.5 pb-3.5 pt-1 flex flex-col gap-1.5">
                    {/* Symbol + Arrow */}
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2 min-w-0 flex-1">
                            <h3 className="font-serif text-lg text-white tracking-tight truncate leading-tight">
                                ${token.symbol}
                            </h3>
                        </div>
                        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-gray-600 group-hover:text-yellow-500 group-hover:translate-x-0.5 transition-all duration-300 flex-shrink-0">
                            <path d="M5 12h14" /><path d="m12 5 7 7-7 7" />
                        </svg>
                    </div>

                    {/* Token Name */}
                    <p className="text-gray-500 text-[11px] tracking-wide uppercase truncate leading-none -mt-0.5">
                        {token.name && token.name.length > 20 ? token.name.slice(0, 20) + '...' : token.name}
                    </p>

                    {/* Age + Creator */}
                    <div className="flex items-center gap-1.5 min-w-0">
                        <span className="text-gray-600 text-[10px] tracking-wider uppercase flex-shrink-0">
                            {formatTokenAge(token.createdAt || token.created_at || token.launchTime)}
                        </span>
                        {(token.creatorWallet || token.creator) && (
                            <>
                                <span className="text-zinc-700 text-[10px]">•</span>
                                <button
                                    onClick={(e) => {
                                        e.preventDefault();
                                        e.stopPropagation();
                                        router.push(`/profile?address=${token.creatorWallet || token.creator}`);
                                    }}
                                    className="text-yellow-600/70 hover:text-yellow-400 text-[10px] font-mono truncate max-w-[80px] cursor-pointer z-20 hover:underline decoration-yellow-600/40 bg-transparent border-none p-0 transition-colors"
                                >
                                    @{(token.creatorWallet || token.creator).slice(0, 6)}
                                </button>
                            </>
                        )}
                    </div>

                    {/* Divider */}
                    <div className="w-full h-px bg-white/[0.04] my-0.5" />

                    {/* Market Cap + Progress */}
                    <div className="flex flex-col gap-1.5">
                        <div className="flex justify-between items-center">
                            <span className="text-gray-600 text-[10px] uppercase tracking-[0.15em]">MCap</span>
                            <span className="text-yellow-500 text-sm font-medium font-mono tracking-tight">
                                {getMarketCap() || '₹0'}
                            </span>
                        </div>
                        <div className="w-full relative">
                            <div className="w-full bg-white/[0.04] rounded-full h-1.5 relative overflow-hidden">
                                <div
                                    className="h-full rounded-full transition-all duration-700 ease-out"
                                    style={{
                                        width: `${getBondingCurveProgress()}%`,
                                        background: getBondingCurveProgress() > 0
                                            ? 'linear-gradient(90deg, #92400e 0%, #ca8a04 40%, #eab308 70%, #fde047 100%)'
                                            : 'transparent',
                                        boxShadow: getBondingCurveProgress() > 0 ? '0 0 8px rgba(234, 179, 8, 0.3)' : 'none'
                                    }}
                                />
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* ===== DESKTOP LAYOUT (Horizontal Card) ===== */}
            <div className="hidden md:flex flex-row p-[1px] w-full h-full">
                {/* Left side - Image */}
                <div className="flex-shrink-0 mr-3 flex items-start pt-2 pl-2 pb-2">
                    <div className="relative">
                        <img
                            src={getBestImageSource(token)}
                            alt={token.name}
                            className="rounded-lg w-[120px] h-[120px] object-cover flex-shrink-0 grayscale-[0.2] group-hover:grayscale-0 transition-all duration-500"
                            style={{ display: 'block' }}
                            onError={(e) => handleImageError(e, token)}
                        />
                    </div>
                </div>

                {/* Right side - Text content */}
                <div className="p-4 w-full h-full flex items-start justify-center">
                    <div className="card-content flex flex-col h-full w-full justify-between">
                        <div className="flex flex-col gap-0.5 flex-1 min-w-0">
                            {/* Token Symbol */}
                            <div className="min-w-0 flex items-center gap-2">
                                <h3 className="font-serif text-2xl text-white tracking-tight truncate transition-colors duration-300">{token.symbol}</h3>
                            </div>

                            {/* Token Name */}
                            <div className="min-w-0">
                                <h4 className="text-gray-400 text-xs tracking-wide uppercase truncate">
                                    {token.name && token.name.length > 20 ? token.name.slice(0, 20) + '...' : token.name}
                                </h4>
                            </div>

                            {/* Token Age + Share + Creator */}
                            <div className="min-w-0 flex items-center justify-between">
                                <div className="flex items-center gap-1 min-w-0 flex-1">
                                    <span className="text-gray-600 text-[10px] tracking-widest uppercase flex-shrink-0">
                                        {formatTokenAge(token.createdAt || token.created_at || token.launchTime)}
                                    </span>
                                    {(token.creatorWallet || token.creator) && (
                                        <>
                                            <span className="text-zinc-700 text-[10px]">•</span>
                                            <button
                                                onClick={(e) => {
                                                    e.preventDefault();
                                                    e.stopPropagation();
                                                    router.push(`/profile?address=${token.creatorWallet || token.creator}`);
                                                }}
                                                className="text-yellow-500/80 hover:text-yellow-400 text-[10px] font-mono truncate max-w-[80px] cursor-pointer z-20 hover:underline decoration-yellow-500/50 bg-transparent border-none p-0"
                                            >
                                                @{(token.creatorWallet || token.creator).slice(0, 6)}
                                            </button>
                                        </>
                                    )}
                                </div>
                                <button
                                    onClick={(e) => {
                                        e.preventDefault();
                                        e.stopPropagation();
                                        e.nativeEvent.stopImmediatePropagation();
                                        window.dispatchEvent(new CustomEvent('open-share-modal', {
                                            detail: { token, url: `https://Trustfun.xyz/trade/${tokenId}` }
                                        }));
                                    }}
                                    className="text-gray-500 hover:text-white transition-colors p-1 -mr-1 flex-shrink-0"
                                    title="Share"
                                >
                                    <Share size={12} />
                                </button>
                            </div>

                            {/* Market Cap */}
                            <div className="flex-shrink-0">
                                <div className="flex justify-between items-end mb-1">
                                    <span className="text-gray-500 text-[10px] uppercase tracking-widest">Market Cap</span>
                                    <span className="text-yellow-500 text-sm font-medium font-mono">
                                        {getMarketCap() || '$0'}
                                    </span>
                                </div>

                                {/* Progress Bar */}
                                <InstantTooltip content={`${getBondingCurveProgress()}%`}>
                                    <div className="w-full bg-white/5 rounded-full h-2 relative overflow-hidden">
                                        <div
                                            className="h-full rounded-full transition-all duration-700 ease-out"
                                            style={{
                                                width: `${getBondingCurveProgress()}%`,
                                                background: 'linear-gradient(90deg, #ca8a04 0%, #eab308 50%, #fde047 100%)',
                                                boxShadow: '0 0 10px rgba(234, 179, 8, 0.3)'
                                            }}
                                        />
                                    </div>
                                </InstantTooltip>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );

    // Don't make preview cards clickable
    const isPreview = tokenId === 'Preview';

    return isPreview ? (
        cardContent
    ) : (
        <Link
            href={tradePath}
            prefetch
        >
            {cardContent}
        </Link>
    );
};

// Custom comparison function for React.memo to prevent flickering
const arePropsEqual = (prevProps, nextProps) => {
    const prevToken = prevProps.token || {};
    const nextToken = nextProps.token || {};

    // Check if critical visual fields have changed
    const fieldsToCheck = [
        'creatorWallet',
        'creator',
        'address',
        'symbol',
        'name',
        'image',
        'imgUrl',
        'marketCap',
        'progress',
        'bondingCurvePercent',
        'launchTime',
        'createdAt',
        'created_at',
        'placeholderTokenAddress',
        'isNewKing'
    ];

    // If any field changed, return false (trigger re-render)
    for (const field of fieldsToCheck) {
        if (prevToken[field] !== nextToken[field]) {
            return false;
        }
    }

    return true; // Props are effectively equal, skip re-render
};

export default React.memo(TokenCard, arePropsEqual);