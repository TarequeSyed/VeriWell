/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        // Deep Midnight Plum / Aubergine (Editorial & Authoritative ink from reference)
        plum: {
          950: '#1D0A30',
          900: '#2A1142',
          800: '#3D1D5C',
          700: '#533573',
          600: '#6E508F',
          500: '#8E73AB',
          200: '#E5DCF0',
          100: '#F5F0FA',
          50: '#FAF8FC',
        },
        // Keeping forest mapped cleanly for workspace compatibility
        forest: {
          950: '#1D0A30',
          900: '#2A1142',
          800: '#3D1D5C',
          700: '#533573',
          600: '#6E508F',
          500: '#8E73AB',
        },
        // Electric Lime & Mint-Lime (High-contrast primary action & on-device accent)
        lime: {
          50: '#F7FEE7',
          100: '#ECFCCB',
          200: '#D9F99D',
          300: '#BEF264',
          400: '#A3E635',
          500: '#84CC16',
          600: '#65A30D',
          700: '#4D7C0F',
        },
        mint: {
          50: '#E6FAF5',
          100: '#CCF5EB',
          400: '#2DF0B5',
          500: '#14E6A8', // Signature bright mint-lime CTA
          600: '#0AC990',
        },
        // Vibrant Magenta / Orchid (High-contrast header & cloud intelligence accent)
        magenta: {
          50: '#FDF4FF',
          100: '#FAE8FF',
          200: '#F5D0FE',
          300: '#F0ABFC',
          400: '#E879F9',
          500: '#D946EF',
          600: '#C026D3',
          700: '#A21CAF',
        },
        // Bio-Emerald for clinical verification statuses
        emerald: {
          50: '#ECFDF5',
          100: '#D1FAE5',
          200: '#A7F3D0',
          300: '#6EE7B7',
          400: '#34D399',
          500: '#10B981',
          600: '#059669',
          700: '#047857',
          800: '#065F46',
          900: '#064E3B',
          950: '#022C22',
        },
        // Crisp Pearl & White Canvas
        cream: {
          50: '#FFFFFF',
          100: '#FCFCFE',
          200: '#F5F3F9',
          300: '#E8E3F0',
          400: '#D6CEE3',
        },
        sage: {
          50: '#F4FBF8',
          100: '#E6FAF5',
          200: '#CCF5EB',
          300: '#99EAD5',
          400: '#5CD6B8',
          500: '#28BA98',
        },
        sky: {
          50: '#F0F9FF',
          100: '#E0F2FE',
          200: '#BAE6FD',
          400: '#38BDF8',
          500: '#0EA5E9',
          600: '#0284C7',
          700: '#0369A1',
          900: '#0C4A6E',
          950: '#082F49',
        },
        caution: {
          amber: '#D97706',
          red: '#DC2626',
          green: '#059669',
        }
      },
      fontFamily: {
        sans: ['Lato', 'Poppins', 'system-ui', '-apple-system', 'sans-serif'],
        display: ['Lato', 'Poppins', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['Lato', 'system-ui', '-apple-system', 'sans-serif'],
      },
    },
  },
  plugins: [],
}
