/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: 'class',
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        // Legacy light-* classes (keep for backward compat)
        'light-bg':     '#f0f4f8',
        'light-card':   '#ffffff',
        'light-border': '#e2e8f0',
        'light-text':   '#1a202c',
        'light-muted':  '#64748b',
        // nx.* now uses CSS variables — theme-aware
        nx: {
          bg:     'var(--bg-primary)',
          card:   'var(--bg-card)',
          input:  'var(--bg-input)',
          border: 'var(--border)',
          text:   'var(--text-primary)',
          muted:  'var(--text-muted)',
          // accents stay fixed (not theme-dependent)
          cyan:   '#22D3EE',
          indigo: '#6366F1',
        },
      },
      fontFamily: {
        display: ['Space Grotesk', 'sans-serif'],
        body:    ['Inter', 'sans-serif'],
        mono:    ['JetBrains Mono', 'monospace'],
      },
    },
  },
  plugins: [],
}
