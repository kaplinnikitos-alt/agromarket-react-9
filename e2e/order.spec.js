import { test, expect } from '@playwright/test';

const password = 'E2e-Test-Password-123';

// Ничего не меняет в базе: годится для продакшена
test('@smoke корзина открывается', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: /корзина/i }).click();
  await expect(page.getByRole('heading', { name: 'Корзина' })).toBeVisible();
});

// Создаёт пользователя и заказ и списывает остаток: запускать только на ЛОКАЛЬНОМ API с базой для разработки
// (в базе должны быть остатки: npm run db:stock в agromarket-server)
test('покупатель кладёт товар в корзину и оформляет заказ', async ({ page }) => {
  const email = `buyer${Date.now()}@agromarket.test`;
  await page.goto('/');

  const auth = page.locator('.auth-bar');
  await auth.getByRole('button', { name: /нет аккаунта/i }).click();
  await auth.getByLabel('Имя').fill('E2E Покупатель');
  await auth.getByLabel('Email').fill(email);
  await auth.getByLabel('Пароль').fill(password);
  await auth.getByRole('button', { name: 'Зарегистрироваться' }).click();
  await expect(auth.getByText('E2E Покупатель')).toBeVisible();

  // первая карточка, товар которой есть в наличии
  const card = page.getByTestId('product-card')
    .filter({ has: page.getByRole('button', { name: 'В корзину', disabled: false }) })
    .first();
  const name = (await card.getByRole('heading').innerText()).trim();
  await card.getByRole('button', { name: 'В корзину' }).click();

  await page.getByRole('button', { name: /корзина: 1/i }).click();
  await expect(page.getByRole('cell', { name, exact: true })).toBeVisible();
  await page.getByLabel(/адрес доставки/i).fill('Астана, ул. Женис, 62');
  await page.getByRole('button', { name: /оформить заказ/i }).click();

  // открылись «Мои заказы»: сообщение об оформлении и сам заказ
  await expect(page.getByText(/Заказ №\d+ оформлен/)).toBeVisible();
  await expect(page.getByTestId('order').getByText(name)).toBeVisible();
});
