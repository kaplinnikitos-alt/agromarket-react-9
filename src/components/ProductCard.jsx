// inCart — сколько этого товара уже в корзине; stock — остаток (если сервер его прислал).
// onToggleFavorite — если передан (пользователь вошёл), на карточке есть кнопка «в избранное»
function ProductCard({ product, onAdd, featured, inCart = 0, isFavorite = false, onToggleFavorite }) {
  const soldOut = product.stock === 0;
  const limitReached = product.stock !== undefined && inCart >= product.stock;

  return (
    <article
      className={featured ? 'card card--featured' : 'card'}
      data-testid="product-card"
    >
      {featured && <span className="badge">Товар недели</span>}
      <img src={product.image} alt={product.name} />
      <h3>{product.name}</h3>
      <p className="price">{product.price} тг</p>
      {product.stock !== undefined && !soldOut && <p className="stock">В наличии: {product.stock}</p>}
      {soldOut ? (
        <button type="button" disabled>Нет в наличии</button>
      ) : (
        <>
          <button onClick={() => onAdd(product)} disabled={limitReached}>В корзину</button>
          {inCart > 0 && <span className="in-cart"> В корзине: {inCart}</span>}
        </>
      )}
      {onToggleFavorite && (
        <button
          type="button"
          className="fav-btn"
          aria-pressed={isFavorite}
          aria-label={`${isFavorite ? 'Убрать из избранного' : 'В избранное'}: ${product.name}`}
          onClick={() => onToggleFavorite(product)}
        >
          {isFavorite ? '♥' : '♡'}
        </button>
      )}
    </article>
  );
}

export default ProductCard;
