import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, test, expect, vi } from 'vitest';
import MyOrdersPage from './MyOrdersPage';
import { mockApi, reply, callsTo, NEVER } from '../test/mockApi';

const order = {
  id: 7,
  status: 'new',
  total: 7000,
  address: 'Астана, ул. Женис, 62',
  created_at: '2026-11-30T10:00:00.000Z',
  items: [{ productId: 1, name: 'Мёд гречишный', quantity: 2, price: 3500 }],
};

const renderPage = (props = {}) =>
  render(<MyOrdersPage onBack={vi.fn()} onChanged={vi.fn()} {...props} />);

describe('MyOrdersPage', () => {
  test('сначала «Загрузка...», потом список заказов', async () => {
    localStorage.setItem('token', 'test-token');
    mockApi({ 'GET /purchases/my': [order] });
    renderPage();

    expect(screen.getByText('Загрузка...')).toBeInTheDocument();
    expect(await screen.findByText(/Заказ №7/)).toBeInTheDocument();
    expect(screen.getByText(/Мёд гречишный × 2/)).toBeInTheDocument();
    expect(screen.queryByText('Загрузка...')).not.toBeInTheDocument();
  });

  test('пока заказов нет — «Заказов пока нет»', async () => {
    mockApi({ 'GET /purchases/my': [] });
    renderPage();
    expect(await screen.findByText('Заказов пока нет')).toBeInTheDocument();
  });

  test('ошибка сервера показывается текстом, а не пустой страницей', async () => {
    mockApi({ 'GET /purchases/my': reply(500, { error: 'Внутренняя ошибка сервера' }) });
    renderPage();
    expect(await screen.findByRole('alert')).toHaveTextContent('Внутренняя ошибка сервера');
  });

  test('?created: после оформления показывается «Заказ №42 оформлен»', async () => {
    mockApi({ 'GET /purchases/my': [] });
    renderPage({ createdId: 42 });
    expect(await screen.findByText('Заказ №42 оформлен')).toBeInTheDocument();
  });

  test('у нового заказа есть «Отменить»: после отмены список обновляется и каталог узнаёт об остатках', async () => {
    const user = userEvent.setup();
    let cancelled = false;
    const onChanged = vi.fn();
    const spy = mockApi({
      'GET /purchases/my': () => [{ ...order, status: cancelled ? 'cancelled' : 'new' }],
      'POST /purchases/7/cancel': () => {
        cancelled = true;
        return { id: 7, status: 'cancelled' };
      },
    });
    renderPage({ onChanged });

    await user.click(await screen.findByRole('button', { name: 'Отменить заказ №7' }));

    await waitFor(() => expect(screen.getByText(/Отменён/)).toBeInTheDocument());
    expect(callsTo(spy, 'POST', '/purchases/7/cancel')).toHaveLength(1);
    expect(screen.queryByRole('button', { name: /отменить заказ/i })).not.toBeInTheDocument();
    expect(onChanged).toHaveBeenCalled();
  });

  test('у отменённого заказа кнопки «Отменить» нет', async () => {
    mockApi({ 'GET /purchases/my': [{ ...order, status: 'cancelled' }] });
    renderPage();
    expect(await screen.findByText(/Заказ №7/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /отменить заказ/i })).not.toBeInTheDocument();
  });

  test('запрос завис — остаётся «Загрузка...»', () => {
    mockApi({ 'GET /purchases/my': NEVER });
    renderPage();
    expect(screen.getByText('Загрузка...')).toBeInTheDocument();
  });
});
