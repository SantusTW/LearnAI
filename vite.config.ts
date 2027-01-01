import { defineConfig } from 'vitest/config';

export default defineConfig({
  // The address GitHub Pages uses: https://<user>.github.io/LearnAI/
  base: '/LearnAI/',
  build: { target: 'es2022' },
  worker: { format: 'es' },
  test: { include: ['tests/unit/**/*.test.ts'], testTimeout: 20000 },
});
