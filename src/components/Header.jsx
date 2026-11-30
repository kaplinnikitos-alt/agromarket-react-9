// onCartClick — открыть корзину; без него (старые тесты) корзина остаётся простой подписью
function Header({ cartCount = 0, onCartClick }) {
  return (
    <header className="site-header">
      <a href="#" className="logo">🌾 АгроМаркет</a>

      <nav>
        <ul className="nav-links">
          <li><a href="#catalog">Каталог</a></li>
          <li><a href="#delivery">Доставка</a></li>
          <li><a href="#contact">Контакты</a></li>
        </ul>
      </nav>

      {onCartClick ? (
        <button type="button" className="cart" onClick={onCartClick}>🛒 Корзина: {cartCount}</button>
      ) : (
        <div className="cart">🛒 Корзина: {cartCount}</div>
      )}
    </header>
  );
}

export default Header;
