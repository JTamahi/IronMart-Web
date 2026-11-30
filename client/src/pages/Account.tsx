import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api/api";
import { useAuth } from "../context/AuthContext";
import "./Account.css";

type Profile = Awaited<ReturnType<typeof api.getMe>>;

type Order = {
  id: number;
  status: string;
  totalMinor: number;
  createdAt: string;
  items: { productName: string; quantity: number; priceMinor: number }[];
};

const statusLabels: Record<string, string> = {
  NEW: "Новый",
  CONFIRMED: "Подтверждён",
  COMPLETED: "Завершён",
  CANCELLED: "Отменён",
};

const money = (minor: number) =>
  `${(minor / 100).toLocaleString("ru-RU", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })} ₸`;

function errorText(err: unknown, fallback: string) {
  try {
    const body = JSON.parse(err instanceof Error ? err.message : "");
    if (body && typeof body.message === "string") return body.message;
  } catch {
    // ответ не в формате JSON
  }
  return fallback;
}

export function Account() {
  const { user } = useAuth();

  const [profile, setProfile] = useState<Profile | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [busyId, setBusyId] = useState<number | null>(null);

  const load = useCallback(async () => {
    try {
      const [me, list] = await Promise.all([api.getMe(), api.getMyOrders()]);
      setProfile(me);
      setOrders(list);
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

  const cancel = async (order: Order) => {
    if (!window.confirm(`Отменить заказ №${order.id}?`)) return;

    setBusyId(order.id);
    setMessage("");

    try {
      await api.cancelMyOrder(order.id);
      setMessage(`Заказ №${order.id} отменён`);
      await load();
    } catch (err) {
      setMessage(errorText(err, "Не удалось отменить заказ"));
    } finally {
      setBusyId(null);
    }
  };

  if (!user) return <div className="container">Необходимо войти.</div>;
  if (loading) return <main className="container">Загрузка...</main>;
  if (error) {
    return (
      <main className="container">
        <p className="error" role="alert">{error}</p>
      </main>
    );
  }

  return (
    <main className="container account">
      <h1>Личный кабинет</h1>

      {profile && (
        <section className="account-profile">
          <div className="account-avatar" aria-hidden="true">
            {profile.name.trim().charAt(0).toUpperCase()}
          </div>

          <div className="account-info">
            <h2>{profile.name}</h2>
            <p>{profile.email}</p>
            <p>{profile.phone || "Телефон не указан"}</p>
          </div>

          <span className={`account-role account-role-${profile.role}`}>
            {profile.role === "ADMIN" ? "Администратор" : "Покупатель"}
          </span>
        </section>
      )}

      <div className="account-heading">
        <h2>Мои заказы</h2>
        <span>{orders.length}</span>
      </div>

      {message && (
        <p className="account-message" role="status">
          {message}
        </p>
      )}

      {orders.length === 0 ? (
        <div className="account-empty">
          <p>Заказов пока нет.</p>
          <Link className="btn" to="/catalog">
            Перейти в каталог
          </Link>
        </div>
      ) : (
        <div className="account-orders">
          {orders.map((order) => (
            <article key={order.id} className="account-order">
              <div className="account-order-head">
                <div>
                  <strong>Заказ №{order.id}</strong>
                  <span>{new Date(order.createdAt).toLocaleString("ru-RU")}</span>
                </div>

                <span className={`order-status order-status-${order.status}`}>
                  {statusLabels[order.status] ?? order.status}
                </span>
              </div>

              <ul>
                {order.items.map((item, index) => (
                  <li key={index}>
                    <span>{item.productName}</span>
                    <span>
                      {item.quantity} × {money(item.priceMinor)}
                    </span>
                  </li>
                ))}
              </ul>

              <div className="account-order-foot">
                <strong>Итого: {money(order.totalMinor)}</strong>

                {order.status === "NEW" && (
                  <button
                    type="button"
                    className="account-cancel"
                    disabled={busyId === order.id}
                    onClick={() => cancel(order)}
                  >
                    {busyId === order.id ? "Отмена..." : "Отменить заказ"}
                  </button>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </main>
  );
}