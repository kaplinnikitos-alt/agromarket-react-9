import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, test, expect, vi } from 'vitest';
import CartPage from './CartPage';
import { CartProvider } from '../context/CartContext';
import { mockApi, reply, callsTo, bodyOf, NEVER } from '../test/mockApi';

const cart = [
  { productId: 1, name: 'Мёд гречишный', price: 3500, quantity: 2 },
  { productId: 2, name: 'Картофель молодой', price: 250, quantity: 4 },
];

function renderCart({ loggedIn = true, items = cart } = {}) {
  localStorage.setItem('cart', JSON.stringify(items));
  if (loggedIn) localStorage.setItem('token', 'test-token');
  const onOrdered = vi.fn();
  const onBack = vi.fn();
  render(
    <CartProvider>
      <CartPage onBack={onBack} onOrdered={onOrdered} />
    </CartProvider>,
  );
  return { onOrdered, onBack };
}

async function checkout(user) {
  await user.type(screen.getByLabelText(/адрес доставки/i), 'Астана, ул. Женис, 62');
  await user.click(screen.getByRole('button', { name: /оформить заказ/i }));
}

describe('CartPage', () => {
  test('пустая корзина — сообщение и кнопка «В каталог»', async () => {
    const user = userEvent.setup();
    const { onBack } = renderCart({ items: [] });

    expect(screen.getByText(/корзина пуста/i)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /в каталог/i }));
    expect(onBack).toHaveBeenCalled();
  });

  test('показывает позиции и итог', () => {
    renderCart();
    expect(screen.getByText('Мёд гречишный')).toBeInTheDocument();
    expect(screen.getByTestId('cart-total')).toHaveTextContent(/8\s?000/); // 2×3500 + 4×250
  });

  test('«+» и «−» меняют количество и пересчитывают итог', async () => {
    const user = userEvent.setup();
    renderCart();

    await user.click(screen.getByRole('button', { name: 'Больше: Картофель молодой' }));
    expect(screen.getByTestId('cart-total')).toHaveTextContent(/8\s?250/);

    await user.click(screen.getByRole('button', { name: 'Меньше: Мёд гречишный' }));
    expect(screen.getByTestId('cart-total')).toHaveTextContent(/4\s?750/);
    expect(screen.getByRole('button', { name: 'Меньше: Мёд гречишный' })).toBeDisabled(); // меньше 1 нельзя
  });

  test('успешный заказ: в запросе нет цен, корзина очищается, вызывается onOrdered', async () => {
    const user = userEvent.setup();
    const spy = mockApi({ 'POST /purchases': reply(201, { id: 42, status: 'new', total: 8000 }) });
    const { onOrdered } = renderCart();

    await checkout(user);

    await waitFor(() => expect(onOrdered).toHaveBeenCalledWith(expect.objectContaining({ id: 42 })));
    const [call] = callsTo(spy, 'POST', '/purchases');
    expect(bodyOf(call).items).toEqual([{ productId: 1, quantity: 2 }, { productId: 2, quantity: 4 }]);
    expect(call[1].headers.Authorization).toBe('Bearer test-token');
    await waitFor(() => expect(JSON.parse(localStorage.getItem('cart'))).toEqual([]));
  });

  test('товара не хватило (409) — понятное сообщение, корзина не очищается', async () => {
    const user = userEvent.setup();
    mockApi({
      'POST /purchases': reply(409, {
        error: 'Недостаточно товара',
        details: [{ productId: 2, name: 'Картофель молодой', available: 1, message: 'Картофель молодой: в наличии 1 шт.' }],
      }),
    });
    const { onOrdered } = renderCart();

    await checkout(user);

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('Недостаточно товара');
    expect(alert).toHaveTextContent('Картофель молодой: в наличии 1 шт.');
    expect(JSON.parse(localStorage.getItem('cart'))).toHaveLength(2);
    expect(onOrdered).not.toHaveBeenCalled();
  });

  test('пока заказ отправляется, кнопка неактивна', async () => {
    const user = userEvent.setup();
    mockApi({ 'POST /purchases': NEVER });
    renderCart();

    await checkout(user);

    expect(await screen.findByRole('button', { name: /отправляем/i })).toBeDisabled();
  });

  test('не вошёл — вместо формы подсказка войти', () => {
    renderCart({ loggedIn: false });
    expect(screen.queryByRole('button', { name: /оформить заказ/i })).not.toBeInTheDocument();
    expect(screen.getByText(/войдите/i)).toBeInTheDocument();
  });
});
