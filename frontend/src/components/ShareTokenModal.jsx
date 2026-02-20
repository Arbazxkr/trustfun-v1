import React, { useState, useRef, useCallback } from 'react';
import { X, Copy, Share2, Download, Send } from 'lucide-react';
import toast from 'react-hot-toast';

export default function ShareTokenModal({ isOpen, onClose, tokenAddress, tokenSymbol }) {
    const [dragY, setDragY] = useState(0);
    const [isDragging, setIsDragging] = useState(false);
    const [isClosing, setIsClosing] = useState(false);
    const dragStartY = useRef(0);
    const modalRef = useRef(null);

    if (!isOpen) return null;

    const shareUrl = `https://Trustfun.xyz/trade/${tokenAddress}`;
    const ogImageUrl = `https://Trustfun.xyz/trade/${tokenAddress}/opengraph-image`;

    const DISMISS_THRESHOLD = 120;

    const handleClose = () => {
        setIsClosing(true);
        setTimeout(() => {
            setIsClosing(false);
            setDragY(0);
            onClose();
        }, 250);
    };

    // Touch handlers
    const handleTouchStart = (e) => {
        dragStartY.current = e.touches[0].clientY;
        setIsDragging(true);
    };

    const handleTouchMove = (e) => {
        if (!isDragging) return;
        const currentY = e.touches[0].clientY;
        const diff = currentY - dragStartY.current;
        // Only allow downward drag
        if (diff > 0) {
            setDragY(diff);
        }
    };

    const handleTouchEnd = () => {
        setIsDragging(false);
        if (dragY > DISMISS_THRESHOLD) {
            handleClose();
        } else {
            setDragY(0);
        }
    };

    // Mouse handlers (for desktop testing)
    const handleMouseDown = (e) => {
        // Only on the drag handle area
        if (e.target.closest('.drag-handle')) {
            dragStartY.current = e.clientY;
            setIsDragging(true);
        }
    };

    const handleMouseMove = (e) => {
        if (!isDragging) return;
        const diff = e.clientY - dragStartY.current;
        if (diff > 0) {
            setDragY(diff);
        }
    };

    const handleMouseUp = () => {
        if (!isDragging) return;
        setIsDragging(false);
        if (dragY > DISMISS_THRESHOLD) {
            handleClose();
        } else {
            setDragY(0);
        }
    };

    const handleCopyLink = () => {
        navigator.clipboard.writeText(shareUrl);
        toast.success('Link copied to clipboard!', {
            style: {
                background: 'rgba(20, 20, 20, 0.95)',
                color: '#EAB308',
                border: '1px solid rgba(234, 179, 8, 0.2)',
                borderRadius: '12px',
                fontWeight: 600,
            },
            iconTheme: {
                primary: '#EAB308',
                secondary: '#000',
            },
        });
    };

    const handleDownload = async () => {
        try {
            const response = await fetch(ogImageUrl);
            const blob = await response.blob();
            const url = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `${tokenSymbol || 'token'}-share.png`;
            document.body.appendChild(a);
            a.click();
            window.URL.revokeObjectURL(url);
            document.body.removeChild(a);
            toast.success('Image downloaded!');
        } catch (error) {
            console.error('Download failed:', error);
            toast.error('Failed to download image');
        }
    };

    // Calculate backdrop opacity based on drag
    const backdropOpacity = Math.max(0, 1 - dragY / 400);
    const modalTranslateY = isClosing ? '100%' : `${dragY}px`;

    return (
        <div
            className={`fixed inset-0 z-[100] flex items-end md:items-center justify-center sm:p-4 ${isClosing ? '' : 'animate-fadeIn'}`}
            style={{
                backgroundColor: `rgba(0, 0, 0, ${0.6 * backdropOpacity})`,
                backdropFilter: `blur(${8 * backdropOpacity}px)`,
                WebkitBackdropFilter: `blur(${8 * backdropOpacity}px)`,
            }}
            onClick={handleClose}
            onMouseMove={handleMouseMove}
            onMouseUp={handleMouseUp}
            onMouseLeave={handleMouseUp}
        >
            <div
                ref={modalRef}
                className={`w-full max-w-md bg-[#1c1c1e] md:rounded-[32px] rounded-t-[32px] border border-white/10 shadow-2xl overflow-hidden relative ${isClosing ? '' : 'animate-slideUp'}`}
                style={{
                    transform: `translateY(${modalTranslateY})`,
                    transition: isDragging ? 'none' : 'transform 0.3s cubic-bezier(0.16, 1, 0.3, 1)',
                }}
                onClick={(e) => e.stopPropagation()}
                onTouchStart={handleTouchStart}
                onTouchMove={handleTouchMove}
                onTouchEnd={handleTouchEnd}
                onMouseDown={handleMouseDown}
            >
                {/* Mobile Drag Handle */}
                <div className="drag-handle w-full flex justify-center pt-3 pb-1 md:hidden cursor-grab active:cursor-grabbing touch-none">
                    <div
                        className="w-12 h-1.5 rounded-full transition-colors duration-200"
                        style={{
                            backgroundColor: dragY > DISMISS_THRESHOLD
                                ? 'rgba(234, 179, 8, 0.6)'
                                : 'rgba(115, 115, 115, 0.5)'
                        }}
                    />
                </div>

                {/* Header / Preview */}
                <div className="p-4 pb-2 flex flex-col items-center gap-3">
                    <div className="w-full aspect-[1.91/1] rounded-2xl overflow-hidden shadow-2xl border border-white/10 relative bg-[#0a0a0a]">
                        <img
                            src={ogImageUrl}
                            alt="Preview"
                            className="w-full h-full object-cover"
                            onError={(e) => { e.target.style.display = 'none'; }}
                        />
                    </div>
                    <div className="text-center">
                        <h3 className="text-white font-semibold text-xl tracking-tight">Sharing ${tokenSymbol}</h3>
                        <p className="text-neutral-400 text-sm mt-0.5">trustfun.xyz</p>
                    </div>
                </div>

                {/* Horizontal Apps Row */}
                <div className="px-6 py-6 overflow-x-auto scrollbar-hide flex gap-4 md:gap-6 border-b border-white/5">
                    {/* X */}
                    <button
                        onClick={() => {
                            const text = `Check out $${tokenSymbol} on Trustfun! 🚀\n\n${shareUrl}`;
                            window.open(`https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}`, '_blank');
                        }}
                        className="flex flex-col items-center gap-2 min-w-[70px] group"
                    >
                        <div className="w-[60px] h-[60px] rounded-xl bg-black flex items-center justify-center border border-white/10 shadow-lg group-active:scale-95 transition-transform">
                            <img src="/x-social-media-white-icon.svg" alt="X" className="w-6 h-6" />
                        </div>
                        <span className="text-[11px] font-medium text-white tracking-wide">X</span>
                    </button>

                    {/* Telegram */}
                    <button
                        onClick={() => {
                            const text = `Check out $${tokenSymbol} on Trustfun! 🚀\n\n${shareUrl}`;
                            window.open(`https://t.me/share/url?url=${encodeURIComponent(shareUrl)}&text=${encodeURIComponent(text)}`, '_blank');
                        }}
                        className="flex flex-col items-center gap-2 min-w-[70px] group"
                    >
                        <div className="w-[60px] h-[60px] rounded-xl bg-[#229ED9] flex items-center justify-center shadow-lg group-active:scale-95 transition-transform">
                            <Send size={28} className="text-white ml-[-2px] mt-[2px]" />
                        </div>
                        <span className="text-[11px] font-medium text-white tracking-wide">Telegram</span>
                    </button>

                    {/* WhatsApp */}
                    <button
                        onClick={() => {
                            const text = `Check out $${tokenSymbol} on Trustfun! 🚀\n\n${shareUrl}`;
                            window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank');
                        }}
                        className="flex flex-col items-center gap-2 min-w-[70px] group"
                    >
                        <div className="w-[60px] h-[60px] rounded-xl bg-[#25D366] flex items-center justify-center shadow-lg group-active:scale-95 transition-transform">
                            <img src="https://upload.wikimedia.org/wikipedia/commons/6/6b/WhatsApp.svg" alt="WA" className="w-8 h-8" />
                        </div>
                        <span className="text-[11px] font-medium text-white tracking-wide">WhatsApp</span>
                    </button>

                    {/* Reddit */}
                    <button
                        onClick={() => {
                            const title = `Check out $${tokenSymbol} on Trustfun! 🚀`;
                            window.open(`https://www.reddit.com/submit?url=${encodeURIComponent(shareUrl)}&title=${encodeURIComponent(title)}`, '_blank');
                        }}
                        className="flex flex-col items-center gap-2 min-w-[70px] group"
                    >
                        <div className="w-[60px] h-[60px] rounded-xl bg-[#FF4500] flex items-center justify-center shadow-lg group-active:scale-95 transition-transform">
                            <Share2 size={28} className="text-white" />
                        </div>
                        <span className="text-[11px] font-medium text-white tracking-wide">Reddit</span>
                    </button>
                </div>

                {/* Vertical Actions List */}
                <div className="p-4 flex flex-col gap-3 bg-[#121212]/30">
                    <button
                        onClick={handleCopyLink}
                        className="w-full bg-[#2c2c2e] hover:bg-[#3a3a3c] active:bg-[#48484a] text-white p-4 rounded-xl flex items-center justify-between font-medium transition-colors group"
                    >
                        <span className="flex items-center gap-3 text-base">
                            Copy Link
                        </span>
                        <Copy size={20} className="text-neutral-400 group-hover:text-white transition-colors" />
                    </button>

                    <button
                        onClick={handleDownload}
                        className="w-full bg-[#2c2c2e] hover:bg-[#3a3a3c] active:bg-[#48484a] text-white p-4 rounded-xl flex items-center justify-between font-medium transition-colors group"
                    >
                        <span className="flex items-center gap-3 text-base">
                            Save Image
                        </span>
                        <Download size={20} className="text-neutral-400 group-hover:text-white transition-colors" />
                    </button>
                </div>

                {/* Close Button (Mobile) */}
                <div className="p-4 pt-0 md:hidden bg-[#121212]/30">
                    <button onClick={handleClose} className="w-full py-4 text-center font-semibold text-lg text-white bg-transparent">
                        Cancel
                    </button>
                </div>

                {/* Close Icon (Desktop) */}
                <button
                    onClick={handleClose}
                    className="absolute top-4 right-4 p-2 bg-[#2c2c2e] rounded-full text-neutral-400 hover:text-white transition-colors hidden md:block"
                >
                    <X size={16} />
                </button>
            </div>

            <style jsx>{`
                @keyframes fadeIn {
                    from { opacity: 0; }
                    to { opacity: 1; }
                }
                @keyframes slideUp {
                    from { transform: translateY(100%); opacity: 0; }
                    to { transform: translateY(0); opacity: 1; }
                }
                .animate-fadeIn { animation: fadeIn 0.2s ease-out; }
                .animate-slideUp { animation: slideUp 0.3s cubic-bezier(0.16, 1, 0.3, 1); }
            `}</style>
        </div>
    );
}
