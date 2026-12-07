import type { Page, Locator } from '@playwright/test';

// persist:root — срез состояния redux-persist, в нём хранится выбранный язык
//getLang - получает данные локализации из localStorage
export const getLang = async (page: Page): Promise<string | null> =>
  page.evaluate(() => localStorage.getItem('persist:root'));

// Готовый язык ('ru' | 'en'): читает persist:root и распаковывает вложенные JSON
//getPersistedLang - извлекает текущий язык из сохраненного состояния
export const getPersistedLang = async (page: Page): Promise<string> => {
  const storage = await getLang(page);
  const parsedStorage = JSON.parse(storage);
  const appMode = JSON.parse(parsedStorage.appMode);
  return appMode.language;
};

// Класс активной кнопки — в константе, чтобы при смене хэша в имени класса
// (Button-module_active__1v-1t → Button-module_active__XXXX) править одну строку
const ACTIVE_BUTTON_CLASS = 'Button-module_active__1v-1t';

//isLanguageButtonActive - проверяет активность кнопки языка
export const isLanguageButtonActive = async (button: Locator): Promise<boolean> =>
  button.evaluate((el, cls) => el.classList.contains(cls), ACTIVE_BUTTON_CLASS);
