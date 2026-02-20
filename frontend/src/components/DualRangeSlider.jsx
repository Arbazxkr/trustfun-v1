import React, { useState, useRef, useEffect, useCallback } from 'react';

const DualRangeSlider = ({ min, max, value, onChange, formatLabel, step = 1, color = 'yellow' }) => {
    // value is [minVal, maxVal]
    const [minVal, maxVal] = value;
    const range = useRef(null);
    const minValRef = useRef(minVal);
    const maxValRef = useRef(maxVal);

    // Convert to percentage
    const getPercent = useCallback(
        (value) => Math.round(((value - min) / (max - min)) * 100),
        [min, max]
    );

    // Determine active track style
    const activeColor = color === 'green' ? '#22c55e' : '#eab308'; // Default to yellow-500 for Trustfun branding

    // Styles
    const trackStyle = {
        background: '#1a1a1a', // Dark track
        height: '6px',
        borderRadius: '999px',
        width: '100%',
        position: 'relative',
    };

    const activeTrackStyle = {
        background: activeColor,
        height: '6px',
        borderRadius: '999px',
        position: 'absolute',
        left: `${getPercent(minVal)}%`,
        width: `${getPercent(maxVal) - getPercent(minVal)}%`,
        zIndex: 1,
    };

    const thumbStyle = {
        position: 'absolute',
        height: '16px',
        width: '16px',
        borderRadius: '50%',
        backgroundColor: '#ffffff', // White handle
        border: `2px solid ${activeColor}`,
        top: '50%',
        transform: 'translate(-50%, -50%)',
        cursor: 'pointer',
        zIndex: 2,
        boxShadow: '0 0 5px rgba(0,0,0,0.5)',
    };

    // Dragging state
    const [isDragging, setIsDragging] = useState(null); // 'min' or 'max'

    const handleMouseDown = (type) => (e) => {
        setIsDragging(type);
        e.preventDefault();
    };

    useEffect(() => {
        const handleMouseMove = (e) => {
            if (!isDragging || !range.current) return;

            const rect = range.current.getBoundingClientRect();
            const percent = Math.min(Math.max((e.clientX - rect.left) / rect.width, 0), 1);
            const rawValue = min + percent * (max - min);

            // Snap to step?
            // const steppedValue = Math.round(rawValue / step) * step; 
            // Just raw for smoothness, round at end if needed
            const newValue = Math.round(rawValue);

            if (isDragging === 'min') {
                const newVal = Math.min(newValue, maxVal - step);
                if (newVal >= min) {
                    onChange([newVal, maxVal]);
                }
            } else {
                const newVal = Math.max(newValue, minVal + step);
                if (newVal <= max) {
                    onChange([minVal, newVal]);
                }
            }
        };

        const handleMouseUp = () => {
            setIsDragging(null);
        };

        if (isDragging) {
            document.addEventListener('mousemove', handleMouseMove);
            document.addEventListener('mouseup', handleMouseUp);
            // Touch events too
            document.addEventListener('touchmove', (e) => handleMouseMove(e.touches[0]));
            document.addEventListener('touchend', handleMouseUp);
        }

        return () => {
            document.removeEventListener('mousemove', handleMouseMove);
            document.removeEventListener('mouseup', handleMouseUp);
            document.removeEventListener('touchmove', handleMouseMove);
            document.removeEventListener('touchend', handleMouseUp);
        };
    }, [isDragging, minVal, maxVal, min, max, step, onChange]);

    return (
        <div className="w-full py-2 select-none touch-none">
            {/* Label Row */}
            <div className="flex justify-between text-[10px] text-gray-400 font-mono mb-2 uppercase tracking-wide">
                <span>{formatLabel ? formatLabel(minVal) : minVal}</span>
                <span>{formatLabel ? formatLabel(maxVal) : maxVal}{maxVal >= max ? '+' : ''}</span>
            </div>

            <div className="relative h-4 flex items-center" ref={range}>
                {/* Track Background */}
                <div style={trackStyle} />

                {/* Active Range */}
                <div style={activeTrackStyle} />

                {/* Min Thumb */}
                <div
                    style={{ ...thumbStyle, left: `${getPercent(minVal)}%` }}
                    onMouseDown={handleMouseDown('min')}
                    onTouchStart={handleMouseDown('min')}
                />

                {/* Max Thumb */}
                <div
                    style={{ ...thumbStyle, left: `${getPercent(maxVal)}%` }}
                    onMouseDown={handleMouseDown('max')}
                    onTouchStart={handleMouseDown('max')}
                />
            </div>

            {/* Min/Max Labels below (optional, normally pump.fun puts exact inputs below) */}
        </div>
    );
};

export default DualRangeSlider;
