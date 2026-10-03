import { Link } from "react-router-dom";
import { useState } from "react";
import { FastenerIllustration } from "./Catalog";
import { formatPrice, getProductById } from "../data/products";
import "./Cart.css";

type CartItem = {
  id: number;
  quantity: number;
};

function readCart(): CartItem[] {
  try {
    const value: unknown = JSON.parse(localStorage.getItem("cart") ?? "[]");

    if (!Array.isArray(value)) return [];

    return value.filter((item): item is CartItem => {
      if (typeof item !== "object" || item === null) return false;
      if (!("id" in item) || !("quantity" in item)) return false;

      return (
        typeof item.id === "number" &&
        Number.isInteger(item.id) &&
        typeof item.quantity === "number" &&
        Number.isInteger(item.quantity) &&
        item.quantity > 0
      );
    });
  } catch {
    return [];
  }
}

export function Cart() {
  const [cart, setCart] = useState<CartItem[]>(readCart);

  const cartProducts = cart.flatMap((item) => {
    const product = getProductById(item.id);

    if (!product) return [];

    return [{ product, quantity: item.quantity }];
  });

  const totalMinor = cartProducts.reduce(
    (sum, item) => sum + item.product.priceMinor * item.quantity,
    0
  );

  const totalCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  function saveCart(nextCart: CartItem[]) {
    localStorage.setItem("cart", JSON.stringify(nextCart));
    setCart(nextCart);
  }

  function increaseQuantity(productId: number) {
    const product = getProductById(productId);

    if (!product) return;

    const nextCart = cart.map((item) => {
      if (item.id !== productId) return item;

      return {
        ...item,
        quantity: Math.min(item.quantity + 1, product.stock),
      };
    });

    saveCart(nextCart);
  }

  function decreaseQuantity(productId: number) {
    const nextCart = cart
      .map((item) => {
        if (item.id !== productId) return item;

        return {
          ...item,
          quantity: item.quantity - 1,
        };
      })
      .filter((item) => item.quantity > 0);

    saveCart(nextCart);
  }

  function removeItem(productId: number) {
    const nextCart = cart.filter((item) => item.id !== productId);
    saveCart(nextCart);
  }

  function clearCart() {
    localStorage.removeItem("cart");
    setCart([]);
  }

  if (cartProducts.length === 0) {
    return (
      <main className="container im-cart-page">
        <div className="im-cart-empty">
          <span className="im-cart-empty-icon">🛒</span>
          <h1>Корзина пуста</h1>
          <p>Добавьте саморезы, болты, гвозди или другой крепёж из каталога.</p>

          <Link className="btn" to="/catalog">
            Перейти в каталог
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="container im-cart-page">
      <div className="im-cart-heading">
        <div>
          <span className="im-eyebrow">IRONMART / ЗАКАЗ</span>
          <h1>Корзина</h1>
          <p>Товаров в корзине: {totalCount}</p>
        </div>

        <button
          type="button"
          className="im-clear-cart-button"
          onClick={clearCart}
        >
          Очистить корзину
        </button>
      </div>

      <div className="im-cart-layout">
        <section className="im-cart-items">
          {cartProducts.map(({ product, quantity }) => {
            const itemTotal = product.priceMinor * quantity;

            return (
              <article className="im-cart-item" key={product.id}>
                <Link
                  to={`/products/${product.id}`}
                  className="im-cart-product-image"
                  aria-label={`Открыть товар: ${product.name}`}
                >
                  <FastenerIllustration kind={product.kind} />
                </Link>

                <div className="im-cart-product-info">
                  <span className="im-product-category">
                    {product.category}
                  </span>

                  <h2>
                    <Link to={`/products/${product.id}`}>
                      {product.name} {product.size}
                    </Link>
                  </h2>

                  <p>{product.unit}</p>

                  <button
                    type="button"
                    className="im-remove-cart-button"
                    onClick={() => removeItem(product.id)}
                  >
                    Удалить
                  </button>
                </div>

                <div className="im-cart-item-controls">
                  <span className="im-cart-price">
                    {formatPrice(product.priceMinor)}
                  </span>

                  <div className="im-quantity-control">
                    <button
                      type="button"
                      onClick={() => decreaseQuantity(product.id)}
                      aria-label={`Уменьшить количество: ${product.name}`}
                    >
                      −
                    </button>

                    <strong>{quantity}</strong>

                    <button
                      type="button"
                      onClick={() => increaseQuantity(product.id)}
                      disabled={quantity >= product.stock}
                      aria-label={`Увеличить количество: ${product.name}`}
                    >
                      +
                    </button>
                  </div>
                </div>

                <div className="im-cart-item-total">
                  <span>Сумма</span>
                  <strong>{formatPrice(itemTotal)}</strong>
                </div>
              </article>
            );
          })}
        </section>

        <aside className="im-order-summary">
          <h2>Ваш заказ</h2>

          <div className="im-summary-line">
            <span>Товары</span>
            <strong>{totalCount} уп.</strong>
          </div>

          <div className="im-summary-line im-summary-total">
            <span>Итого</span>
            <strong>{formatPrice(totalMinor)}</strong>
          </div>

          <Link className="im-checkout-button" to="/checkout">
            Перейти к оформлению
          </Link>

          <Link className="im-continue-shopping" to="/catalog">
            ← Продолжить покупки
          </Link>

          <p className="im-summary-note">
            Это демонстрационная корзина. Оформление заказа подключим после
            создания Backend.
          </p>
        </aside>
      </div>
    </main>
  );
}