import { test, expect } from '@playwright/test';
import { BASE_URL } from '../../helpers/env';
import { getPersistedLang, isLanguageButtonActive } from '../../helpers/lang';
import { waitGoodProfile } from '../../helpers/api';
import { elements } from './elements';

test('AUTH-05 — Переключение языка Русский / English [P1]', async ({ page, browser }) => {
    test.setTimeout(60_000);

    await page.goto(`${BASE_URL}/login`);

    // Получаем локаторы кнопок языка
    const RuButton = elements.ruButton(page);
    const EnButton = elements.enButton(page);

    await test.step('Первоначальное состояние: Русский язык активен', async () => {
        // Проверяем активность кнопок
        await expect.soft(isLanguageButtonActive(RuButton)).resolves.toBe(true);
        await expect.soft(isLanguageButtonActive(EnButton)).resolves.toBe(false);

        // Проверяем русский интерфейс
        await expect.soft(elements.loginInput(page)).toHaveAttribute('placeholder', 'Имя пользователя');
        await expect.soft(elements.passwordInput(page)).toHaveAttribute('placeholder', 'Пароль');
        await expect.soft(elements.loginButton(page)).toContainText('Войти');

        // Проверяем сохраненный язык
        await expect.soft(await getPersistedLang(page), 'language в persist:root').toBe('ru');
    });

    await test.step('Переключение на английский язык', async () => {
        await EnButton.click();

        // Проверяем активность кнопок после переключения
        await expect.soft(isLanguageButtonActive(EnButton)).resolves.toBe(true);
        await expect.soft(isLanguageButtonActive(RuButton)).resolves.toBe(false);

        // Проверяем английский интерфейс
        await expect.soft(elements.loginInput(page)).toHaveAttribute('placeholder', 'Login');
        await expect.soft(elements.passwordInput(page)).toHaveAttribute('placeholder', 'Password');
        await expect.soft(elements.loginButton(page)).toContainText('Enter');

        // Проверяем сохранение в persist:root
        await expect.soft(await getPersistedLang(page), 'language в persist:root').toBe('en');
    });

    await test.step('Проверка сохранения языка после перезагрузки', async () => {
        await page.reload();

        // Проверяем сохранение настроек после перезагрузки
        await expect.soft(isLanguageButtonActive(EnButton)).resolves.toBe(true);
        await expect.soft(isLanguageButtonActive(RuButton)).resolves.toBe(false);

        // Проверяем интерфейс
        await expect.soft(elements.loginInput(page)).toHaveAttribute('placeholder', 'Login');
        await expect.soft(elements.loginButton(page)).toContainText('Enter');

        // Проверяем сохраненный язык
        await expect.soft(await getPersistedLang(page), 'language в persist:root').toBe('en');
    });

    await test.step('Проверка языка в новой сессии', async () => {
        const storageState = await page.context().storageState();
        const newContext = await browser.newContext({ storageState });
        const newPage = await newContext.newPage();
        await newPage.goto(`${BASE_URL}/login`);

        const newRu = elements.ruButton(newPage);
        const newEn = elements.enButton(newPage);

        // Проверяем активность кнопок
        await expect.soft(isLanguageButtonActive(newEn)).resolves.toBe(true);
        await expect.soft(isLanguageButtonActive(newRu)).resolves.toBe(false);

        // Проверяем интерфейс
        await expect.soft(elements.loginInput(newPage)).toHaveAttribute('placeholder', 'Login');
        await expect.soft(elements.loginButton(newPage)).toContainText('Enter');

        // Проверяем сохраненный язык
        await expect.soft(await getPersistedLang(newPage), 'language в persist:root').toBe('en');

        await newContext.close();
    });

    await test.step('Проверка языка при авторизации', async () => {
    // Проверяем, что поля изначально пустые
    await expect.soft(elements.loginInput(page)).toHaveValue('');
    await expect.soft(elements.passwordInput(page)).toHaveValue('');

    // Проверяем интерфейс на английском
    await expect.soft(elements.loginInput(page)).toHaveAttribute('placeholder', 'Login');
    await expect.soft(elements.passwordInput(page)).toHaveAttribute('placeholder', 'Password');
    await expect.soft(elements.loginButton(page)).toContainText('Enter');

    // Проверяем состояние кнопки
    await expect.soft(elements.loginButton(page)).toBeDisabled();

    // Заполняем форму
    await elements.loginInput(page).click();
    await elements.loginInput(page).fill(credentials.login);
    await elements.loginInput(page).press('Tab');
    await expect.soft(elements.passwordInput(page)).toBeFocused();

    // Проверяем состояние при незаполненном пароле
    await expect.soft(elements.loginButton(page)).toBeDisabled();

    await elements.passwordInput(page).fill(credentials.password);
    await expect.soft(elements.loginButton(page)).toBeEnabled();

    // Слушатели для API запросов
    const loginPromise = page.waitForResponse(r => 
        r.url().includes('/api/v1/login') && r.request().method() === 'POST'
    );
    const profilePromise = waitGoodProfile(page);

    // Выполняем вход
    await elements.loginButton(page).click();

    // Проверяем POST /login
    const loginResp = await loginPromise;
    await expect.soft(loginResp.status()).toBe(200);
    const loginBody = await loginResp.request().postDataJSON();
    await expect.soft(loginBody.device_info.locale, 'device_info.locale в POST /login').toBe('en');

    // Проверяем GET /profile
    const profile = await (await profilePromise).json();
    await expect.soft(profile.data.profile.language_code, 'language_code из профиля').toBe('en');

    // Проверяем редирект
    await expect.soft(page).toHaveURL(/\/onpass\/scan/);

    // Проверяем сохраненный язык
    await expect.soft(await getPersistedLang(page), 'language в persist:root').toBe('en');
});
});