import { defineConfig } from '@playwright/test';

// The site is built anew and tested at the address path GitHub Pages will use.
export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 120_000,
  // Each worker draws a 3D world and trains a model. More would only slow each other down.
  workers: process.env.CI ? 2 : 7,
  fullyParallel: true,
  reporter: [['list']],
  use: {
    baseURL: 'http://localhost:4173/LearnAI/',
    channel: 'chrome',
    viewport: { width: 1280, height: 720 },
    screenshot: 'only-on-failure',
    launchOptions: { args: ['--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist'] },
  },
  // Every lesson is played in every language. The name of a project is the language. What has nothing to
  // do with language (the scenery, the steps) is tested once.
  projects: [
    { name: 'en', use: { locale: 'en-US' } },
    { name: 'de', use: { locale: 'de-DE' }, testIgnore: ['**/world.spec.ts', '**/village-world.spec.ts', '**/steps.spec.ts'] },
  ],
  webServer: { command: 'npx vite build && npx vite preview --port 4173 --strictPort', url: 'http://localhost:4173/LearnAI/', reuseExistingServer: false },
});
