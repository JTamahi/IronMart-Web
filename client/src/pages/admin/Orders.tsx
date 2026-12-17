import { useEffect, useMemo, useState } from "react";
import { api } from "../../api/api";
import { formatPrice } from "../../data/products";

type OrderItem = {
  productName: string;
  quantity: number;
  priceMinor: number;
};

type Order = {
  id: number;
  createdAt: string;
  status: string;
  totalMinor: number;
  deliveryFeeMinor: number;
  paymentMethod: string;
  paymentStatus: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  address: string | null;
  deliveryMethod: string;
  items: OrderItem[];
};

type Notice = { text: string; kind: "ok" | "error" };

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

function errorText(err: unknown, fallback: string) {
  const raw = err instanceof Error ? err.message : "";
  try {
    const body = JSON.parse(raw);
    if (body && typeof body.message === "string") return body.message;
  } catch {
    // не JSON
  }
  return raw || fallback;
}

function nextPaymentStatus(order: Order, status: string) {
  if (status === "COMPLETED" && order.paymentStatus === "UNPAID") return "PAID";
  if (status === "CANCELLED" && order.paymentStatus === "PAID") {
    return "REFUNDED";
  }
  return order.paymentStatus;
}

export function AdminOrders() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [filter, setFilter] = useState("ALL");

  useEffect(() => {
    api
      .getAdminOrders()
      .then((data) => setOrders(data as Order[]))
      .catch((e) => setError(errorText(e, "Не удалось загрузить заказы")))
      .finally(() => setLoading(false));
  }, []);

  const counts = useMemo(() => {
    const result: Record<string, number> = { ALL: orders.length };

    for (const status of Object.keys(STATUS_LABELS)) {
      result[status] = orders.filter((o) => o.status === status).length;
    }

    return result;
  }, [orders]);

  const visible =
    filter === "ALL" ? orders : orders.filter((o) => o.status === filter);

  const changeStatus = async (id: number, status: string) => {
    setNotice(null);

    try {
      await api.updateOrderStatus(id, status);
      setOrders((prev) =>
        prev.map((o) =>
          o.id === id
            ? { ...o, status, paymentStatus: nextPaymentStatus(o, status) }
            : o
        )
      );
      setNotice({ text: `Статус заказа №${id} изменён`, kind: "ok" });
    } catch (err) {
      setNotice({
        text: errorText(err, "Не удалось изменить статус"),
        kind: "error",
      });
    }
  };

  if (loading) return <div className="admin-empty">Загрузка...</div>;
  if (error) return <div className="error">Ошибка: {error}</div>;

  return (
    <div>
      {notice && (
        <p
          role="status"
          className={`admin-message ${
            notice.kind === "error" ? "admin-message-error" : ""
          }`}
        >
          {notice.text}
        </p>
      )}

      <div className="admin-filters">
        {[["ALL", "Все"], ...Object.entries(STATUS_LABELS)].map(
          ([value, label]) => (
            <button
              key={value}
              type="button"
              className={`admin-filter ${
                filter === value ? "admin-filter-active" : ""
              }`}
              onClick={() => setFilter(value)}
            >
              {label} · {counts[value] ?? 0}
            </button>
          )
        )}
      </div>

      {visible.length === 0 ? (
        <div className="admin-empty">Заказов нет</div>
      ) : (
        <div className="admin-orders">
          {visible.map((o) => (
            <article key={o.id} className="admin-order">
              <div className="admin-order-head">
                <div>
                  <strong>Заказ №{o.id}</strong>
                  <small>{new Date(o.createdAt).toLocaleString("ru-RU")}</small>
                </div>

                <div className="admin-order-status">
                  <span className={`admin-status admin-status-${o.status}`}>
                    {STATUS_LABELS[o.status] ?? o.status}
                  </span>

                  <select
                    className="admin-select"
                    value={o.status}
                    onChange={(e) => changeStatus(o.id, e.target.value)}
                    aria-label={`Статус заказа №${o.id}`}
                  >
                    {Object.entries(STATUS_LABELS).map(([value, label]) => (
                      <option key={value} value={value}>
                        {label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="admin-order-info">
                <div>
                  <h4>Клиент</h4>
                  <p>{o.customerName}</p>
                  <p>{o.customerEmail}</p>
                  <p>{o.customerPhone}</p>
                </div>

                <div>
                  <h4>Получение и оплата</h4>
                  <p>
                    {o.deliveryMethod === "DELIVERY"
                      ? "Доставка"
                      : "Самовывоз"}
                  </p>
                  {o.deliveryMethod === "DELIVERY" && (
                    <p>{o.address ?? "Адрес не указан"}</p>
                  )}
                  <p>
                    {o.paymentMethod === "ONLINE"
                      ? "Картой на сайте"
                      : "При получении"}
                    {" · "}
                    <strong>
                      {PAYMENT_STATUS_LABELS[o.paymentStatus] ??
                        o.paymentStatus}
                    </strong>
                  </p>
                </div>
              </div>

              <ul className="admin-order-items">
                {o.items.map((item, index) => (
                  <li key={index}>
                    <span>{item.productName}</span>
                    <span>
                      {item.quantity} × {formatPrice(item.priceMinor)}
                    </span>
                  </li>
                ))}
                {o.deliveryFeeMinor > 0 && (
                  <li>
                    <span>Доставка</span>
                    <span>{formatPrice(o.deliveryFeeMinor)}</span>
                  </li>
                )}
              </ul>

              <div className="admin-order-total">
                <span>Итого</span>
                <strong>{formatPrice(o.totalMinor)}</strong>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}