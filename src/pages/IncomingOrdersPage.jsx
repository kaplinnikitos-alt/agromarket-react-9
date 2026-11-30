// «Заказы на товары» (для администратора): GET /purchases/incoming
import { useEffect, useState } from 'react';
import { apiFetch } from '../api.js';
import './shop.css';

const money = (n) => `${n.toLocaleString('ru-RU')} тг`;

export default function IncomingOrdersPage({ onBack }) {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    apiFetch('/purchases/incoming')
      .then(setRows)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  return (
    <section className="shop-page">
      <h2>Заказы на товары</h2>
      {loading && <p className="status">Загрузка...</p>}
      {error && <p role="alert">{error}</p>}
      {!loading && !error && rows.length === 0 && <p className="status">Заказов пока нет</p>}

      {rows.length > 0 && (
        <table>
          <thead>
            <tr><th>№</th><th>Покупатель</th><th>Товар</th><th>Кол-во</th><th>Сумма</th><th>Адрес</th></tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={`${r.purchaseId}-${r.product}`}>
                <td>{r.purchaseId}</td>
                <td>{r.buyerName}</td>
                <td>{r.product}</td>
                <td>{r.quantity}</td>
                <td>{money(r.price * r.quantity)}</td>
                <td>{r.address}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      <button type="button" onClick={onBack}>В каталог</button>
    </section>
  );
}
