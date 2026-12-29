/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        bakery: {
          brown: '#4A2C20',
          'brown-dark': '#341E15',
          'brown-light': '#6B4232',
          cream: '#F8F4ED',
          'cream-dark': '#EDE5D8',
          gold: '#C89545',
          'gold-light': '#DFB66E',
          charcoal: '#242424',
          success: '#16845B',
          danger: '#C83C3C',
        },
      },
      fontFamily: {
        sans: ['Manrope', 'Inter', 'Noto Sans Sinhala', 'system-ui', 'sans-serif'],
        sinhala: ['Noto Sans Sinhala', 'Manrope', 'sans-serif'],
      },
      boxShadow: {
        card: '0 2px 12px -2px rgba(74, 44, 32, 0.08), 0 1px 3px rgba(74, 44, 32, 0.04)',
        elevated: '0 10px 28px -6px rgba(74, 44, 32, 0.14)',
      },
    },
  },
  plugins: [],
};
