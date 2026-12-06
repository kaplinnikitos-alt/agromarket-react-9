import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, test, expect, vi } from 'vitest';
import ProductCard from './ProductCard';

const product = { id: 2, name: 'Мёд натуральный, 1 л', price: 4500, image: 'b.png', stock: 5 };

describe('ProductCard — избранное', () => {
  test('гостю (без onToggleFavorite) кнопки избранного нет', () => {
    render(<ProductCard product={product} onAdd={vi.fn()} />);
    expect(screen.queryByRole('button', { name: /избранн/i })).not.toBeInTheDocument();
  });

  test('клик по сердечку вызывает onToggleFavorite с товаром', async () => {
    const user = userEvent.setup();
    const onToggleFavorite = vi.fn();
    render(<ProductCard product={product} onAdd={vi.fn()} onToggleFavorite={onToggleFavorite} />);

    await user.click(screen.getByRole('button', { name: 'В избранное: Мёд натуральный, 1 л' }));

    expect(onToggleFavorite).toHaveBeenCalledTimes(1);
    expect(onToggleFavorite).toHaveBeenCalledWith(product);
  });

  test('состояние видно и экранному диктору: aria-pressed и подпись меняются', () => {
    const { rerender } = render(
      <ProductCard product={product} onAdd={vi.fn()} onToggleFavorite={vi.fn()} isFavorite={false} />,
    );
    expect(screen.getByRole('button', { name: /^В избранное:/ })).toHaveAttribute('aria-pressed', 'false');

    rerender(<ProductCard product={product} onAdd={vi.fn()} onToggleFavorite={vi.fn()} isFavorite />);
    expect(screen.getByRole('button', { name: /^Убрать из избранного:/ })).toHaveAttribute('aria-pressed', 'true');
  });

  test('товар без остатка можно сохранить в избранное, хотя в корзину его не положить', () => {
    render(
      <ProductCard product={{ ...product, stock: 0 }} onAdd={vi.fn()} onToggleFavorite={vi.fn()} />,
    );
    expect(screen.getByRole('button', { name: 'Нет в наличии' })).toBeDisabled();
    expect(screen.getByRole('button', { name: /^В избранное:/ })).toBeEnabled();
  });
});
