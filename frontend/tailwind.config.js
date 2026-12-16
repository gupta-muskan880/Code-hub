/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: 'class',
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        nq: {
          bg: 'var(--nq-bg)',
          card: 'var(--nq-card)',
          'card-hover': 'var(--nq-card-hover)',
          surface: 'var(--nq-surface)',
          input: 'var(--nq-input)',
          border: 'var(--nq-border)',
          'border-strong': 'var(--nq-border-strong)',
          text: 'var(--nq-text)',
          muted: 'var(--nq-text-secondary)',
          subtle: 'var(--nq-text-muted)',
          accent: 'var(--nq-accent)',
          'accent-text': 'var(--nq-accent-text)',
        },
        dark: {
          bg: '#0B1017',
          card: '#111923',
          'card-hover': '#16202D',
          border: '#263342',
          input: '#0E151F',
        },
        light: {
          bg: '#F8FAFC',
          card: '#FFFFFF',
          'card-hover': '#F1F5F9',
          border: '#E2E8F0',
          input: '#F8FAFC',
        },
        brand: {
          cyan: '#22D3EE',
          blue: '#3B82F6',
          purple: '#8B5CF6',
          emerald: '#10B981',
          amber: '#F59E0B',
          rose: '#F43F5E',
        }
      },
      fontFamily: {
        sans: ['Inter', 'Plus Jakarta Sans', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'sans-serif'],
        display: ['Plus Jakarta Sans', 'Inter', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'ui-monospace', 'SFMono-Regular', 'Menlo', 'Monaco', 'Consolas', 'monospace'],
      },
    }
  },
  plugins: [],
}
