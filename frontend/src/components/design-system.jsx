"use client";

import React from 'react';
import { motion } from 'framer-motion';

// Section wrapper component
export const Section = ({ children, className = '', ...props }) => {
  return (
    <section className={`px-4 sm:px-6 lg:px-8 ${className}`} {...props}>
      <div className="max-w-7xl mx-auto">
        {children}
      </div>
    </section>
  );
};

// Enhanced Heading component with gradient support
export const Heading = ({ 
  level = 1, 
  children, 
  className = '', 
  gradient = false,
  ...props 
}) => {
  const Tag = `h${level}`;
  const baseClasses = 'font-bold tracking-tight';
  
  const sizeClasses = {
    1: 'text-4xl sm:text-5xl lg:text-6xl',
    2: 'text-3xl sm:text-4xl lg:text-5xl',
    3: 'text-2xl sm:text-3xl lg:text-4xl',
    4: 'text-xl sm:text-2xl lg:text-3xl',
    5: 'text-lg sm:text-xl lg:text-2xl',
    6: 'text-base sm:text-lg lg:text-xl'
  };

  const classes = `${baseClasses} ${sizeClasses[level]} ${className}`;

  if (gradient) {
    return (
      <Tag className={classes} {...props}>
        <span className="bg-gradient-to-r from-accent via-purple-400 to-accent bg-clip-text text-transparent animate-gradient-shift">
          {children}
        </span>
      </Tag>
    );
  }

  return (
    <Tag className={classes} {...props}>
      {children}
    </Tag>
  );
};

// Enhanced Card component with hover effects
export const Card = ({ 
  children, 
  className = '', 
  hover = false, 
  glow = false,
  ...props 
}) => {
  const baseClasses = 'bg-white/5 backdrop-blur-sm border border-white/10 rounded-xl p-6 transition-all duration-300';
  
  let hoverClasses = '';
  if (hover) {
    hoverClasses = 'hover:bg-white/10 hover:border-white/20 hover:scale-105';
  }
  
  let glowClasses = '';
  if (glow) {
    glowClasses = 'hover:shadow-[0_0_30px_rgba(139,255,241,0.3)]';
  }

  return (
    <div 
      className={`${baseClasses} ${hoverClasses} ${glowClasses} ${className}`}
      {...props}
    >
      {children}
    </div>
  );
};

// Metric Card component for displaying statistics
export const MetricCard = ({ 
  title, 
  value, 
  format = 'number', 
  icon, 
  trend, 
  className = '',
  ...props 
}) => {
  const formatValue = (val, formatType) => {
    switch (formatType) {
      case 'currency':
        return new Intl.NumberFormat('en-US', {
          style: 'currency',
          currency: 'USD',
          minimumFractionDigits: 0,
          maximumFractionDigits: 0
        }).format(val);
      case 'percentage':
        return `${val}%`;
      case 'number':
        return new Intl.NumberFormat('en-US').format(val);
      default:
        return val;
    }
  };

  return (
    <motion.div
      className={`bg-white/5 backdrop-blur-sm border border-white/10 rounded-xl p-6 text-center ${className}`}
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      whileHover={{ 
        scale: 1.05,
        backgroundColor: 'rgba(255, 255, 255, 0.08)',
        borderColor: 'rgba(139, 255, 241, 0.3)'
      }}
      {...props}
    >
      {/* Icon */}
      {icon && (
        <div className="text-3xl mb-3">
          {icon}
        </div>
      )}
      
      {/* Value */}
      <div className="text-2xl sm:text-3xl font-bold text-white mb-2">
        {formatValue(value, format)}
      </div>
      
      {/* Title */}
      <div className="text-sm text-gray-400 mb-2">
        {title}
      </div>
      
      {/* Trend */}
      {trend && (
        <div className="text-xs text-accent font-semibold">
          {trend}
        </div>
      )}
    </motion.div>
  );
};

// Enhanced Button component
export const Button = ({ 
  children, 
  variant = 'primary', 
  size = 'md',
  className = '',
  disabled = false,
  ...props 
}) => {
  const baseClasses = 'font-semibold rounded-xl transition-all duration-300 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-black';
  
  const variantClasses = {
    primary: 'bg-gradient-to-r from-accent to-purple-500 text-black hover:from-accent/90 hover:to-purple-500/90 focus:ring-accent',
    secondary: 'bg-white/10 border border-white/20 text-white hover:bg-white/20 focus:ring-white/50',
    ghost: 'text-gray-300 hover:text-white hover:bg-white/5 focus:ring-gray-500'
  };
  
  const sizeClasses = {
    sm: 'px-4 py-2 text-sm',
    md: 'px-6 py-3 text-base',
    lg: 'px-8 py-4 text-lg'
  };
  
  const disabledClasses = disabled ? 'opacity-50 cursor-not-allowed' : '';
  
  return (
    <motion.button
      className={`${baseClasses} ${variantClasses[variant]} ${sizeClasses[size]} ${disabledClasses} ${className}`}
      whileHover={!disabled ? { scale: 1.05 } : {}}
      whileTap={!disabled ? { scale: 0.95 } : {}}
      disabled={disabled}
      {...props}
    >
      {children}
    </motion.button>
  );
};

// Text component with consistent typography
export const Text = ({ 
  children, 
  variant = 'body',
  className = '',
  ...props 
}) => {
  const variantClasses = {
    body: 'text-gray-300',
    muted: 'text-gray-500',
    accent: 'text-accent',
    white: 'text-white'
  };
  
  return (
    <p className={`${variantClasses[variant]} ${className}`} {...props}>
      {children}
    </p>
  );
};

// Container component for consistent spacing
export const Container = ({ children, className = '', ...props }) => {
  return (
    <div className={`max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 ${className}`} {...props}>
      {children}
    </div>
  );
};

// Grid component for layouts
export const Grid = ({ 
  children, 
  cols = 1,
  gap = 6,
  className = '',
  ...props 
}) => {
  const gridClasses = {
    1: 'grid-cols-1',
    2: 'grid-cols-1 md:grid-cols-2',
    3: 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3',
    4: 'grid-cols-1 md:grid-cols-2 lg:grid-cols-4',
    5: 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5',
    6: 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6'
  };
  
  const gapClasses = {
    2: 'gap-2',
    4: 'gap-4',
    6: 'gap-6',
    8: 'gap-8'
  };
  
  return (
    <div 
      className={`grid ${gridClasses[cols]} ${gapClasses[gap]} ${className}`}
      {...props}
    >
      {children}
    </div>
  );
};
