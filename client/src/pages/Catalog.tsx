import { Link } from "react-router-dom";
import { useEffect, useState } from "react";
import type { CSSProperties } from "react";
import { formatPrice, type Product, type ProductKind } from "../data/products";
import "./Catalog.css";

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

export function FastenerIllustration({ kind }: { kind: ProductKind }) {
  return (
    <svg
      viewBox="0 0 240 180"
      className="im-product-illustration"
      aria-hidden="true"
    >
      <ellipse cx="120" cy="153" rx="65" ry="9" fill="#000" opacity=".2" />

      {(kind === "screw" || kind === "bolt" || kind === "nail") && (
        <g transform="rotate(-35 120 90)">
          <path
            d="M110 48 H130 V133 L120 149 L110 133 Z"
            fill="#aeb9c5"
            stroke="#e3e9ef"
            strokeWidth="2"
          />

          {kind !== "nail" &&
            [65, 77, 89, 101, 113, 125].map((y) => (
              <path
                key={y}
                d={`M108 ${y + 5} L132 ${y - 5}`}
                stroke="#586575"
                strokeWidth="4"
              />
            ))}

          {kind === "bolt" ? (
            <path
              d="M102 30 H138 L149 43 L138 56 H102 L91 43 Z"
              fill="#c7d0da"
              stroke="#edf2f7"
              strokeWidth="2"
            />
          ) : (
            <>
              <path
                d="M94 35 H146 L132 53 H108 Z"
                fill="#c7d0da"
                stroke="#edf2f7"
                strokeWidth="2"
              />
              {kind === "screw" && (
                <path d="M108 41 H132" stroke="#45515f" strokeWidth="4" />
              )}
            </>
          )}
        </g>
      )}

      {kind === "nut" && (
        <g>
          <path
            d="M90 38 H150 L180 90 L150 142 H90 L60 90 Z"
            fill="#bac5d0"
            stroke="#edf2f7"
            strokeWidth="3"
          />
          <path
            d="M96 48 H144 L169 90 L144 132 H96 L71 90 Z"
            fill="none"
            stroke="#8b99a8"
            strokeWidth="3"
          />
          <circle cx="120" cy="90" r="25" fill="#252d37" />
          <circle
            cx="120"
            cy="90"
            r="29"
            fill="none"
            stroke="#758393"
            strokeWidth="6"
          />
        </g>
      )}

      {kind === "washer" && (
        <g transform="rotate(-15 120 90)">
          <ellipse cx="120" cy="94" rx="65" ry="42" fill="#758393" />
          <ellipse
            cx="120"
            cy="87"
            rx="65"
            ry="42"
            fill="#c7d0da"
            stroke="#edf2f7"
            strokeWidth="3"
          />
          <ellipse
            cx="120"
            cy="87"
            rx="28"
            ry="18"
            fill="#252d37"
            stroke="#8b99a8"
            strokeWidth="5"
          />
        </g>
      )}
    </svg>
  );
}

export function Catalog() {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("Все");
  const [apiProducts, setApiProducts] = useState<ApiProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [cart, setCart] = useState<CartItem[]>(readCart);
  const [message, setMessage] = useState("");

  useEffect(() => {
    async function loadProducts() {
      try {
        const response = await fetch("/api/products");

        if (!response.ok) {
          throw new Error("Не удалось получить каталог");
        }

        const data: ApiProduct[] = await response.json();
        setApiProducts(data);
      } catch (loadError) {
        console.error(loadError);
        setError("Не удалось загрузить товары. Проверь Backend.");
      } finally {
        setLoading(false);
      }
    }

    loadProducts();
  }, []);

  const categories: string[] = [
    "Все",
    ...Array.from(new Set(apiProducts.map((product) => product.category))),
  ];

  const filteredProducts = apiProducts.filter((product) => {
    const matchesCategory =
      category === "Все" || product.category === category;

    const text =
      `${product.name} ${product.diameter ?? ""} ${product.length ?? ""} ${
        product.description ?? ""
      }`.toLowerCase();

    return matchesCategory && text.includes(search.trim().toLowerCase());
  });

  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  function addToCart(product: Product) {
    const existing = cart.find((item) => item.id === product.id);
    const quantity = existing?.quantity ?? 0;

    if (quantity >= product.stock) {
      setMessage("В корзине уже весь доступный остаток этого товара.");
      return;
    }

    const nextCart = existing
      ? cart.map((item) =>
          item.id === product.id
            ? { ...item, quantity: item.quantity + 1 }
            : item
        )
      : [...cart, { id: product.id, quantity: 1 }];

    localStorage.setItem("cart", JSON.stringify(nextCart));
    setCart(nextCart);
    setMessage(`${product.name} добавлен в корзину.`);
  }

  return (
    <main className="container im-catalog">
      <div className="im-catalog-heading">
        <div>
          <span className="im-eyebrow">IRONMART / КРЕПЁЖ</span>
          <h1>Каталог крепёжных изделий</h1>
          <p>Маленькие детали для больших задач.</p>
        </div>

        <div className="im-cart-counter">
          В корзине: <strong>{cartCount}</strong>
        </div>
      </div>

      <div className="im-catalog-toolbar">
        <label className="im-search">
          <span>Поиск товара</span>
          <input
            type="search"
            placeholder="Например: саморез или М8"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </label>

        <label className="im-category-select">
          <span>Категория</span>
          <select
            value={category}
            onChange={(event) => setCategory(event.target.value)}
          >
            {categories.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="im-catalog-meta">
        <span>Найдено товаров: {filteredProducts.length}</span>
        <span>Данные загружаются из PostgreSQL</span>
      </div>

      <p className="im-cart-message" role="status" aria-live="polite">
        {message}
      </p>

      {loading && <p className="im-loading">Загрузка товаров...</p>}

      {error && <p className="error">{error}</p>}

      {!loading && !error && (
        <div className="im-product-grid">
          {filteredProducts.map((product, index) => {
            const inCart =
              cart.find((item) => item.id === product.id)?.quantity ?? 0;

            const unavailable = product.stock === 0;
            const limitReached = inCart >= product.stock;
            const size = [product.diameter, product.length]
              .filter(Boolean)
              .join(" × ");

            const productForCart: Product = {
              id: product.id,
              name: product.name,
              category: product.category,
              description: product.description ?? "Описание отсутствует.",
              fullDescription: product.description ?? "Описание отсутствует.",
              size: size || "Крепёж",
              priceMinor: product.priceMinor,
              stock: product.stock,
              unit: product.unit,
              kind: getProductKind(product.category),
              specifications: {
                "Тип крепежа": product.name,
                Диаметр: product.diameter ?? "—",
                Длина: product.length ?? "—",
                Материал: product.material ?? "—",
                Покрытие: product.coating ?? "—",
                "Тип головки": product.headType ?? "—",
                "Тип шлица": product.driveType ?? "—",
                Упаковка: product.unit,
              },
            };

            return (
              <article
                className="im-product-card"
                key={product.id}
                style={{ "--card-index": index } as CSSProperties}
              >
                <Link
                  className="im-product-link"
                  to={`/products/${product.id}`}
                  aria-label={`Открыть товар: ${product.name}`}
                >
                  <div className="im-product-visual">
                    <span className="im-product-size">
                      {size || "Крепёж"}
                    </span>

                    <FastenerIllustration
                      kind={getProductKind(product.category)}
                    />

                    <span className="im-product-visual-label">
                      {product.category}
                    </span>
                  </div>
                </Link>

                <div className="im-product-content">
                  <span className="im-product-category">
                    {product.category}
                  </span>

                  <h2>
                    <Link to={`/products/${product.id}`}>
                      {product.name}
                    </Link>
                  </h2>

                  <p className="im-product-description">
                    {product.description ?? "Описание отсутствует."}
                  </p>

                  <div
                    className={`im-stock ${
                      unavailable ? "im-stock-unavailable" : ""
                    }`}
                  >
                    <span aria-hidden="true" />
                    {unavailable
                      ? "Нет в наличии"
                      : `В наличии: ${product.stock} уп.`}
                  </div>

                  <div className="im-product-bottom">
                    <div className="im-product-price">
                      <strong>{formatPrice(product.priceMinor)}</strong>
                      <span>за {product.unit}</span>
                    </div>

                    <div className="im-card-buttons">
                      <Link
                        className="im-details-button"
                        to={`/products/${product.id}`}
                      >
                        Подробнее
                      </Link>

                      <button
                        type="button"
                        className="im-buy-button"
                        disabled={unavailable || limitReached}
                        onClick={() => addToCart(productForCart)}
                      >
                        {unavailable
                          ? "Нет"
                          : limitReached
                            ? "Всё"
                            : "+"}
                      </button>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {!loading && !error && filteredProducts.length === 0 && (
        <div className="im-empty">
          <h2>Ничего не найдено</h2>
          <p>Измени поисковый запрос или выбери другую категорию.</p>
        </div>
      )}
    </main>
  );
}