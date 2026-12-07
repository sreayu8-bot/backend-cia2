/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#f0f5ff',
          100: '#e0ecff',
          200: '#b9d5ff',
          300: '#7cb2fe',
          400: '#3689fc',
          500: '#0c63e7',
          600: '#004ac6',
          700: '#013ca2',
          800: '#053383',
          900: '#0b2d6d',
          950: '#071d47',
        },
        slate: {
          850: '#151e2e',
          900: '#0f172a',
        }
      },
    },
  },
  plugins: [],
}

