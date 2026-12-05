import { defineConfig } from '@playwright/test';

const baseURL = 'http://127.0.0.1:8770';
const executablePath = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH;

export default defineConfig({
  testDir: './tests/playwright',
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL,
    browserName: 'chromium',
    launchOptions: executablePath ? { executablePath } : {},
  },
  webServer: {
    command: 'npm run build && node scripts/preview.mjs',
    url: `${baseURL}/api/health`,
    reuseExistingServer: false,
  },
});
