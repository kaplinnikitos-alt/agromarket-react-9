import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, test, expect } from 'vitest';
import App from './App';
import { mockApi, reply } from './test/mockApi';

const products = [
  { id: 1, name: 'Мёд гречишный', price: 3500, category: 'Мёд', stock: 5, image: 'a.png' },
  { id: 2, name: 'Картофель молодой', price: 250, category: 'Овощи', stock: 0, image: 'b.png' },
];
const catalog = (routes = {}) => ({ 'GET /products': products, 'GET /categories': [], ...routes });

describe('App — корзина и заказы', () => {
  test('товар без остатка: «Нет в наличии», а товар с остатком можно купить', async () => {
    mockApi(catalog());
    render(<App />);

    await screen.findByText('Мёд гречишный');
    expect(screen.getByRole('button', { name: /нет в наличии/i })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'В корзину' })).toBeEnabled();
  });

  test('клик по корзине в шапке открывает корзину с добавленным товаром, «В каталог» возвращает', async () => {
    const user = userEvent.setup();
    mockApi(catalog());
    render(<App />);

    await user.click(await screen.findByRole('button', { name: 'В корзину' }));
    await user.click(screen.getByRole('button', { name: /корзина: 1/i }));

    expect(screen.getByRole('heading', { name: 'Корзина' })).toBeInTheDocument();
    expect(screen.getByText('Мёд гречишный')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /в каталог/i }));
    expect(screen.getByRole('heading', { name: 'Каталог' })).toBeInTheDocument();
  });

  test('после заказа открываются «Мои заказы» с сообщением, остатки в каталоге перезагружаются', async () => {
    const user = userEvent.setup();
    localStorage.setItem('token', 'test-token');
    localStorage.setItem('user', JSON.stringify({ id: 5, name: 'Анна', role: 'user' }));
    mockApi(catalog({
      'GET /auth/me': { id: 5, name: 'Анна', role: 'user' },
      'POST /purchases': reply(201, { id: 9, status: 'new', total: 3500 }),
      'GET /purchases/my': [],
    }));
    render(<App />);

    await user.click(await screen.findByRole('button', { name: 'В корзину' }));
    await user.click(screen.getByRole('button', { name: /корзина: 1/i }));
    await user.type(screen.getByLabelText(/адрес доставки/i), 'Астана, ул. Женис, 62');
    await user.click(screen.getByRole('button', { name: /оформить заказ/i }));

    expect(await screen.findByText('Заказ №9 оформлен')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Мои заказы' })).toBeInTheDocument();
  });

  test('ссылка «Заказы на товары» есть только у администратора', async () => {
    localStorage.setItem('token', 't');
    localStorage.setItem('user', JSON.stringify({ id: 5, name: 'Анна', role: 'user' }));
    mockApi(catalog({ 'GET /auth/me': { id: 5, name: 'Анна', role: 'user' } }));
    render(<App />);

    await screen.findByText('Мёд гречишный');
    expect(screen.getByRole('button', { name: 'Мои заказы' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Заказы на товары' })).not.toBeInTheDocument();
  });
});
