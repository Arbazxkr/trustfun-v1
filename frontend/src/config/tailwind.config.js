module.exports = {
  content: [
    "./src/**/*.{js,jsx,ts,tsx}",
    "./public/index.html",
  ],
  theme: {
    extend: {
      colors: {
        background: '#111',
        container: '#181818',
        input: '#222',
        border: '#2F2F2F',
        accent: '#00FFFF',
        'text-main': '#fff',
        'text-muted': '#A3A7B7',
      },
      fontFamily: {
        inter: ['Inter', 'Urbanist', 'sans-serif'],
      },
      animation: {
        'dynamite-spin': 'dynamite-spin 1s linear infinite',
      },
      keyframes: {
        'dynamite-spin': {
          '0%': { transform: 'rotate(0deg)' },
          '100%': { transform: 'rotate(360deg)' },
        },
      },
    },
  },
  plugins: [],
};
