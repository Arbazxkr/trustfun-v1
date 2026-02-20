"use client";

import React from 'react';
import { motion } from 'framer-motion';

// Advanced hero gradient background
export const TrustfunHeroGradient = ({ className = '', children, ...props }) => {
  return (
    <div className={`relative ${className}`} {...props}>
      {/* Main gradient background */}
      <div className="absolute inset-0 bg-gradient-to-br from-purple-900/30 via-black to-cyan-900/30" />

      {/* Animated gradient overlay */}
      <motion.div
        className="absolute inset-0 opacity-60"
        animate={{
          background: [
            'radial-gradient(circle at 20% 50%, rgba(139, 255, 241, 0.1) 0%, transparent 50%)',
            'radial-gradient(circle at 80% 20%, rgba(139, 255, 241, 0.15) 0%, transparent 50%)',
            'radial-gradient(circle at 40% 80%, rgba(139, 255, 241, 0.1) 0%, transparent 50%)',
            'radial-gradient(circle at 20% 50%, rgba(139, 255, 241, 0.1) 0%, transparent 50%)'
          ]
        }}
        transition={{
          duration: 8,
          repeat: Infinity,
          ease: 'easeInOut'
        }}
      />

      {/* Secondary gradient layer */}
      <motion.div
        className="absolute inset-0 opacity-40"
        animate={{
          background: [
            'radial-gradient(circle at 60% 30%, rgba(168, 85, 247, 0.1) 0%, transparent 50%)',
            'radial-gradient(circle at 30% 70%, rgba(168, 85, 247, 0.15) 0%, transparent 50%)',
            'radial-gradient(circle at 70% 60%, rgba(168, 85, 247, 0.1) 0%, transparent 50%)',
            'radial-gradient(circle at 60% 30%, rgba(168, 85, 247, 0.1) 0%, transparent 50%)'
          ]
        }}
        transition={{
          duration: 12,
          repeat: Infinity,
          ease: 'easeInOut'
        }}
      />

      {/* Diagonal lines pattern */}
      <div
        className="absolute inset-0 opacity-20"
        style={{
          backgroundImage: `
            linear-gradient(45deg, rgba(139, 255, 241, 0.1) 1px, transparent 1px),
            linear-gradient(-45deg, rgba(168, 85, 247, 0.08) 1px, transparent 1px)
          `,
          backgroundSize: '60px 60px'
        }}
      />

      {/* Additional diagonal lines for depth */}
      <div
        className="absolute inset-0 opacity-15"
        style={{
          backgroundImage: `
            linear-gradient(30deg, rgba(139, 255, 241, 0.06) 1px, transparent 1px),
            linear-gradient(-30deg, rgba(168, 85, 247, 0.05) 1px, transparent 1px)
          `,
          backgroundSize: '80px 80px'
        }}
      />

      {/* Subtle grid pattern */}
      <div
        className="absolute inset-0 opacity-8"
        style={{
          backgroundImage: `
            linear-gradient(rgba(139, 255, 241, 0.05) 1px, transparent 1px),
            linear-gradient(90deg, rgba(139, 255, 241, 0.05) 1px, transparent 1px)
          `,
          backgroundSize: '40px 40px'
        }}
      />

      {/* Animated scanning lines */}
      <motion.div
        className="absolute inset-0 opacity-30"
        animate={{
          backgroundPosition: ['0% 0%', '100% 100%']
        }}
        transition={{
          duration: 8,
          repeat: Infinity,
          ease: 'linear'
        }}
        style={{
          backgroundImage: `
            linear-gradient(45deg, transparent 0%, rgba(139, 255, 241, 0.1) 50%, transparent 100%),
            linear-gradient(-45deg, transparent 0%, rgba(168, 85, 247, 0.08) 50%, transparent 100%)
          `,
          backgroundSize: '200px 200px'
        }}
      />

      {/* Moving diagonal lines */}
      <motion.div
        className="absolute inset-0 opacity-25"
        animate={{
          backgroundPosition: ['-100% -100%', '100% 100%']
        }}
        transition={{
          duration: 12,
          repeat: Infinity,
          ease: 'linear'
        }}
        style={{
          backgroundImage: `
            linear-gradient(60deg, transparent 0%, rgba(139, 255, 241, 0.08) 25%, transparent 50%, rgba(168, 85, 247, 0.06) 75%, transparent 100%)
          `,
          backgroundSize: '300px 300px'
        }}
      />

      {children}
    </div>
  );
};

// Aurora-inspired section with animated gradients
export const AuroraSection = ({ className = '', children, ...props }) => {
  return (
    <div className={`relative overflow-hidden ${className}`} {...props}>
      {/* Aurora background */}
      <div className="absolute inset-0 bg-gradient-to-b from-transparent via-purple-900/10 to-transparent" />

      {/* Animated aurora effect */}
      <motion.div
        className="absolute inset-0 opacity-30"
        animate={{
          background: [
            'linear-gradient(45deg, rgba(139, 255, 241, 0.1) 0%, rgba(168, 85, 247, 0.1) 50%, rgba(139, 255, 241, 0.1) 100%)',
            'linear-gradient(135deg, rgba(168, 85, 247, 0.1) 0%, rgba(139, 255, 241, 0.1) 50%, rgba(168, 85, 247, 0.1) 100%)',
            'linear-gradient(225deg, rgba(139, 255, 241, 0.1) 0%, rgba(168, 85, 247, 0.1) 50%, rgba(139, 255, 241, 0.1) 100%)',
            'linear-gradient(315deg, rgba(168, 85, 247, 0.1) 0%, rgba(139, 255, 241, 0.1) 50%, rgba(168, 85, 247, 0.1) 100%)',
            'linear-gradient(45deg, rgba(139, 255, 241, 0.1) 0%, rgba(168, 85, 247, 0.1) 50%, rgba(139, 255, 241, 0.1) 100%)'
          ]
        }}
        transition={{
          duration: 15,
          repeat: Infinity,
          ease: 'easeInOut'
        }}
      />

      {/* Subtle wave pattern */}
      <motion.div
        className="absolute inset-0 opacity-20"
        animate={{
          backgroundPosition: ['0% 0%', '100% 100%']
        }}
        transition={{
          duration: 20,
          repeat: Infinity,
          ease: 'linear'
        }}
        style={{
          backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%238bfff1' fill-opacity='0.1'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")`,
          backgroundSize: '60px 60px'
        }}
      />

      {children}
    </div>
  );
};

// Glass morphism background component
export const GlassBackground = ({ className = '', children, ...props }) => {
  return (
    <div
      className={`relative backdrop-blur-md bg-white/5 border border-white/10 rounded-2xl shadow-2xl ${className}`}
      style={{
        background: 'linear-gradient(135deg, rgba(255, 255, 255, 0.1) 0%, rgba(255, 255, 255, 0.05) 100%)',
        boxShadow: '0 8px 32px 0 rgba(31, 38, 135, 0.37)',
        backdropFilter: 'blur(8px)',
        WebkitBackdropFilter: 'blur(8px)'
      }}
      {...props}
    >
      {/* Subtle inner glow */}
      <div className="absolute inset-0 rounded-2xl bg-gradient-to-br from-white/10 to-transparent opacity-50" />

      {/* Content */}
      <div className="relative z-10">
        {children}
      </div>
    </div>
  );
};

// Enhanced gradient button styles
export const GradientButton = ({ children, className = '', ...props }) => {
  return (
    <motion.button
      className={`relative px-6 py-3 rounded-xl font-semibold text-white overflow-hidden ${className}`}
      style={{
        background: 'linear-gradient(135deg, #8bfff1 0%, #a855f7 50%, #8bfff1 100%)',
        backgroundSize: '200% 200%'
      }}
      whileHover={{
        backgroundPosition: '100% 100%',
        scale: 1.05
      }}
      whileTap={{ scale: 0.95 }}
      transition={{
        backgroundPosition: { duration: 0.3 },
        scale: { duration: 0.2 }
      }}
      {...props}
    >
      <span className="relative z-10">{children}</span>

      {/* Shimmer effect */}
      <motion.div
        className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent"
        initial={{ x: '-100%' }}
        whileHover={{ x: '100%' }}
        transition={{ duration: 0.6 }}
      />
    </motion.button>
  );
};
