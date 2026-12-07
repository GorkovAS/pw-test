import type { Page } from '@playwright/test';
import { elements } from './elements';
import { waitGoodProfile } from '../../helpers/api';
import { BASE_URL } from '../../helpers/env';
import { expect } from '@playwright/test';

// Определяем тип Creds для типизации параметров
export type Creds = { login: string; password: string };

export const loginAndCaptureProfile = async (
  page: Page,
  creds: Creds,
  mode: 'enter' | 'click' = 'enter'
): Promise<any> => {
  await page.goto(`${BASE_URL}/login`);
  
  // проверка загрузки страницы входа
  await page.waitForURL(/\/login$/);
  await expect(elements.loginInput(page)).toBeVisible();
  await expect(elements.passwordInput(page)).toBeVisible();

  // Активируем поле логина кликом
  await elements.loginInput(page).click();
  
  // Заполняем поле логина
  await elements.loginInput(page).fill(creds.login);
  
  // Переключаемся на поле пароля через Tab
  await elements.loginInput(page).press('Tab');
  
  // Заполняем поле пароля
  await elements.passwordInput(page).fill(creds.password);

  if (mode === 'enter') {
    await elements.passwordInput(page).press('Enter');
  } else {
    await elements.loginButton(page).click();
  }

  const profilePromise = waitGoodProfile(page);
  const resp = await profilePromise;
  const profile = await resp.json();

  if (profile.responseCode !== 0) {
    throw new Error(`Ошибка авторизации: ${profile.responseMessage}`);
  }

  return profile;
};
