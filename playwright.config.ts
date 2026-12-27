import { existsSync } from 'node:fs';
import { defineConfig } from '@playwright/test';

const chromiumLaunchOptions = {
  executablePath:
    process.env.CHROMIUM ||
    (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined),
  args: ['--no-sandbox'],
};

export default defineConfig({
  testDir: './tests/browser',
  testMatch: '**/*.spec.cjs',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: 0,
  workers: process.env.PW_WORKERS
    ? Number(process.env.PW_WORKERS)
    : process.env.CI
      ? 2
      : undefined,
  timeout: 180_000,
  reporter: process.env.CI
    ? [['github'], ['list'], ['html', { open: 'never' }]]
    : [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL: process.env.BASE_URL || 'http://127.0.0.1:4173/OpenChess/',
  },
  ...(process.env.BASE_URL
    ? {}
    : {
        webServer: {
          command: 'node scripts/serve-preview.mjs',
          url: 'http://127.0.0.1:4173/OpenChess/',
          reuseExistingServer: !process.env.CI,
          timeout: 30_000,
        },
      }),
  projects: [
    {
      name: 'desktop-chromium',
      testMatch: '**/desktop.spec.cjs',
      use: {
        browserName: 'chromium',
        launchOptions: chromiumLaunchOptions,
      },
    },
    {
      name: 'mobile-chromium',
      testMatch: '**/mobile.spec.cjs',
      use: {
        browserName: 'chromium',
        launchOptions: chromiumLaunchOptions,
      },
    },
    {
      name: 'mobile-webkit',
      testMatch: '**/webkit.spec.cjs',
      use: {
        browserName: 'webkit',
      },
    },
  ],
});
