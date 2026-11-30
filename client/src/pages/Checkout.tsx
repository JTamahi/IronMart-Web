import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../api/api";
import { useAuth } from "../context/AuthContext";

export function Checkout() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const [form, setForm] = useState({
    phone: "",
    address: "",
    deliveryMethod: "PICKUP",
  });

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setLoading(true);
    setError(null);
    setSuccess(null);

    try {
      const raw = localStorage.getItem("cart");
      const cart: { id?: number; productId?: number; quantity: number }[] = raw
        ? JSON.parse(raw)
        : [];
      const items = cart.map((item) => ({
        productId: item.productId ?? item.id,
        quantity: item.quantity,
      }));

      if (items.length === 0) {
        setError("Корзина пуста");
        setLoading(false);
        return;
      }

      await api.createOrder({
        phone: form.phone,
        address: form.address,
        deliveryMethod: form.deliveryMethod,
        items,
      });

      localStorage.removeItem("cart");
      setSuccess("Заказ оформлен");
      setTimeout(() => navigate("/account"), 1000);
    } catch (err: any) {
      setError(err.message || "Ошибка при оформлении");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container">
      <h1>Оформление заказа</h1>
      {error && <div className="error">{error}</div>}
      {success && <div className="success">{success}</div>}

      <form onSubmit={submit} className="card" style={{ marginTop: 16, maxWidth: 400 }}>
        <label>
          Телефон
          <input
            value={form.phone}
            onChange={(e) => setForm({ ...form, phone: e.target.value })}
            required
          />
        </label>

        <label>
          Адрес
          <input
            value={form.address}
            onChange={(e) => setForm({ ...form, address: e.target.value })}
            required
          />
        </label>

        <label>
          Способ получения
          <select
            value={form.deliveryMethod}
            onChange={(e) => setForm({ ...form, deliveryMethod: e.target.value })}
          >
            <option value="PICKUP">Самовывоз</option>
            <option value="DELIVERY">Доставка</option>
          </select>
        </label>

        <button className="btn" type="submit" disabled={loading}>
          {loading ? "Отправка..." : "Оформить"}
        </button>
      </form>
    </div>
  );
}