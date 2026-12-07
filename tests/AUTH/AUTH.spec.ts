import { test, expect, Page } from '@playwright/test';
import { credentials, BASE_URL } from '../../helpers/env';
import { getPersistedLang, isLanguageButtonActive } from '../../helpers/lang';
import { waitGoodProfile } from '../../helpers/api';
import { elements } from './elements';


test.describe('AUTH', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto(`${BASE_URL}/login`);
  });

  test('AUTH-01 — Вход заблокирован при незаполненных полях [P1]', async ({ page }) => {
    const loginInput = elements.loginInput(page);
    const passwordInput = elements.passwordInput(page);
    const loginButton = elements.loginButton(page);

    // 1. Проверка, что поля изначально пустые
    await expect.soft(loginInput).toHaveValue('');
    await expect.soft(passwordInput).toHaveValue('');

    // Кнопка не активна при пустых полях
    await expect.soft(loginButton).toBeDisabled();

    // Заполняем логин
    await loginInput.fill('skykzn_01');

    // 2. Кнопка не активна (пароль пустой)
    await expect.soft(loginButton).toBeDisabled();

    // Очищаем логин
    await loginInput.clear();
    await expect.soft(loginInput).toHaveValue('');

    // 3. Кнопка не активна
    await expect.soft(loginButton).toBeDisabled();

    // Заполняем пароль
    await passwordInput.fill('pass142');

    // 4. Кнопка не активна (логин пустой)
    await expect.soft(loginButton).toBeDisabled();
  });

  test('AUTH-02 — Неверные учётные данные [P1]', async ({ page }) => {
    const loginInput = elements.loginInput(page);
    const passwordInput = elements.passwordInput(page);
    const loginButton = elements.loginButton(page);

    await loginInput.fill('skykzn_01');
    await passwordInput.fill('pass14');

    await loginButton.click();

    const errorMessage = page.getByText('Неверные учетные данные');
    await expect.soft(errorMessage).toBeVisible();

    // Ошибка у логина
    const loginError = page
      .locator('input[name="login"]')
      .locator('..')
      .locator('div.Input-module_error__k-mSK');
    await expect.soft(loginError).toBeAttached();

    // Ошибка у пароля
    const passwordError = page
      .locator('input[name="password"]')
      .locator('..')
      .locator('..')
      .locator('div.Input-module_error__k-mSK');
    await expect.soft(passwordError).toBeAttached();

    // Иконка ошибки у пароля
    const passwordErrorIcon = page.locator('svg[class*="errorIcon"]');
    await expect.soft(passwordErrorIcon).toBeVisible();

    // Сессия не создана — пользователь на странице логина
    await expect.soft(page).toHaveURL(/\/login/);
  });

  test('AUTH-03 — Вход оператора, контекст и меню [P1]', async ({ page }) => {
    let groupName;
    let checkPointText;
    let userLogin;

    await test.step('Авторизация', async () => {
      // кликнуть по полю логин
      await elements.loginInput(page).click();
      // ввести логин
      await elements.loginInput(page).fill('skykzn_01');
      // переключиться клавишей Tab на поле пароль
      await elements.loginInput(page).press('Tab');
      // убедиться, что фокус на пароле
      await expect.soft(elements.passwordInput(page)).toBeFocused();

      // ввести пароль
      await elements.passwordInput(page).fill('pass142');

      // строка для перехвата ответа на GET:/profile
      const profileResponsePromise = page.waitForResponse(resp =>
        resp.url().includes('/api/v1/profile') && resp.request().method() === 'GET'
      );

      // войти по нажатию Enter
      await elements.passwordInput(page).press('Enter');

      const profile = await profileResponsePromise.then(r => r.json());

      groupName = profile.data.profile.group_name;
      userLogin = profile.data.profile.login;

      // роль из API: оператор
      await expect.soft(profile.data.profile.is_admin, 'is_admin из профиля').toBe(false);
      await expect.soft(profile.data.profile.group_tag, 'group_tag из профиля').toBe('operator');

      const point = profile.data.profile.points[0];
      // на странице запятая и пробел перед двоеточием отброшены — чистим так же
      checkPointText = `${point.airport.replace(/,\s*$/, '')}: ${point.point_name}`;

      // проверка перехода после входа
      await expect.soft(page).toHaveURL(/\/onpass\/scan/);
    });

    await test.step('Контекст', async () => {
      // логотип виден
      await expect.soft(elements.logoLink(page)).toBeVisible();

      // виден заголовок страницы
      await expect.soft(elements.pageTitle(page)).toBeVisible();
      await expect.soft(elements.pageTitle(page)).toContainText('Регистрация');

      // видна точка регистрации посетителей
      await expect.soft(elements.checkPoint(page)).toBeVisible();
      await expect.soft(elements.checkPoint(page)).toContainText(checkPointText);

      // виден пользователь
      await expect.soft(elements.userLabel(page)).toBeVisible();
      await expect.soft(elements.userLabel(page)).toContainText(userLogin);

      // виден заголовок
      await expect.soft(elements.qrHeading(page)).toBeVisible();
      await expect.soft(elements.qrHeading(page)).toContainText('Сканирование QR-кода');

      // виден алерт
      await expect.soft(elements.setupAlert(page)).toBeVisible();
      await expect.soft(elements.setupAlert(page)).toContainText('Настройка сканера не проведена');

      // кнопка видна и ведёт на /onpass/setup
      await expect.soft(elements.setupLink(page)).toBeVisible();
      await expect.soft(elements.setupLink(page)).toHaveAttribute('href', '/onpass/setup');
    });

    await test.step('Боковое меню', async () => {
      await elements.sideMenu(page).hover();

      // заголовок роли в боковом меню соответствует group_name из профиля
      await expect.soft(elements.roleTitle(page)).toBeVisible();
      await expect.soft(elements.roleTitle(page)).toHaveText(groupName);

      // пункты меню появились
      await expect.soft(elements.historyLink(page)).toBeVisible();
      await expect.soft(elements.scanLink(page)).toBeVisible();
      await expect.soft(elements.setupMenuLink(page)).toBeVisible();
      await expect.soft(elements.guideLink(page)).toBeVisible();
      await expect.soft(elements.logoutButton(page)).toBeVisible();

      // названия пунктов меню соответствуют
      await expect.soft(elements.historyLink(page)).toContainText('История');
      await expect.soft(elements.scanLink(page)).toContainText('Регистрация');
      await expect.soft(elements.setupMenuLink(page)).toContainText('Настройки');
      await expect.soft(elements.guideLink(page)).toContainText('Инструкция пользователя');
      await expect.soft(elements.logoutButton(page)).toContainText('Выход');

      // кнопки меню имеют ссылки
      await expect.soft(elements.historyLink(page)).toHaveAttribute('href', '/onpass/history');
      await expect.soft(elements.scanLink(page)).toHaveAttribute('href', '/onpass/scan');
      await expect.soft(elements.setupMenuLink(page)).toHaveAttribute('href', '/onpass/setup');
      await expect.soft(elements.guideLink(page)).toHaveAttribute('target', '_blank');
    });

    await test.step('Инструкция пользователя: ссылка отдаёт PDF', async () => {
      // 1. Ловим, что произошло: новая вкладка или загрузка файла
      const [outcome] = await Promise.all([
        Promise.race([
          page.context().waitForEvent('page').then(p => ({ kind: 'popup', popup: p })),
          page.context().waitForEvent('download').then(d => ({ kind: 'download', download: d })),
        ]),
        elements.guideLink(page).click(),
      ]);

      if (outcome.kind === 'popup') {
        // браузер умеет рендерить PDF (headed-режим) — проверяем, что вкладка открылась по своему адресу
        await expect.soft(outcome.popup).toHaveURL(/user_guide_ru\.pdf/, { timeout: 15_000 });
        // закрываем вкладку
        await outcome.popup.close();
      } else {
        // headless: PDF отдаётся загрузкой
        await expect.soft(outcome.download.suggestedFilename()).toBe('user_guide_ru.pdf');
        // `cancel()` отменяем загрузку файла
        // `catch(() => {}` глушит ошибку, если скачивание прошло раньше
        await outcome.download.cancel().catch(() => {});
      }

      // 2. Проверяем, что отдает сервер, независимо от режима браузера: сервер отдаёт валидный PDF
      const href = await elements.guideLink(page).getAttribute('href');
      // href относительный ("/media/user_guide_ru.pdf") — достраиваем до абсолютного
      const pdfUrl = new URL(href, page.url()).toString();

      // полученный ответ
      const response = await page.request.head(pdfUrl);
      //проверяю статус ответа
      await expect.soft(response.status()).toBe(200);
      //подтверждение, что этот PDF
      await expect.soft(response.headers()['content-type']).toContain('application/pdf');
    });

    await test.step('Кнопка выхода кликабельна и ведёт на страницу логина', async () => {
      await elements.sideMenu(page).hover();

      await elements.logoutButton(page).click();

      // после выхода — редирект на страницу логина
      await expect.soft(page).toHaveURL(/\/login/);
    });
  });

  test('AUTH-04 — Вход администратора на dashboard [P1]', async ({ page }) => {
    let groupName;
    let userLogin;
    let serviceType;
    let points;

    await test.step('Авторизация', async () => {
      // кликнуть по полю логин
      await elements.loginInput(page).click();
      // ввести логин
      await elements.loginInput(page).fill('admin_kzn_sky');
      // переключиться клавишей Tab на поле пароль
      await elements.loginInput(page).press('Tab');
      // убедиться, что фокус на пароле
      await expect.soft(elements.passwordInput(page)).toBeFocused();

      // ввести пароль
      await elements.passwordInput(page).fill('pass142');

      // слушатели регистрируем ДО Enter: профиль и статистика уходят после входа
      const profileResponsePromise = page.waitForResponse(resp =>
        resp.url().includes('/api/v1/profile') && resp.request().method() === 'GET'
      );
      const statWeekPromise = page.waitForResponse(r =>
        r.url().includes('/api/v1/statistic') && r.url().includes('type=week')
        && r.request().method() === 'GET'
      );
      const statMonthPromise = page.waitForResponse(r =>
        r.url().includes('/api/v1/statistic') && r.url().includes('type=month')
        && r.request().method() === 'GET'
      );

      // войти по нажатию Enter
      await elements.passwordInput(page).press('Enter');

      const profile = await profileResponsePromise.then(r => r.json());

      groupName = profile.data.profile.group_name; // «Администратор»
      userLogin = profile.data.profile.login;      // admin_kzn_sky
      serviceType = profile.data.profile.service_type; // 'onpass' — пригодится дальше
      points = profile.data.profile.points;        // массив точек, может быть больше одной

      // роль из API: администратор
      await expect.soft(profile.data.profile.is_admin, 'is_admin из профиля').toBe(true);
      await expect.soft(profile.data.profile.group_tag, 'group_tag из профиля').toBe('admin');

      // каждая точка в points: airport, point_id, point_name, непустой photo_path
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

      // статистика: оба запроса отдались успешно
      const statWeek = await statWeekPromise;
      const statMonth = await statMonthPromise;
      await expect.soft(statWeek.status()).toBe(200);
      await expect.soft((await statWeek.json()).responseCode).toBe(0);
      await expect.soft(statMonth.status()).toBe(200);
      await expect.soft((await statMonth.json()).responseCode).toBe(0);

      // проверка перехода после входа: dashboard, а не scan
      await expect.soft(page).toHaveURL(/\/onpass\/dashboard/);
    });

    await test.step('Контекст dashboard', async () => {
      // логотип виден
      await expect.soft(elements.logoLink(page)).toBeVisible();

      // учетные данные пользователя: бейдж админа с логином
      await expect.soft(elements.credsLabel(page)).toBeVisible();
      await expect.soft(elements.adminBadge(page)).toBeVisible();
      await expect.soft(elements.adminBadge(page)).toContainText(userLogin);

      // заголовки графиков и сами графики отрисованы
      await expect.soft(elements.chartWeek(page)).toBeVisible();
      await expect.soft(elements.chartMonth(page)).toBeVisible();
      await expect.soft(elements.charts(page)).toHaveCount(2);
    });

    await test.step('Карточки точек отображаются по данным профиля', async () => {
      for (const [i, point] of points.entries()) {
        // заголовок карточки = point_name
        await expect.soft(
          page.getByText(point.point_name, { exact: true }),
          `карточка точки [${i}] «${point.point_name}»`
        ).toBeVisible();

        // каждое фото из photo_path присутствует в DOM с точным src
        for (const photoUrl of point.photo_path) {
          await expect.soft(
            page.locator(`img[src="${photoUrl}"]`),
            `фото точки «${point.point_name}»: ${photoUrl}`
          ).toBeAttached();
        }
      }
    });

    await test.step('Боковое меню', async () => {
      await elements.sideMenu(page).hover();

      // заголовок роли в боковом меню соответствует group_name из профиля
      await expect.soft(elements.roleTitle(page)).toBeVisible();
      await expect.soft(elements.roleTitle(page)).toHaveText(groupName);

      // пункты меню появились (у админа — свои, без «Настроек» и «Регистрации»)
      await expect.soft(elements.historyLink(page)).toBeVisible();
      await expect.soft(elements.dashboardLink(page)).toBeVisible();
      await expect.soft(elements.statisticsLink(page)).toBeVisible();
      await expect.soft(elements.reportLink(page)).toBeVisible();
      await expect.soft(elements.logoutButton(page)).toBeVisible();

      // пункт регистрации отсутствует
      await expect.soft(elements.scanLink(page)).toHaveCount(0);

      // названия пунктов меню соответствуют фактическим подписям
      await expect.soft(elements.historyLink(page)).toContainText('История');
      await expect.soft(elements.dashboardLink(page)).toContainText('Главная');
      await expect.soft(elements.statisticsLink(page)).toContainText('Статистика');
      await expect.soft(elements.reportLink(page)).toContainText('Отчёты');
      await expect.soft(elements.logoutButton(page)).toContainText('Выход');

      // кнопки меню имеют ссылки
      await expect.soft(elements.historyLink(page)).toHaveAttribute('href', '/onpass/history');
      await expect.soft(elements.dashboardLink(page)).toHaveAttribute('href', '/onpass/dashboard');
      await expect.soft(elements.statisticsLink(page)).toHaveAttribute('href', '/onpass/statistics');
      await expect.soft(elements.reportLink(page)).toHaveAttribute('href', '/onpass/reports');
    });

    await test.step('Прямой ввод URL операторских страниц: редирект на /404', async () => {
      // роль из API — администратор: операторские страницы недоступны,
        for (const path of ['/onpass/scan', '/onpass/setup']) {
        await page.goto(`${BASE_URL}${path}`);

        // редирект на /404
        await expect.soft(page, `переход на ${path} должен вернуть на /404`).toHaveURL(/\/404/, { timeout: 7_000 });
      }
    });

    await test.step('Кнопка выхода кликабельна и ведёт на страницу логина', async () => {
      await elements.sideMenu(page).hover();

      await elements.logoutButton(page).click();

      // после выхода — редирект на страницу логина
      await expect.soft(page).toHaveURL(/\/login/);
    });
  });

  test('AUTH-05 — Переключение языка Русский / English [P1]', async ({ page, browser }) => {
  test.setTimeout(60_000);

  
  await test.step('Первоначальное состояние: активен Русский, интерфейс на русском', async () => {
    // проверяем активность через новую функцию
    await expect.soft(isLanguageButtonActive(RuButton)).resolves.toBe(true);
    await expect.soft(isLanguageButtonActive(EnButton)).resolves.toBe(false);

    // интерфейс на русском
    await expect.soft(elements.loginInput(page)).toHaveAttribute('placeholder', 'Имя пользователя');
    await expect.soft(elements.passwordInput(page)).toHaveAttribute('placeholder', 'Пароль');
    await expect.soft(elements.loginButton(page)).toContainText('Войти');

    // проверяем persist:root через парсинг JSON
    const storage = await getLang(page);
    const parsedStorage = JSON.parse(storage);
    const appMode = JSON.parse(parsedStorage.appMode);
    
    await expect.soft(appMode.language, 'language в persist:root до переключения').toBe('ru');
});


  await test.step('Переключение языка на English', async () => {
    await EnButton.click();

    // проверяем активность после переключения
    await expect.soft(isLanguageButtonActive(EnButton)).resolves.toBe(true);
    await expect.soft(isLanguageButtonActive(RuButton)).resolves.toBe(false);

    // интерфейс на английском
    await expect.soft(elements.loginInput(page)).toHaveAttribute('placeholder', 'Login');
    await expect.soft(elements.passwordInput(page)).toHaveAttribute('placeholder', 'Password');
    await expect.soft(elements.loginButton(page)).toContainText('Enter');

    // страница не перезагружалась: URL прежний — смена языка не навигация
    await expect.soft(page).toHaveURL(/\/login/);

    // проверяем persist:root через парсинг JSON
    const storage = await getLang(page);
    const parsedStorage = JSON.parse(storage);
    const appMode = JSON.parse(parsedStorage.appMode);
    
    await expect.soft(appMode.language, 'language в persist:root после переключения').toBe('en');
});


  await test.step('Перезагрузка страницы: язык сохраняется, профиль без сессии отвечает 20', async () => {
    // слушатель ДО reload: перезагрузка спровоцирует GET /profile без сессии
    const bootProfilePromise = page.waitForResponse(r =>
        r.url().includes('/api/v1/profile') && r.request().method() === 'GET'
    );

    await page.reload();

    // контракт: без активной сессии сервер отвечает responseCode 20
    const bootProfile = await bootProfilePromise;
    await expect.soft(bootProfile.status()).toBe(200);
    await expect.soft((await bootProfile.json()).responseCode,
        'responseCode профиля без сессии').toBe(20);

    // язык сохранился: active на English, интерфейс на английском
    await expect.soft(EnButton.evaluate(el => el.classList.contains('Button-module_active__1v-1t')))
        .resolves.toBe(true);
    await expect.soft(RuButton.evaluate(el => el.classList.contains('Button-module_active__1v-1t')))
        .resolves.toBe(false);
    await expect.soft(elements.loginInput(page)).toHaveAttribute('placeholder', 'Login');
    await expect.soft(elements.loginButton(page)).toContainText('Enter');

    // Проверяем persist:root через парсинг JSON
    const storage = await getLang(page);
    const parsedStorage = JSON.parse(storage);
    const appMode = JSON.parse(parsedStorage.appMode);
    
    await expect.soft(appMode.language, 'language в persist:root после перезагрузки').toBe('en');
});

await test.step('Новая сессия: язык сохраняется', async () => {
    // Создаем новую сессию
    const storageState = await page.context().storageState();
    const newContext = await browser.newContext({ storageState });
    const newPage = await newContext.newPage();
    await newPage.goto(`${BASE_URL}/login`);

    // Локаторы для новой страницы
    const newRu = newPage.getByRole('button', { name: 'Русский' });
    const newEn = newPage.getByRole('button', { name: 'English' });

    // Проверяем активность через ту же функцию, что и раньше
    await expect.soft(newEn.evaluate(el => el.classList.contains('Button-module_active__1v-1t')))
        .resolves.toBe(true);
    await expect.soft(newRu.evaluate(el => el.classList.contains('Button-module_active__1v-1t')))
        .resolves.toBe(false);

    // Проверяем интерфейс на английском
    await expect.soft(newPage.locator('input[name="login"]'))
        .toHaveAttribute('placeholder', 'Login');
    await expect.soft(newPage.locator('input[name="password"]'))
        .toHaveAttribute('placeholder', 'Password');
    await expect.soft(newPage.locator('button[class*="Button-module_primary"]'))
        .toContainText('Enter');

    // Проверяем состояние языка в localStorage новой сессии через парсинг JSON
    const storage = await getLang(newPage);
    const parsedStorage = JSON.parse(storage);
    const appMode = JSON.parse(parsedStorage.appMode);
    
    await expect.soft(appMode.language, 'language в persist:root новой сессии')
        .toBe('en');

    // Закрываем новый контекст
    await newContext.close();

});

await test.step('Авторизация: выбранный язык подтверждается сервером', async () => {
    // 1. Проверка, что поля изначально пустые
    await expect.soft(elements.loginInput(page)).toHaveValue('');
    await expect.soft(elements.passwordInput(page)).toHaveValue('');

    // интерфейс по-прежнему на английском: placeholder'ы и кнопка
    await expect.soft(elements.loginInput(page)).toHaveAttribute('placeholder', 'Login');
    await expect.soft(elements.passwordInput(page)).toHaveAttribute('placeholder', 'Password');
    await expect.soft(elements.loginButton(page)).toContainText('Enter');

    // Кнопка не активна при пустых полях
    await expect.soft(elements.loginButton(page)).toBeDisabled();

    // кликнуть по полю логин
    await elements.loginInput(page).click();
    // ввести логин
    await elements.loginInput(page).fill(credentials.login);

    // переключиться клавишей Tab на поле пароль
    await elements.loginInput(page).press('Tab');
    // убедиться, что фокус на пароле
    await expect.soft(elements.passwordInput(page)).toBeFocused();

    // 2. Кнопка не активна (пароль пустой)
    await expect.soft(elements.loginButton(page)).toBeDisabled();

    // ввести пароль
    await elements.passwordInput(page).fill(credentials.password);

    // 3. Кнопка активна при заполненных полях
    await expect.soft(elements.loginButton(page)).toBeEnabled();

    // слушатели регистрируем ДО отправки формы:
    // POST /login — чтобы поймать device_info.locale, пост-логиновый GET /profile — для language_code
    const loginPromise = page.waitForResponse(r =>
        r.url().includes('/api/v1/login') && r.request().method() === 'POST'
    );
    const profilePromise = waitGoodProfile(page);

    // отправляем форму кликом по кнопке
    await elements.loginButton(page).click();

    // фронт передаёт выбранный язык в device_info.locale при входе (контракт по HAR)
    const loginResp = await loginPromise;
    await expect.soft(loginResp.status()).toBe(200);
    await expect.soft((await loginResp.request().postDataJSON()).device_info.locale,
        'device_info.locale в POST /login').toBe('en');

    // сервер подтвердил язык, сохранённый из прошлой сессии
    const profile = await (await profilePromise).json();
    await expect.soft(profile.data.profile.language_code, 'language_code из профиля').toBe('en');

    // проверка перехода после входа
    await expect.soft(page).toHaveURL(/\/onpass\/scan/);

    await expect.soft(await getPersistedLang(page), 'language в persist:root').toBe('en');

});

  });

      test('AUTH-06 — Выход из профиля и завершение сессии [P1]', async ({ page }) => {
    test.setTimeout(60_000); // два входа, logout, навигация — стандартных 30с тесно

    let tokenFirst;
    let sessionIdFirst;

  
    await test.step('Авторизация', async () => {
      await elements.loginInput(page).fill(credentials.login);
      await elements.passwordInput(page).fill(credentials.password);
      await elements.passwordInput(page).press('Enter');

      const profile = await waitGoodProfile();

      // роль из API: оператор
      await expect.soft(profile.data.profile.is_admin, 'is_admin из профиля').toBe(false);
      await expect.soft(profile.data.profile.group_tag, 'group_tag из профиля').toBe('operator');

      await expect.soft(page).toHaveURL(/\/onpass\/scan/);
    });

    await test.step('Первый вход: фиксируем token и session_id', async () => {
      tokenFirst = await page.evaluate(() => localStorage.getItem('token'));
      const sessionCookie = (await page.context().cookies()).find(c => c.name === 'session_id');

      await expect.soft(tokenFirst, 'token в localStorage после первого входа').toBeTruthy();
      await expect.soft(sessionCookie, 'кука session_id после первого входа').toBeTruthy();
      sessionIdFirst = sessionCookie.value;
    });

    await test.step('Выход из профиля', async () => {
      await elements.sideMenu(page).hover();

      const logoutPromise = page.waitForResponse(r =>
        r.url().includes('/api/v1/logout') && r.request().method() === 'POST'
      );

      await elements.logoutButton(page).click();

      const logoutResponse = await logoutPromise;
      await expect.soft(logoutResponse.status()).toBe(200);

      // logout на живой сессии: сервер подтверждает закрытие — {responseCode: 0, responseMessage: "Запрос обработан успешно"}
      const logoutBody = await logoutResponse.json();
      await expect.soft(logoutBody.responseCode, 'responseCode logout').toBe(0);
      await expect.soft(logoutBody.responseMessage, 'responseMessage logout').toBe('Запрос обработан успешно');


      await expect.soft(page).toHaveURL(/\/login/, { timeout: 7_000 });
    });

    await test.step('Переход на /onpass/scan без сессии: responseCode 20 и редирект на /login', async () => {
      // перехват с коротким таймаутом: приложение может перенаправить на /login
      // и без вызова /profile — тогда проверка ответа просто пропускается
      const profilePromise = page.waitForResponse(r =>
        r.url().includes('/api/v1/profile') && r.request().method() === 'GET'
      , { timeout: 5_000 }).catch(() => null);

      // навигацию глушим: без сессии приложение жёстко перенаправляет на /login
      // и обрывает начальную загрузку — это ERR_ABORTED, ожидаемое поведение, а не ошибка теста
      await page.goto(`${BASE_URL}/onpass/scan`).catch(() => {});

      await expect.soft(page).toHaveURL(/\/login/, { timeout: 7_000 });

      const profileResp = await profilePromise;
      if (profileResp) {
        const profile = await profileResp.json();
        await expect.soft(profile.responseCode, 'responseCode профиля без сессии').toBe(20);
        await expect.soft(
          profile.responseMessage, 'responseMessage профиля без сессии'
        ).toBe('Истек срок действия сессии');
      }
    });

    await test.step('Повторная авторизация: token и session_id обновились', async () => {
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
    });
  });

});
