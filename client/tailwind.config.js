/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        rust: {
          DEFAULT: '#C65D32',
          primary: '#C65D32',
          dark: '#9E4525',
          soft: '#E98A61',
          light: '#FDF1EB',
          ultralight: '#FEF8F5',
        },
        bg: {
          main: '#FFFDFB',
          card: '#FFFFFF',
          muted: '#F8F5F2',
        },
        ink: {
          primary: '#25211F',
          secondary: '#756C67',
          muted: '#A69D97',
        },
        borderline: {
          DEFAULT: '#E8DED8',
          light: '#F2ECE8',
        },
        status: {
          success: '#3F7D58',
          'success-light': '#EDF6F0',
          error: '#C94C4C',
          'error-light': '#FDF1F1',
          warning: '#C78A32',
          'warning-light': '#FEF7EC',
        }
      },
      fontFamily: {
        sans: ['Plus Jakarta Sans', 'Inter', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        'soft-sm': '0 2px 8px -2px rgba(198, 93, 50, 0.05), 0 1px 4px -1px rgba(37, 33, 31, 0.04)',
        'soft': '0 8px 24px -6px rgba(198, 93, 50, 0.08), 0 2px 8px -2px rgba(37, 33, 31, 0.04)',
        'soft-lg': '0 16px 36px -8px rgba(198, 93, 50, 0.12), 0 4px 12px -2px rgba(37, 33, 31, 0.05)',
        'glow-rust': '0 0 20px -2px rgba(198, 93, 50, 0.25)',
      }
    },
  },
  plugins: [],
}
