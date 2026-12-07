import { defineConfig, devices } from '@playwright/test';
import dotenv from 'dotenv';
import path from 'path';

// NODE_ENV задаётся npm-скриптом (npm run test:dev и т.д.), по умолчанию — dev
const env = process.env.NODE_ENV || 'dev';

// путь строим от папки конфига, чтобы запуск работал из любого места
dotenv.config({ path: path.resolve(__dirname, `.env.${env}`) });

// проверка обязательных переменных — ошибка сразу при старте, а не в середине теста
const required = ['BASE_URL', 'TEST_LOGIN', 'TEST_PASSWORD', 'ADMIN_LOGIN', 'ADMIN_PASSWORD'];
const missing = required.filter(name => !process.env[name]);
if (missing.length) {
  throw new Error(
    `Не заданы переменные окружения: ${missing.join(', ')}. ` +
    `Проверьте файл .env.${env} или скопируйте .env.example.`
  );
}

/**
 * See https://playwright.dev/docs/test-configuration.
 */
export default defineConfig({
  testDir: './tests',
  /* Run tests in files in parallel */
  fullyParallel: true,
  /* Fail the build on CI if you accidentally left test.only in the source code. */
  forbidOnly: !!process.env.CI,
  /* Retry: из .env (RETRIES), в CI можно перебить переменной окружения */
  retries: process.env.RETRIES ? Number(process.env.RETRIES) : (process.env.CI ? 2 : 0),
  /* Workers: из .env (WORKERS); на CI по-прежнему 1, чтобы не нагружать стенд */
  workers: process.env.CI ? 1 : (process.env.WORKERS ? Number(process.env.WORKERS) : undefined),
  /* Reporter to use. See https://playwright.dev/docs/test-reporters */
  reporter: 'html',
  use: {
    /* Base URL: берём из .env — теперь page.goto('/login') будет работать */
    baseURL: process.env.BASE_URL,
    /* Headless: из .env (HEADLESS=true|false) */
    headless: process.env.HEADLESS !== 'false',
    /* Collect trace when retrying the failed test. */
    trace: 'on-first-retry',
  },

  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
    // ...остальные закомментированные проекты не трогаем
  ],
});
