import { defineConfig } from 'vitest/config';
import { LANGS } from './src/text/pack.ts';

export default defineConfig({
  // The address GitHub Pages uses: https://<user>.github.io/LearnAI/
  base: '/LearnAI/',
  build: { target: 'es2022' },
  worker: { format: 'es' },
  // Every unit test runs once in each language.
  test: {
    projects: LANGS.map((lang) => ({
      extends: true as const,
      test: { name: lang, include: ['tests/unit/**/*.test.ts'], testTimeout: 20000, env: { GAME_LANGUAGE: lang }, setupFiles: ['./tests/unit/language.ts'] },
    })),
  },
});
