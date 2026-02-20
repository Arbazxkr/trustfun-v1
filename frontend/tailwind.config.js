/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './pages/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
    './app/**/*.{js,ts,jsx,tsx,mdx}',
    './src/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  darkMode: ['class', 'class'],
  theme: {
    extend: {
      colors: {
        background: 'var(--background)',
        foreground: 'var(--foreground)',
        card: {
          DEFAULT: 'var(--card)',
          foreground: 'var(--card-foreground)',
        },
        popover: {
          DEFAULT: 'var(--popover)',
          foreground: 'var(--popover-foreground)',
        },
        primary: {
          DEFAULT: 'var(--primary)',
          foreground: 'var(--primary-foreground)',
        },
        secondary: {
          DEFAULT: 'var(--secondary)',
          foreground: 'var(--secondary-foreground)',
        },
        muted: {
          DEFAULT: 'var(--muted)',
          foreground: 'var(--muted-foreground)',
        },
        accent: {
          DEFAULT: 'var(--accent)',
          foreground: 'var(--accent-foreground)',
        },
        destructive: {
          DEFAULT: 'var(--destructive)',
          foreground: 'var(--destructive-foreground)',
        },
        border: 'var(--border)',
        container: 'var(--container)',
        input: 'var(--input)',
        ring: 'var(--ring)',
        chart: {
          '1': 'var(--chart-1)',
          '2': 'var(--chart-2)',
          '3': 'var(--chart-3)',
          '4': 'var(--chart-4)',
          '5': 'var(--chart-5)',
        },
        // Custom Trustfun colors
        'Trustfun': {
          cyan: '#00FFFF',
          purple: '#9945FF',
          green: '#66FF99',
          orange: '#FFB380',
          red: '#FF4444',
          yellow: '#FFD700',
        }
      },
      borderRadius: {
        lg: 'var(--radius)',
        md: 'calc(var(--radius) - 2px)',
        sm: 'calc(var(--radius) - 4px)',
      },
      fontFamily: {
        sans: ['Rethink Sans', 'system-ui', 'sans-serif'],
        heading: ['Space Grotesk', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'monospace'],
        code: ['JetBrains Mono', 'monospace'],
        'space-grotesk': ['Space Grotesk', 'sans-serif'],
        'rethink-sans': ['Rethink Sans', 'sans-serif'],
        'jetbrains-mono': ['JetBrains Mono', 'monospace'],
        // Remove conflicting font references
        'orbitron': ['Space Grotesk', 'sans-serif'], // Map orbitron to Space Grotesk
        'inter': ['Rethink Sans', 'sans-serif'], // Map inter to Rethink Sans
      },
      animation: {
        'fade-in': 'fadeIn 0.6s ease-out',
        'header-slide-in': 'headerSlideIn 0.5s ease-out',
        'bottom-bar-slide-in': 'bottomBarSlideIn 0.5s ease-out',
        'enhanced-pulse': 'enhancedPulse 2s ease-in-out infinite',
        'float': 'float 6s ease-in-out infinite',
        'pulse-glow': 'pulseGlow 2.5s infinite alternate',
        'gradient-shift': 'gradientShift 3s ease infinite',
        'spin-slow': 'spin-slow 3s linear infinite',
        'shimmer': 'shimmer 2s ease-in-out infinite',
        'sparkle': 'sparkle 1.5s ease-in-out infinite',
        'glitch': 'glitch 0.3s ease-in-out infinite',
        'power-up': 'powerUp 2s ease-in-out infinite',
        'cyberpunk-glow': 'cyberpunkGlow 2s ease-in-out infinite',
        'gaming-pulse': 'gamingPulse 1.5s ease-in-out infinite',
        'neon-flicker': 'neonFlicker 0.5s ease-in-out infinite',
        'cyberpunk-scan': 'cyberpunkScan 3s linear infinite',
        'gaming-power-up': 'gamingPowerUp 0.5s ease-in-out infinite',
      },
      keyframes: {
        fadeIn: {
          '0%': { opacity: '0', transform: 'translateY(20px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        headerSlideIn: {
          '0%': { opacity: '0', transform: 'translateY(-20px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        bottomBarSlideIn: {
          'from': { transform: 'translateY(100%)', opacity: '0' },
          'to': { transform: 'translateY(0)', opacity: '1' },
        },
        enhancedPulse: {
          '0%, 100%': { opacity: '0.5', transform: 'scale(1)' },
          '50%': { opacity: '1', transform: 'scale(1.05)' },
        },
        float: {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%': { transform: 'translateY(-10px)' },
        },
        pulseGlow: {
          '0%, 100%': { opacity: '0.3', transform: 'translate(-50%, -50%) scale(1)' },
          '50%': { opacity: '0.6', transform: 'translate(-50%, -50%) scale(1.1)' },
        },
        gradientShift: {
          '0%, 100%': { backgroundPosition: '0% 50%' },
          '50%': { backgroundPosition: '100% 50%' },
        },
        'spin-slow': {
          'from': { transform: 'rotate(0deg)' },
          'to': { transform: 'rotate(360deg)' },
        },
        shimmer: {
          '0%': { transform: 'translateX(-100%)' },
          '100%': { transform: 'translateX(100%)' },
        },
        sparkle: {
          '0%, 100%': {
            opacity: '0.3',
            transform: 'translateX(-50%) scale(0.8)',
            boxShadow: '0 0 4px #8bfff1, 0 0 8px #8bfff1, 0 0 12px #8bfff1',
          },
          '50%': {
            opacity: '1',
            transform: 'translateX(-50%) scale(1.2)',
            boxShadow: '0 0 8px #8bfff1, 0 0 16px #8bfff1, 0 0 24px #8bfff1',
          },
        },
        glitch: {
          '0%, 100%': { transform: 'translate(0)' },
          '20%': { transform: 'translate(-2px, 2px)' },
          '40%': { transform: 'translate(-2px, -2px)' },
          '60%': { transform: 'translate(2px, 2px)' },
          '80%': { transform: 'translate(2px, -2px)' },
        },
        powerUp: {
          '0%, 100%': { transform: 'scale(1) rotate(0deg)', boxShadow: '0 0 20px rgba(255, 165, 0, 0.3)' },
          '25%': { transform: 'scale(1.02) rotate(0.5deg)', boxShadow: '0 0 30px rgba(255, 165, 0, 0.5)' },
          '50%': { transform: 'scale(1.05) rotate(-0.5deg)', boxShadow: '0 0 40px rgba(255, 165, 0, 0.7)' },
          '75%': { transform: 'scale(1.02) rotate(0.5deg)', boxShadow: '0 0 30px rgba(255, 165, 0, 0.5)' },
        },
        cyberpunkGlow: {
          '0%, 100%': { boxShadow: '0 0 20px rgba(0, 255, 255, 0.3), 0 0 40px rgba(0, 255, 255, 0.1)' },
          '50%': { boxShadow: '0 0 30px rgba(0, 255, 255, 0.5), 0 0 60px rgba(0, 255, 255, 0.2)' },
        },
        gamingPulse: {
          '0%, 100%': { transform: 'scale(1)', filter: 'brightness(1)' },
          '50%': { transform: 'scale(1.05)', filter: 'brightness(1.2)' },
        },
        neonFlicker: {
          '0%, 100%': { opacity: '1' },
          '50%': { opacity: '0.8' },
          '75%': { opacity: '0.9' },
        },
        cyberpunkScan: {
          '0%': { backgroundPosition: '-100% 0' },
          '100%': { backgroundPosition: '200% 0' },
        },
        gamingPowerUp: {
          '0%': { transform: 'scale(1)', opacity: '1' },
          '50%': { transform: 'scale(1.1)', opacity: '0.8' },
          '100%': { transform: 'scale(1)', opacity: '1' },
        },
      },
      backgroundImage: {
        'gradient-radial': 'radial-gradient(var(--tw-gradient-stops))',
        'gradient-conic': 'conic-gradient(from 180deg at 50% 50%, var(--tw-gradient-stops))',
        'cyberpunk-scan': 'linear-gradient(90deg, transparent, rgba(0, 255, 255, 0.3), transparent)',
      },
      backdropBlur: {
        xs: '2px',
      },
      boxShadow: {
        'neon-cyan': '0 0 8px #00FFFF, 0 0 16px #00FFFF, 0 0 24px #00FFFF',
        'neon-purple': '0 0 8px #9945FF, 0 0 16px #9945FF, 0 0 24px #9945FF',
        'neon-green': '0 0 8px #66FF99, 0 0 16px #66FF99, 0 0 24px #66FF99',
        'neon-orange': '0 0 8px #FFB380, 0 0 16px #FFB380, 0 0 24px #FFB380',
      },
      screens: {
        'xs': '475px',
        '3xl': '1600px',
        '4xl': '1920px',
        '5xl': '2560px',
      },
    },
  },
  plugins: [
    require('@tailwindcss/forms'),
    require('@tailwindcss/typography'),
  ],
};
