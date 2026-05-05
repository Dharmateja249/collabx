/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      colors: {
        primary: {
          50:  '#e0f9ff',
          100: '#b3f0ff',
          500: '#00d4ff',
          600: '#00b8db',
          700: '#009ab8',
        },
        dark: {
          900: '#0a0e1a',
          800: '#111827',
          700: '#151d2e',
          600: '#1e2d45',
        },
      },
      fontFamily: {
        sans: ['Space Grotesk', 'sans-serif'],
        mono: ['JetBrains Mono', 'monospace'],
      },
    },
  },
  plugins: [],
};
