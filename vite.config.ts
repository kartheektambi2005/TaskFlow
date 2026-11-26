import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

export default defineConfig({
  // GitHub Pages serves the app from https://<user>.github.io/taskflow/, so assets need the
  // repository name as a prefix. Vercel (and local dev) serve from the domain root.
  base: process.env.GITHUB_PAGES ? '/taskflow/' : '/',
  plugins: [react()],
  test: {
    environment: 'node',
    // Pure logic tests run in Node; component tests opt into jsdom with a
    // `// @vitest-environment jsdom` comment at the top of the file.
    include: ['src/**/*.test.{ts,tsx}'],
    setupFiles: ['src/test/setup.ts'],
  },
});
