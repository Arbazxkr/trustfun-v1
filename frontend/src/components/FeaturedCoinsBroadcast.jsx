"use client";
import React, { useEffect, useState, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { FaCopy, FaShareAlt, FaUsers, FaComments } from 'react-icons/fa';
import { ChefHat, Crown } from 'lucide-react';
const globeIcon = '/globe.svg';
const xIcon = '/x-social-media-white-icon.svg';
const telegramIcon = '/icons8-telegram-logo.svg';
import toast from 'react-hot-toast';
import apiClient from '../services/apiClient';

// Token Card Component
const Card = ({ token, isActive, router, onClick }) => {
  const formatRelativeTime = (dateString) => {
    if (!dateString) return 'N/A';
    const now = new Date();
    const date = new Date(dateString);
    const diffInHours = Math.floor((now - date) / (1000 * 60 * 60));
    if (diffInHours < 24) return `${diffInHours}h ago`;
    const diffInDays = Math.floor(diffInHours / 24);
    return `${diffInDays}d ago`;
  };

  const formatMarketCap = (value) => {
    if (!value || typeof value !== 'number') return 'N/A';
    if (value >= 1000000) return `$${(value / 1000000).toFixed(2)}M`;
    if (value >= 1000) return `$${(value / 1000).toFixed(1)}K`;
    return `$${value.toFixed(0)}`;
  };

  const formatPrice = (price) => {
    if (!price || typeof price !== 'number') return 'N/A';
    if (price < 0.0001) return `$${price.toExponential(2)}`;
    if (price < 0.01) return `$${price.toFixed(6)}`;
    if (price < 1) return `$${price.toFixed(4)}`;
    return `$${price.toFixed(2)}`;
  };

  const handleCardClick = () => {
    if (isActive) {
      // Only navigate if this is the center card
      if (token?.address) {
        router.replace(`/trade/${token.address}`);
      }
    } else {
      // If not center card, bring it to center
      onClick();
    }
  };

  const handleCopyAddress = (e) => {
    e.stopPropagation();
    if (token?.address) {
      navigator.clipboard.writeText(token.address);
      toast.success('Address copied to clipboard!');
    }
  };

  const handleShare = (e) => {
    e.stopPropagation();
    if (token?.address) {
      const shareUrl = `${window.location.origin}/trade/${token.address}`;
      navigator.clipboard.writeText(shareUrl);
      toast.success('Share link copied to clipboard!');
    }
  };

  const getBestImageSource = (token) => {
    if (token?.imgUrl) return token.imgUrl;  // Raydium API field
    if (token?.image) return token.image;
    if (token?.website) return `${token.website}/logo.png`;
    return '/default-token-logo.png'; // Fallback image
  };

  const handleImageError = (e, token) => {
    e.target.src = getBestImageSource(token);
  };

  return (
    <div
      className={`w-full bg-black/50 backdrop-blur-md border border-cyan-400/30 rounded-xl p-3 shadow-[0_0_24px_#00FFFF22] select-none relative cursor-pointer transition-all duration-300 ${isActive ? 'opacity-100' : 'opacity-30'} inline-flex flex-col`}
      onClick={handleCardClick}
    >
      {/* Compact Token Info Card - Top Section */}
      <div className="flex items-center gap-3">
        <img
          src={getBestImageSource(token)}
          alt={token?.symbol}
          className="w-12 h-12 sm:w-16 sm:h-16 lg:w-20 lg:h-20 rounded-lg object-cover ring-2 ring-cyan-400/40"
          onError={(e) => handleImageError(e, token)}
        />
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <span className="text-white font-bold truncate">{token?.name || 'Unknown Token'}</span>
            <span className="text-cyan-400 font-mono">${token?.symbol || 'TKN'}</span>
          </div>
          <div className="flex items-center gap-2 text-xs text-gray-300 mt-0.5">
            <span className="font-mono">{token?.address ? `${token.address.slice(0, 4)}...${token.address.slice(-4)}` : 'N/A'}</span>
            {token?.address && (
              <button
                className="p-1 rounded-md bg-cyan-400/10 text-cyan-300 hover:bg-cyan-400/20 border border-cyan-400/30"
                onClick={(e) => {
                  e.stopPropagation();
                  handleCopyAddress();
                }}
                title="Copy token address"
              >
                <FaCopy size={12} />
              </button>
            )}
            <button
              className="p-1 rounded-md bg-cyan-400/10 text-cyan-300 hover:bg-cyan-400/20 border border-cyan-400/30"
              onClick={(e) => {
                e.stopPropagation();
                handleShare();
              }}
              title="Share on X"
            >
              <FaShareAlt size={12} />
            </button>
          </div>
          {/* Social icons */}
          <div className="mt-1 flex items-center gap-2">
            {token?.website && (
              <a
                href={token.website}
                target="_blank"
                rel="noopener noreferrer"
                title="Website"
                className="social-link"
                onClick={(e) => e.stopPropagation()}
                onMouseDown={(e) => e.stopPropagation()}
              >
                <svg width="16" height="16" viewBox="0 0 10 11" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-4 h-4 opacity-80 hover:opacity-100 transition-opacity duration-75">
                  <path d="M6.85703 5.4998C6.85703 5.92906 6.83383 6.34285 6.79322 6.73731H3.20834C3.1658 6.34285 3.14453 5.92906 3.14453 5.4998C3.14453 5.07055 3.16773 4.65676 3.20834 4.2623H6.79322C6.83576 4.65676 6.85703 5.07055 6.85703 5.4998ZM7.41391 4.2623H9.79416C9.89664 4.65869 9.95078 5.07248 9.95078 5.4998C9.95078 5.92713 9.89664 6.34092 9.79416 6.73731H7.41391C7.45451 6.33898 7.47578 5.9252 7.47578 5.4998C7.47578 5.07441 7.45451 4.66063 7.41391 4.2623ZM9.59113 3.64355H7.33463C7.14127 2.40799 6.75842 1.37352 6.26535 0.712227C7.77936 1.11248 9.01105 2.21076 9.5892 3.64355H9.59113ZM6.70814 3.64355H3.29342C3.41137 2.93973 3.59313 2.31711 3.81549 1.81244C4.01852 1.35611 4.24475 1.02547 4.46324 0.816641C4.6798 0.61168 4.85963 0.549805 5.00078 0.549805C5.14193 0.549805 5.32176 0.61168 5.53832 0.816641C5.75682 1.02547 5.98305 1.35611 6.18607 1.81244C6.41037 2.31518 6.5902 2.93779 6.70814 3.64355ZM2.66693 3.64355H0.41043C0.990508 2.21076 2.22027 1.11248 3.73621 0.712227C3.24314 1.37352 2.86029 2.40799 2.66693 3.64355ZM0.207402 4.2623H2.58766C2.54705 4.66063 2.52578 5.07441 2.52578 5.4998C2.52578 5.9252 2.54705 6.33898 2.58766 6.73731H0.207402C0.104922 6.34092 0.0507812 5.92713 0.0507812 5.4998C0.0507812 5.07248 0.104922 4.65869 0.207402 4.2623ZM3.81549 9.18524C3.59119 8.6825 3.41137 8.05988 3.29342 7.35606H6.70814C6.5902 8.05988 6.40844 8.6825 6.18607 9.18524C5.98305 9.64156 5.75682 9.97221 5.53832 10.181C5.32176 10.3879 5.14193 10.4498 5.00078 10.4498C4.85963 10.4498 4.6798 10.3879 4.46324 10.183C4.24475 9.97414 4.01852 9.6435 3.81549 9.18717V9.18524ZM2.66693 7.35606C2.86029 8.59162 3.24314 9.62609 3.73621 10.2874C2.22027 9.88713 0.990508 8.78885 0.41043 7.35606H2.66693ZM9.59113 7.35606C9.01105 8.78885 7.78129 9.88713 6.26729 10.2874C6.76035 9.62609 7.14127 8.59162 7.33656 7.35606H9.59113Z" fill="currentColor"></path>
                </svg>
              </a>
            )}
            {token?.twitter && (
              <a
                href={token.twitter}
                target="_blank"
                rel="noopener noreferrer"
                title="Twitter"
                className="social-link"
                onClick={(e) => e.stopPropagation()}
                onMouseDown={(e) => e.stopPropagation()}
              >
                <svg width="16" height="16" viewBox="0 0 10 9" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-4 h-4 opacity-80 hover:opacity-100 transition-opacity duration-75">
                  <path fillRule="evenodd" clipRule="evenodd" d="M0.298338 0.078125L3.94692 4.95664L0.275391 8.92302H1.10172L4.31621 5.4504L6.91333 8.92302H9.72539L5.87152 3.77014L9.28912 0.078125H8.46282L5.5024 3.27638L3.11038 0.078125H0.298338ZM1.51352 0.686805H2.80538L8.51002 8.31428H7.21815L1.51352 0.686805Z" fill="currentColor"></path>
                </svg>
              </a>
            )}
            {token?.telegram && (
              <a
                href={token.telegram}
                target="_blank"
                rel="noopener noreferrer"
                title="Telegram"
                className="social-link"
                onClick={(e) => e.stopPropagation()}
                onMouseDown={(e) => e.stopPropagation()}
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-4 h-4 opacity-80 hover:opacity-100 transition-opacity duration-75">
                  <path d="M22 2L11 13" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                  <path d="M22 2L15 22L11 13L2 9L22 2Z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </a>
            )}
          </div>
        </div>
      </div>

      {/* Stats Grid - Middle Section */}
      <div className="grid grid-cols-2 gap-3 mt-2 text-xs">
        <div>
          <span className="block text-gray-400">Created</span>
          <span className="text-indigo-400">{token?.createdAt ? formatRelativeTime(token.createdAt) : 'N/A'}</span>
        </div>
        <div>
          <span className="block text-gray-400">Price USD</span>
          <span className="font-semibold text-white">${formatPrice(token?.price)}</span>
        </div>
        <div>
          <span className="block text-gray-400">Market Cap</span>
          <span className="font-semibold text-white">{formatMarketCap(token?.marketCap)}</span>
        </div>
        <div>
          <span className="block text-white text-[11px]">24h Volume</span>
          <span className="text-purple-400">{formatMarketCap(token?.volume24h || 0)}</span>
        </div>
      </div>

      {/* Progress Bar - Bottom Section */}
      <div className="mt-2">
        <div className="flex justify-between items-center mb-1">
          <span className="text-gray-400 text-sm font-medium">Progress</span>
          <span className="text-sm font-bold" style={{ color: '#8bfff1' }}>{Math.round(token?.bondingCurvePercent || 0)}%</span>
        </div>
        <div className="h-2 bg-black/40 rounded-lg overflow-hidden relative">
          <div
            className="h-2 rounded-lg transition-all duration-300"
            style={{
              width: `${Math.min(token?.bondingCurvePercent || 0, 100)}%`,
              background: 'linear-gradient(90deg, #9945FF 0%, #8bfff1 100%)',
              boxShadow: '0 0 8px #9945FF66, 0 0 16px #8bfff144'
            }}
          />
        </div>
      </div>

      {/* Compact analytics & metrics row under progress */}
      <div className="flex items-center justify-between mt-2 text-[12px] text-[#FFB380] leading-none">
        {/* Holders */}
        <div className="flex items-center gap-1 min-w-0">
          <span className="font-semibold text-white/90">{token?.holders ?? 0}</span>
          <FaUsers size={14} />
        </div>
        {/* Dev percent */}
        <div className="flex items-center gap-1">
          <span className="font-semibold text-white/90">{`${Math.round(token?.devHoldPercent || 0)}%`}</span>
          <ChefHat size={14} className="text-[#FFB380]" />
        </div>
        {/* Top 10 holders percent */}
        <div className="flex items-center gap-1">
          <span className="font-semibold text-white/90">{`${Math.round(token?.top10HolderPercent || 0)}%`}</span>
          <Crown size={14} />
        </div>
        {/* Comments */}
        <div className="flex items-center gap-1">
          <span className="font-semibold text-white/90">{0}</span>
          <FaComments size={14} />
        </div>
      </div>
    </div>
  );
};

const FeaturedCoinsBroadcast = () => {
  const [coins, setCoins] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const router = useRouter();
  const containerRef = useRef(null);

  // Touch/swipe state
  const [touchStart, setTouchStart] = useState(null);
  const [touchEnd, setTouchEnd] = useState(null);
  const [isDragging, setIsDragging] = useState(false);

  // Detect Safari for fallback handling
  const isSafari = typeof window !== 'undefined' && /^((?!chrome|android).)*safari/i.test(navigator.userAgent);

  // Minimum swipe distance (in px)
  const minSwipeDistance = 50;

  useEffect(() => {
    const fetchAllTokens = async () => {
      try {
        setIsLoading(true);
        const pageSize = 100;
        let offset = 0;
        const aggregated = [];

        while (true) {
          const response = await apiClient.get(`/tokens?sort=recent&limit=${pageSize}&offset=${offset}`);
          const batch = response?.data;
          if (!Array.isArray(batch) || batch.length === 0) break;
          aggregated.push(...batch);
          if (batch.length < pageSize) break;
          offset += pageSize;
        }

        const processed = aggregated.map((t) => ({
          _id: t._id,
          name: t.name || t.symbol || 'Unknown Token',
          symbol: t.symbol || 'TKN',
          address: t.address || t.contractAddress || t.placeholderTokenAddress,
          price: t.price || t.currentPrice || 0,
          priceChange24h: t.priceChange24h || 0,
          marketCap: t.marketCap || 0,
          holders: t.holderCount || t.totalHolders || 0,
          createdAt: t.createdAt || new Date().toISOString(),
          image: t.image || null,
          website: t.website || t.links?.website,
          twitter: t.twitter || t.links?.twitter,
          telegram: t.telegram || t.links?.telegram,
          rank: t.rank || 0,
          volume24h: t.volume24h || 0,
          bondingCurvePercent: t.bondingCurvePercent || 0,
        }));

        setCoins(processed);
      } catch (error) {
        console.error('Error fetching tokens:', error);
        setCoins([]);
      } finally {
        setIsLoading(false);
      }
    };

    fetchAllTokens();
  }, []);

  const handleCardClick = (clickedIndex) => {
    setCurrentIndex(clickedIndex);
  };

  // Touch event handlers for mobile swipe
  const onTouchStart = (e) => {
    e.preventDefault();
    setTouchEnd(null);
    setTouchStart(e.targetTouches[0].clientX);
    setIsDragging(true);
  };

  const onTouchMove = (e) => {
    e.preventDefault();
    setTouchEnd(e.targetTouches[0].clientX);
  };

  const onTouchEnd = (e) => {
    e.preventDefault();
    setIsDragging(false);
    if (!touchStart || !touchEnd) return;

    const distance = touchStart - touchEnd;
    const isLeftSwipe = distance > minSwipeDistance;
    const isRightSwipe = distance < -minSwipeDistance;

    if (isLeftSwipe && currentIndex < coins.length - 1) {
      // Swipe left - go to next card (but not beyond last)
      setCurrentIndex(currentIndex + 1);
    } else if (isRightSwipe && currentIndex > 0) {
      // Swipe right - go to previous card (but not beyond first)
      setCurrentIndex(currentIndex - 1);
    }
  };

  // Mouse drag handlers for desktop
  const onMouseDown = (e) => {
    e.preventDefault();
    setTouchEnd(null);
    setTouchStart(e.clientX);
    setIsDragging(true);
  };

  const onMouseMove = (e) => {
    if (isDragging) {
      e.preventDefault();
      setTouchEnd(e.clientX);
    }
  };

  const onMouseUp = (e) => {
    e.preventDefault();
    setIsDragging(false);
    if (!touchStart || !touchEnd) return;

    const distance = touchStart - touchEnd;
    const isLeftSwipe = distance > minSwipeDistance;
    const isRightSwipe = distance < -minSwipeDistance;

    if (isLeftSwipe && currentIndex < coins.length - 1) {
      setCurrentIndex(currentIndex + 1);
    } else if (isRightSwipe && currentIndex > 0) {
      setCurrentIndex(currentIndex - 1);
    }
  };

  // Prevent text selection during drag
  useEffect(() => {
    if (isDragging) {
      document.body.style.userSelect = 'none';
    } else {
      document.body.style.userSelect = 'auto';
    }

    return () => {
      document.body.style.userSelect = 'auto';
    };
  }, [isDragging]);

  return (
    <div className="w-full max-w-7xl mx-auto px-4 py-8">
      {/* Header removed per request */}

      {isLoading ? (
        <div className="flex justify-center items-center h-64">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500"></div>
        </div>
      ) : !Array.isArray(coins) || coins.length === 0 ? (
        <div className="text-center text-gray-400 py-12">
          <p>No featured coins available at the moment.</p>
        </div>
      ) : (
        <div className="relative">
          {/* Carousel Container */}
          <div
            ref={containerRef}
            className="relative w-full min-h-[450px] xl:min-h-[350px] 2xl:min-h-[450px]"
            style={{
              perspective: '1000px',
              perspectiveOrigin: '50% 50%',
              WebkitPerspective: '1000px',
              WebkitPerspectiveOrigin: '50% 50%'
            }}
          >
            <div
              className="absolute inset-0 flex items-center justify-center z-10"
              style={{
                transformStyle: 'preserve-3d',
                touchAction: 'pan-y',
                WebkitUserSelect: 'none',
                userSelect: 'none',
                WebkitTouchCallout: 'none'
              }}
              onTouchStart={onTouchStart}
              onTouchMove={onTouchMove}
              onTouchEnd={onTouchEnd}
              onMouseDown={onMouseDown}
              onMouseMove={onMouseMove}
              onMouseUp={onMouseUp}
              onMouseLeave={onMouseUp}
            >
              {/* Placeholder divs for 3D space - exactly like heaven.xyz */}
              <div className="flex w-full h-full pointer-events-none">
                {Array.from({ length: 40 }, (_, i) => (
                  <div key={i} className="flex-none w-full h-full"></div>
                ))}
              </div>

              {/* Cards */}
              {coins.map((coin, index) => {
                const isActive = index === currentIndex;
                const isLeft = index < currentIndex;
                const isRight = index > currentIndex;

                // Only show cards within a reasonable range to prevent stacking
                const distance = Math.abs(index - currentIndex);
                if (distance > 3) {
                  return null; // Hide cards that are too far away
                }

                let transform = '';
                let opacity = 1;
                let zIndex = 50;

                // Safari detection for transform compatibility
                const isSafari = /^((?!chrome|android).)*safari/i.test(navigator.userAgent);

                if (isActive) {
                  transform = 'translateX(0px) translateZ(0px) rotateY(0deg) scale(1)';
                  opacity = 1;
                  zIndex = 50;
                } else if (isRight) {
                  const distance = index - currentIndex;
                  if (distance === 1) {
                    transform = isSafari
                      ? 'translateX(300px) scale(0.9)'
                      : 'translateX(480px) translateZ(-60px) rotateY(-45deg) scale(1)';
                  } else if (distance === 2) {
                    transform = isSafari
                      ? 'translateX(600px) scale(0.8)'
                      : 'translateX(1170px) translateZ(-96px) rotateY(-60deg) scale(1)';
                  } else if (distance === 3) {
                    transform = isSafari
                      ? 'translateX(900px) scale(0.7)'
                      : 'translateX(1440px) translateZ(-144px) rotateY(-75deg) scale(1)';
                  } else {
                    return null; // Hide cards beyond distance 3
                  }
                  opacity = 1;
                  zIndex = 50;
                } else if (isLeft) {
                  const distance = currentIndex - index;
                  if (distance === 1) {
                    transform = isSafari
                      ? 'translateX(-300px) scale(0.9)'
                      : 'translateX(-480px) translateZ(-60px) rotateY(45deg) scale(1)';
                  } else if (distance === 2) {
                    transform = isSafari
                      ? 'translateX(-600px) scale(0.8)'
                      : 'translateX(-1170px) translateZ(-96px) rotateY(60deg) scale(1)';
                  } else if (distance === 3) {
                    transform = isSafari
                      ? 'translateX(-900px) scale(0.7)'
                      : 'translateX(-1440px) translateZ(-144px) rotateY(75deg) scale(1)';
                  } else {
                    return null; // Hide cards beyond distance 3
                  }
                  opacity = 1;
                  zIndex = 50;
                }

                return (
                  <div
                    key={coin._id || coin.address || index}
                    className="absolute transition-all z-[50] duration-700 ease-out w-[342px] h-[352px] lg:w-[300px] lg:h-[300px] xl:w-[350px] xl:h-[350px] 2xl:w-[400px] 2xl:h-[400px] overflow-hidden group cursor-pointer"
                    style={{
                      transformStyle: 'preserve-3d',
                      WebkitTransformStyle: 'preserve-3d',
                      WebkitBackfaceVisibility: 'hidden',
                      backfaceVisibility: 'hidden',
                      transform,
                      opacity
                    }}
                  >
                    <Card
                      token={coin}
                      isActive={isActive}
                      router={router}
                      onClick={() => handleCardClick(index)}
                    />
                  </div>
                );
              })}
            </div>
          </div>

          {/* Navigation removed - only carousel remains */}
        </div>
      )}
    </div>
  );
};

export default FeaturedCoinsBroadcast;