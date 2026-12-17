import { Link } from "react-router-dom";
import { useEffect, useState } from "react";
import { FastenerIllustration } from "./Catalog";
import { formatPrice, type ProductKind } from "../data/products";
import { useCart } from "../cart/useCart";
import "./Cart.css";

type ApiProduct = {
  id: number;
  name: string;
  diameter: string | null;
  length: string | null;
  priceMinor: number;
  stock: number;
  unit: string;
  category: string;
};

type CartProduct = {
  id: number;
  name: string;
  category: string;
  size: string;
  priceMinor: number;
  stock: number;
  unit: string;
  kind: ProductKind;
};

function getProductKind(category: string): ProductKind {
  switch (category) {
    case "Гвозди":
      return "nail";
    case "Болты":
      return "bolt";
    case "Гайки":
      return "nut";
    case "Шайбы":
      return "washer";
    default:
      return "screw";
  }
}

function toCartProduct(product: ApiProduct): CartProduct {
  const size = [product.diameter, product.length]
    .filter(Boolean)
    .join(" × ");

  return {
    id: product.id,
    name: product.name,
    category: product.category,
    size: size || "Крепёж",
    priceMinor: product.priceMinor,
    stock: product.stock,
    unit: product.unit,
    kind: getProductKind(product.category),
  };
}

export function Cart() {
  const { items, setQuantity, remove, clear, reconcile } = useCart();

  const [products, setProducts] = useState<CartProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notices, setNotices] = useState<string[]>([]);

  useEffect(() => {
    async function loadProducts() {
      try {
        const response = await fetch("/api/products");

        if (!response.ok) {
          throw new Error("Не удалось получить товары");
        }

        const data: ApiProduct[] = await response.json();
        setProducts(data.map(toCartProduct));
      } catch {
        setError("Не удалось загрузить товары. Проверь Backend.");
      } finally {
        setLoading(false);
      }
    }

    loadProducts();
  }, []);

  useEffect(() => {
    if (loading || error) return;

    const notes = reconcile(
      products.map((product) => ({
        id: product.id,
        name: product.name,
        stock: product.stock,
      }))
    );

    if (notes.length > 0) setNotices(notes);
  }, [loading, error, products, reconcile]);

  const productById = new Map(products.map((product) => [product.id, product]));

  const cartProducts = items.flatMap((item) => {
    const product = productById.get(item.id);

    if (!product) return [];

    return [{ product, quantity: item.quantity }];
  });

  const totalMinor = cartProducts.reduce(
    (sum, item) => sum + item.product.priceMinor * item.quantity,
    0
  );

  const totalCount = cartProducts.reduce(
    (sum, item) => sum + item.quantity,
    0
  );

  if (loading) {
    return (
      <main className="container im-cart-page">
        <p>Загрузка корзины...</p>
      </main>
    );
  }

  if (error) {
    return (
      <main className="container im-cart-page">
        <p className="error">{error}</p>

        <Link className="btn" to="/catalog">
          Вернуться в каталог
        </Link>
      </main>
    );
  }

  const noticeBlock =
    notices.length > 0 ? (
      <div className="im-notice" role="status">
        {notices.map((note) => (
          <p key={note}>{note}</p>
        ))}
      </div>
    ) : null;

  if (cartProducts.length === 0) {
    return (
      <main className="container im-cart-page">
        {noticeBlock}

        <div className="im-cart-empty">
          <span className="im-cart-empty-icon" aria-hidden="true">
            <svg
              width="44"
              height="44"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <circle cx="9" cy="20" r="1.5" />
              <circle cx="18" cy="20" r="1.5" />
              <path d="M2 3h3l2.5 12.5h11L21 7H6" />
            </svg>
          </span>
          <h1>Корзина пуста</h1>
          <p>
            Добавьте саморезы, болты, гвозди или другой крепёж из каталога.
          </p>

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
          onClick={clear}
        >
          Очистить корзину
        </button>
      </div>

      {noticeBlock}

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
                    onClick={() => remove(product.id)}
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
                      onClick={() => setQuantity(product.id, quantity - 1)}
                      aria-label={`Уменьшить количество: ${product.name}`}
                    >
                      −
                    </button>

                    <strong>{quantity}</strong>

                    <button
                      type="button"
                      onClick={() =>
                        setQuantity(
                          product.id,
                          Math.min(quantity + 1, product.stock)
                        )
                      }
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
        </aside>
      </div>
    </main>
  );
}