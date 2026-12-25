import { defineConfig } from '@playwright/test'
import { existsSync } from 'node:fs'
export default defineConfig({
  testDir: 'tests',
  testMatch: '**/*.spec.ts',
  workers: 2,
  fullyParallel: true,
  timeout: 90000,
  expect: { timeout: 7000 },
  use: {
    actionTimeout: 15000,
    baseURL: 'http://127.0.0.1:4173',
    launchOptions: {
      executablePath:
        process.env.CHROMIUM_PATH ||
        (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined),
    },
    screenshot: 'only-on-failure',
  },
  webServer: { command: 'node tests/serve.mjs', url: 'http://127.0.0.1:4173' },
})
