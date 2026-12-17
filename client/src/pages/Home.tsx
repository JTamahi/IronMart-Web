import { Link } from "react-router-dom";
import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import { FastenerIllustration } from "./Catalog";
import { formatPrice, type ProductKind } from "../data/products";
import "./Home.css";

type FeaturedProduct = {
  id: number;
  name: string;
  category: string;
  priceMinor: number;
  stock: number;
  unit: string;
};

const iconProps = {
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.8,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  "aria-hidden": true,
};

const ScrewIcon = () => (
  <svg {...iconProps}>
    <path d="M6 3h12l-2 4H8z" />
    <path d="M12 7v14" />
    <path d="M9 11l6-2M9 15l6-2M9 19l6-2" />
  </svg>
);

const BoltIcon = () => (
  <svg {...iconProps}>
    <path d="M8 3h8l2 3.5-2 3.5H8L6 6.5z" />
    <path d="M10 10v11h4V10" />
    <path d="M10 14h4M10 18h4" />
  </svg>
);

const NailIcon = () => (
  <svg {...iconProps}>
    <path d="M6 4h12" />
    <path d="M12 4v14" />
    <path d="M10 18l2 3 2-3" />
  </svg>
);

const WasherIcon = () => (
  <svg {...iconProps}>
    <circle cx="12" cy="12" r="9" />
    <circle cx="12" cy="12" r="3.5" />
  </svg>
);

const categories: { icon: ReactNode; title: string; text: string }[] = [
  {
    icon: <ScrewIcon />,
    title: "Саморезы",
    text: "По дереву, металлу, гипсокартону и кровле.",
  },
  {
    icon: <BoltIcon />,
    title: "Болты и гайки",
    text: "Надёжные резьбовые соединения для монтажа.",
  },
  {
    icon: <NailIcon />,
    title: "Гвозди",
    text: "Строительные, финишные и другие виды гвоздей.",
  },
  {
    icon: <WasherIcon />,
    title: "Шайбы",
    text: "Плоские шайбы для защиты и усиления соединений.",
  },
];

const showcase: { kind: ProductKind; label: string }[] = [
  { kind: "screw", label: "Саморезы" },
  { kind: "bolt", label: "Болты" },
  { kind: "nut", label: "Гайки" },
  { kind: "washer", label: "Шайбы" },
];

const steps = [
  {
    number: "01",
    title: "Выберите крепёж",
    text: "Ищите по названию или размеру, фильтруйте по категории.",
  },
  {
    number: "02",
    title: "Соберите корзину",
    text: "Добавляйте упаковки и проверяйте итоговую сумму.",
  },
  {
    number: "03",
    title: "Оформите заказ",
    text: "Самовывоз или доставка, статус заказа — в личном кабинете.",
  },
];

function getKind(category: string): ProductKind {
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

export function Home() {
  const [featured, setFeatured] = useState<FeaturedProduct[]>([]);

  useEffect(() => {
    async function load() {
      try {
        const response = await fetch("/api/products");
        if (!response.ok) return;

        const data: FeaturedProduct[] = await response.json();
        setFeatured(data.filter((item) => item.stock > 0).slice(0, 4));
      } catch {
        // блок популярных товаров просто не показывается
      }
    }

    load();
  }, []);

  return (
    <main className="im-home">
      <section className="im-hero">
        <div className="container im-hero-layout">
          <div className="im-hero-content">
            <span className="im-hero-eyebrow">IRONMART / FASTENERS</span>

            <h1>
              Крепёж, который
              <span> держит всё.</span>
            </h1>

            <p>
              Интернет-магазин крепёжных изделий: саморезы, гвозди, болты,
              гайки и шайбы с понятными размерами и наличием.
            </p>

            <div className="im-hero-actions">
              <Link className="im-hero-main-button" to="/catalog">
                Открыть каталог
              </Link>

              <a className="im-hero-secondary-button" href="#categories">
                Категории
              </a>
            </div>

            <div className="im-hero-stats">
              <div>
                <strong>5</strong>
                <span>видов крепежа</span>
              </div>

              <div>
                <strong>2</strong>
                <span>способа получения</span>
              </div>

              <div>
                <strong>1 клик</strong>
                <span>до отмены заказа</span>
              </div>
            </div>
          </div>

          <div className="im-showcase" aria-hidden="true">
            {showcase.map((item) => (
              <div className="im-showcase-tile" key={item.label}>
                <FastenerIllustration kind={item.kind} />
                <span>{item.label}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="categories" className="container im-section">
        <div className="im-section-heading">
          <div>
            <span className="im-eyebrow">КАТЕГОРИИ</span>
            <h2>Что можно найти в IronMart</h2>
          </div>

          <Link to="/catalog" className="im-all-catalog-link">
            Весь каталог →
          </Link>
        </div>

        <div className="im-category-grid">
          {categories.map((category) => (
            <Link
              key={category.title}
              className="im-category-card"
              to="/catalog"
            >
              <span className="im-category-icon">{category.icon}</span>
              <h3>{category.title}</h3>
              <p>{category.text}</p>
            </Link>
          ))}
        </div>
      </section>

      {featured.length > 0 && (
        <section className="container im-section">
          <div className="im-section-heading">
            <div>
              <span className="im-eyebrow">В НАЛИЧИИ</span>
              <h2>Популярные товары</h2>
            </div>

            <Link to="/catalog" className="im-all-catalog-link">
              Все товары →
            </Link>
          </div>

          <div className="im-feature-grid">
            {featured.map((product) => (
              <Link
                key={product.id}
                className="im-feature-card"
                to={`/products/${product.id}`}
              >
                <div className="im-feature-visual">
                  <FastenerIllustration kind={getKind(product.category)} />
                </div>

                <div className="im-feature-body">
                  <span className="im-feature-category">
                    {product.category}
                  </span>
                  <h3>{product.name}</h3>

                  <div className="im-feature-bottom">
                    <strong>{formatPrice(product.priceMinor)}</strong>
                    <span>за {product.unit}</span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      <section className="container im-section">
        <div className="im-section-heading">
          <div>
            <span className="im-eyebrow">КАК ЭТО РАБОТАЕТ</span>
            <h2>Три шага до заказа</h2>
          </div>
        </div>

        <div className="im-steps-grid">
          {steps.map((step) => (
            <article key={step.number} className="im-step-card">
              <span>{step.number}</span>
              <h3>{step.title}</h3>
              <p>{step.text}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="container im-section im-cta-section">
        <div className="im-cta-box">
          <div>
            <h2>Нужен крепёж для следующей задачи?</h2>
            <p>Откройте каталог и добавьте нужные позиции в корзину.</p>
          </div>

          <Link className="im-final-button" to="/catalog">
            Перейти в каталог
          </Link>
        </div>
      </section>
    </main>
  );
}