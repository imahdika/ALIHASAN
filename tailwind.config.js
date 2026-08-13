/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        display: ['"Playfair Display"', 'serif'],
      },
      colors: {
        brand: {
          50: '#f4f6f4',
          100: '#e4e9e3',
          200: '#c9d3c7',
          300: '#a4b5a1',
          400: '#7c9378',
          500: '#5e755a',
          600: '#495d46',
          700: '#3b4a39',
          800: '#313c30',
          900: '#2a332a',
          950: '#161b16',
        },
        gold: {
          400: '#d4af7a',
          500: '#c49a5f',
          600: '#a87f47',
        },
      },
      boxShadow: {
        card: '0 1px 3px rgba(0,0,0,0.08), 0 8px 24px -8px rgba(0,0,0,0.12)',
        'card-hover': '0 2px 6px rgba(0,0,0,0.1), 0 16px 32px -12px rgba(0,0,0,0.2)',
      },
    },
  },
  plugins: [],
};
