import { defineConfig } from '@playwright/test';

export default defineConfig({
	testDir: './src/lib/e2e',
	webServer: { command: 'npm run build && npm run preview', port: 4173 },
	testMatch: '**/*.e2e.{ts,js}'
});
