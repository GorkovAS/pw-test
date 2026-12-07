import { test, expect } from '@playwright/test';
import { BASE_URL, credentials } from '../../helpers/env';
import { elements } from './elements';

test('AUTH-02 — Неверные учётные данные [P1]', async ({ page }) => {
  // Переход на страницу входа
  await page.goto(`${BASE_URL}/login`);

  // Получение элементов страницы
  const loginInput = elements.loginInput(page);
  const passwordInput = elements.passwordInput(page);
  const loginButton = elements.loginButton(page);

  await test.step('Ввод некорректных учетных данных', async () => {
    // Ввод некорректного логина
    await loginInput.fill('skykzn_01');
    
    // Ввод некорректного пароля
    await passwordInput.fill('pass14');
    
    // Попытка входа
    await loginButton.click();
  });

  await test.step('Проверка отображения сообщения об ошибке', async () => {
    // Проверка появления общего сообщения об ошибке
    const errorMessage = page.getByText('Неверные учетные данные');
    await expect.soft(errorMessage).toBeVisible();
  });

  await test.step('Проверка ошибок на полях ввода', async () => {
    // Проверка ошибки у поля логина
    const loginError = page
      .locator('input[name="login"]')
      .locator('..')
      .locator('div.Input-module_error__k-mSK');
    await expect.soft(loginError).toBeAttached();

    // Проверка ошибки у поля пароля
    const passwordError = page
      .locator('input[name="password"]')
      .locator('..')
      .locator('..')
      .locator('div.Input-module_error__k-mSK');
    await expect.soft(passwordError).toBeAttached();
  });

  await test.step('Проверка иконки ошибки', async () => {
    // Проверка наличия иконки ошибки
    const passwordErrorIcon = page.locator('svg[class*="errorIcon"]');
    await expect.soft(passwordErrorIcon).toBeVisible();
  });

  await test.step('Проверка сохранения на странице входа', async () => {
    // Проверка, что пользователь остался на странице входа
    await expect.soft(page).toHaveURL(/\/login/);
  });
});
