import { useState, useEffect } from 'react';
import Header from './components/Header';
import Footer from './components/Footer';
import ProductCard from './components/ProductCard';
import ContactForm from './components/ContactForm';
import LoginForm from './components/LoginForm.jsx';
import AddProductForm from './components/AddProductForm.jsx';
import { API_URL, apiFetch } from './api.js';
import { useSlowHint } from './useSlowHint.js';
import { CartProvider, useCart } from './context/CartContext.jsx';
import CartPage from './pages/CartPage.jsx';
import MyOrdersPage from './pages/MyOrdersPage.jsx';
import IncomingOrdersPage from './pages/IncomingOrdersPage.jsx';
import FavoritesPage from './pages/FavoritesPage.jsx';
import './pages/shop.css';

function AppContent() {
  const cart = useCart();
  // какой экран открыт: 'catalog' | 'cart' | 'orders' | 'incoming' | 'favorites' (роутера в проекте нет)
  const [view, setView] = useState('catalog');
  const [createdId, setCreatedId] = useState(null); // номер только что оформленного заказа
  const [products, setProducts] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  // id избранных товаров (GET /api/favorites) — по ним закрашиваются сердечки в каталоге
  const [favoriteIds, setFavoriteIds] = useState(() => new Set());
  const [favoriteError, setFavoriteError] = useState('');
  // категории с количеством товаров (GET /api/categories) и выбранный фильтр
  const [categories, setCategories] = useState([]);
  const [activeCategory, setActiveCategory] = useState(null);
  // true, если каталог грузится дольше 3 секунд — скорее всего, сервер «просыпается»
  const slowLoading = useSlowHint(loading, 3000);
  // ленивая инициализация: localStorage читается один раз, при первом рендере
  const [user, setUser] = useState(
    () => JSON.parse(localStorage.getItem('user') || 'null')
  );

  // При открытии страницы спрашиваем у сервера, действителен ли сохранённый токен
  useEffect(() => {
    if (!localStorage.getItem('token')) return; // не входили — проверять нечего

    apiFetch('/auth/me')
      .then(setUser)
      .catch(() => {}); // при 401 apiFetch сам выполнит выход
  }, []);

  // Избранное грузим, когда пользователь вошёл (и заново — когда вошёл другой)
  useEffect(() => {
    if (!user?.id) return;
    let active = true;
    apiFetch('/favorites')
      .then((list) => {
        if (active) setFavoriteIds(new Set(list.map((p) => p.id)));
      })
      .catch(() => {}); // без избранного каталог работает: сердечки просто не закрашены
    return () => {
      active = false;
    };
  }, [user?.id]);

  useEffect(() => {
    async function loadProducts() {
      try {
        const response = await fetch(`${API_URL}/products`);

        if (!response.ok) {
          throw new Error('Сервер ответил со статусом ' + response.status);
        }

        const data = await response.json();
        setProducts(data);
        setLoading(false);
      } catch (err) {
        console.error(err);
        setError('Не удалось загрузить товары. Сервер недоступен — попробуйте обновить страницу через минуту.');
        setLoading(false);
      }
    }

    loadProducts();
  }, []);

  // Категории — необязательное украшение: если запрос не удался, фильтров просто не будет
  useEffect(() => {
    fetch(`${API_URL}/categories`)
      .then((res) => (res.ok ? res.json() : []))
      .then((list) => setCategories(list.filter((c) => c.name)))
      .catch(() => {});
  }, []);

  // после заказа или отмены остатки изменились: тихо перезагружаем каталог
  function refreshProducts() {
    fetch(`${API_URL}/products`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => data && setProducts(data))
      .catch(() => {});
  }

  function handleOrdered(order) {
    setCreatedId(order.id);
    setView('orders');
    refreshProducts();
  }

  // сердечко на карточке: добавить товар в избранное или убрать, если он уже там
  async function toggleFavorite(product) {
    const wasFavorite = favoriteIds.has(product.id);
    setFavoriteError('');
    try {
      await apiFetch(`/favorites/${product.id}`, { method: wasFavorite ? 'DELETE' : 'POST' });
    } catch (err) {
      // 409 «уже в избранном» и 404 «его там нет» — состояние всё равно такое, как хотел пользователь
      if (err.status !== 409 && err.status !== 404) {
        setFavoriteError(err.message);
        return;
      }
    }
    setFavoriteIds((prev) => {
      const next = new Set(prev);
      if (wasFavorite) next.delete(product.id);
      else next.add(product.id);
      return next;
    });
  }

  function handleLogin(user, token) {
    localStorage.setItem('token', token);
    localStorage.setItem('user', JSON.stringify(user));
    setUser(user);
  }

  function handleLogout() {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setUser(null);
    setFavoriteIds(new Set());
    setView('catalog');
  }

  const filteredProducts = products.filter(
    (product) =>
      product.name.toLowerCase().includes(searchTerm.toLowerCase()) &&
      (!activeCategory || product.category === activeCategory)
  );

  return (
    <>
      <Header cartCount={cart.count} onCartClick={() => setView('cart')} />

      <div className="auth-bar">
        {user ? (
          <>
            <span>Вы вошли как <b>{user.name}</b> ({user.role})</span>
            <button onClick={() => { setCreatedId(null); setView('orders'); }}>Мои заказы</button>
            <button onClick={() => setView('favorites')}>Избранное</button>
            {user.role === 'admin' && (
              <button onClick={() => setView('incoming')}>Заказы на товары</button>
            )}
            <button onClick={handleLogout}>Выйти</button>
          </>
        ) : (
          <LoginForm onLogin={handleLogin} />
        )}
      </div>

      {view === 'cart' && (
        <main className="page">
          <CartPage onBack={() => setView('catalog')} onOrdered={handleOrdered} />
        </main>
      )}
      {view === 'orders' && (
        <main className="page">
          <MyOrdersPage createdId={createdId} onBack={() => setView('catalog')} onChanged={refreshProducts} />
        </main>
      )}
      {view === 'favorites' && (
        <main className="page">
          <FavoritesPage
            onBack={() => setView('catalog')}
            onAdd={cart.add}
            onRemoved={(id) =>
              setFavoriteIds((prev) => {
                const next = new Set(prev);
                next.delete(id);
                return next;
              })}
          />
        </main>
      )}
      {view === 'incoming' && (
        <main className="page">
          <IncomingOrdersPage onBack={() => setView('catalog')} />
        </main>
      )}

      {view === 'catalog' && (
      <main className="page">
        <section id="catalog" className="catalog">
          <div className="catalog-toolbar">
            <h2>Каталог</h2>
            <input
              type="search"
              aria-label="Поиск товара"
              placeholder="Поиск товара..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>

          {user?.role === 'admin' && (
            <AddProductForm onAdded={(p) => setProducts([...products, p])} />
          )}

          {categories.length > 0 && (
            <div className="category-filter">
              <button
                type="button"
                className={activeCategory === null ? 'chip chip--active' : 'chip'}
                onClick={() => setActiveCategory(null)}
              >
                Все
              </button>
              {categories.map((c) => (
                <button
                  key={c.name}
                  type="button"
                  className={activeCategory === c.name ? 'chip chip--active' : 'chip'}
                  onClick={() => setActiveCategory(c.name)}
                >
                  {c.name} ({c.count})
                </button>
              ))}
            </div>
          )}

          {favoriteError && <p role="alert">{favoriteError}</p>}

          {loading && <p className="status">Загрузка...</p>}
          {loading && slowLoading && (
            <p className="status">
              Сервер просыпается, это может занять до минуты. Бесплатный хостинг
              «засыпает» без посетителей — повторные запросы будут быстрыми.
            </p>
          )}
          {error && <p className="error">{error}</p>}

          {!loading && !error && filteredProducts.length === 0 && (
            <p className="status">
              {products.length === 0 ? 'Товаров пока нет' : 'Ничего не найдено'}
            </p>
          )}

          {!loading && !error && (
            <div className="product-grid">
              {filteredProducts.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  onAdd={cart.add}
                  inCart={cart.items.find((i) => i.productId === product.id)?.quantity ?? 0}
                  featured={product.id === 1}
                  isFavorite={favoriteIds.has(product.id)}
                  onToggleFavorite={user ? toggleFavorite : undefined}
                />
              ))}
            </div>
          )}
        </section>

        <aside id="delivery" className="sidebar">
          <h3>Доставка</h3>
          <ul>
            <li>Астана — на следующий день</li>
            <li>Акмолинская область — 2–3 дня</li>
            <li>Бесплатно от 20 000 тг</li>
          </ul>
        </aside>

        <ContactForm />
      </main>
      )}

      <Footer />
    </>
  );
}

// Провайдер корзины живёт внутри App: так App можно рендерить в тестах без обёрток
function App() {
  return (
    <CartProvider>
      <AppContent />
    </CartProvider>
  );
}

export default App;
