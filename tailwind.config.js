/** @type {import('tailwindcss').Config} */
import defaultTheme from 'tailwindcss/defaultTheme';

export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        // Primary accent — lime. Paired with dark ink text for contrast.
        brand: {
          50: '#F7FEE7',
          100: '#ECFCCB',
          200: '#D9F99D',
          300: '#BEF264',
          400: '#A3E635',
          500: '#84CC16',
          600: '#65A30D',
          700: '#4D7C0F',
          800: '#3F6212',
          900: '#365314',
          950: '#1A2E05',
        },
        // Neutral ink scale (slightly green-tinted slate)
        ink: {
          DEFAULT: '#0C1410',
          50: '#F6F8F7',
          100: '#EDF1EF',
          200: '#DDE4E0',
          300: '#BCC7C1',
          400: '#8D9A93',
          500: '#66736C',
          600: '#4B5751',
          700: '#333D38',
          800: '#1E2622',
          900: '#0C1410',
        },
      },
      fontFamily: {
        sans: ['Inter', '"Hind Siliguri"', ...defaultTheme.fontFamily.sans],
        bengali: ['"Hind Siliguri"', 'Inter', ...defaultTheme.fontFamily.sans],
      },
      borderRadius: {
        '4xl': '2rem',
      },
      boxShadow: {
        glass: '0 1px 0 0 rgba(255,255,255,0.85) inset, 0 10px 30px -14px rgba(12,20,16,0.18), 0 0 0 1px rgba(12,20,16,0.045)',
        'glass-lg': '0 1px 0 0 rgba(255,255,255,0.9) inset, 0 24px 60px -24px rgba(12,20,16,0.28), 0 0 0 1px rgba(12,20,16,0.05)',
        lime: '0 10px 24px -10px rgba(132,204,22,0.75)',
        'lime-sm': '0 6px 14px -8px rgba(132,204,22,0.8)',
      },
      keyframes: {
        'fade-in': { '0%': { opacity: '0' }, '100%': { opacity: '1' } },
        'rise-in': {
          '0%': { opacity: '0', transform: 'translateY(10px)' },
          '100%': { opacity: '1', transform: 'none' },
        },
        'sheet-up': {
          '0%': { transform: 'translateY(100%)' },
          '100%': { transform: 'none' },
        },
        'pop-in': {
          '0%': { opacity: '0', transform: 'scale(0.96)' },
          '100%': { opacity: '1', transform: 'none' },
        },
        'slide-left': {
          '0%': { transform: 'translateX(100%)' },
          '100%': { transform: 'none' },
        },
        float: {
          '0%, 100%': { transform: 'translate3d(0,0,0) scale(1)' },
          '50%': { transform: 'translate3d(0,-18px,0) scale(1.04)' },
        },
        shimmer: {
          '0%': { backgroundPosition: '-400px 0' },
          '100%': { backgroundPosition: '400px 0' },
        },
      },
      animation: {
        'fade-in': 'fade-in 0.2s ease-out both',
        'rise-in': 'rise-in 0.35s cubic-bezier(0.16,1,0.3,1) both',
        'sheet-up': 'sheet-up 0.32s cubic-bezier(0.16,1,0.3,1) both',
        'pop-in': 'pop-in 0.2s cubic-bezier(0.16,1,0.3,1) both',
        'slide-left': 'slide-left 0.3s cubic-bezier(0.16,1,0.3,1) both',
        float: 'float 14s ease-in-out infinite',
        shimmer: 'shimmer 1.4s linear infinite',
      },
    },
  },
  plugins: [],
};
