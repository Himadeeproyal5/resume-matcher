/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        sky: { soft: '#E0F2FE' },
        mint: { soft: '#D1FAE5' },
        lavender: { soft: '#EDE9FE' },
      },
      boxShadow: {
        pastel: '0 8px 24px -12px rgba(99, 102, 241, 0.25)',
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
