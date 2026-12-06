import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, test, expect } from 'vitest';
import App from './App';
import { mockApi, reply, callsTo } from './test/mockApi';

const products = [
  { id: 1, name: 'Картофель, 1 кг', price: 350, category: 'Овощи', image: 'a.png', stock: 5 },
  { id: 2, name: 'Мёд натуральный, 1 л', price: 4500, category: 'Мёд', image: 'b.png', stock: 5 },
];
const anna = { id: 5, name: 'Анна', email: 'anna@agromarket.kz', role: 'user' };

const catalog = (routes = {}) => ({
  'GET /products': products,
  'GET /categories': [],
  ...routes,
});

function loginAsAnna() {
  localStorage.setItem('token', 'test-token');
  localStorage.setItem('user', JSON.stringify(anna));
}

describe('App — избранное', () => {
  test('сохранённый товар отмечен сердечком, остальные нет', async () => {
    loginAsAnna();
    mockApi(catalog({ 'GET /auth/me': anna, 'GET /favorites': [products[0]] }));
    render(<App />);

    const saved = await screen.findByRole('button', { name: 'Убрать из избранного: Картофель, 1 кг' });
    expect(saved).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: 'В избранное: Мёд натуральный, 1 л' }))
      .toHaveAttribute('aria-pressed', 'false');
  });

  test('клик по сердечку отправляет POST и отмечает товар', async () => {
    const user = userEvent.setup();
    loginAsAnna();
    const spy = mockApi(catalog({
      'GET /auth/me': anna,
      'GET /favorites': [],
      'POST /favorites/2': reply(201, { productId: 2 }),
    }));
    render(<App />);

    await user.click(await screen.findByRole('button', { name: 'В избранное: Мёд натуральный, 1 л' }));

    expect(callsTo(spy, 'POST', '/favorites/2')).toHaveLength(1);
    expect(await screen.findByRole('button', { name: 'Убрать из избранного: Мёд натуральный, 1 л' }))
      .toHaveAttribute('aria-pressed', 'true');
  });

  test('если сервер отказал (500), сердечко не меняется и показана ошибка', async () => {
    const user = userEvent.setup();
    loginAsAnna();
    mockApi(catalog({
      'GET /auth/me': anna,
      'GET /favorites': [],
      'POST /favorites/2': reply(500, { error: 'Внутренняя ошибка сервера' }),
    }));
    render(<App />);

    await user.click(await screen.findByRole('button', { name: 'В избранное: Мёд натуральный, 1 л' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Внутренняя ошибка сервера');
    expect(screen.getByRole('button', { name: 'В избранное: Мёд натуральный, 1 л' }))
      .toHaveAttribute('aria-pressed', 'false');
  });

  test('гость не видит кнопок избранного, и избранное для него не запрашивается', async () => {
    const spy = mockApi(catalog());
    render(<App />);

    await screen.findByText('Картофель, 1 кг');
    expect(screen.queryByRole('button', { name: /избранн/i })).not.toBeInTheDocument();
    expect(callsTo(spy, 'GET', '/favorites')).toHaveLength(0);
  });

  test('кнопка «Избранное» в панели входа открывает страницу со списком', async () => {
    const user = userEvent.setup();
    loginAsAnna();
    mockApi(catalog({ 'GET /auth/me': anna, 'GET /favorites': [products[1]] }));
    render(<App />);

    await user.click(await screen.findByRole('button', { name: 'Избранное' }));

    expect(await screen.findByRole('heading', { name: 'Избранное' })).toBeInTheDocument();
    expect(await screen.findByRole('heading', { name: 'Мёд натуральный, 1 л' })).toBeInTheDocument();
  });
});
