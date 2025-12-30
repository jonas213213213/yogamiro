/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './pages/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
    './app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        primary: {
          dark: '#1a1a2e',
          navy: '#16213e',
          gold: '#ffd700',
          'gold-dark': '#ffb700',
        },
        ro: {
          dark: '#0f172a',
          'dark-lighter': '#1e293b',
          gold: '#fbbf24',
          success: '#28a745',
          danger: '#dc3545',
        }
      },
      fontFamily: {
        heading: ['Orbitron', 'Bebas Neue', 'Oswald', 'sans-serif'],
        body: ['Rajdhani', 'Roboto', 'Open Sans', 'Poppins', 'sans-serif'],
      },
    },
  },
  plugins: [],
}

