import { test, expect } from '@playwright/test';
import { BASE_URL, adminCredentials } from '../../helpers/env';
import { loginAndCaptureProfile } from './actions';
import { elements } from './elements';

test('AUTH-04 — Вход администратора на dashboard [P1]', async ({ page }) => {
    //await page.goto(`${BASE_URL}/login`);

    let groupName;
    let userLogin;
    let serviceType;
    let points;

    await test.step('Авторизация', async () => {
        // Используем хелпер для авторизации
        const profile = await loginAndCaptureProfile(page, adminCredentials, 'enter');

        // Проверяем успешный ответ
        await expect.soft(profile.responseCode).toBe(0, 'Ошибка при получении профиля');

        // Регистрируем слушатели для статистики ДО входа
        const statWeekPromise = page.waitForResponse(r =>
            r.url().includes('/api/v1/statistic') && r.url().includes('type=week') && r.request().method() === 'GET'
        );
        const statMonthPromise = page.waitForResponse(r =>
            r.url().includes('/api/v1/statistic') && r.url().includes('type=month') && r.request().method() === 'GET'
        );

        groupName = profile.data.profile.group_name;
        userLogin = profile.data.profile.login;
        serviceType = profile.data.profile.service_type;
        points = profile.data.profile.points;

        // Проверки роли
        await expect.soft(profile.data.profile.is_admin, 'is_admin из профиля').toBe(true);
        await expect.soft(profile.data.profile.group_tag, 'group_tag из профиля').toBe('admin');

        // Проверка точек
        await expect.soft(points.length, 'в профиле есть хотя бы одна точка').toBeGreaterThan(0);
        for (const [i, point] of points.entries()) {
            await expect.soft(point.airport, `points[${i}].airport`).toBeTruthy();
            await expect.soft(point.point_id, `points[${i}].point_id`).toBeTruthy();
            await expect.soft(point.point_name, `points[${i}].point_name`).toBeTruthy();
            await expect.soft(
                Array.isArray(point.photo_path) && point.photo_path.length > 0,
                `points[${i}].photo_path — массив с фото`
            ).toBe(true);
        }

        // Проверка статистики
        const statWeek = await statWeekPromise;
        const statMonth = await statMonthPromise;
        await expect.soft(statWeek.status()).toBe(200);
        await expect.soft((await statWeek.json()).responseCode).toBe(0);
        await expect.soft(statMonth.status()).toBe(200);
        await expect.soft((await statMonth.json()).responseCode).toBe(0);

        // Проверка URL
        await expect.soft(page).toHaveURL(/\/onpass\/dashboard/);
    });

    await test.step('Проверка контекста dashboard', async () => {
        // Логотип
        await expect.soft(elements.logoLink(page)).toBeVisible();

        // Учетные данные
        await expect.soft(elements.credsLabel(page)).toBeVisible();
        await expect.soft(elements.adminBadge(page)).toBeVisible();
        await expect.soft(elements.adminBadge(page)).toContainText(userLogin);

        // Графики
        await expect.soft(elements.chartWeek(page)).toBeVisible();
        await expect.soft(elements.chartMonth(page)).toBeVisible();
        await expect.soft(elements.charts(page)).toHaveCount(2);
    });

    await test.step('Проверка карточек точек', async () => {
    for (const [i, point] of points.entries()) {
        // Проверка заголовка карточки
        await expect.soft(
            page.getByText(point.point_name, { exact: true }),
            `карточка точки [${i}] «${point.point_name}»`
        ).toBeVisible();

        // Проверка наличия фотографий
        for (const photoUrl of point.photo_path) {
            await expect.soft(
                page.locator(`img[src="${photoUrl}"]`),
                `фото точки «${point.point_name}»: ${photoUrl}`
            ).toBeAttached();
        }
    }
});

await test.step('Проверка бокового меню', async () => {
    await elements.sideMenu(page).hover();

    // Проверка заголовка роли
    await expect.soft(elements.roleTitle(page)).toBeVisible();
    await expect.soft(elements.roleTitle(page)).toHaveText(groupName);

    // Видимость пунктов меню
    await expect.soft(elements.historyLink(page)).toBeVisible();
    await expect.soft(elements.dashboardLink(page)).toBeVisible();
    await expect.soft(elements.statisticsLink(page)).toBeVisible();
    await expect.soft(elements.reportLink(page)).toBeVisible();
    await expect.soft(elements.logoutButton(page)).toBeVisible();

    // Проверка отсутствия пункта регистрации
    await expect.soft(elements.scanLink(page)).toHaveCount(0);

    // Проверка текстов в меню
    await expect.soft(elements.historyLink(page)).toContainText('История');
    await expect.soft(elements.dashboardLink(page)).toContainText('Главная');
    await expect.soft(elements.statisticsLink(page)).toContainText('Статистика');
    await expect.soft(elements.reportLink(page)).toContainText('Отчёты');
    await expect.soft(elements.logoutButton(page)).toContainText('Выход');

    // Проверка ссылок
    await expect.soft(elements.historyLink(page)).toHaveAttribute('href', '/onpass/history');
    await expect.soft(elements.dashboardLink(page)).toHaveAttribute('href', '/onpass/dashboard');
    await expect.soft(elements.statisticsLink(page)).toHaveAttribute('href', '/onpass/statistics');
    await expect.soft(elements.reportLink(page)).toHaveAttribute('href', '/onpass/reports');
});

await test.step('Проверка прямого доступа к операторским страницам', async () => {
    for (const path of ['/onpass/scan', '/onpass/setup']) {
        await page.goto(`${BASE_URL}${path}`);
        await expect.soft(page, `переход на ${path} должен вернуть на /404`).toHaveURL(/\/404/, { timeout: 7_000 });
    }
});

await test.step('Проверка кнопки выхода', async () => {
    await elements.sideMenu(page).hover();
    await elements.logoutButton(page).click();
    await expect.soft(page).toHaveURL(/\/login/);
});
});