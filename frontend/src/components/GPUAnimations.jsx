"use client";

import React, { memo, useCallback } from 'react';
import { motion } from 'framer-motion';

// Core 60fps GPU-accelerated animation utilities

// Optimized motion component with GPU acceleration
export const GPUAnimated = memo(({
  children,
  className = '',
  initial = { opacity: 0 },
  animate = { opacity: 1 },
  transition = { duration: 0.3, ease: [0.25, 0.46, 0.45, 0.94] },
  ...props
}) => (
  <motion.div
    className={`gpu-accelerated ${className}`}
    initial={initial}
    animate={animate}
    transition={transition}
    style={{
      willChange: 'transform, opacity',
      backfaceVisibility: 'hidden',
      transform: 'translate3d(0, 0, 0)'
    }}
    {...props}
  >
    {children}
  </motion.div>
));

// Optimized button with 60fps hover effects
export const GPUButton = memo(({
  children,
  onClick,
  variant = 'primary',
  className = '',
  disabled = false,
  ...props
}) => {
  const handleClick = useCallback((e) => {
    if (!disabled && onClick) {
      onClick(e);
    }
  }, [disabled, onClick]);

  const variants = {
    primary: 'bg-gradient-to-r from-accent to-purple-500 hover:from-accent/80 hover:to-purple-500/80 text-white',
    secondary: 'bg-gray-800 hover:bg-gray-700 text-white border border-gray-600',
    ghost: 'bg-transparent hover:bg-white/10 text-white border border-white/20'
  };

  return (
    <motion.button
      className={`gpu-accelerated px-4 py-2 rounded-lg font-semibold transition-all duration-300 focus:outline-none focus:ring-2 focus:ring-accent/50 focus:ring-offset-2 focus:ring-offset-black disabled:opacity-50 disabled:cursor-not-allowed ${variants[variant]} ${className}`}
      onClick={handleClick}
      disabled={disabled}
      whileHover={{
        scale: disabled ? 1 : 1.02,
        transition: { duration: 0.2, ease: [0.25, 0.46, 0.45, 0.94] }
      }}
      whileTap={{
        scale: disabled ? 1 : 0.98,
        transition: { duration: 0.1, ease: [0.25, 0.46, 0.45, 0.94] }
      }}
      style={{
        willChange: 'transform',
        backfaceVisibility: 'hidden',
        transform: 'translate3d(0, 0, 0)'
      }}
      {...props}
    >
      {children}
    </motion.button>
  );
});

// Optimized card with smooth hover effects
export const GPUCard = memo(({
  children,
  className = '',
  hover = true,
  glow = false,
  ...props
}) => (
  <motion.div
    className={`gpu-accelerated relative overflow-hidden rounded-lg bg-gray-900/50 backdrop-blur-sm border border-gray-800/50 cursor-pointer ${glow ? 'hover:shadow-lg hover:shadow-accent/20' : 'hover:shadow-lg hover:shadow-gray-900/50'} ${className}`}
    whileHover={hover ? {
      scale: 1.02,
      y: -2,
      borderColor: 'rgba(139, 255, 241, 0.3)',
      transition: { duration: 0.3, ease: [0.25, 0.46, 0.45, 0.94] }
    } : {}}
    whileTap={{ scale: 0.98 }}
    style={{
      willChange: 'transform, border-color',
      backfaceVisibility: 'hidden',
      transform: 'translate3d(0, 0, 0)'
    }}
    {...props}
  >
    {/* Shine effect */}
    <motion.div
      className="absolute inset-0 bg-gradient-to-r from-transparent via-white/5 to-transparent -translate-x-full"
      animate={{
        translateX: ['-100%', '100%']
      }}
      transition={{
        duration: 2,
        repeat: Infinity,
        repeatDelay: 3,
        ease: 'easeInOut'
      }}
      style={{
        willChange: 'transform'
      }}
    />
    <div className="relative z-10">
      {children}
    </div>
  </motion.div>
));

// Optimized fade in animation
export const GPUFadeIn = memo(({
  children,
  delay = 0,
  direction = 'up',
  distance = 20,
  className = '',
  ...props
}) => {
  const directions = {
    up: { y: distance },
    down: { y: -distance },
    left: { x: distance },
    right: { x: -distance },
    none: {}
  };

  return (
    <motion.div
      className={`gpu-accelerated ${className}`}
      initial={{
        opacity: 0,
        transform: `translate3d(${directions[direction].x || 0}px, ${directions[direction].y || 0}px, 0px)`
      }}
      animate={{
        opacity: 1,
        transform: 'translate3d(0px, 0px, 0px)'
      }}
      transition={{
        duration: 0.4,
        delay,
        ease: [0.25, 0.46, 0.45, 0.94]
      }}
      style={{
        willChange: 'transform, opacity',
        backfaceVisibility: 'hidden'
      }}
      {...props}
    >
      {children}
    </motion.div>
  );
});

// Optimized scale in animation
export const GPUScaleIn = memo(({
  children,
  delay = 0,
  scale = 0.8,
  className = '',
  ...props
}) => (
  <motion.div
    className={`gpu-accelerated ${className}`}
    initial={{
      opacity: 0,
      transform: `scale3d(${scale}, ${scale}, ${scale})`
    }}
    animate={{
      opacity: 1,
      transform: 'scale3d(1, 1, 1)'
    }}
    transition={{
      duration: 0.4,
      delay,
      ease: [0.25, 0.46, 0.45, 0.94]
    }}
    style={{
      willChange: 'transform, opacity',
      backfaceVisibility: 'hidden',
      transformOrigin: 'center center'
    }}
    {...props}
  >
    {children}
  </motion.div>
));

// Optimized slide in animation
export const GPUSlideIn = memo(({
  children,
  delay = 0,
  direction = 'left',
  distance = 50,
  className = '',
  ...props
}) => {
  const directions = {
    left: { x: -distance },
    right: { x: distance },
    up: { y: -distance },
    down: { y: distance }
  };

  return (
    <motion.div
      className={`gpu-accelerated ${className}`}
      initial={{
        opacity: 0,
        transform: `translate3d(${directions[direction].x || 0}px, ${directions[direction].y || 0}px, 0px)`
      }}
      animate={{
        opacity: 1,
        transform: 'translate3d(0px, 0px, 0px)'
      }}
      transition={{
        duration: 0.4,
        delay,
        ease: [0.25, 0.46, 0.45, 0.94]
      }}
      style={{
        willChange: 'transform, opacity',
        backfaceVisibility: 'hidden'
      }}
      {...props}
    >
      {children}
    </motion.div>
  );
});

// Optimized staggered animation container
export const GPUStaggered = memo(({
  children,
  staggerDelay = 0.1,
  className = '',
  ...props
}) => {
  const containerVariants = {
    hidden: {},
    visible: {
      transition: {
        staggerChildren: staggerDelay,
        delayChildren: 0.1,
      },
    },
  };

  const itemVariants = {
    hidden: {
      opacity: 0,
      transform: 'translate3d(0, 20px, 0)'
    },
    visible: {
      opacity: 1,
      transform: 'translate3d(0, 0, 0)',
      transition: {
        duration: 0.4,
        ease: [0.25, 0.46, 0.45, 0.94]
      }
    },
  };

  return (
    <motion.div
      className={`gpu-accelerated ${className}`}
      variants={containerVariants}
      initial="hidden"
      animate="visible"
      style={{
        willChange: 'transform',
        backfaceVisibility: 'hidden'
      }}
      {...props}
    >
      {React.Children.map(children, (child, index) => (
        <motion.div
          key={index}
          variants={itemVariants}
          style={{
            willChange: 'transform, opacity',
            backfaceVisibility: 'hidden'
          }}
        >
          {child}
        </motion.div>
      ))}
    </motion.div>
  );
});

// Optimized loading spinner with 60fps rotation
export const GPUSpinner = memo(({
  size = 'md',
  color = 'accent',
  className = '',
  ...props
}) => {
  const sizes = {
    sm: 'w-4 h-4',
    md: 'w-6 h-6',
    lg: 'w-8 h-8',
    xl: 'w-12 h-12'
  };

  return (
    <motion.div
      className={`gpu-accelerated ${sizes[size]} border-2 border-gray-600 border-t-${color} rounded-full ${className}`}
      animate={{
        rotate: 360
      }}
      transition={{
        duration: 1,
        repeat: Infinity,
        ease: 'linear'
      }}
      style={{
        willChange: 'transform',
        backfaceVisibility: 'hidden'
      }}
      {...props}
    />
  );
});

// Optimized loading skeleton
export const GPUSkeleton = memo(({
  className = '',
  lines = 3,
  ...props
}) => (
  <div className={`gpu-accelerated space-y-2 ${className}`} {...props}>
    {Array.from({ length: lines }).map((_, i) => (
      <motion.div
        key={i}
        className="h-4 bg-gray-700 rounded"
        animate={{
          backgroundPosition: ['0% 50%', '100% 50%', '0% 50%']
        }}
        transition={{
          duration: 2,
          repeat: Infinity,
          ease: 'linear',
          delay: i * 0.1
        }}
        style={{
          backgroundSize: '200% 100%',
          willChange: 'background-position',
          backfaceVisibility: 'hidden'
        }}
      />
    ))}
  </div>
));

// Optimized input with smooth focus effects
export const GPUInput = memo(({
  label,
  className = '',
  error,
  ...props
}) => (
  <motion.div className={`gpu-accelerated relative ${className}`}>
    <motion.input
      className={`gpu-accelerated w-full px-3 py-2 bg-gray-900/50 border rounded-lg backdrop-blur-sm text-white placeholder-gray-400 focus:outline-none focus:border-accent transition-all duration-300 ${error ? 'border-red-500' : 'border-gray-700 focus:border-accent'}`}
      whileFocus={{
        scale: 1.01,
        transition: { duration: 0.2, ease: [0.25, 0.46, 0.45, 0.94] }
      }}
      style={{
        willChange: 'transform, border-color',
        backfaceVisibility: 'hidden'
      }}
      {...props}
    />
    {label && (
      <motion.label
        className="absolute left-3 top-2 text-gray-400 text-sm pointer-events-none"
        animate={{
          y: props.value ? -20 : 0,
          scale: props.value ? 0.9 : 1,
          color: props.value ? '#8bfff1' : '#9ca3af'
        }}
        transition={{ duration: 0.2, ease: [0.25, 0.46, 0.45, 0.94] }}
        style={{
          willChange: 'transform, color',
          backfaceVisibility: 'hidden'
        }}
      >
        {label}
      </motion.label>
    )}
  </motion.div>
));

// Performance monitoring component (development only)
export const GPUPerformanceMonitor = memo(() => {
  const [fps, setFps] = React.useState(60);
  const [frameCount, setFrameCount] = React.useState(0);
  const lastTimeRef = React.useRef(Date.now());

  React.useEffect(() => {
    if (process.env.NODE_ENV !== 'development') return;

    const updateFPS = () => {
      const now = Date.now();
      const delta = now - lastTimeRef.current;

      if (delta >= 1000) {
        setFps(Math.round((frameCount * 1000) / delta));
        setFrameCount(0);
        lastTimeRef.current = now;
      } else {
        setFrameCount(prev => prev + 1);
      }

      requestAnimationFrame(updateFPS);
    };

    requestAnimationFrame(updateFPS);
  }, [frameCount]);

  if (process.env.NODE_ENV !== 'development') return null;

  return (
    <div className="fixed bottom-4 left-4 bg-black/80 text-white p-2 rounded text-xs font-mono z-50">
      FPS: {fps}
    </div>
  );
});

export default {
  GPUAnimated,
  GPUButton,
  GPUCard,
  GPUFadeIn,
  GPUScaleIn,
  GPUSlideIn,
  GPUStaggered,
  GPUSpinner,
  GPUSkeleton,
  GPUInput,
  GPUPerformanceMonitor,
};
