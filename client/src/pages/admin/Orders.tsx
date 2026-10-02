import { useEffect, useState } from "react";
import { api } from "../../api/api";

type Order = {
  id: number;
  createdAt: string;
  status: string;
  totalMinor: number;
  customerName: string;
  customerPhone: string;
};

export function AdminOrders() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api
      .getAdminOrders()
      .then(setOrders)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  const changeStatus = async (id: number, status: string) => {
    try {
      await api.updateOrderStatus(id, status);
      setOrders((prev) => prev.map((o) => (o.id === id ? { ...o, status } : o)));
    } catch (err: any) {
      alert(err.message || "Ошибка");
    }
  };

  if (loading) return <div>Загрузка...</div>;
  if (error) return <div className="error">Ошибка: {error}</div>;

  return (
    <div>
      <h1>Заказы</h1>
      <div style={{ marginTop: 16 }}>
        {orders.map((o) => {
          const total = (o.totalMinor / 100).toFixed(2);
          const date = new Date(o.createdAt).toLocaleString();
          return (
            <div key={o.id} className="card" style={{ marginBottom: 12 }}>
              <div>
                <strong>Заказ #{o.id}</strong> — {date}
              </div>
              <div>Клиент: {o.customerName} ({o.customerPhone})</div>
              <div>Сумма: {total} ₸</div>
              <div>
                Статус:{" "}
                <select
                  value={o.status}
                  onChange={(e) => changeStatus(o.id, e.target.value)}
                >
                  <option value="NEW">Новый</option>
                  <option value="CONFIRMED">Подтверждён</option>
                  <option value="COMPLETED">Завершён</option>
                  <option value="CANCELLED">Отменён</option>
                </select>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}