import { useEffect, useState } from "react";
import { api } from "../../api/api";

type Product = {
  id: number;
  name: string;
  priceMinor: number;
  unit: string;
  stock: number;
  isActive: boolean;
};

export function AdminProducts() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState({
    name: "",
    priceMinor: "",
    unit: "шт",
    stock: "",
    categoryId: "",
  });

  const load = () => {
    api
      .getAdminProducts()
      .then(setProducts)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.createProduct({
        name: form.name,
        priceMinor: Number(form.priceMinor),
        unit: form.unit,
        stock: Number(form.stock),
        categoryId: form.categoryId ? Number(form.categoryId) : undefined,
      });
      setForm({ name: "", priceMinor: "", unit: "шт", stock: "", categoryId: "" });
      load();
    } catch (err: any) {
      alert(err.message || "Ошибка создания");
    }
  };

  const toggleActive = async (id: number, current: boolean) => {
    try {
      await api.updateProduct(id, { isActive: !current });
      load();
    } catch (err: any) {
      alert(err.message || "Ошибка обновления");
    }
  };

  if (loading) return <div>Загрузка...</div>;
  if (error) return <div className="error">Ошибка: {error}</div>;

  return (
    <div>
      <h1>Товары</h1>

      <form onSubmit={submit} className="card" style={{ marginTop: 16, maxWidth: 400 }}>
        <label>
          Название
          <input
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            required
          />
        </label>
        <label>
          Цена (в тиынах)
          <input
            type="number"
            value={form.priceMinor}
            onChange={(e) => setForm({ ...form, priceMinor: e.target.value })}
            required
          />
        </label>
        <label>
          Единица
          <input
            value={form.unit}
            onChange={(e) => setForm({ ...form, unit: e.target.value })}
            required
          />
        </label>
        <label>
          Остаток
          <input
            type="number"
            value={form.stock}
            onChange={(e) => setForm({ ...form, stock: e.target.value })}
            required
          />
        </label>
        <button className="btn" type="submit">
          Добавить товар
        </button>
      </form>

      <div className="grid" style={{ marginTop: 24 }}>
        {products.map((p) => (
          <div key={p.id} className="card">
            <strong>{p.name}</strong>
            <div>
              {(p.priceMinor / 100).toFixed(2)} ₸ / {p.unit}
            </div>
            <div>Остаток: {p.stock}</div>
            <div>Активен: {p.isActive ? "да" : "нет"}</div>
            <button
              className="btn"
              style={{ marginTop: 8 }}
              onClick={() => toggleActive(p.id, p.isActive)}
            >
              {p.isActive ? "Скрыть" : "Показать"}
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}