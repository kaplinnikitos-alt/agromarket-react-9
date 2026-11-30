// «Мои заказы»: GET /purchases/my, отмена нового заказа
import { useCallback, useEffect, useState } from 'react';
import { apiFetch } from '../api.js';
import './shop.css';

const money = (n) => `${n.toLocaleString('ru-RU')} тг`;
const STATUS = { new: 'Новый', confirmed: 'Подтверждён', shipped: 'Отгружен', cancelled: 'Отменён' };

export default function MyOrdersPage({ createdId, onBack, onChanged }) {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try {
      setOrders(await apiFetch('/purchases/my'));
      setError('');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  async function cancel(id) {
    try {
      await apiFetch(`/purchases/${id}/cancel`, { method: 'POST' });
      await load();
      onChanged?.(); // остатки в каталоге изменились
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <section className="shop-page">
      <h2>Мои заказы</h2>
      {createdId && <p className="notice">Заказ №{createdId} оформлен</p>}
      {loading && <p className="status">Загрузка...</p>}
      {error && <p role="alert">{error}</p>}
      {!loading && !error && orders.length === 0 && <p className="status">Заказов пока нет</p>}

      {orders.map((o) => (
        <article key={o.id} data-testid="order">
          <h3>Заказ №{o.id} — {STATUS[o.status] ?? o.status}</h3>
          <p>{new Date(o.created_at).toLocaleDateString('ru-RU')} · {o.address}</p>
          <ul>
            {o.items.map((i) => (
              <li key={i.productId}>{i.name} × {i.quantity} — {money(i.price * i.quantity)}</li>
            ))}
          </ul>
          <p>Итого: <strong>{money(o.total)}</strong></p>
          {o.status === 'new' && (
            <button type="button" onClick={() => cancel(o.id)}>Отменить заказ №{o.id}</button>
          )}
        </article>
      ))}

      <button type="button" onClick={onBack}>В каталог</button>
    </section>
  );
}
