/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        ivory: '#F8F6F1',
        champagne: '#E9E0D4',
        taupe: '#B6A99A',
        mocha: '#79685B',
        espresso: '#332A25',
        charcoal: '#292929',
        sage: '#A5AA96',
        'dusty-rose': '#C9A9A3',
      },
      fontFamily: {
        display: ['"Playfair Display"', 'serif'],
        sans: ['Inter', 'sans-serif'],
      },
      borderRadius: {
        btn: '5px',
        card: '6px',
        modal: '8px',
      },
      boxShadow: {
        card: '0 2px 12px rgba(51, 42, 37, 0.05)',
      },
    },
  },
  plugins: [],
};
