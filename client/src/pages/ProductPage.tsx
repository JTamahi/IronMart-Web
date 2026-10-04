import { Link, useParams } from "react-router-dom";
import { useEffect, useState } from "react";
import { FastenerIllustration } from "./Catalog";
import { formatPrice, type ProductKind } from "../data/products";
import "./ProductPage.css";

type CartItem = {
  id: number;
  quantity: number;
};

type ApiProduct = {
  id: number;
  name: string;
  description: string | null;
  diameter: string | null;
  length: string | null;
  material: string | null;
  coating: string | null;
  headType: string | null;
  driveType: string | null;
  priceMinor: number;
  stock: number;
  unit: string;
  isActive: boolean;
  categoryId: number;
  category: string;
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
        typeof item.quantity === "number" &&
        Number.isInteger(item.id) &&
        Number.isInteger(item.quantity) &&
        item.quantity > 0
      );
    });
  } catch {
    return [];
  }
}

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

export function ProductPage() {
  const { id } = useParams<{ id: string }>();
  const productId = Number(id);

  const [product, setProduct] = useState<ApiProduct | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [quantity, setQuantity] = useState(1);
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (!Number.isInteger(productId)) {
      setError("Некорректный ID товара");
      setLoading(false);
      return;
    }

    async function loadProduct() {
      try {
        const response = await fetch(`/api/products/${productId}`);

        if (!response.ok) {
          throw new Error("Товар не найден");
        }

        const data: ApiProduct = await response.json();
        setProduct(data);
      } catch (loadError) {
        console.error(loadError);
        setError("Не удалось загрузить товар. Проверь Backend.");
      } finally {
        setLoading(false);
      }
    }

    loadProduct();
  }, [productId]);

  if (loading) {
    return (
      <main className="container im-product-page">
        <p className="im-loading">Загрузка товара...</p>
      </main>
    );
  }

  if (error || !product) {
    return (
      <main className="container im-not-found">
        <h1>Товар не найден</h1>
        <p>{error || "Возможно, товар был удалён или ссылка введена неверно."}</p>
        <Link className="btn" to="/catalog">
          Вернуться в каталог
        </Link>
      </main>
    );
  }

  const currentProduct = product;
  const unavailable = product.stock === 0;

  const size = [product.diameter, product.length]
    .filter(Boolean)
    .join(" × ");

  const kind = getProductKind(product.category);

  const specifications: Record<string, string> = {
    "Тип крепежа": product.name,
    "Диаметр": product.diameter ?? "—",
    "Длина": product.length ?? "—",
    "Материал": product.material ?? "—",
    "Покрытие": product.coating ?? "—",
    "Тип головки": product.headType ?? "—",
    "Тип шлица": product.driveType ?? "—",
    "Упаковка": product.unit,
  };

  function increaseQuantity() {
    setQuantity((current) => Math.min(current + 1, currentProduct.stock));
  }

  function decreaseQuantity() {
    setQuantity((current) => Math.max(current - 1, 1));
  }

  function addToCart() {
    if (unavailable) return;

    const cart = readCart();
    const existing = cart.find((item) => item.id === currentProduct.id);
    const alreadyInCart = existing?.quantity ?? 0;

    if (alreadyInCart + quantity > currentProduct.stock) {
      setMessage(
        `Нельзя добавить больше. Доступно: ${currentProduct.stock} уп., уже в корзине: ${alreadyInCart} уп.`
      );
      return;
    }

    const nextCart = existing
      ? cart.map((item) =>
          item.id === currentProduct.id
            ? { ...item, quantity: item.quantity + quantity }
            : item
        )
      : [...cart, { id: currentProduct.id, quantity }];

    localStorage.setItem("cart", JSON.stringify(nextCart));
    setMessage(`Добавлено в корзину: ${quantity} уп.`);
  }

  return (
    <main className="container im-product-page">
      <nav className="im-breadcrumbs" aria-label="Навигация">
        <Link to="/catalog">Каталог</Link>
        <span>/</span>
        <span>{product.category}</span>
        <span>/</span>
        <strong>{product.name}</strong>
      </nav>

      <section className="im-product-main">
        <div className="im-product-large-visual">
          <span className="im-large-badge">{size || "Крепёж"}</span>
          <FastenerIllustration kind={kind} />
          <span className="im-large-category">{product.category}</span>
        </div>

        <div className="im-product-info">
          <span className="im-product-page-category">{product.category}</span>

          <h1>
            {product.name} <small>{size}</small>
          </h1>

          <p className="im-product-page-description">
            {product.description ?? "Описание отсутствует."}
          </p>

          <div
            className={`im-product-page-stock ${
              unavailable ? "im-product-page-stock-empty" : ""
            }`}
          >
            <span aria-hidden="true" />
            {unavailable
              ? "Нет в наличии"
              : `В наличии: ${product.stock} упаковок`}
          </div>

          <div className="im-buy-panel">
            <div>
              <span className="im-price-label">Цена за упаковку</span>
              <strong className="im-large-price">
                {formatPrice(product.priceMinor)}
              </strong>
              <span className="im-product-unit">{product.unit}</span>
            </div>

            <div className="im-quantity">
              <span>Количество</span>
              <div className="im-quantity-control">
                <button
                  type="button"
                  onClick={decreaseQuantity}
                  disabled={unavailable || quantity <= 1}
                  aria-label="Уменьшить количество"
                >
                  −
                </button>

                <strong>{quantity}</strong>

                <button
                  type="button"
                  onClick={increaseQuantity}
                  disabled={unavailable || quantity >= product.stock}
                  aria-label="Увеличить количество"
                >
                  +
                </button>
              </div>
            </div>
          </div>

          <button
            type="button"
            className="im-add-large-button"
            disabled={unavailable}
            onClick={addToCart}
          >
            {unavailable ? "Нет в наличии" : "Добавить в корзину"}
          </button>

          <p className="im-page-message" role="status" aria-live="polite">
            {message}
          </p>
        </div>
      </section>

      <section className="im-specifications-section">
        <div>
          <span className="im-eyebrow">ХАРАКТЕРИСТИКИ</span>
          <h2>Технические параметры</h2>
          <p>
            Перед оформлением заказа проверьте размер и тип крепежа.
          </p>
        </div>

        <dl className="im-specifications">
          {Object.entries(specifications).map(([name, value]) => (
            <div key={name}>
              <dt>{name}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="im-product-notice">
        <strong>IronMart.</strong> Данные о товарах и остатках загружаются из PostgreSQL.
      </section>
    </main>
  );
}