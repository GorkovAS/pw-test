import { test, expect } from '@playwright/test';
import { BASE_URL, credentials } from '../../helpers/env'; // Импортируем базовые настройки окружения
import { loginAndCaptureProfile } from './actions'; // Функция авторизации
import { elements } from './elements'; // Локаторы элементов интерфейса

test('AUTH-03 — Вход оператора, контекст и меню [P1]', async ({ page }) => {
    let groupName;
    let checkPointText;
    let userLogin;

    // Шаг 1: Авторизация пользователя
    await test.step('Авторизация', async () => {
        // Выполняем авторизацию через хелпер
        const profile = await loginAndCaptureProfile(page, credentials, 'enter');

        // Проверяем корректность ответа от сервера
        await expect.soft(profile.responseCode).toBeLessThanOrEqual(20);
        await expect.soft(profile.responseCode).toBeGreaterThanOrEqual(0);
;

        if (profile.responseCode === 0) {
            // Сохраняем данные профиля
            groupName = profile.data.profile.group_name;
            userLogin = profile.data.profile.login;

            // Проверяем роль пользователя
            await expect.soft(profile.data.profile.is_admin, 'is_admin из профиля').toBe(false);
            await expect.soft(profile.data.profile.group_tag, 'group_tag из профиля').toBe('operator');

            // Обрабатываем информацию о точке регистрации
            const point = profile.data.profile.points[0];
            checkPointText = `${point.airport.replace(/,\s*$/, '')}: ${point.point_name}`;

            // Проверяем корректность перехода после авторизации
            await expect.soft(page).toHaveURL(/\/onpass\/scan/);
        }
    });

    // Шаг 2: Проверка элементов контекста
    await test.step('Проверка контекста страницы', async () => {
        // Проверяем видимость и корректность отображения элементов
        await expect.soft(elements.logoLink(page)).toBeVisible(); // Логотип
        await expect.soft(elements.pageTitle(page)).toBeVisible(); // Заголовок страницы
        await expect.soft(elements.pageTitle(page)).toContainText('Регистрация');
        
        await expect.soft(elements.checkPoint(page)).toBeVisible(); // Точка регистрации
        await expect.soft(elements.checkPoint(page)).toContainText(checkPointText);
        
        await expect.soft(elements.userLabel(page)).toBeVisible(); // Информация о пользователе
        await expect.soft(elements.userLabel(page)).toContainText(userLogin);
        
        // Остальные элементы интерфейса
        await expect.soft(elements.qrHeading(page)).toBeVisible();
        await expect.soft(elements.qrHeading(page)).toContainText('Сканирование QR-кода');
        
        await expect.soft(elements.setupAlert(page)).toBeVisible();
        await expect.soft(elements.setupAlert(page)).toContainText('Настройка сканера не проведена');
        
        await expect.soft(elements.setupLink(page)).toBeVisible();
        await expect.soft(elements.setupLink(page)).toHaveAttribute('href', '/onpass/setup');
    });

    // Шаг 3: Проверка бокового меню

    await test.step('Проверка бокового меню', async () => {
    // Наводим курсор на меню
    await elements.sideMenu(page).hover();

    // Проверяем заголовок роли
    await expect.soft(elements.roleTitle(page)).toBeVisible();
    await expect.soft(elements.roleTitle(page)).toHaveText(groupName);

    // Проверяем видимость пунктов меню
    await expect.soft(elements.historyLink(page)).toBeVisible();
    await expect.soft(elements.scanLink(page)).toBeVisible();
    await expect.soft(elements.setupMenuLink(page)).toBeVisible();
    await expect.soft(elements.guideLink(page)).toBeVisible();
    await expect.soft(elements.logoutButton(page)).toBeVisible();

    // Проверяем тексты в пунктах меню
    await expect.soft(elements.historyLink(page)).toContainText('История');
    await expect.soft(elements.scanLink(page)).toContainText('Регистрация');
    await expect.soft(elements.setupMenuLink(page)).toContainText('Настройки');
    await expect.soft(elements.guideLink(page)).toContainText('Инструкция пользователя');
    await expect.soft(elements.logoutButton(page)).toContainText('Выход');

    // Проверяем корректность ссылок
    await expect.soft(elements.historyLink(page)).toHaveAttribute('href', '/onpass/history');
    await expect.soft(elements.scanLink(page)).toHaveAttribute('href', '/onpass/scan');
    await expect.soft(elements.setupMenuLink(page)).toHaveAttribute('href', '/onpass/setup');
    await expect.soft(elements.guideLink(page)).toHaveAttribute('target', '_blank');

    // Проверка дополнительных атрибутов
    await expect.soft(elements.guideLink(page)).toHaveAttribute('target', '_blank');
});

// Проверка инструкции пользователя
await test.step('Проверка инструкции пользователя', async () => {
    const [outcome] = await Promise.all([
        Promise.race([
            page.context().waitForEvent('page').then(p => ({ kind: 'popup', popup: p })),
            page.context().waitForEvent('download').then(d => ({ kind: 'download', download: d })),
        ]),
        elements.guideLink(page).click(),
    ]);

    if (outcome.kind === 'popup') {
        await expect.soft(outcome.popup).toHaveURL(/user_guide_ru\.pdf/, { timeout: 15_000 });
        await outcome.popup.close();
    } else {
        await expect.soft(outcome.download.suggestedFilename()).toBe('user_guide_ru.pdf');
        await outcome.download.cancel().catch(() => {});
    }

    const href = await elements.guideLink(page).getAttribute('href');
    const pdfUrl = new URL(href, page.url()).toString();
    const response = await page.request.head(pdfUrl);
    await expect.soft(response.status()).toBe(200);
    await expect.soft(response.headers()['content-type']).toContain('application/pdf');
});

// Проверка кнопки выхода
await test.step('Проверка кнопки выхода', async () => {
    await elements.sideMenu(page).hover();
    await elements.logoutButton(page).click();
    await expect.soft(page).toHaveURL(/\/login/);
});
}); 