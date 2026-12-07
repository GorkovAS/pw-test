import { test, expect } from '@playwright/test';
import { BASE_URL, credentials } from '../../helpers/env';
import { elements } from './elements';

test('AUTH-01 — Вход заблокирован при незаполненных полях [P1]', async ({ page }) => {
  // Основной переход на страницу
  await page.goto(`${BASE_URL}/login`);

  const loginInput = elements.loginInput(page);
  const passwordInput = elements.passwordInput(page);
  const loginButton = elements.loginButton(page);

  await test.step('Проверка начальных значений полей', async () => {
    await expect.soft(loginInput).toHaveValue('');
    await expect.soft(passwordInput).toHaveValue('');
    await expect.soft(loginButton).toBeDisabled();
  });

  await test.step('Проверка при заполнении только логина', async () => {
    await loginInput.fill(credentials.login);
    await expect.soft(loginButton).toBeDisabled();
  });

  await test.step('Проверка при очистке логина', async () => {
    await loginInput.clear();
    await expect.soft(loginInput).toHaveValue('');
    await expect.soft(loginButton).toBeDisabled();
  });

  await test.step('Проверка при заполнении только пароля', async () => {
    await passwordInput.fill(credentials.password);
    await expect.soft(loginButton).toBeDisabled();
  });
});
