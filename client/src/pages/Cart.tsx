import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api/api";

type CartItem = { id: number; quantity: number };
type Product = {
  id: number;
  name: string;
  priceMinor: number;
  unit: string;
  stock: number;
};

export function Cart() {
  const [items, setItems] = useState<CartItem[]>([]);
  const [products, setProducts] = useState<Record<number, Product>>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const raw = localStorage.getItem("cart");
    const parsed: CartItem[] = raw ? JSON.parse(raw) : [];
    setItems(parsed);

    if (parsed.length === 0) {
      setLoading(false);
      return;
    }

    Promise.all(parsed.map((i) => api.getProduct(i.id)))
      .then((list) => {
        const map: Record<number, Product> = {};
        list.forEach((p) => (map[p.id] = p));
        setProducts(map);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const remove = (id: number) => {
    const next = items.filter((i) => i.id !== id);
    setItems(next);
    localStorage.setItem("cart", JSON.stringify(next));
  };

  if (loading) return <div className="container">Загрузка...</div>;

  if (items.length === 0) {
    return (
      <div className="container">
        <h1>Корзина</h1>
        <p>Корзина пуста.</p>
        <Link className="btn" to="/catalog" style={{ marginTop: 8, display: "inline-block" }}>
          В каталог
        </Link>
      </div>
    );
  }

  let totalMinor = 0;

  return (
    <div className="container">
      <h1>Корзина</h1>
      <div style={{ marginTop: 16 }}>
        {items.map((item) => {
          const p = products[item.id];
          if (!p) return null;
          const sum = p.priceMinor * item.quantity;
          totalMinor += sum;
          const price = (p.priceMinor / 100).toFixed(2);
          return (
            <div
              key={item.id}
              className="card"
              style={{ marginBottom: 8, display: "flex", justifyContent: "space-between", alignItems: "center" }}
            >
              <div>
                <strong>{p.name}</strong>
                <div>
                  {item.quantity} {p.unit} × {price} ₸
                </div>
              </div>
              <button className="btn" onClick={() => remove(item.id)}>
                Удалить
              </button>
            </div>
          );
        })}
        <div style={{ marginTop: 16, fontWeight: "bold" }}>
          Итого: {(totalMinor / 100).toFixed(2)} ₸
        </div>
        <Link className="btn" to="/checkout" style={{ marginTop: 8, display: "inline-block" }}>
          Оформить заказ
        </Link>
      </div>
    </div>
  );
}