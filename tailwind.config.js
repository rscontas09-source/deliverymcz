/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        marca: { DEFAULT: '#FFC500', claro: '#FFF3C4', escuro: '#E5A900' },
        tinta: { DEFAULT: '#1D1D1B', 2: '#4A4A48', 3: '#6F6F6C' },
        fundo: '#F4F6F4',
        linha: '#E3E5E3',
        oferta: '#24805A',
        laranja: '#C2570C',
      },
      fontFamily: { sans: ['"Roboto Variable"', 'Roboto', 'system-ui', 'sans-serif'] },
      boxShadow: { chip: '0 2px 10px rgba(0,0,0,.08)' },
      keyframes: {
        sobe: { from: { transform: 'translateY(100%)' }, to: { transform: 'none' } },
        surge: { from: { opacity: 0 }, to: { opacity: 1 } },
        desliza: { from: { transform: 'translateX(0)' }, to: { transform: 'translateX(-50%)' } },
      },
      animation: {
        sobe: 'sobe .28s cubic-bezier(.2,.8,.2,1)',
        surge: 'surge .2s ease-out',
        desliza: 'desliza 40s linear infinite',
      },
    },
  },
  plugins: [],
}
