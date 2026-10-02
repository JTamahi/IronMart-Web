import { useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";
import { api } from "../api/api";

type Order = {
  id: number;
  createdAt: string;
  status: string;
  totalMinor: number;
  items: { productName: string; quantity: number; priceMinor: number }[];
};

export function Account() {
  const { user } = useAuth();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;
    api
      .getMyOrders()
      .then(setOrders)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [user]);

  if (!user) return <div className="container">Необходимо войти</div>;
  if (loading) return <div className="container">Загрузка...</div>;
  if (error) return <div className="container error">Ошибка: {error}</div>;

  return (
    <div className="container">
      <h1>Личный кабинет</h1>
      <p>
        {user.name} ({user.email})
      </p>

      <h2 style={{ marginTop: 24 }}>Мои заказы</h2>
      {orders.length === 0 ? (
        <p>Заказов пока нет.</p>
      ) : (
        <div style={{ marginTop: 16 }}>
          {orders.map((o) => {
            const total = (o.totalMinor / 100).toFixed(2);
            const date = new Date(o.createdAt).toLocaleString();
            return (
              <div key={o.id} className="card" style={{ marginBottom: 12 }}>
                <div>
                  <strong>Заказ #{o.id}</strong> — {date}
                </div>
                <div>Статус: {o.status}</div>
                <div>Сумма: {total} ₸</div>
                <ul style={{ marginTop: 8 }}>
                  {o.items.map((it, idx) => {
                    const price = (it.priceMinor / 100).toFixed(2);
                    return (
                      <li key={idx}>
                        {it.productName} — {it.quantity} шт. × {price} ₸
                      </li>
                    );
                  })}
                </ul>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}