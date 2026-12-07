import type { Page } from '@playwright/test';

export const elements = {
  loginInput:    (page) => page.locator('input[name="login"]'),
  passwordInput: (page) => page.locator('input[name="password"]'),
  loginButton:   (page) => page.locator('button[class*="Button-module_primary"]'),

  //Переключение языка
  ruButton:     (page) => page.getByRole('button', { name: 'Русский' }),
  enButton:     (page) => page.getByRole('button', { name: 'English' }),

  // элементы страницы сканирования
  pageTitle:     (page) => page.getByText('Регистрация', { exact: true }),
  qrHeading:     (page) => page.getByText('Сканирование QR-кода'),
  setupAlert:    (page) => page.getByText('Настройка сканера не проведена'),
  setupLink:     (page) => page.getByRole('link', { name: 'Настроить сканер' }),

  // бейджи значений из профиля
  checkPoint:    (page) => page.locator('span[class*="Badge-module_badge"][class*="green_operator"]'),
  userLabel:     (page) => page.locator('span[class*="Badge-module_badge"][class*="blue_operator"]'),

  // логотип
  logoLink:      (page) => page.getByRole('link', { name: '·ON·PASS' }),

  // боковое меню
  sideMenu:      (page) => page.locator('div.oKhC6eao.tWqAFtEJ'),
  historyLink:   (page) => page.locator('a.ogUG41Vq[href="/onpass/history"]'),
  scanLink:      (page) => page.locator('a.ogUG41Vq[href="/onpass/scan"]'),
  setupMenuLink: (page) => page.locator('a.ogUG41Vq[href="/onpass/setup"]'),
  guideLink:     (page) => page.locator('a.ogUG41Vq[href*="user_guide_ru.pdf"]'),
  logoutButton:  (page) => page.locator('div.ogUG41Vq:has(svg)'),

  roleTitle:     (page) => page.locator('p.WBPf3_8H'),

  // элементы dashboard (администратор)
  adminBadge:     (page) => page.locator('span[class*="Badge-module_badge"][class*="blue_admin"]'),
  credsLabel:     (page) => page.getByText('Учетные данные пользователя'),
  chartWeek:      (page) => page.getByText('Визиты (по дням недели)'),
  chartMonth:     (page) => page.getByText('Визиты (по месяцам)'),
  charts:         (page) => page.locator('canvas'),

  // боковое меню + администратор
  dashboardLink:  (page) => page.locator('a.ogUG41Vq[href="/onpass/dashboard"]'),
  statisticsLink: (page) => page.locator('a.ogUG41Vq[href="/onpass/statistics"]'),
  reportLink:     (page) => page.locator('a.ogUG41Vq[href="/onpass/reports"]'),
};
