/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      colors: {
        ivory: {
          50: '#FDFCFA',
          100: '#FAF8F5',
          200: '#F3EEE7',
          300: '#E7DFD3',
        },
        nepal: {
          crimson: '#C8102E',
          crimsonDark: '#9E0B23',
          crimsonSoft: '#FFF0F2',
          blue: '#0F2B5B',
          blueDark: '#091D40',
          blueSoft: '#EEF3FB',
          gold: '#D97706',
          goldSoft: '#FEF6E7',
          emerald: '#059669',
          emeraldSoft: '#ECFDF5',
        },
      },
      fontFamily: {
        sans: [
          '"Plus Jakarta Sans"',
          '"Noto Sans Devanagari"',
          'system-ui',
          '-apple-system',
          'sans-serif',
        ],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      boxShadow: {
        civic: '0 2px 10px rgba(15, 43, 91, 0.05), 0 10px 28px rgba(15, 43, 91, 0.05)',
        elevated: '0 8px 30px rgba(15, 43, 91, 0.10), 0 2px 8px rgba(200, 16, 46, 0.06)',
        drawer: '-12px 0 36px rgba(15, 43, 91, 0.16)',
        glowCrimson: '0 0 0 4px rgba(200, 16, 46, 0.14), 0 12px 24px rgba(200, 16, 46, 0.18)',
        glowNavy: '0 0 0 4px rgba(15, 43, 91, 0.14), 0 12px 24px rgba(15, 43, 91, 0.16)',
      },
    },
  },
  plugins: [],
};
