import { Link } from "react-router-dom";
import "./Home.css";

const categories = [
  {
    icon: "⚙",
    title: "Саморезы",
    text: "По дереву, металлу, гипсокартону и кровле.",
    search: "Саморезы",
  },
  {
    icon: "🔩",
    title: "Болты и гайки",
    text: "Надёжные резьбовые соединения для монтажа.",
    search: "Болты",
  },
  {
    icon: "🔨",
    title: "Гвозди",
    text: "Строительные, финишные и другие виды гвоздей.",
    search: "Гвозди",
  },
  {
    icon: "⭕",
    title: "Шайбы",
    text: "Плоские шайбы для защиты и усиления соединений.",
    search: "Шайбы",
  },
];

const benefits = [
  {
    number: "01",
    title: "Узкая специализация",
    text: "Только крепёжные изделия: без лишних категорий и путаницы.",
  },
  {
    number: "02",
    title: "Понятные характеристики",
    text: "Размер, покрытие, материал и тип крепежа указаны в карточке товара.",
  },
  {
    number: "03",
    title: "Удобный заказ",
    text: "Добавляйте упаковки в корзину и проверяйте итоговую сумму.",
  },
];

export function Home() {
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
              IronMart — учебный интернет-магазин крепёжных изделий:
              саморезов, гвоздей, болтов, гаек и шайб.
            </p>

            <div className="im-hero-actions">
              <Link className="im-hero-main-button" to="/catalog">
                Открыть каталог
              </Link>

              <a className="im-hero-secondary-button" href="#categories">
                Смотреть категории
              </a>
            </div>

            <div className="im-hero-stats">
              <div>
                <strong>6+</strong>
                <span>товаров в каталоге</span>
              </div>

              <div>
                <strong>4</strong>
                <span>основные категории</span>
              </div>

              <div>
                <strong>24/7</strong>
                <span>демо-доступ к сайту</span>
              </div>
            </div>
          </div>

          <div className="im-hero-visual" aria-hidden="true">
            <div className="im-hero-circle im-hero-circle-one" />
            <div className="im-hero-circle im-hero-circle-two" />

            <div className="im-hero-screw im-hero-screw-one">
              <div className="im-screw-head" />
              <div className="im-screw-thread" />
              <div className="im-screw-tip" />
            </div>

            <div className="im-hero-nut">
              <div className="im-nut-hole" />
            </div>

            <div className="im-hero-washer">
              <div className="im-washer-hole" />
            </div>

            <span className="im-hero-visual-text">IRON / STEEL / FIX</span>
          </div>
        </div>
      </section>

      <section className="im-home-intro">
        <div className="container im-home-intro-layout">
          <div>
            <span className="im-eyebrow">О ПРОЕКТЕ</span>
            <h2>Небольшой магазин для больших соединений</h2>
          </div>

          <p>
            Мы сделали IronMart узконаправленным: вместо огромного
            маркетплейса здесь собраны базовые виды крепежа. Так проще быстро
            найти нужный размер, увидеть характеристики и оформить заказ.
          </p>
        </div>
      </section>

      <section id="categories" className="container im-home-categories">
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
              <span className="im-category-arrow">Подробнее →</span>
            </Link>
          ))}
        </div>
      </section>

      <section className="im-home-banner">
        <div className="container im-home-banner-layout">
          <div>
            <span className="im-eyebrow">КРЕПЁЖ ДЛЯ МОНТАЖА</span>
            <h2>Выбирай по размеру, а не на глаз.</h2>
            <p>
              В каждой карточке товара есть диаметр, длина, тип покрытия,
              упаковка и наличие на складе.
            </p>
          </div>

          <Link className="im-banner-button" to="/catalog">
            Найти крепёж
          </Link>
        </div>
      </section>

      <section className="container im-home-benefits">
        <div className="im-section-heading">
          <div>
            <span className="im-eyebrow">ПРИНЦИП РАБОТЫ</span>
            <h2>Простой и понятный магазин</h2>
          </div>
        </div>

        <div className="im-benefits-grid">
          {benefits.map((benefit) => (
            <article key={benefit.number} className="im-benefit-card">
              <span>{benefit.number}</span>
              <h3>{benefit.title}</h3>
              <p>{benefit.text}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="container im-home-final-wrap">
        <div className="im-home-final">
          <div>
            <span className="im-eyebrow">IRONMART</span>

            <h2>Нужен крепёж для следующей задачи?</h2>

            <p>
              Открой каталог и добавь необходимые позиции в корзину.
            </p>
          </div>

          <Link className="im-final-button" to="/catalog">
            Перейти в каталог
          </Link>
        </div>
      </section>
    </main>
  );
}