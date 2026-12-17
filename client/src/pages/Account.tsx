import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api/api";
import { errorMessage } from "../api/errorMessage";
import { useAuth } from "../context/AuthContext";
import { formatPrice } from "../data/products";
import "./Account.css";

type Profile = Awaited<ReturnType<typeof api.getMe>>;

type Order = {
  id: number;
  status: string;
  totalMinor: number;
  deliveryFeeMinor: number;
  deliveryMethod: string;
  address: string | null;
  paymentMethod: string;
  paymentStatus: string;
  createdAt: string;
  items: { productName: string; quantity: number; priceMinor: number }[];
};

const STATUS_LABELS: Record<string, string> = {
  NEW: "Новый",
  CONFIRMED: "Подтверждён",
  COMPLETED: "Завершён",
  CANCELLED: "Отменён",
};

const PAYMENT_STATUS_LABELS: Record<string, string> = {
  UNPAID: "Не оплачен",
  PAID: "Оплачен",
  REFUNDED: "Возврат",
};

const FLOW = ["NEW", "CONFIRMED", "COMPLETED"];

const FILTERS: [string, string][] = [
  ["ALL", "Все"],
  ["ACTIVE", "Активные"],
  ["COMPLETED", "Завершённые"],
  ["CANCELLED", "Отменённые"],
];

function Steps({ status }: { status: string }) {
  if (status === "CANCELLED") {
    return <p className="acc-cancelled">Заказ отменён</p>;
  }

  const current = FLOW.indexOf(status);

  return (
    <ol className="acc-steps" aria-label="Ход заказа">
      {FLOW.map((step, index) => (
        <li
          key={step}
          className={index <= current ? "acc-step acc-step-done" : "acc-step"}
        >
          <span className="acc-step-dot" />
          {STATUS_LABELS[step]}
        </li>
      ))}
    </ol>
  );
}

export function Account() {
  const { user } = useAuth();

  const [profile, setProfile] = useState<Profile | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [busyId, setBusyId] = useState<number | null>(null);
  const [filter, setFilter] = useState("ALL");

  const load = useCallback(async () => {
    try {
      const [me, list] = await Promise.all([api.getMe(), api.getMyOrders()]);
      setProfile(me);
      setOrders(list as Order[]);
      setError("");
    } catch {
      setError("Не удалось загрузить данные. Попробуйте войти снова.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (user) load();
  }, [user, load]);

  const stats = useMemo(() => {
    const valid = orders.filter((order) => order.status !== "CANCELLED");

    return {
      count: orders.length,
      active: orders.filter(
        (order) => order.status === "NEW" || order.status === "CONFIRMED"
      ).length,
      spent: valid.reduce((sum, order) => sum + order.totalMinor, 0),
    };
  }, [orders]);

  const visible = orders.filter((order) => {
    if (filter === "ALL") return true;
    if (filter === "ACTIVE") {
      return order.status === "NEW" || order.status === "CONFIRMED";
    }
    return order.status === filter;
  });

  const cancel = async (order: Order) => {
    if (!window.confirm(`Отменить заказ №${order.id}?`)) return;

    setBusyId(order.id);
    setMessage("");

    try {
      await api.cancelMyOrder(order.id);
      setMessage(`Заказ №${order.id} отменён`);
      await load();
    } catch (err) {
      setMessage(errorMessage(err, "Не удалось отменить заказ"));
    } finally {
      setBusyId(null);
    }
  };

  if (!user) return <div className="container">Необходимо войти.</div>;
  if (loading) return <main className="container">Загрузка...</main>;
  if (error) {
    return (
      <main className="container">
        <p className="error" role="alert">
          {error}
        </p>
      </main>
    );
  }

  return (
    <main className="container acc">
      <div className="acc-head">
        <span className="im-eyebrow">IRONMART / КАБИНЕТ</span>
        <h1>Личный кабинет</h1>
      </div>

      <div className="acc-layout">
        {profile && (
          <aside className="acc-profile">
            <div className="acc-avatar" aria-hidden="true">
              {profile.name.trim().charAt(0).toUpperCase()}
            </div>

            <h2>{profile.name}</h2>

            <span className={`acc-role acc-role-${profile.role}`}>
              {profile.role === "ADMIN" ? "Администратор" : "Покупатель"}
            </span>

            <dl className="acc-contacts">
              <div>
                <dt>Email</dt>
                <dd>{profile.email}</dd>
              </div>
              <div>
                <dt>Телефон</dt>
                <dd>{profile.phone || "Не указан"}</dd>
              </div>
            </dl>

            <div className="acc-stats">
              <div>
                <strong>{stats.count}</strong>
                <span>заказов</span>
              </div>
              <div>
                <strong>{stats.active}</strong>
                <span>активных</span>
              </div>
              <div className="acc-stat-wide">
                <strong>{formatPrice(stats.spent)}</strong>
                <span>на сумму</span>
              </div>
            </div>

            <Link className="btn acc-catalog-link" to="/catalog">
              В каталог
            </Link>
          </aside>
        )}

        <section className="acc-orders-col">
          <div className="acc-orders-head">
            <h2>Мои заказы</h2>

            <div className="acc-filters">
              {FILTERS.map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  className={`acc-filter ${
                    filter === value ? "acc-filter-active" : ""
                  }`}
                  onClick={() => setFilter(value)}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {message && (
            <p className="acc-message" role="status">
              {message}
            </p>
          )}

          {visible.length === 0 ? (
            <div className="acc-empty">
              <p>
                {orders.length === 0
                  ? "Заказов пока нет."
                  : "В этой категории заказов нет."}
              </p>
              <Link className="btn" to="/catalog">
                Перейти в каталог
              </Link>
            </div>
          ) : (
            <div className="acc-orders">
              {visible.map((order) => {
                const itemsTotal = order.totalMinor - order.deliveryFeeMinor;

                return (
                  <article key={order.id} className="acc-order">
                    <div className="acc-order-top">
                      <div>
                        <strong>Заказ №{order.id}</strong>
                        <small>
                          {new Date(order.createdAt).toLocaleString("ru-RU")}
                        </small>
                      </div>

                      <span
                        className={`acc-status acc-status-${order.status}`}
                      >
                        {STATUS_LABELS[order.status] ?? order.status}
                      </span>
                    </div>

                    <Steps status={order.status} />

                    <ul className="acc-items">
                      {order.items.map((item, index) => (
                        <li key={index}>
                          <span>{item.productName}</span>
                          <span>
                            {item.quantity} × {formatPrice(item.priceMinor)}
                          </span>
                        </li>
                      ))}
                    </ul>

                    <dl className="acc-meta">
                      <div>
                        <dt>Получение</dt>
                        <dd>
                          {order.deliveryMethod === "DELIVERY"
                            ? "Доставка"
                            : "Самовывоз"}
                        </dd>
                      </div>

                      {order.deliveryMethod === "DELIVERY" && (
                        <div>
                          <dt>Адрес</dt>
                          <dd>{order.address ?? "—"}</dd>
                        </div>
                      )}

                      <div>
                        <dt>Оплата</dt>
                        <dd>
                          {order.paymentMethod === "ONLINE"
                            ? "Картой на сайте"
                            : "При получении"}
                          {" · "}
                          <span
                            className={`acc-pay acc-pay-${order.paymentStatus}`}
                          >
                            {PAYMENT_STATUS_LABELS[order.paymentStatus] ??
                              order.paymentStatus}
                          </span>
                        </dd>
                      </div>
                    </dl>

                    <div className="acc-totals">
                      <div>
                        <span>Товары</span>
                        <span>{formatPrice(itemsTotal)}</span>
                      </div>
                      <div>
                        <span>Доставка</span>
                        <span>
                          {order.deliveryFeeMinor > 0
                            ? formatPrice(order.deliveryFeeMinor)
                            : "Бесплатно"}
                        </span>
                      </div>
                      <div className="acc-total-main">
                        <span>Итого</span>
                        <strong>{formatPrice(order.totalMinor)}</strong>
                      </div>
                    </div>

                    {order.status === "NEW" && (
                      <div className="acc-order-actions">
                        <button
                          type="button"
                          className="acc-cancel"
                          disabled={busyId === order.id}
                          onClick={() => cancel(order)}
                        >
                          {busyId === order.id
                            ? "Отмена..."
                            : "Отменить заказ"}
                        </button>
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}