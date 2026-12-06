import { test, expect } from '@playwright/test';

const password = 'E2e-Test-Password-123';

// Создаёт пользователя и строку в избранном: запускать только на ЛОКАЛЬНОМ API с базой для разработки
test('покупатель сохраняет товар в избранное, находит его в списке и убирает', async ({ page }) => {
  const email = `fav${Date.now()}@agromarket.test`;
  await page.goto('/');

  const auth = page.locator('.auth-bar');
  await auth.getByRole('button', { name: /нет аккаунта/i }).click();
  await auth.getByLabel('Имя').fill('E2E Покупатель');
  await auth.getByLabel('Email').fill(email);
  await auth.getByLabel('Пароль').fill(password);
  await auth.getByRole('button', { name: 'Зарегистрироваться' }).click();
  await expect(auth.getByText('E2E Покупатель')).toBeVisible();

  // первая карточка каталога: ставим сердечко
  const card = page.getByTestId('product-card').first();
  const name = (await card.getByRole('heading').innerText()).trim();
  await card.getByRole('button', { name: /^В избранное/ }).click();
  await expect(card.getByRole('button', { name: /^Убрать из избранного/ })).toBeVisible();

  // страница «Избранное» показывает этот товар
  await auth.getByRole('button', { name: 'Избранное' }).click();
  await expect(page.getByRole('heading', { name: 'Избранное' })).toBeVisible();
  await expect(page.getByRole('heading', { name })).toBeVisible();

  // убрали — список пуст
  await page.getByRole('button', { name: /^Убрать из избранного/ }).click();
  await expect(page.getByText('В избранном пока ничего нет')).toBeVisible();
});
