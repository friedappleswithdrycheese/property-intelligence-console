/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        teal: '#0F4C5C',
        teal2: '#1C7293',
        teal3: '#2A9D8F',
        gold: '#E8A33D',
        goldDk: '#C9821E',
        ink: '#12262C',
        muted: '#5B7780',
        paper: '#F4F7F8',
        ice: '#CFE3E8',
        card: '#FFFFFF',
        tint: '#E9F0F2',
        line: '#DDE6E9',
        brick: '#B4502E',
      },
      fontFamily: {
        sans: [
          '-apple-system',
          'BlinkMacSystemFont',
          'Segoe UI',
          'Roboto',
          'Helvetica Neue',
          'Arial',
          'sans-serif',
        ],
        mono: [
          'ui-monospace',
          'SFMono-Regular',
          'SF Mono',
          'JetBrains Mono',
          'Menlo',
          'Consolas',
          'monospace',
        ],
      },
      borderRadius: {
        card: '11px',
      },
      boxShadow: {
        card: '0 1px 2px rgba(18, 38, 44, 0.04), 0 4px 16px rgba(18, 38, 44, 0.06)',
        cardHover: '0 2px 4px rgba(18, 38, 44, 0.06), 0 8px 28px rgba(18, 38, 44, 0.10)',
      },
      fontSize: {
        eyebrow: ['11px', { lineHeight: '14px', letterSpacing: '0.08em' }],
        hero: ['28px', { lineHeight: '32px', letterSpacing: '-0.01em' }],
      },
    },
  },
  plugins: [],
};
