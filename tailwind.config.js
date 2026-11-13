/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./index.html",
    "./app.js",
    "./portal-api.js",
    "./erp-processor.js",
    "./extension/**/*.{html,js}",
    "./all-classes.json"
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        background: '#0f131c',
        surface: {
          dim: '#0f131c',
          container: '#1c2028',
          high: '#262a33',
        },
        primary: {
          cobalt: '#2563eb',
          light: '#b4c5ff',
        }
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        headline: ['Plus Jakarta Sans', 'system-ui', 'sans-serif'],
      }
    },
  },
  plugins: [],
}
