import { defineConfig } from '@playwright/test';

const url = 'http://localhost:4173/cello-tuner/';

export default defineConfig({
  testDir: 'tests/e2e',
  fullyParallel: true,
  workers: 3,
  timeout: 30_000,
  use: { baseURL: url },
  // Tests the production build, at the same path GitHub Pages uses.
  webServer: {
    command: 'npm run build && npm run preview -- --strictPort',
    url,
    reuseExistingServer: !process.env.CI,
  },
  projects: [
    { name: 'chromium', use: { browserName: 'chromium' } },
    // Closest thing to Safari here. It has no fake microphone and no offline mode, so it
    // covers layout and errors only. docs/device-checklist.md covers the rest by hand.
    ...(process.env.CI
      ? [
          {
            name: 'webkit',
            use: { browserName: 'webkit' as const },
            testMatch: 'app.spec.ts',
            grepInvert: /no network/,
          },
        ]
      : []),
  ],
});
