/** @type {import('tailwindcss').Config} */
// Palet Botanical Editorial — kaya kontras alami dan keterbacaan tinggi (WCAG AA+)
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        obsidian: '#0B1F17',
        forest: '#13261E',
        pine: '#1B4332',
        moss: '#1E523A',
        sage: '#7C9A86',
        limestone: '#F4EFE6',
        parchment: '#FAF7F1',
        sand: '#EAE0D0',
        clay: '#A94620',
        terracotta: '#D46A3E',
        saffron: '#D2A24C',
        gold: '#ECD08A',
        ink: '#121D17',
        muted: '#3D4B44',
      },
      fontFamily: {
        serif: ['Fraunces', 'Georgia', 'serif'],
        sans: ['Plus Jakarta Sans', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        editorial: '0 24px 64px -20px rgba(11, 31, 23, 0.22)',
        subtle: '0 10px 30px -12px rgba(11, 31, 23, 0.12)',
      },
    },
  },
  plugins: [],
}
