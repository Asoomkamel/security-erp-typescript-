import type { Config } from 'tailwindcss';

export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        primary: {
          50: '#f3f1ff',
          100: '#e8e4ff',
          500: '#7367F0',
          600: '#6258d6',
          700: '#5249ba',
        },
        success: '#28C76F',
        warning: '#FF9F43',
        danger: '#EA5455',
        info: '#00CFE8',
      },
      boxShadow: {
        card: '0 10px 34px rgba(47, 43, 61, 0.075)',
        'card-dark': '0 12px 34px rgba(0, 0, 0, 0.24)',
      },
      borderRadius: {
        card: '1rem',
      },
      fontFamily: {
        sans: ['Segoe UI Variable', 'Segoe UI', 'Tahoma', 'Arial', 'sans-serif'],
      },
    },
  },
  plugins: [],
} satisfies Config;
