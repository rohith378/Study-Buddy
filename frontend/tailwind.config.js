/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        primary: {
          50: 'var(--pale)',
          100: 'var(--pale)',
          200: 'var(--line)',
          400: 'var(--accent)',
          500: 'var(--accent)',
          600: 'var(--button)',
          700: 'var(--accent)',
          800: 'var(--hover)',
          900: 'var(--ink)',
        },
        gray: {
          50: 'var(--paper)',
          100: 'var(--subtle)',
          200: 'var(--line)',
          300: 'var(--muted)',
          400: 'var(--muted)',
          500: 'var(--muted)',
          600: 'var(--body)',
          700: 'var(--body)',
          800: 'var(--ink)',
        },
        surface: 'var(--bg)',
      },
      fontFamily: {
        sans: ['DM Sans Variable', 'ui-sans-serif', 'system-ui'],
        display: ['DM Sans Variable', 'ui-sans-serif'],
      },
      borderRadius: { xl: '12px', '2xl': '16px' },
    },
  },
  plugins: [],
}
