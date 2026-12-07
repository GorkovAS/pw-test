import type { Page, Response } from '@playwright/test';
// helpers/api.ts
import { API_URL } from './env'; // Добавляем импорт в API_URL, если env.ts в той же папке

// Ждёт ответ GET /profile. Вызывается так:
// const profilePromise = waitGoodProfile(page); — до клика по кнопке логина
export const waitGoodProfile = async (page: Page): Promise<Response> => {
    for (;;) {
        const resp = await page.waitForResponse(r =>
            r.url().includes(`${API_URL}/api/v1/profile`) && 
            r.request().method() === 'GET'
        );
        
        const body = await resp.json();
        
        if (body.responseCode === 0 || (body.responseCode === 20 && body.responseMessage === 'Истек срок действия сессии')) {
            return resp;
        }
        
        throw new Error('Профиль не получен или ошибка сессии');
    }
};

//Мы уже используем waitGoodProfile внутри loginAndCaptureProfile. Вся логика обработки профиля теперь находится в одном месте
// Расширенный вариант: возвращает разобранное тело ответа (JSON профиля)
//export const waitForProfileData = async (page: Page): Promise<any> => {
//  const resp = await waitGoodProfile(page);
//  return resp.json();
//};
