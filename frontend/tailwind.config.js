/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: 'class',
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        'light-bg': '#f0f4f8',
        'light-card': '#ffffff',
        'light-border': '#e2e8f0',
        'light-text': '#1a202c',
        'light-muted': '#64748b',
        nx: {
          bg: '#090D14',
          card: '#111827',
          cyan: '#22D3EE',
          indigo: '#6366F1',
          text: '#F8FAFC',
          muted: '#94A3B8',
          border: '#26354A',
        },
      },
      fontFamily: {
        display: ['Space Grotesk', 'sans-serif'],
        body: ['Inter', 'sans-serif'],
        mono: ['JetBrains Mono', 'monospace'],
      },
    },
  },
  plugins: [],
}
