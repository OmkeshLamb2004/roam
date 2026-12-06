import { defineConfig } from '@playwright/test'
import { existsSync } from 'node:fs'
const edge = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 70000,
  workers: 2,
  use: {
    baseURL: 'http://127.0.0.1:4187',
    headless: true,
    viewport: { width: 1400, height: 1000 },
    launchOptions: {
      ...(existsSync(edge) ? { executablePath: edge } : {}),
      args: ['--enable-unsafe-swiftshader'],
    },
  },
  webServer: {
    command: 'npm run preview -- --port 4187 --strictPort',
    url: 'http://127.0.0.1:4187',
    reuseExistingServer: !process.env.CI,
    timeout: 30000,
  },
})
