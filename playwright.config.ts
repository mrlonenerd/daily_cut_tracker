import { defineConfig, devices } from '@playwright/test'

export default defineConfig({
  testDir: './e2e',
  projects: [{ name: 'mobile-chromium', use: { ...devices['Pixel 7'] } }],
  use: { baseURL: 'http://127.0.0.1:5173' },
  webServer: {
    command: 'npm run dev',
    url: 'http://127.0.0.1:5173',
    stdout: 'pipe',
    stderr: 'pipe',
    timeout: 30000,
  },
})
