import { test, expect, Page } from '@playwright/test';
import { credentials, BASE_URL } from '../../helpers/env';
import { getPersistedLang, isLanguageButtonActive } from '../../helpers/lang';
import { waitGoodProfile } from '../../helpers/api';
import { elements } from './elements';

test('AUTH-06 — Выход из профиля и завершение сессии [P1]', async ({ page }) => {
    test.setTimeout(60_000);

        let tokenFirst;
    let sessionIdFirst;

    const waitGoodProfile = async () => {
        for (;;) {
            const resp = await page.waitForResponse(r =>
                r.url().includes('/api/v1/profile') && r.request().method() === 'GET'
            );
            const body = await resp.json();
            if (body.responseCode === 0) return body;
        }
    };

    await test.step('Авторизация', async () => {
        await elements.loginInput(page).fill(credentials.login);
        await elements.passwordInput(page).fill(credentials.password);
        await elements.passwordInput(page).press('Enter');

        const profile = await waitGoodProfile();

        await expect.soft(profile.data.profile.is_admin, 'is_admin из профиля').toBe(false);
        await expect.soft(profile.data.profile.group_tag, 'group_tag из профиля').toBe('operator');

        await expect.soft(page).toHaveURL(/\/onpass\/scan/);
    });

    await test.step('Фиксация токена и session_id', async () => {
        tokenFirst = await page.evaluate(() => localStorage.getItem('token'));
        const sessionCookie = (await page.context().cookies()).find(c => c.name === 'session_id');

        await expect.soft(tokenFirst, 'token в localStorage').toBeTruthy();
        await expect.soft(sessionCookie, 'кука session_id').toBeTruthy();
        sessionIdFirst = sessionCookie.value;
    });

    await test.step('Выполнение выхода', async () => {
        await elements.sideMenu(page).hover();

        const logoutPromise = page.waitForResponse(r =>
            r.url().includes('/api/v1/logout') && r.request().method() === 'POST'
        );

        await elements.logoutButton(page).click();

        const logoutResponse = await logoutPromise;
        await expect.soft(logoutResponse.status()).toBe(200);

        const logoutBody = await logoutResponse.json();
        await expect.soft(logoutBody.responseCode, 'responseCode logout').toBe(0);
        await expect.soft(logoutBody.responseMessage, 'responseMessage logout').toBe('Запрос обработан успешно');

        await expect.soft(page).toHaveURL(/\/login/, { timeout: 7_000 });
    });

    await test.step('Проверка поведения без сессии', async () => {
        const profilePromise = page.waitForResponse(r =>
            r.url().includes('/api/v1/profile') && r.request().method() === 'GET'
        , { timeout: 5_000 }).catch(() => null);

        await page.goto(`${BASE_URL}/onpass/scan`).catch(() => {});

        await expect.soft(page).toHaveURL(/\/login/, { timeout: 7_000 });

        if (profilePromise) {
            const profile = await profilePromise;
            const response = await profile.json();
            await expect.soft(response.responseCode, 'responseCode профиля').toBe(20);
            await expect.soft(response.responseMessage, 'responseMessage профиля').toBe('Истек срок действия сессии');
        }
    });

    await test.step('Повторная авторизация', async () => {
    await elements.loginInput(page).fill(credentials.login);
    await elements.passwordInput(page).fill(credentials.password);
    await elements.passwordInput(page).press('Enter');

    const profile = await waitGoodProfile();
    await expect.soft(profile.responseCode, 'responseCode профиля при повторном входе').toBe(0);

    await expect.soft(page).toHaveURL(/\/onpass\/scan/);

    const tokenSecond = await page.evaluate(() => localStorage.getItem('token'));
    const sessionCookie = (await page.context().cookies()).find(c => c.name === 'session_id');

    await expect.soft(tokenSecond, 'token после второго входа').toBeTruthy();
    await expect.soft(sessionCookie, 'кука session_id после второго входа').toBeTruthy();

    // значения должны отличаться от первого входа
    await expect.soft(tokenSecond, 'token отличается от первого входа').not.toBe(tokenFirst);
    await expect.soft(sessionCookie.value, 'session_id отличается от первого входа').not.toBe(sessionIdFirst);

    // проверяем, что после повторного входа все работает корректно
    await expect.soft(profile.data.profile.is_admin, 'is_admin после повторного входа').toBe(false);
    await expect.soft(profile.data.profile.group_tag, 'group_tag после повторного входа').toBe('operator');
});

await test.step('Финальная проверка состояния', async () => {
    // проверяем, что все данные корректно сохранились
    await elements.sideMenu(page).hover();
    await expect.soft(elements.userLabel(page)).toBeVisible();

    // проверяем, что можно снова выйти
    const logoutPromise = page.waitForResponse(r =>
        r.url().includes('/api/v1/logout') && r.request().method() === 'POST'
    );

    await elements.logoutButton(page).click();
    const logoutResponse = await logoutPromise;
    await expect.soft(logoutResponse.status()).toBe(200);

    await expect.soft(page).toHaveURL(/\/login/, { timeout: 7_000 });
});
});
