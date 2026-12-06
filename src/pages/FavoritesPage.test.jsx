import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, test, expect, vi } from 'vitest';
import FavoritesPage from './FavoritesPage';
import { mockApi, reply, callsTo } from '../test/mockApi';

const honey = { id: 2, name: 'Мёд натуральный, 1 л', price: 4500, image: 'b.png', stock: 7, addedAt: '2026-12-01T10:00:00Z' };
const potato = { id: 1, name: 'Картофель, 1 кг', price: 350, image: 'a.png', stock: 0, addedAt: '2026-11-30T10:00:00Z' };

const renderPage = (props = {}) =>
  render(<FavoritesPage onBack={vi.fn()} onAdd={vi.fn()} onRemoved={vi.fn()} {...props} />);

describe('FavoritesPage', () => {
  test('сначала «Загрузка...», потом список избранного с ценой', async () => {
    mockApi({ 'GET /favorites': [honey] });
    renderPage();

    expect(screen.getByText('Загрузка...')).toBeInTheDocument();
    expect(await screen.findByRole('heading', { name: 'Мёд натуральный, 1 л' })).toBeInTheDocument();
    expect(screen.getByText(/4\s?500\s*тг/)).toBeInTheDocument();
    expect(screen.queryByText('Загрузка...')).not.toBeInTheDocument();
  });

  test('пока ничего не сохранено — «В избранном пока ничего нет»', async () => {
    mockApi({ 'GET /favorites': [] });
    renderPage();
    expect(await screen.findByText('В избранном пока ничего нет')).toBeInTheDocument();
  });

  test('ошибка сервера показывается текстом, а не пустой страницей', async () => {
    mockApi({ 'GET /favorites': reply(500, { error: 'Внутренняя ошибка сервера' }) });
    renderPage();
    expect(await screen.findByRole('alert')).toHaveTextContent('Внутренняя ошибка сервера');
    expect(screen.queryByText('В избранном пока ничего нет')).not.toBeInTheDocument();
  });

  test('«Убрать из избранного»: запрос DELETE уходит, товар исчезает, каталог узнаёт об этом', async () => {
    const user = userEvent.setup();
    const onRemoved = vi.fn();
    const spy = mockApi({
      'GET /favorites': [honey],
      'DELETE /favorites/2': reply(204),
    });
    renderPage({ onRemoved });

    await user.click(await screen.findByRole('button', { name: /убрать из избранного: мёд/i }));

    expect(callsTo(spy, 'DELETE', '/favorites/2')).toHaveLength(1);
    expect(await screen.findByText('В избранном пока ничего нет')).toBeInTheDocument();
    expect(onRemoved).toHaveBeenCalledWith(2);
  });

  test('если удалить не удалось (500), товар остаётся в списке и показана ошибка', async () => {
    const user = userEvent.setup();
    const onRemoved = vi.fn();
    mockApi({
      'GET /favorites': [honey],
      'DELETE /favorites/2': reply(500, { error: 'Внутренняя ошибка сервера' }),
    });
    renderPage({ onRemoved });

    await user.click(await screen.findByRole('button', { name: /убрать из избранного/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Внутренняя ошибка сервера');
    expect(screen.getByRole('heading', { name: 'Мёд натуральный, 1 л' })).toBeInTheDocument();
    expect(onRemoved).not.toHaveBeenCalled();
  });

  test('«В корзину» передаёт товар в onAdd, а товар без остатка недоступен', async () => {
    const user = userEvent.setup();
    const onAdd = vi.fn();
    mockApi({ 'GET /favorites': [honey, potato] });
    renderPage({ onAdd });

    await user.click(await screen.findByRole('button', { name: 'В корзину' }));

    expect(onAdd).toHaveBeenCalledWith(honey);
    expect(screen.getByRole('button', { name: 'Нет в наличии' })).toBeDisabled();
  });
});
