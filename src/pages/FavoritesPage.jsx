// «Избранное»: GET /favorites, убрать из избранного, добавить в корзину (ЛР14)
import { useEffect, useState } from 'react';
import { apiFetch } from '../api.js';
import './shop.css';

const money = (n) => `${n.toLocaleString('ru-RU')} тг`;

export default function FavoritesPage({ onBack, onAdd, onRemoved }) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true; // страницу могли закрыть до ответа сервера
    apiFetch('/favorites')
      .then((list) => {
        if (active) setItems(list);
      })
      .catch((err) => {
        if (active) setError(err.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  async function remove(id) {
    try {
      await apiFetch(`/favorites/${id}`, { method: 'DELETE' });
    } catch (err) {
      // 404 значит «его там уже нет» (убрали в другой вкладке): для списка это тоже успех
      if (err.status !== 404) {
        setError(err.message);
        return;
      }
    }
    setError('');
    setItems((prev) => prev.filter((p) => p.id !== id));
    onRemoved?.(id); // каталог тоже должен перестать показывать сердечко
  }

  return (
    <section className="shop-page">
      <h2>Избранное</h2>
      {loading && <p className="status">Загрузка...</p>}
      {error && <p role="alert">{error}</p>}
      {!loading && !error && items.length === 0 && (
        <p className="status">В избранном пока ничего нет</p>
      )}

      <div className="favorites-list">
        {items.map((p) => (
          <article key={p.id} className="favorite-item" data-testid="favorite">
            <img src={p.image} alt="" width="64" height="64" />
            <div>
              <h3>{p.name}</h3>
              <p>{money(p.price)}</p>
            </div>
            {p.stock === 0 ? (
              <button type="button" disabled>Нет в наличии</button>
            ) : (
              <button type="button" onClick={() => onAdd?.(p)}>В корзину</button>
            )}
            <button type="button" onClick={() => remove(p.id)}>
              Убрать из избранного: {p.name}
            </button>
          </article>
        ))}
      </div>

      <button type="button" onClick={onBack}>В каталог</button>
    </section>
  );
}
