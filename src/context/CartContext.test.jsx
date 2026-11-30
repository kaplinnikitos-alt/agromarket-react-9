import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, test, expect } from 'vitest';
import ProductCard from '../components/ProductCard';
import { CartProvider, useCart } from './CartContext';

const honey = { id: 1, name: 'Мёд гречишный', price: 3500, category: 'Мёд', stock: 2 };

// Мини-страница: карточка товара, подключённая к корзине так же, как в App
function Shop({ product }) {
  const { items, add, count } = useCart();
  const inCart = items.find((i) => i.productId === product.id)?.quantity ?? 0;
  return (
    <>
      <ProductCard product={product} onAdd={add} inCart={inCart} />
      <span data-testid="count">{count}</span>
    </>
  );
}

const renderShop = (product = honey) =>
  render(<CartProvider><Shop product={product} /></CartProvider>);

describe('Корзина', () => {
  test('«В корзину» дважды — одна позиция, количество 2, сохранено в localStorage', async () => {
    const user = userEvent.setup();
    renderShop();

    await user.click(screen.getByRole('button', { name: 'В корзину' }));
    await user.click(screen.getByRole('button', { name: 'В корзину' }));

    expect(screen.getByText(/в корзине: 2/i)).toBeInTheDocument();
    expect(screen.getByTestId('count')).toHaveTextContent('2');
    expect(JSON.parse(localStorage.getItem('cart'))).toEqual([
      { productId: 1, name: 'Мёд гречишный', price: 3500, quantity: 2 },
    ]);
  });

  test('нельзя положить больше, чем есть на складе', async () => {
    const user = userEvent.setup();
    renderShop();

    await user.click(screen.getByRole('button', { name: 'В корзину' }));
    await user.click(screen.getByRole('button', { name: 'В корзину' }));

    expect(screen.getByRole('button', { name: 'В корзину' })).toBeDisabled();
  });

  test('товара нет в наличии — кнопка неактивна', () => {
    renderShop({ ...honey, stock: 0 });
    expect(screen.getByRole('button', { name: /нет в наличии/i })).toBeDisabled();
  });

  test('корзина переживает перезагрузку страницы', () => {
    localStorage.setItem('cart', JSON.stringify([
      { productId: 1, name: 'Мёд гречишный', price: 3500, quantity: 1 },
    ]));
    renderShop();
    expect(screen.getByText(/в корзине: 1/i)).toBeInTheDocument();
  });

  test('мусор в localStorage не ломает страницу: корзина просто пустая', () => {
    localStorage.setItem('cart', '{не json');
    renderShop();
    expect(screen.getByTestId('count')).toHaveTextContent('0');
  });
});
