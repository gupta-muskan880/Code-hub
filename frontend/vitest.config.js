import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    environment: 'node',
    // Scoped intentionally: the legacy CRA-era src/App.test.js requires a DOM
    // environment (jsdom) that is outside the approved dependency list.
    include: ['src/utils/**/*.test.js'],
  },
})
